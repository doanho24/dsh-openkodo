import { describe, expect, it } from 'vitest'
import { discountPercentOf, isCurrentlyFree, isDiscounted, isPeakTime, peakRates, readModelCost } from '../src/pricing.ts'
import { publicRow } from './support/data.ts'

describe('public catalog text tariffs', () => {
  it('reads a plain list price and treats missing cache rates as no discount', () => {
    expect(readModelCost(publicRow({
      input_price_micros_per_mtok: 1_000_000, output_price_micros_per_mtok: 4_000_000,
      cached_input_price_micros_per_mtok: undefined, cache_write_price_micros_per_mtok: undefined,
    }))).toEqual({ input: 1, output: 4, cacheRead: 0, cacheWrite: 0 })
  })

  it('prefers the published off-peak rate as the standard one and reports the peak factor', () => {
    // DeepSeek publishes an off-peak standard price next to its peak-window price.
    const price = readModelCost(publicRow({
      input_price_micros_per_mtok: 660_000, output_price_micros_per_mtok: 1_980_000,
      cached_input_price_micros_per_mtok: 220_000, cache_write_price_micros_per_mtok: 0,
      offpeak_input_price_micros_per_mtok: 300_000, offpeak_output_price_micros_per_mtok: 1_200_000,
      offpeak_cached_input_price_micros_per_mtok: 60_000, offpeak_cache_write_price_micros_per_mtok: 0,
    }))!
    expect(price).toMatchObject({ input: 0.3, output: 1.2, cacheRead: 0.06, cacheWrite: 0 })
    expect(price.peakFactor).toBe(2.2)
  })

  it('never reports a peak factor at or below the standard rate', () => {
    expect(readModelCost(publicRow({
      input_price_micros_per_mtok: 300_000, output_price_micros_per_mtok: 1_200_000,
      offpeak_input_price_micros_per_mtok: 300_000, offpeak_output_price_micros_per_mtok: 1_200_000,
    }))).not.toHaveProperty('peakFactor')
    expect(readModelCost(publicRow({
      input_price_micros_per_mtok: 200_000, output_price_micros_per_mtok: 1_200_000,
      offpeak_input_price_micros_per_mtok: 300_000, offpeak_output_price_micros_per_mtok: 1_200_000,
    }))).not.toHaveProperty('peakFactor')
  })

  it('reads the long-prompt rate tier only when the threshold and both rates are published', () => {
    const tiered = readModelCost(publicRow({
      input_price_micros_per_mtok: 1_320_000, output_price_micros_per_mtok: 3_960_000,
      cached_input_price_micros_per_mtok: 44_000, cache_write_price_micros_per_mtok: 0,
      high_input_price_micros_per_mtok: 2_640_000, high_output_price_micros_per_mtok: 7_920_000,
      high_cached_input_price_micros_per_mtok: 88_000, high_cache_write_price_micros_per_mtok: 0,
      high_rate_threshold_tokens: 200_000,
    }))!
    expect(tiered.tiers).toEqual([{ inputTokensAbove: 200_000, input: 2.64, output: 7.92, cacheRead: 0.088, cacheWrite: 0 }])
    for (const broken of [
      { high_rate_threshold_tokens: 0 },
      { high_rate_threshold_tokens: 1.5 },
      { high_rate_threshold_tokens: undefined },
      { high_input_price_micros_per_mtok: undefined },
      { high_output_price_micros_per_mtok: undefined },
    ]) {
      expect(readModelCost(publicRow({
        input_price_micros_per_mtok: 1_320_000, output_price_micros_per_mtok: 3_960_000,
        high_input_price_micros_per_mtok: 2_640_000, high_output_price_micros_per_mtok: 7_920_000,
        high_rate_threshold_tokens: 200_000, ...broken,
      }))).not.toHaveProperty('tiers')
    }
  })

  it.each([
    'free', 0, [], {},
    { input_price_micros_per_mtok: 1_000_000 },
    { output_price_micros_per_mtok: 4_000_000 },
    { input_price_micros_per_mtok: '1000000', output_price_micros_per_mtok: 4_000_000 },
    { input_price_micros_per_mtok: 1_000_000, output_price_micros_per_mtok: null },
  ])('drops an unusable tariff instead of pricing the model: %j', row => {
    expect(readModelCost(row as Record<string, unknown>)).toBeUndefined()
  })

  it.each([Number.NaN, Number.POSITIVE_INFINITY, -1, '0', null])('rejects an illegal base rate: %s', invalid => {
    for (const row of [
      { input_price_micros_per_mtok: invalid, output_price_micros_per_mtok: 4_000_000 },
      { input_price_micros_per_mtok: 1_000_000, output_price_micros_per_mtok: invalid },
    ]) {
      expect(readModelCost(row as Record<string, unknown>)).toBeUndefined()
    }
  })

  it.each([Number.NaN, Number.POSITIVE_INFINITY, -1, '0', null])('keeps the base price when an optional rate is illegal: %s', invalid => {
    const base = { input_price_micros_per_mtok: 1_000_000, output_price_micros_per_mtok: 4_000_000 }
    expect(readModelCost({ ...base, cached_input_price_micros_per_mtok: invalid })).toMatchObject({ input: 1, output: 4, cacheRead: 0 })
    expect(readModelCost({ ...base, cache_write_price_micros_per_mtok: invalid })).toMatchObject({ input: 1, output: 4, cacheWrite: 0 })
    // An unusable off-peak rate falls back to the list price, and reports no peak factor.
    expect(readModelCost({ ...base, offpeak_input_price_micros_per_mtok: invalid })).toEqual({ input: 1, output: 4, cacheRead: 0, cacheWrite: 0 })
    // An unusable long-prompt rate drops the tier and keeps the base price.
    expect(readModelCost({ ...base, high_input_price_micros_per_mtok: invalid,
      high_output_price_micros_per_mtok: 1, high_rate_threshold_tokens: 10 })).not.toHaveProperty('tiers')
  })

  it('keeps a published zero cache rate and reads a zero base rate as a free model', () => {
    expect(readModelCost(publicRow({
      input_price_micros_per_mtok: 1_000_000, output_price_micros_per_mtok: 4_000_000,
      cached_input_price_micros_per_mtok: 0, cache_write_price_micros_per_mtok: 0,
    }))).toEqual({ input: 1, output: 4, cacheRead: 0, cacheWrite: 0 })
    // OpenKodo serves subq-savant-1.4 at no charge and publishes both list rates
    // as 0. Reading that as "price unpublished" hid the one free model in the
    // catalog behind a "the gateway published no price" note.
    expect(readModelCost(publicRow({
      input_price_micros_per_mtok: 0, output_price_micros_per_mtok: 0,
      cached_input_price_micros_per_mtok: 0, cache_write_price_micros_per_mtok: 0,
    }))).toEqual({ input: 0, output: 0, cacheRead: 0, cacheWrite: 0 })
  })

  it('still prefers a published off-peak rate over a zero list rate', () => {
    // Every other model leaves its off-peak fields at 0 to mean "no off-peak
    // window"; treating that 0 as a rate would price the whole catalog free.
    expect(readModelCost(publicRow({
      input_price_micros_per_mtok: 1_320_000, output_price_micros_per_mtok: 3_960_000,
      cached_input_price_micros_per_mtok: 0, cache_write_price_micros_per_mtok: 0,
      offpeak_input_price_micros_per_mtok: 0, offpeak_output_price_micros_per_mtok: 0,
    }))).toEqual({ input: 1.32, output: 3.96, cacheRead: 0, cacheWrite: 0 })
  })
})

