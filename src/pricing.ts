/** OpenKodo public-catalog tariffs, normalized to US dollars per million tokens. */
import type { KodoModelListPrice, KodoModelPrice, KodoModelPriceTier } from './contracts.ts'

export { validReleaseDate } from './contracts.ts'

const MICROS_PER_DOLLAR = 1_000_000
/** Published DeepSeek peak windows on OpenKodo: weekdays 01:00–04:00 and 06:00–10:00 UTC. */
const PEAK_WINDOWS_UTC_MINUTES: readonly (readonly [number, number])[] = [[60, 240], [360, 600]]

/**
 * Weekday days off announced by China's State Council for 2026–2027, as
 * Beijing calendar dates. Weekends are already off-peak, including make-up
 * working weekends such as 2026-01-04 and 2027-10-09.
 *
 * 2026: New Year Jan 1–3; Spring Festival Feb 15–23; Qingming Apr 4–6;
 * Labour Day May 1–5; Dragon Boat Jun 19–21; Mid-Autumn Sep 25–27; National
 * Day Oct 1–7. 2027: New Year Jan 1–3; Spring Festival Feb 5–13; Qingming
 * Apr 3–5; Labour Day May 1–5; Dragon Boat Jun 9; Mid-Autumn Sep 15;
 * National Day Oct 1–7.
 * ponytail: dates are annual government notices, not a lunar-calendar
 * library; add 2028 from the next State Council notice before January 2028.
 */
const CHINESE_PUBLIC_HOLIDAYS: ReadonlySet<string> = new Set([
  '2026-01-01', '2026-01-02',
  '2026-02-16', '2026-02-17', '2026-02-18', '2026-02-19', '2026-02-20', '2026-02-23',
  '2026-04-06',
  '2026-05-01', '2026-05-04', '2026-05-05',
  '2026-06-19',
  '2026-09-25',
  '2026-10-01', '2026-10-02', '2026-10-05', '2026-10-06', '2026-10-07',
  '2027-01-01',
  '2027-02-05', '2027-02-08', '2027-02-09', '2027-02-10', '2027-02-11', '2027-02-12',
  '2027-04-05',
  '2027-05-03', '2027-05-04', '2027-05-05',
  '2027-06-09',
  '2027-09-15',
  '2027-10-01', '2027-10-04', '2027-10-05', '2027-10-06', '2027-10-07',
])

function micros(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined
}

/**
 * A published list rate, where zero is a real price.
 *
 * OpenKodo serves a model at no charge and publishes both list rates as 0
 * (`subq-savant-1.4`), so a list rate has to accept 0 or the model reads as
 * "price unpublished". Off-peak fields keep the stricter rule above, because
 * most models leave them at 0 to mean "this model has no off-peak window".
 */
function listMicros(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined
}

function usd(value: number | undefined): number {
  return value === undefined ? 0 : value / MICROS_PER_DOLLAR
}

/**
 * The standard rate of one field: the off-peak price when the catalog publishes
 * one (DeepSeek's off-peak window is what the pricing page quotes), else the
 * list price. A list price of 0 stays 0: that model is free, not unpriced.
 */
function standardRate(row: Record<string, unknown>, offpeakField: string, field: string): number | undefined {
  return micros(row[offpeakField]) ?? listMicros(row[field])
}

/**
 * Whether a tariff charges nothing at all.
 *
 * A free model still draws on the plan's request budget, so the console and the
 * picker say "free" instead of a multiplier of `0.00×`.
 * @param price - the normalized tariff, when the model published one.
 * @returns whether both input and output are published as zero.
 */
export function isFreeTariff(price: KodoModelPrice | undefined): boolean {
  return price !== undefined && price.input === 0 && price.output === 0
}

/** Milliseconds of a valid `free_until` instant, when published. */
export function freeUntilMs(price: KodoModelPrice | undefined): number | undefined {
  if (price?.freeUntil === undefined) return undefined
  const ms = Date.parse(price.freeUntil)
  return Number.isFinite(ms) ? ms : undefined
}

