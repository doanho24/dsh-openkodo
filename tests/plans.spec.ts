/**
 * Subscription tiers.
 *
 * The gateway sells plans this plugin does not hardcode, and a closed list made
 * that a breaking change: when `lite` appeared, `assertAccounts` threw on a
 * stored `plan: 'lite'` and every account became unusable. Validation therefore
 * accepts any well-formed tier code, while the published caps stay a table of
 * the tiers this plugin knows.
 */
import { describe, expect, it } from 'vitest'
import {
  KODO_PLANS,
  KODO_PLAN_INFO,
  KODO_PLAN_CODE_PATTERN,
  accountPlanOf,
  assertAccounts,
  isWalletAccount,
  isKodoPlan,
  isKodoPlanCode,
  kodoPlanOfferLabel,
  kodoPlanOffers,
  parseAccountCommand,
  parseKodoAllowances,
} from '../src/contracts.ts'

describe('published tier table', () => {
  it('matches GET /api/public/plans', () => {
    // Diffed against the live endpoint by `scripts/check-plans.mjs`; these are
    // the values that endpoint reported, so a drift here fails this test.
    expect(KODO_PLAN_INFO).toEqual({
      lite: { priceUsd: 4.99, monthlyUsd: 60, fiveHourUsd: 9, weeklyUsd: 18 },
      go: { priceUsd: 9.9, monthlyUsd: 120, fiveHourUsd: 18, weeklyUsd: 36 },
      pro: { priceUsd: 19.9, monthlyUsd: 250, fiveHourUsd: 37.5, weeklyUsd: 75 },
      max: { priceUsd: 99, monthlyUsd: 1250, fiveHourUsd: 400, weeklyUsd: 625 },
    })
  })

  it('covers every tier it names', () => {
    expect(Object.keys(KODO_PLAN_INFO).sort()).toEqual([...KODO_PLANS].sort())
  })

  it('keeps every cap inside the pool it comes from', () => {
    // A window can never grant more than the period it belongs to.
    for (const plan of KODO_PLANS) {
      const info = KODO_PLAN_INFO[plan]
      expect(info.fiveHourUsd).toBeLessThanOrEqual(info.weeklyUsd)
      expect(info.weeklyUsd).toBeLessThanOrEqual(info.monthlyUsd)
      expect(info.priceUsd).toBeLessThan(info.monthlyUsd)
    }
  })
})

describe('tier codes', () => {
  it('recognises the published tiers', () => {
    for (const plan of KODO_PLANS) expect(isKodoPlan(plan)).toBe(true)
    expect(isKodoPlan('lite')).toBe(true)
  })

  it('accepts a tier the plugin has never heard of', () => {
    // The regression: a closed list rejected `lite` and took the whole account
    // list down with it.
    expect(isKodoPlan('lite')).toBe(true)
    expect(isKodoPlan('enterprise')).toBe(false)
    expect(isKodoPlanCode('enterprise')).toBe(true)
  })

  it('still refuses anything that is not a tier code', () => {
    for (const bad of ['', ' ', 'Lite', 'a'.repeat(33), '../etc', 'a b', 'x/y', 42, null, undefined, {}]) {
      expect(isKodoPlanCode(bad)).toBe(false)
    }
  })

  it('accepts a plausible future tier and rejects an injection attempt', () => {
    expect(KODO_PLAN_CODE_PATTERN.test('team-2027')).toBe(true)
    expect(KODO_PLAN_CODE_PATTERN.test('"><script>')).toBe(false)
  })
})

