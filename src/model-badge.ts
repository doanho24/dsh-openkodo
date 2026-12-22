/** The catalog badge shown beside OpenKodo models in the picker. */
import {
  DEFAULT_KODO_PLAN,
  KODO_PLAN_INFO,
  accountPlanCodeOf,
  accountPlanOf,
  accountsOf,
  isKodoPlanCode,
  isKodoPlan,
  type AccountSettings,
  type KodoModel,
  type KodoPlan,
  type KodoPlanCode,
} from './contracts.ts'
import { estimateModelMultiplier, formatQuotaMultiplier } from './quota-estimate.ts'
import { isCurrentlyFree, isPeakTime } from './pricing.ts'

export type CatalogBadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'free'

/** The tones the Host's own catalog understands; it predates "free". */
export type HostBadgeTone = Exclude<CatalogBadgeTone, 'free'>

/**
 * The badge as the Host's catalog declares it.
 *
 * `LlmModelInfo.badge` on DSH 0.2.2+ is `{ text, tone }` with a four-value tone
 * union, so the plugin's own `free` tone cannot travel through it: a published
 * badge is restated in the Host's vocabulary before it leaves the adapter.
 */
export interface HostCatalogBadge {
  text: CatalogBadge['text']
  tone: HostBadgeTone
}

export interface CatalogBadge {
  text: string | { readonly en: string; readonly [locale: string]: string }
  tone: CatalogBadgeTone
}

/**
 * The badge a zero-priced model carries.
 *
 * `free` is its own tone: the stylesheet draws it in the success colour, which
 * neither "warning" nor "neutral" would. The text is a locale table because the
 * Host publishes this badge on the catalog itself, where no translator exists.
 */
export const FREE_CATALOG_BADGE: CatalogBadge = {
  text: {
    en: 'Free', zh: '免费', ja: '無料', ko: '무료', de: 'Kostenlos', fr: 'Gratuit', es: 'Gratis',
  },
  tone: 'free',
}

/** The tier requests are sent with: the selected account's plan, else the profile default. */
export function resolveActiveKodoPlan(settings: AccountSettings): KodoPlan {
  const fallback = isKodoPlan(settings.kodoPlan) ? settings.kodoPlan : DEFAULT_KODO_PLAN
  return accountPlanOf(accountsOf(settings)[0], fallback)
}

/** The tier code requests are sent with, preserving newer gateway plan codes. */
export function resolveActiveKodoPlanCode(settings: AccountSettings): KodoPlanCode {
  const fallback = isKodoPlanCode(settings.kodoPlan) ? settings.kodoPlan : DEFAULT_KODO_PLAN
  return accountPlanCodeOf(accountsOf(settings)[0], fallback)
}


/**
 * The multiplier badge beside a model in the picker.
 *
 * It reads how much of the monthly pool one standard request consumes, relative
 * to the request that pool is sized for: `1.00×` is the baseline `0.83×` is
 * cheaper and `34×` far dearer. The absolute request count moved to the console,
 * where the tier's caps and the workload profile are visible; the picker shows
 * the ratio, which does not change with the tier. A model the gateway serves at
 * no charge says "free" instead: a ratio of `0.00×` states the same fact less
 * plainly.
 * @param input - the model whose published tariff is priced and the tier whose pool anchors the ratio.
 * @returns the badge, or undefined when the model publishes no usable tariff.
 */
export function resolveModelCatalogBadge(input: {
  model: Pick<KodoModel, 'id' | 'price'>
  plan: KodoPlan
  /** Clock deciding the active peak window and limited-time free status. */
  nowMs?: number
}): CatalogBadge | undefined {
  const nowMs = input.nowMs ?? Date.now()
  // Checked before the multiplier: a free model's request cost is zero, which
  // the estimator reports as "no estimate" rather than as zero of a pool.
  if (isCurrentlyFree(input.model.price, nowMs)) return FREE_CATALOG_BADGE
  const pool = KODO_PLAN_INFO[input.plan]?.monthlyUsd ?? KODO_PLAN_INFO[DEFAULT_KODO_PLAN].monthlyUsd
  const multiplier = estimateModelMultiplier(input.model.price, pool, nowMs)
  if (multiplier === undefined) return undefined
  const text = formatQuotaMultiplier(multiplier)
  if (text === '') return undefined
  // Ten times the baseline is warning-grade: a handful of requests would drain a
  // 5-hour window, and the reader should see that before picking the model. A
  // tariff inside its peak window is warning-grade for the same reason: the
  // visible multiplier is already the peak one.
  const peakActive = input.model.price?.peakFactor !== undefined && isPeakTime(nowMs)
  return { text, tone: multiplier >= 10 || peakActive ? 'warning' : 'neutral' }
}
