/** Shared model-catalog badge copy and the UTC-day clock used by model lists. */
import { useEffect, useState } from 'react'
import { KODO_PLAN_INFO, type KodoModel, type KodoPlan } from '../contracts.ts'
import { resolveModelCatalogBadge } from '../model-badge.ts'
import { discountPercentOf, isCurrentlyFree, isPeakTime } from '../pricing.ts'
import { STANDARD_REQUEST_TOKENS, estimateModelMultiplier, estimateModelQuota, formatQuotaMultiplier } from '../quota-estimate.ts'
import { formatCredits, formatFreeUntil, formatTokenCount, type en } from './presentation.ts'

export type BadgeTranslate = (key: keyof typeof en, params?: Record<string, unknown>) => string

export { resolveActiveKodoPlan } from '../model-badge.ts'

export interface ModelRequestBadge {
  readonly text: string
  readonly title: string
  readonly ariaLabel: string
  readonly tone: 'neutral' | 'warning' | 'free' | 'peak'
}

/**
 * The badge text for the active locale.
 *
 * The Host hands this plugin's badge back to every reader of the picker, so a
 * translated table is resolved here the way the Host resolves its own: the
 * exact tag, its base language, then the required `en`.
 * @param text - a literal, or the locale table a badge may carry.
 * @param locale - the active UI locale, when known.
 * @returns the text to draw.
 */
function badgeText(text: string | Readonly<Record<string, string>>, locale: string | undefined): string {
  if (typeof text === 'string') return text
  const language = locale?.toLowerCase()
  for (const key of [language, language?.split('-')[0], 'en']) {
    if (key === undefined || key === '') continue
    const candidate = text[key]
    if (typeof candidate === 'string' && candidate !== '') return candidate
  }
  return text.en ?? ''
}

/**
 * Build the compact list badge and its descriptive tooltip for one model.
 *
 * The badge is the multiplier: what one standard request costs, relative to the
 * request the monthly pool is sized for. The tooltip states that basis, the
 * tier's pool and the equivalent request count, so the popover the picker shows
 * on hover still answers "how many calls is that".
 * @param input - the catalog entry, the tier whose caps apply and the translator.
 * @returns the badge, or undefined when the model has no usable tariff.
 */
export function resolveModelRequestBadge(input: {
  model: Pick<KodoModel, 'id' | 'price'>
  plan: KodoPlan
  t: BadgeTranslate
  locale?: string
  /** Clock deciding the active peak window and limited-time free status. */
  nowMs?: number
}): ModelRequestBadge | undefined {
  const { model, plan, t, locale } = input
  const nowMs = input.nowMs ?? Date.now()
  const badge = resolveModelCatalogBadge({ model, plan, nowMs })
  if (badge === undefined) return undefined
  const text = badgeText(badge.text, locale)
  const price = model.price
  const free = isCurrentlyFree(price, nowMs)
  const freeUntil = free && price?.freeUntil !== undefined && Number.isFinite(Date.parse(price.freeUntil))
    ? formatFreeUntil(price.freeUntil, locale) : undefined
  const activePeak = !free && price?.peakFactor !== undefined && isPeakTime(nowMs)
  // Full 5-hour requests at this price, for the tooltip's "≈N calls" line.
  const rolling = estimateModelQuota({ model, plan, tokens: STANDARD_REQUEST_TOKENS, nowMs })?.fullRequests.rolling
  const lines = [t('modelBadgeTitle', {
    basis: t('modelBadgeBasis'),
    cap: t('modelBadgeCap', {
      plan: t(`kodoPlan_${plan}`),
      cap: formatCredits(KODO_PLAN_INFO[plan].fiveHourUsd, locale),
    }),
  })]
  if (freeUntil !== undefined) lines.unshift(t('modelBadgeFreeUntil', { date: freeUntil }))
  if (price !== undefined && price.peakFactor !== undefined) {
    const current = estimateModelMultiplier(price, KODO_PLAN_INFO[plan].monthlyUsd, nowMs)
    if (current !== undefined) {
      const offPeak = activePeak ? current / price.peakFactor : current
      const peak = activePeak ? current : current * price.peakFactor
      lines.push(t(activePeak ? 'modelMultiplierPeakActiveNote' : 'modelMultiplierPeakScheduleNote', {
        factor: price.peakFactor,
        offPeak: formatQuotaMultiplier(offPeak),
        peak: formatQuotaMultiplier(peak),
      }))
    }
  }
  const discount = free ? undefined : discountPercentOf(price)
  if (discount !== undefined) lines.push(t('modelBadgeDiscount', { percent: discount }))
  return {
    text,
    title: lines.join('\n'),
    // The visible badge is the multiplier, so the accessible name says the same
    // thing; the absolute request count stays in the tooltip for the reader who
    // wants it. Two different scales in one control would read as a bug. A free
    // model has no multiplier, so it names the fact instead.
    ariaLabel: free
      ? freeUntil !== undefined ? t('modelFreeUntilAria', { date: freeUntil }) : t('modelFreeAria')
      : t('modelMultiplierAria', { multiplier: text }),
    tone: free ? 'free' : activePeak ? 'peak' : badge.tone === 'warning' ? 'warning' : 'neutral',
  }
}

const MAX_DELAY_MS = 2_147_483_647

function nextUtcHourMs(nowMs: number): number {
  return Math.floor(nowMs / 3_600_000 + 1) * 3_600_000
}

/**
 * Subscribe to a clock that ticks at each UTC hour boundary — covering UTC
 * midnight for the seven-day NEW badge and the 01:00/04:00/06:00/10:00 peak
 * transitions — and whenever the document regains visibility.
 * @returns the current time in milliseconds.
 */
export function useUtcDayClock(): number {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const scheduleNext = (currentMs: number): void => {
      const delay = Math.min(Math.max(100, nextUtcHourMs(currentMs) - currentMs + 50), MAX_DELAY_MS)
      timer = setTimeout(() => {
        const nextMs = Date.now()
        setNow(nextMs)
        scheduleNext(nextMs)
      }, delay)
    }
    const onVisible = (): void => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      if (timer !== undefined) clearTimeout(timer)
      const nextMs = Date.now()
      setNow(nextMs)
      scheduleNext(nextMs)
    }
    scheduleNext(Date.now())
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisible)
    return () => {
      if (timer !== undefined) clearTimeout(timer)
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])
  return now
}
