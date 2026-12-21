import { describe, expect, it } from 'vitest'
import {
  QUOTA_WORKLOAD_TOKENS,
  STANDARD_REQUEST_TOKENS,
  TYPICAL_REQUEST_TOKENS,
  effectiveUsageRemaining,
  estimateModelQuota,
  estimateRequestCostUsd,
  estimateSessionCostUsd,
  windowRemaining,
} from '../src/quota-estimate.ts'
import type { KodoModel, KodoUsage, UsageWindow } from '../src/contracts.ts'
import { readOpenKodoUsage } from '../src/usage.ts'
import { usageBody, walletUsageBody } from './support/data.ts'

const resetsAt = '2026-11-20T07:00:00Z'

const window = (used: number, limit: number, limited = false): UsageWindow => ({
  status: limited ? 'rate-limited' : 'ok', percent: Math.min(100, (used / limit) * 100), used, limit, resetsAt,
})

/** Absolute windows: $12.50 of $50 in 5 hours, $40 of $100 in 7 days, $62.50 of $250 monthly. */
const usageOf = (overrides: Partial<KodoUsage> = {}): KodoUsage => ({
  rolling: window(12.5, 50), weekly: window(40, 100), monthly: window(62.5, 250), ...overrides,
})

const flash: KodoModel = {
  id: 'deepseek-v4.1-flash', name: 'DeepSeek V4.1 Flash',
  price: { input: 0.3, output: 1.2, cacheRead: 0.06, cacheWrite: 0, peakFactor: 2.2 },
}
/** Monday 00:00 UTC, outside OpenKodo's DeepSeek peak windows. */
const offPeak = Date.UTC(2026, 11, 21, 0, 0)
/** Monday 02:00 UTC, inside the 01:00–04:00 UTC peak window. */
const peak = Date.UTC(2026, 11, 21, 2, 0)

describe('estimateRequestCostUsd', () => {
  it('weights a typical cached coding request and falls back to the input price when cacheRead is zero', () => {
    const expected = (
      TYPICAL_REQUEST_TOKENS.input * 0.3
      + TYPICAL_REQUEST_TOKENS.cacheRead * 0.06
      + TYPICAL_REQUEST_TOKENS.output * 1.2
    ) / 1_000_000
    expect(estimateRequestCostUsd(flash.price, undefined, offPeak)).toBeCloseTo(expected, 10)
    // Inside a peak window the same request costs the peak factor more.
    expect(estimateRequestCostUsd(flash.price, undefined, peak)).toBeCloseTo(expected * 2.2, 10)

    const uncached = estimateRequestCostUsd({ input: 1, output: 3, cacheRead: 0, cacheWrite: 0 })
    const expectedUncached = (
      (TYPICAL_REQUEST_TOKENS.input + TYPICAL_REQUEST_TOKENS.cacheRead) * 1
      + TYPICAL_REQUEST_TOKENS.output * 3
    ) / 1_000_000
    expect(uncached).toBeCloseTo(expectedUncached, 10)
  })

  it('applies the long-prompt tier once the request crosses its threshold', () => {
    const tiered = {
      input: 2, output: 10, cacheRead: 0.2, cacheWrite: 0,
      tiers: [{ inputTokensAbove: 100_000, input: 4, output: 20, cacheRead: 0.4, cacheWrite: 0 }],
    }
    const agent = QUOTA_WORKLOAD_TOKENS.agent
    const expected = (agent.input * 4 + agent.cacheRead * 0.4 + agent.output * 20) / 1_000_000
    expect(estimateRequestCostUsd(tiered, agent)).toBeCloseTo(expected, 10)
    // The same tier is not applied below its threshold.
    expect(estimateRequestCostUsd(tiered, QUOTA_WORKLOAD_TOKENS.chat))
      .toBeCloseTo((800 * 2 + 4_000 * 0.2 + 350 * 10) / 1_000_000, 10)
  })

  it('has no cost for an unpriced model or a tariff that prices nothing', () => {
    expect(estimateRequestCostUsd(undefined)).toBeUndefined()
    expect(estimateRequestCostUsd({ input: 0, output: 0, cacheRead: 0, cacheWrite: 0 })).toBeUndefined()
  })

  it('treats a model free while its free-until window is open and prices it normally afterwards', () => {
    const price = { ...flash.price, freeUntil: '2027-12-31T00:00:00Z' }
    expect(estimateRequestCostUsd(price, undefined, offPeak)).toBeUndefined()
    expect(estimateRequestCostUsd(price, undefined, Date.parse('2028-01-01T00:00:00Z'))).toBeCloseTo(
      estimateRequestCostUsd(flash.price, undefined, Date.parse('2028-01-01T00:00:00Z'))!, 12)
  })
})

describe('windowRemaining', () => {
  it('reports zero for a window that already refuses requests and nothing for unknown amounts', () => {
    expect(windowRemaining(window(12.5, 50))).toBe(37.5)
    expect(windowRemaining(window(50, 50, true))).toBe(0)
    expect(windowRemaining({ status: 'ok', percent: 10 })).toBeUndefined()
    expect(windowRemaining({ status: 'rate-limited', percent: 100 })).toBe(0)
  })
})