/**
 * Whether the gateway currently charges nothing for this model: either every
 * rate is zero, or its published free-until window has not elapsed yet.
 * @param price - the normalized tariff, when the model published one.
 * @param nowMs - clock used to decide whether a `free_until` window is active.
 * @returns whether the model is free right now.
 */
export function isCurrentlyFree(price: KodoModelPrice | undefined, nowMs = Date.now()): boolean {
  if (isFreeTariff(price)) return true
  const until = freeUntilMs(price)
  return until !== undefined && Number.isFinite(nowMs) && until > nowMs
}

/**
 * Whether `nowMs` falls inside OpenKodo's published DeepSeek peak windows:
 * Monday–Friday 01:00–04:00 and 06:00–10:00 UTC. Weekends and Chinese public
 * holidays are off-peak all day.
 */
export function isPeakTime(nowMs: number = Date.now()): boolean {
  if (!Number.isFinite(nowMs)) return false
  const at = new Date(nowMs)
  if (!Number.isFinite(at.getTime())) return false
  const day = at.getUTCDay()
  if (day === 0 || day === 6) return false
  // Peak windows run 09:00–12:00 and 14:00–18:00 Beijing time, so the UTC and
  // Beijing dates coincide whenever a holiday could suppress peak pricing.
  if (CHINESE_PUBLIC_HOLIDAYS.has(at.toISOString().slice(0, 10))) return false
  const minute = at.getUTCHours() * 60 + at.getUTCMinutes()
  return PEAK_WINDOWS_UTC_MINUTES.some(([start, end]) => minute >= start && minute < end)
}

/** A tariff's rates, without the metadata fields that describe promotions or tiers. */
export interface KodoTokenRates {
  input: number
  output: number
  cacheRead: number
  cacheWrite: number
}

function roundRate(value: number): number {
  return Math.round(value * 1_000_000_000) / 1_000_000_000
}

/**
 * The rates one request pays right now, before selecting a context tier.
 *
 * A tariff with a peak factor publishes its off-peak rates as the standard
 * ones; inside a peak window every rate is multiplied by that factor. Without
 * a peak factor the published rates are the only rates.
 * @param price - the model's published tariff.
 * @param nowMs - clock deciding whether peak rates apply.
 * @returns the effective per-million-token rates for this instant.
 */
export function effectiveRates(price: KodoModelPrice, nowMs = Date.now()): KodoTokenRates {
  const factor = price.peakFactor !== undefined && isPeakTime(nowMs) ? price.peakFactor : 1
  return {
    input: roundRate(price.input * factor),
    output: roundRate(price.output * factor),
    cacheRead: roundRate(price.cacheRead * factor),
    cacheWrite: roundRate(price.cacheWrite * factor),
  }
}

/** The peak-window rates a model publishes, when it has a peak factor. */
export function peakRates(price: KodoModelPrice | undefined): KodoTokenRates | undefined {
  if (price?.peakFactor === undefined) return undefined
  const factor = price.peakFactor
  return {
    input: roundRate(price.input * factor),
    output: roundRate(price.output * factor),
    cacheRead: roundRate(price.cacheRead * factor),
    cacheWrite: roundRate(price.cacheWrite * factor),
  }
}

/**
 * Whether the tariff advertises a promotional discount, either by publishing
 * the percentage or by listing higher rates than the ones currently charged.
 */
export function isDiscounted(price: KodoModelPrice | undefined): boolean {
  if (price === undefined) return false
  if (price.discountPercent !== undefined && price.discountPercent > 0) return true
  return discountPercentOf(price) !== undefined
}

/**
 * The promotional discount to show for a tariff: the published percentage, or
 * the saving implied by the list rates when only those are supplied.
 * @returns the percentage in (0, 100], or undefined when there is no discount.
 */
export function discountPercentOf(price: KodoModelPrice | undefined): number | undefined {
  if (price === undefined) return undefined
  if (price.discountPercent !== undefined && price.discountPercent > 0 && price.discountPercent <= 100) return price.discountPercent
  const list = price.list
  if (list === undefined) return undefined
  const base = list.input > 0 && list.input > price.input ? list.input : list.output > 0 && list.output > price.output ? list.output : undefined
  if (base === undefined) return undefined
  const current = base === list.input ? price.input : price.output
  const percent = Math.round((1 - current / base) * 100)
  return percent > 0 && percent <= 100 ? percent : undefined
}