describe('peak windows and promotional states', () => {
  it('marks weekdays 01:00–04:00 and 06:00–10:00 UTC as peak, leaving edges and weekends off-peak', () => {
    // 2026-12-21 is a Monday; 2026-12-19/20 are Saturday/Sunday.
    for (const [hour, minute, expected] of [
      [0, 59, false], [1, 0, true], [3, 59, true], [4, 0, false],
      [5, 59, false], [6, 0, true], [9, 59, true], [10, 0, false], [12, 0, false],
    ] as const) {
      expect([hour, minute, isPeakTime(Date.UTC(2026, 11, 21, hour, minute))]).toEqual([hour, minute, expected])
    }
    expect(isPeakTime(Date.UTC(2026, 11, 19, 2, 0))).toBe(false)
    expect(isPeakTime(Date.UTC(2026, 11, 20, 7, 0))).toBe(false)
    expect(isPeakTime(Number.NaN)).toBe(false)
  })

  it('treats Chinese public holidays as off-peak all day, including weekdays inside a holiday span', () => {
    const holidayPeakHours = [
      Date.UTC(2026, 9, 1, 2, 0), // National Day, Thursday
      Date.UTC(2027, 1, 8, 7, 0), // Spring Festival, Monday
      Date.UTC(2027, 4, 4, 2, 0), // Labour Day, Tuesday
    ]
    for (const at of holidayPeakHours) expect(isPeakTime(at)).toBe(false)
    expect(isPeakTime(Date.UTC(2027, 1, 15, 2, 0))).toBe(true) // Monday after Spring Festival
    expect(isPeakTime(Date.UTC(2027, 9, 8, 2, 0))).toBe(true) // Friday after National Day
    expect(isPeakTime(Date.UTC(2027, 9, 9, 2, 0))).toBe(false) // make-up Saturday stays off-peak
    expect(isPeakTime(Number.MAX_VALUE)).toBe(false)
  })

  it('exposes the peak rates beside the off-peak standard rates', () => {
    const price = readModelCost(publicRow({
      input_price_micros_per_mtok: 300_000, output_price_micros_per_mtok: 1_200_000,
      cached_input_price_micros_per_mtok: 6_000, cache_write_price_micros_per_mtok: 0,
      offpeak_input_price_micros_per_mtok: 150_000, offpeak_output_price_micros_per_mtok: 600_000,
      offpeak_cached_input_price_micros_per_mtok: 3_000, offpeak_cache_write_price_micros_per_mtok: 0,
    }))!
    expect(price).toMatchObject({ input: 0.15, output: 0.6, cacheRead: 0.003, cacheWrite: 0, peakFactor: 2 })
    expect(peakRates(price)).toEqual({ input: 0.3, output: 1.2, cacheRead: 0.006, cacheWrite: 0 })
    expect(peakRates(readModelCost(publicRow({}))) ).toBeUndefined()
  })

  it('reads list rates and a promotional discount percent from the public row', () => {
    const price = readModelCost(publicRow({
      input_price_micros_per_mtok: 56_000, output_price_micros_per_mtok: 280_000,
      cached_input_price_micros_per_mtok: 1_600, cache_write_price_micros_per_mtok: 0,
      list_input_price_micros_per_mtok: 70_000, list_output_price_micros_per_mtok: 350_000,
      list_cached_input_price_micros_per_mtok: 2_000, discount_percent: 20,
    }))!
    expect(price).toMatchObject({
      input: 0.056, output: 0.28, cacheRead: 0.0016, cacheWrite: 0, discountPercent: 20,
      list: { input: 0.07, output: 0.35, cacheRead: 0.002 },
    })
    expect(isDiscounted(price)).toBe(true)
    expect(discountPercentOf(price)).toBe(20)
    expect(isCurrentlyFree(price)).toBe(false)
    // Absent promo fields leave a plain tariff untouched.
    expect(readModelCost(publicRow({}))).toEqual({ input: 1, output: 4, cacheRead: 0.1, cacheWrite: 1.25 })
  })

  it('ignores a discount percentage outside (0, 100] and falls back to the saving implied by list rates', () => {
    for (const invalid of [0, -5, 120, '20', null]) {
      const price = readModelCost(publicRow({ discount_percent: invalid }))!
      expect(price).not.toHaveProperty('discountPercent')
    }
    const implied = { input_price_micros_per_mtok: 56_000, output_price_micros_per_mtok: 280_000, cached_input_price_micros_per_mtok: 1_600,
      list_input_price_micros_per_mtok: 70_000, list_output_price_micros_per_mtok: 350_000 }
    const price = readModelCost(publicRow(implied))!
    expect(price.discountPercent).toBeUndefined()
    expect(discountPercentOf(price)).toBe(20)
    expect(isDiscounted(price)).toBe(true)
  })

  it('treats a model as currently free until its published free-until instant elapses', () => {
    const price = readModelCost(publicRow({
      input_price_micros_per_mtok: 100_000, output_price_micros_per_mtok: 500_000,
      free_until: '2027-12-31T00:00:00Z',
    }))!
    expect(price.freeUntil).toBe('2027-12-31T00:00:00Z')
    const until = Date.parse('2027-12-31T00:00:00Z')
    expect(isCurrentlyFree(price, Date.UTC(2026, 11, 21))).toBe(true)
    expect(isCurrentlyFree(price, until - 1)).toBe(true)
    // At the cutoff and afterwards the regular tariff applies again.
    expect(isCurrentlyFree(price, until)).toBe(false)
    expect(isCurrentlyFree(price, until + 60_000)).toBe(false)
    // A malformed instant is ignored rather than making the model free.
    const broken = readModelCost(publicRow({ free_until: 'next year' }))!
    expect(broken).not.toHaveProperty('freeUntil')
    expect(isCurrentlyFree(broken, Date.UTC(2026, 11, 21))).toBe(false)
  })
})