describe('effectiveUsageRemaining', () => {
  it('picks the tightest known window and lets a refusing window outrank a smaller remainder', () => {
    expect(effectiveUsageRemaining(usageOf())).toEqual({ remaining: 37.5, bottleneck: 'rolling', limited: false })
    expect(effectiveUsageRemaining(usageOf({ rolling: window(0, 50), weekly: window(95, 100) })))
      .toEqual({ remaining: 5, bottleneck: 'weekly', limited: false })
    expect(effectiveUsageRemaining(usageOf({ rolling: window(0, 50), weekly: window(0, 100), monthly: window(245, 250) })))
      .toEqual({ remaining: 5, bottleneck: 'monthly', limited: false })
    expect(effectiveUsageRemaining(usageOf({ rolling: window(50, 50, true), weekly: window(1, 100) })))
      .toEqual({ remaining: 0, bottleneck: 'rolling', limited: true })
  })

  it('reads a wallet-only account as its balance', () => {
    const wallet = readOpenKodoUsage(walletUsageBody())
    expect(wallet.monthly.limit).toBeUndefined()
    expect(effectiveUsageRemaining(wallet)).toMatchObject({ remaining: 12.5, bottleneck: 'monthly' })
  })

  it('has nothing to say when no window reports absolute amounts', () => {
    expect(effectiveUsageRemaining({
      rolling: { status: 'ok', percent: 0 }, weekly: { status: 'ok', percent: 0 }, monthly: { status: 'ok', percent: 0 },
    })).toBeUndefined()
  })
})

describe('estimateModelQuota', () => {
  it('computes full-window request counts from the plan and the chosen workload', () => {
    const requestUsd = estimateRequestCostUsd(flash.price, undefined, offPeak)!
    const go = estimateModelQuota({ model: flash, plan: 'go', nowMs: offPeak })!
    expect(go).toMatchObject({ kind: 'kodo', requestUsd, limited: false, hasContextTiers: false, peakFactor: 2.2 })
    expect(go.fullRequests).toEqual({
      rolling: Math.floor(18 / requestUsd),
      weekly: Math.floor(36 / requestUsd),
      monthly: Math.floor(120 / requestUsd),
    })
    const max = estimateModelQuota({ model: flash, plan: 'max', nowMs: offPeak })!
    expect(max.fullRequests.rolling).toBe(Math.floor(400 / requestUsd))
    // A bigger request shape allows fewer requests.
    const chat = estimateModelQuota({ model: flash, plan: 'go', profile: 'chat', nowMs: offPeak })!
    const coding = estimateModelQuota({ model: flash, plan: 'go', profile: 'coding', nowMs: offPeak })!
    const agent = estimateModelQuota({ model: flash, plan: 'go', profile: 'agent', nowMs: offPeak })!
    expect(chat.fullRequests.monthly!).toBeGreaterThan(coding.fullRequests.monthly!)
    expect(coding.fullRequests.monthly!).toBeGreaterThan(agent.fullRequests.monthly!)
  })

  it('uses the pricing page standard shape when one is given', () => {
    const standard = estimateModelQuota({ model: flash, plan: 'go', tokens: STANDARD_REQUEST_TOKENS, nowMs: offPeak })!
    expect(standard.requestUsd).toBeCloseTo(estimateRequestCostUsd(flash.price, STANDARD_REQUEST_TOKENS, offPeak)!, 12)
    expect(standard.fullRequests.rolling).toBe(Math.floor(18 / standard.requestUsd))
  })

  it('scales estimated requests down while the model is inside its peak window', () => {
    const offPeakEstimate = estimateModelQuota({ model: flash, plan: 'go', nowMs: offPeak })!
    const peakEstimate = estimateModelQuota({ model: flash, plan: 'go', nowMs: peak })!
    expect(peakEstimate.requestUsd).toBeCloseTo(offPeakEstimate.requestUsd * 2.2, 12)
    expect(peakEstimate.multiplier).toBeCloseTo(offPeakEstimate.multiplier * 2.2, 12)
    expect(peakEstimate.fullRequests.rolling).toBeLessThan(offPeakEstimate.fullRequests.rolling!)
    expect(peakEstimate.peakFactor).toBe(2.2)
  })

  it('reports live remaining requests and the limiting window', () => {
    const requestUsd = estimateRequestCostUsd(flash.price, undefined, offPeak)!
    const live = estimateModelQuota({ model: flash, plan: 'go', usage: usageOf(), nowMs: offPeak })!
    expect(live.remainingRequests).toBe(Math.floor(37.5 / requestUsd))
    expect(live.bottleneck).toBe('rolling')
    expect(live.limited).toBe(false)
    const exhausted = estimateModelQuota({ model: flash, plan: 'go', usage: usageOf({ rolling: window(50, 50, true) }), nowMs: offPeak })!
    expect(exhausted).toMatchObject({ remainingRequests: 0, bottleneck: 'rolling', limited: true })
  })

  it('lets a model-scoped 5-hour request guardrail become the bottleneck', () => {
    const usage = readOpenKodoUsage(usageBody({ model_window: { model: 'deepseek-v4.1-flash', used: 490, limit: 500 } }))
    const estimate = estimateModelQuota({ model: flash, plan: 'go', usage, nowMs: offPeak })!
    expect(estimate.guardrail).toEqual({ used: 490, limit: 500, remaining: 10 })
    expect(estimate.remainingRequests).toBe(10)
    expect(estimate.bottleneck).toBe('requests')
    expect(estimate.limited).toBe(false)
    // A guardrail that belongs to another model never limits this one.
    const other = readOpenKodoUsage(usageBody({ model_window: { model: 'kimi-k3', used: 499, limit: 500 } }))
    expect(estimateModelQuota({ model: flash, plan: 'go', usage: other, nowMs: offPeak })?.guardrail).toBeUndefined()
    // An account-wide guardrail applies to every model.
    const accountWide = readOpenKodoUsage(usageBody({ model_window: { used: 500, limit: 500 } }))
    const limited = estimateModelQuota({ model: flash, plan: 'go', usage: accountWide, nowMs: offPeak })!
    expect(limited).toMatchObject({ remainingRequests: 0, bottleneck: 'requests', limited: true })
  })

  it('reports context tiers and their lowest threshold', () => {
    const tiered: KodoModel = {
      id: 'deepseek-v4-pro',
      price: {
        input: 1.32, output: 3.96, cacheRead: 0.044, cacheWrite: 0,
        tiers: [{ inputTokensAbove: 200_000, input: 2.64, output: 7.92, cacheRead: 0.088, cacheWrite: 0 }],
      },
    }
    const estimate = estimateModelQuota({ model: tiered, plan: 'pro' })!
    expect(estimate.hasContextTiers).toBe(true)
    expect(estimate.minTierThreshold).toBe(200_000)
    expect(estimate.peakFactor).toBeUndefined()
  })

  it('has no estimate for an unpriced model', () => {
    expect(estimateModelQuota({ model: { id: 'bare' }, plan: 'go' })).toBeUndefined()
  })
})