/**
 * Read one public-catalog row's text tariff.
 *
 * A tariff is display-and-estimate only: a malformed row drops the price, never
 * the model. Cache reads fall back to zero, which the estimator reads as "no
 * published cache discount" and prices at the input rate.
 * @param row - one `models[]` entry of `GET /api/public/models`.
 * @returns the normalized tariff, or undefined when input or output is unusable.
 */
export function readModelCost(row: Record<string, unknown>): KodoModelPrice | undefined {
  const input = standardRate(row, 'offpeak_input_price_micros_per_mtok', 'input_price_micros_per_mtok')
  const output = standardRate(row, 'offpeak_output_price_micros_per_mtok', 'output_price_micros_per_mtok')
  if (input === undefined || output === undefined) return undefined
  const cacheRead = standardRate(row, 'offpeak_cached_input_price_micros_per_mtok', 'cached_input_price_micros_per_mtok')
  const cacheWrite = standardRate(row, 'offpeak_cache_write_price_micros_per_mtok', 'cache_write_price_micros_per_mtok')
  const price: KodoModelPrice = {
    input: usd(input),
    output: usd(output),
    cacheRead: usd(cacheRead),
    cacheWrite: usd(cacheWrite),
  }
  // DeepSeek publishes a peak window next to the standard rate; the ratio is
  // what the UI shows as "peak ×N". A free model has no ratio to state.
  const peakInput = micros(row.input_price_micros_per_mtok)
  if (peakInput !== undefined && input > 0 && peakInput > input) price.peakFactor = Math.round((peakInput / input) * 100) / 100
  // A promotion publishes the list rates next to the discounted ones. The
  // standard list rate prefers a list off-peak price when the catalog has one.
  const listInput = micros(row.list_offpeak_input_price_micros_per_mtok) ?? listMicros(row.list_input_price_micros_per_mtok)
  const listOutput = micros(row.list_offpeak_output_price_micros_per_mtok) ?? listMicros(row.list_output_price_micros_per_mtok)
  if (listInput !== undefined && listOutput !== undefined) {
    const list: KodoModelListPrice = { input: usd(listInput), output: usd(listOutput) }
    const listCacheRead = micros(row.list_offpeak_cached_input_price_micros_per_mtok) ?? listMicros(row.list_cached_input_price_micros_per_mtok)
    if (listCacheRead !== undefined && listCacheRead > 0) list.cacheRead = usd(listCacheRead)
    if (list.input !== price.input || list.output !== price.output || (list.cacheRead !== undefined && list.cacheRead !== price.cacheRead)) {
      price.list = list
    }
  }
  const discount = row.discount_percent
  if (typeof discount === 'number' && Number.isFinite(discount) && discount > 0 && discount <= 100) {
    price.discountPercent = discount
  }
  const freeUntil = row.free_until
  if (typeof freeUntil === 'string' && freeUntil.length <= 64 && Number.isFinite(Date.parse(freeUntil))) {
    price.freeUntil = freeUntil
  }
  // Some vendors bill long prompts at a higher rate above a token threshold.
  const threshold = row.high_rate_threshold_tokens
  const highInput = micros(row.high_input_price_micros_per_mtok)
  const highOutput = micros(row.high_output_price_micros_per_mtok)
  if (typeof threshold === 'number' && Number.isSafeInteger(threshold) && threshold > 0
    && highInput !== undefined && highOutput !== undefined) {
    const tier: KodoModelPriceTier = {
      inputTokensAbove: threshold,
      input: usd(highInput),
      output: usd(highOutput),
      cacheRead: usd(micros(row.high_cached_input_price_micros_per_mtok)),
      cacheWrite: usd(micros(row.high_cache_write_price_micros_per_mtok)),
    }
    price.tiers = [tier]
  }
  return price
}