describe('accounts carrying an unknown tier', () => {
  const account = (plan: string) => ({ id: 'a1', name: 'Account', apiKeyEnv: 'OPENKODO_API_KEY', plan })

  it('keeps the account list usable', () => {
    expect(() => { assertAccounts([account('enterprise')]) }).not.toThrow()
    expect(() => { assertAccounts([account('lite')]) }).not.toThrow()
  })

  it('still rejects a malformed tier', () => {
    expect(() => { assertAccounts([account('NOT A PLAN')]) }).toThrow()
  })

  it('falls back for estimates rather than pricing against nothing', () => {
    // An unknown tier has no published caps, so the estimate uses the default
    // rather than an undefined pool.
    expect(accountPlanOf(account('enterprise'), 'go')).toBe('go')
    expect(accountPlanOf(account('lite'), 'go')).toBe('lite')
    expect(KODO_PLAN_INFO[accountPlanOf(account('enterprise'), 'pro')].monthlyUsd).toBe(250)
  })

  it('accepts an unknown tier through the account commands', () => {
    const add = parseAccountCommand({ kind: 'add', id: 'a'.repeat(32), name: 'A', key: 'ok_live_x', plan: 'enterprise' })
    expect(add).toMatchObject({ kind: 'add', plan: 'enterprise' })
    const setPlan = parseAccountCommand({ kind: 'set-plan', ref: 'OPENKODO_API_KEY', plan: 'enterprise' })
    expect(setPlan).toMatchObject({ kind: 'set-plan', plan: 'enterprise' })
    expect(() => parseAccountCommand({ kind: 'set-plan', ref: 'OPENKODO_API_KEY', plan: 'Bad Plan' })).toThrow()
  })
})

describe('live plan offers', () => {
  const plans = [
    { code: 'pro', name: { en: 'Pro', vi: 'Pro' }, price_cents: 1990, is_active: true, coming_soon: false, sort_order: 30 },
    { code: 'retired', name: 'Retired', price_cents: 100, is_active: false, sort_order: 1 },
    { code: 'team', name: 'Team', price_cents: 4990, sort_order: 10 },
    { code: 'soon', name: 'Soon', price_cents: 0, coming_soon: true, sort_order: 5 },
    { code: 'lite', name: 'Lite', price_cents: 499, is_active: true, coming_soon: false, sort_order: 15 },
    { code: 'Bad Code', name: 'Bad', price_cents: 100, sort_order: 2 },
    { code: 'pro', name: 'Duplicate', price_cents: 1, sort_order: 0 },
  ]

  it('reads active tiers with their names and prices, in published order', () => {
    const parsed = parseKodoAllowances({ plans })
    expect(parsed.plans).toEqual([
      { code: 'team', name: 'Team', priceUsd: 49.9 },
      { code: 'lite', name: 'Lite', priceUsd: 4.99 },
      { code: 'pro', name: 'Pro', priceUsd: 19.9 },
    ])
    expect(kodoPlanOffers(parsed).map(kodoPlanOfferLabel)).toEqual(['Team ($49.9)', 'Lite ($4.99)', 'Pro ($19.9)'])
  })

  it('falls back to the public tiers without the retired Max when no live list exists', () => {
    expect(kodoPlanOffers(undefined).map(offer => offer.code)).toEqual(['lite', 'go', 'pro'])
    expect(kodoPlanOffers(parseKodoAllowances({ plans: [{ code: 'Bad Code' }] })).map(offer => offer.code))
      .toEqual(['lite', 'go', 'pro'])
  })
})

describe('wallet accounts', () => {
  const window = { status: 'ok' as const, percent: 0 }

  it('treats a positive balance without a plan pool as a wallet', () => {
    expect(isWalletAccount({ monthly: window, balance: 12.5 })).toBe(true)
  })

  it('keeps plan accounts, including one with extra wallet balance, in plan mode', () => {
    expect(isWalletAccount({ monthly: { ...window, limit: 120 }, balance: 12.5 })).toBe(false)
  })

  it('does not treat an empty or unknown balance as a funded wallet', () => {
    expect(isWalletAccount({ monthly: window })).toBe(false)
    expect(isWalletAccount({ monthly: window, balance: 0 })).toBe(false)
    expect(isWalletAccount(undefined)).toBe(false)
  })
})
