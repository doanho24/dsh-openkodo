import { describe, expect, it } from 'vitest'
import { FREE_CATALOG_BADGE, resolveActiveKodoPlan, resolveModelCatalogBadge } from '../src/model-badge.ts'
import type { KodoModel, KodoModelPrice } from '../src/contracts.ts'
import { STANDARD_REQUESTS_PER_POOL, STANDARD_REQUEST_TOKENS, formatQuotaMultiplier } from '../src/quota-estimate.ts'

/** DeepSeek V4.1 Flash at its off-peak standard rate, as `readModelCost` reads it. */
const flashPrice: KodoModelPrice = { input: 0.3, output: 1.2, cacheRead: 0.06, cacheWrite: 0, peakFactor: 2.2 }
const priced: KodoModel = { id: 'deepseek-v4.1-flash', name: 'DeepSeek V4.1 Flash', price: flashPrice }
const unpriced: KodoModel = { id: 'bare', name: 'Bare' }
/** Monday 00:00 UTC, outside OpenKodo's DeepSeek peak windows. */
const offPeak = Date.UTC(2026, 11, 21, 0, 0)
/** Monday 02:00 UTC, inside the 01:00–04:00 UTC peak window. */
const peak = Date.UTC(2026, 11, 21, 2, 0)

/** One standard request at the flash tariff, in US dollars. */
const flashRequestUsd = (
  STANDARD_REQUEST_TOKENS.input * flashPrice.input
  + STANDARD_REQUEST_TOKENS.cacheRead * flashPrice.cacheRead
  + STANDARD_REQUEST_TOKENS.output * flashPrice.output
) / 1_000_000

/** The multiplier the badge should show for one tier's pool. */
const flashMultiplier = (monthlyUsd: number): number => flashRequestUsd * STANDARD_REQUESTS_PER_POOL / monthlyUsd

describe('resolveModelCatalogBadge', () => {
  it('states what one standard request costs against the monthly pool', () => {
    // Go's pool is $100; Pro's $250 and Max's $1,250 make the same request cheaper.
    expect(resolveModelCatalogBadge({ model: priced, plan: 'go', nowMs: offPeak }))
      .toEqual({ text: formatQuotaMultiplier(flashMultiplier(100)), tone: 'neutral' })
    expect(resolveModelCatalogBadge({ model: priced, plan: 'pro', nowMs: offPeak }))
      .toEqual({ text: formatQuotaMultiplier(flashMultiplier(250)), tone: 'neutral' })
    expect(resolveModelCatalogBadge({ model: priced, plan: 'max', nowMs: offPeak }))
      .toEqual({ text: formatQuotaMultiplier(flashMultiplier(1250)), tone: 'neutral' })
  })

  it('reads the ratio, not an absolute count', () => {
    const badge = resolveModelCatalogBadge({ model: priced, plan: 'go', nowMs: offPeak })
    expect(badge?.text).toMatch(/×$/)
    expect(badge?.text).not.toContain('/5h')
    // A dearer model consumes more of the same pool.
    const dear: KodoModel = { id: 'dear', price: { input: 5, output: 20, cacheRead: 1, cacheWrite: 0 } }
    const cheaper = Number.parseFloat(badge!.text)
    const dearer = Number.parseFloat(resolveModelCatalogBadge({ model: dear, plan: 'go', nowMs: offPeak })!.text)
    expect(dearer).toBeGreaterThan(cheaper)
  })

  it('warns once a request costs ten baselines or more', () => {
    const dear: KodoModel = { id: 'dear', price: { input: 5, output: 20, cacheRead: 1, cacheWrite: 0 } }
    expect(resolveModelCatalogBadge({ model: dear, plan: 'go', nowMs: offPeak })?.tone).toBe('warning')
    expect(resolveModelCatalogBadge({ model: priced, plan: 'go', nowMs: offPeak })?.tone).toBe('neutral')
  })

  it('shows the peak-rate multiplier in warning tone inside a published peak window', () => {
    // The standard price is the off-peak one; peak hours cost 2.2× as much.
    expect(resolveModelCatalogBadge({ model: priced, plan: 'go', nowMs: peak }))
      .toEqual({ text: formatQuotaMultiplier(flashMultiplier(100) * 2.2), tone: 'warning' })
    // Sunday 02:00 UTC is inside the clock hours but on a weekend: off-peak.
    expect(resolveModelCatalogBadge({ model: priced, plan: 'go', nowMs: Date.UTC(2026, 11, 20, 2, 0) }))
      .toEqual({ text: formatQuotaMultiplier(flashMultiplier(100)), tone: 'neutral' })
  })

  it('carries no badge for a model that publishes no usable tariff', () => {
    expect(resolveModelCatalogBadge({ model: unpriced, plan: 'go', nowMs: offPeak })).toBeUndefined()
  })

  it('names a zero-priced model free instead of drawing a 0.00× ratio', () => {
    // subq-savant-1.4 is served at no charge; a multiplier of zero states that
    // less plainly than the word, and the picker can colour the word.
    const free: KodoModel = { id: 'subq-savant-1.4', price: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } }
    const badge = resolveModelCatalogBadge({ model: free, plan: 'go', nowMs: offPeak })
    expect(badge?.tone).toBe('free')
    expect(badge?.text).toMatchObject({ en: 'Free', zh: '免费' })
    // The word does not change with the tier, unlike a multiplier.
    expect(resolveModelCatalogBadge({ model: free, plan: 'max', nowMs: offPeak })).toBe(badge)
  })

  it('names a model free while its published free-until window is still open, then returns to its paid tariff', () => {
    const limited: KodoModel = {
      id: 'subq-savant-1.4',
      price: { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0, freeUntil: '2027-12-31T00:00:00Z' },
    }
    expect(resolveModelCatalogBadge({ model: limited, plan: 'go', nowMs: offPeak })).toBe(FREE_CATALOG_BADGE)
    expect(resolveModelCatalogBadge({ model: limited, plan: 'go', nowMs: Date.parse('2028-01-01T00:00:00Z') }))
      .toEqual({ text: expect.stringMatching(/×$/), tone: 'neutral' })
  })
})