describe('estimateSessionCostUsd', () => {
  const turn = (model: string, inputTokens: number, cacheReadTokens: number, outputTokens: number, cacheWriteTokens = 0) => ({
    model, inputTokens, outputTokens, cacheReadTokens, cacheWriteTokens,
  })
  const model: KodoModel = {
    id: 'tiered', name: 'Tiered',
    price: {
      input: 1, output: 2, cacheRead: 0.1, cacheWrite: 0.5,
      tiers: [{ inputTokensAbove: 1_000, input: 4, output: 8, cacheRead: 0.4, cacheWrite: 2 }],
    },
  }

  it('prices each request on its own context tier, not on the session total', () => {
    const turns = [turn('tiered', 800, 100, 200), turn('tiered', 800, 100, 200)]
    const one = (800 * 1 + 100 * 0.1 + 200 * 2) / 1_000_000
    expect(estimateSessionCostUsd(turns, [model], offPeak)).toBeCloseTo(one * 2, 12)
    const crossed = [turn('tiered', 800, 300, 200)]
    expect(estimateSessionCostUsd(crossed, [model], offPeak))
      .toBeCloseTo((800 * 4 + 300 * 0.4 + 200 * 8) / 1_000_000, 12)
  })

  it('bills cache writes at their own rate, or at input when unpriced, and applies peak factors', () => {
    const plain: KodoModel = { id: 'plain', name: 'Plain', price: { input: 1, output: 2, cacheRead: 0.1, cacheWrite: 0.5, peakFactor: 2 } }
    const turns = [turn('plain', 100, 50, 10, 40)]
    const off = (100 * 1 + 50 * 0.1 + 40 * 0.5 + 10 * 2) / 1_000_000
    expect(estimateSessionCostUsd(turns, [plain], offPeak)).toBeCloseTo(off, 12)
    expect(estimateSessionCostUsd(turns, [plain], peak)).toBeCloseTo(off * 2, 12)
    const uncachedWrite = { ...plain, price: { ...plain.price, cacheWrite: 0 } }
    expect(estimateSessionCostUsd(turns, [uncachedWrite], offPeak))
      .toBeCloseTo((100 * 1 + 50 * 0.1 + 40 * 1 + 10 * 2) / 1_000_000, 12)
  })

  it('returns zero for no requests, skips free tariffs, and reports unknown when any model is unpriced', () => {
    expect(estimateSessionCostUsd([], [model])).toBe(0)
    const free: KodoModel = { id: 'free', name: 'Free', price: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } }
    expect(estimateSessionCostUsd([turn('free', 100, 0, 10)], [free])).toBe(0)
    expect(estimateSessionCostUsd([turn('missing', 100, 0, 10)], [model])).toBeUndefined()
    expect(estimateSessionCostUsd([turn('tiered', 100, 0, 10), turn('missing', 100, 0, 10)], [model])).toBeUndefined()
  })
})