describe('formatQuotaMultiplier', () => {
  it('keeps two decimals, then one, then whole numbers', () => {
    expect(formatQuotaMultiplier(0)).toBe('')
    expect(formatQuotaMultiplier(-1)).toBe('')
    expect(formatQuotaMultiplier(Number.NaN)).toBe('')
    expect(formatQuotaMultiplier(0.004)).toBe('<0.01×')
    expect(formatQuotaMultiplier(0.83)).toBe('0.83×')
    expect(formatQuotaMultiplier(1)).toBe('1.00×')
    // Below 10× keeps two decimals; at or above it the extra digit is noise.
    expect(formatQuotaMultiplier(4.79)).toBe('4.79×')
    expect(formatQuotaMultiplier(21.5)).toBe('21.5×')
    expect(formatQuotaMultiplier(53.8)).toBe('53.8×')
    expect(formatQuotaMultiplier(412)).toBe('412×')
  })
})

describe('resolveActiveKodoPlan', () => {
  it('reads the current account tier, then the profile default, then the base plan', () => {
    const pro = { id: 'a', name: 'Pro', apiKeyEnv: 'K_A', plan: 'pro' as const }
    const max = { id: 'b', name: 'Max', apiKeyEnv: 'K_B', plan: 'max' as const }
    expect(resolveActiveKodoPlan({ apiKeyEnv: 'K_B', accounts: [pro, max] })).toBe('max')
    expect(resolveActiveKodoPlan({ apiKeyEnv: 'K_A', accounts: [pro, max] })).toBe('pro')
    expect(resolveActiveKodoPlan({ apiKeyEnv: 'K_A', kodoPlan: 'pro', accounts: [{ id: 'a', name: 'A', apiKeyEnv: 'K_A' }] })).toBe('pro')
    expect(resolveActiveKodoPlan({ apiKeyEnv: 'K_A', kodoPlan: 'pro', accounts: [{ id: 'a', name: 'A', apiKeyEnv: 'K_A', plan: 'lite' as never }] }))
      .toBe('lite')
    // A tier with no published caps falls back to the profile default rather
    // than pricing against an undefined pool.
    expect(resolveActiveKodoPlan({ apiKeyEnv: 'K_A', kodoPlan: 'pro', accounts: [{ id: 'a', name: 'A', apiKeyEnv: 'K_A', plan: 'enterprise' as never }] }))
      .toBe('pro')
    expect(resolveActiveKodoPlan({ kodoPlan: 'gold' as never })).toBe('go')
    expect(resolveActiveKodoPlan({})).toBe('go')
    // An explicitly emptied roster has no account to read a tier from.
    expect(resolveActiveKodoPlan({ accounts: [], kodoPlan: 'max' })).toBe('max')
  })
})
