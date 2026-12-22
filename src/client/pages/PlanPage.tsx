/**
 * Plan tab: divide one month's pool across models.
 *
 * The gateway's own planner is a blank what-if. This one starts from what the
 * period already spent: a model with usage is checked, its attributed cost
 * is the floor its slider cannot go below, and the slider may still add
 * above that floor. That makes the default view an answer rather than a
 * question.
 *
 * Each model's own cap comes from the gateway too, and it is a share of the one
 * shared pool rather than a private budget: spending half of one model's cap
 * halves what every other model may still spend.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Switch } from '../primitives.ts'
import { isKodoPlan, kodoPlanOfferLabel, kodoPlanOffers, type KodoAllowances, type KodoPlan, type KodoPlanOffer, type KodoUsage } from '../../contracts.ts'
import {
  buildMonthPlan,
  clampAllocation,
  displayRequests,
  planRequests,
  planSegments,
  totalPlannedRequests,
  totalShare,
  type PlanRow,
} from '../plan-month.ts'
import type { PageViewProps } from './types.ts'
import css from './PlanPage.module.css'

/** Slider granularity: a cent is finer than a reader can drag or read. */
const STEP_USD = 0.01

/** Whole-dollar figures, and cents once the amount is small enough to matter. */
function usd(value: number, locale: string | undefined): string {
  const digits = Math.abs(value) < 10 ? 2 : 0
  return `$${value.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits })}`
}

/** A request count, rounded the way the gateway's planner rounds it. */
function count(value: number, locale: string | undefined): string {
  return value.toLocaleString(locale, { maximumFractionDigits: 0 })
}

/**
 * Render the Plan tab.
 * @param props - the snapshot, the business face and the locale.
 * @returns the planner, or a notice when no model has a usable tariff.
 */
export function PlanPage({ state, actions, locale }: PageViewProps) {
  const t = actions.t
  const loadModels = useRef(actions.loadModels)
  loadModels.current = actions.loadModels
  const loadAccounts = useRef(actions.loadAccounts)
  loadAccounts.current = actions.loadAccounts
  useEffect(() => {
    if (state.status === 'ready' && state.models.status === 'idle') loadModels.current()
  }, [state.status, state.models.status])

  // The caps are published per tier, so one read answers every tier switch. A
  // failure leaves the planner uncapped rather than empty: without caps every
  // model may draw on the whole pool, which is what the gateway used to allow.
  const readAllowances = actions.readers?.readAllowances
  const [allowances, setAllowances] = useState<KodoAllowances | undefined>(undefined)
  useEffect(() => {
    if (readAllowances === undefined) return
    let stopped = false
    void readAllowances().then(next => { if (!stopped) setAllowances(next) }, () => { /* stay uncapped */ })
    return () => { stopped = true }
  }, [readAllowances])
  const plannerOffers = kodoPlanOffers(allowances).filter((offer): offer is KodoPlanOffer & { code: KodoPlan } => isKodoPlan(offer.code))

  const accountRef = state.accounts.activeRef
  const active = state.accounts.entries.find(entry => entry.apiKeyEnv === accountRef)
  const usage = active?.usage
  const readUsage = actions.readers?.readUsage
  // The snapshot's usage is the shell's periodic read; until it lands the tab
  // used to paint $0.00 over every row, which reads as an answer rather than as
  // a pending figure. One direct read starts on mount so the numbers arrive on
  // their own — the snapshot simply wins whenever it is already there.
  const [liveUsage, setLiveUsage] = useState<KodoUsage | undefined>(undefined)
  useEffect(() => {
    if (usage !== undefined || readUsage === undefined) return
    let stopped = false
    void readUsage(true).then(next => { if (!stopped) setLiveUsage(next) }, () => {
      // A failed read leaves the card pending; the note below the card states
      // that the figures could not be read rather than showing zero.
    })
    return () => { stopped = true }
  }, [usage, readUsage])
  const current = usage ?? liveUsage
  const pending = current === undefined
  // Only the account rows are worth a refresh when they are missing altogether;
  // the usage now comes from the read above.
  const activeAtMount = useRef(active)
  useEffect(() => { if (activeAtMount.current === undefined) loadAccounts.current() }, [])

  const accountPlan: KodoPlan | undefined = isKodoPlan(current?.planCode) ? current.planCode : undefined

  // Previewing another tier keeps the real spend pinned and re-divides the rest,
  // which is how the reader answers "would upgrading be enough".
  const [preview, setPreview] = useState<KodoPlan | undefined>(undefined)
  const tier: KodoPlan = preview ?? accountPlan ?? 'go'
  const onOwnTier = tier === accountPlan

  const plan = useMemo(() => buildMonthPlan({
    models: state.models.status === 'ready'
      ? state.models.entries.map(entry => ({ id: entry.id, name: entry.name, price: entry.price, planCodes: entry.planCodes }))
      : [],
    usage: current === undefined ? undefined : {
      spentUsd: current.monthly.used,
      // Only the account's own tier may use its live pool; a previewed tier has
      // no live reading, so it divides the published one.
      poolUsd: onOwnTier ? current.monthly.limit : undefined,
      // The gateway reports one window per model, but a single-window account
      // still names the model that spent: the overview reads it the same way, and
      // dropping it here left every slider pinned at nothing.
      modelWindows: current.modelWindows?.length
        ? current.modelWindows
        : current.requests === undefined ? [] : [current.requests],
    },
    plan: tier,
    nowMs: Date.now(),
    ...(allowances === undefined ? {} : { allowances }),
    windowCaps: onOwnTier
      ? { fiveHourUsd: current?.rolling.limit, weeklyUsd: current?.weekly.limit }
      : undefined,
  }), [state.models, current, tier, onOwnTier, allowances])

  const [allocations, setAllocations] = useState<Record<string, number>>({})
  const [checked, setChecked] = useState<Record<string, boolean>>({})

  // The plan divides one account's pool against its spend, so another
  // account starts from a blank sheet rather than inheriting this one's
  // choices and tier preview.
  useEffect(() => {
    setAllocations({})
    setChecked({})
    setPreview(undefined)
  }, [accountRef])

  // Keep the reader's choices honest against the plan as it now stands. A
  // tier switch, the caps arriving, or the period spending more can each
  // shrink what a kept amount may claim: a model the plan no longer covers
  // loses its allocation and its check, and a covered model keeps its amount
  // clamped to the new caps and pool — in row order, so the outcome does not
  // depend on the order rows were dragged in some earlier state.
  useEffect(() => {
    setAllocations(current => {
      const kept: Record<string, number> = {}
      for (const row of plan.rows) {
        if (row.excluded === true || row.unlisted === true) continue
        // Every included row starts switched on, so only an explicit off opts out.
        if (!row.pinned && checked[row.id] === false) continue
        const value = current[row.id] ?? 0
        if (value <= 0) continue
        const clamped = clampAllocation(plan.rows, kept, plan.poolUsd, row.id, value)
        if (clamped > 0) kept[row.id] = clamped
      }
      const unchanged = Object.keys(kept).length === Object.keys(current).length
        && Object.entries(kept).every(([id, value]) => current[id] === value)
      return unchanged ? current : kept
    })
    setChecked(current => {
      const covered = new Set(
        plan.rows.filter(row => row.excluded !== true && row.unlisted !== true).map(row => row.id),
      )
      const kept: Record<string, boolean> = {}
      for (const [id, value] of Object.entries(current)) {
        if (covered.has(id)) kept[id] = value
      }
      const unchanged = Object.keys(kept).length === Object.keys(current).length
        && Object.entries(kept).every(([id, value]) => current[id] === value)
      return unchanged ? current : kept
    })
  }, [plan, checked])

  // The gateway publishes the requests a tier's full cap buys, which is the
  // figure its own planner shows; the tariff is only the fallback.
  const publishedRequests = useMemo(() => {
    const row = allowances?.requests[tier]
    if (row === undefined) return undefined
    const counts: Record<string, number> = {}
    for (const [id, value] of Object.entries(row)) {
      if (value.monthly !== undefined && value.monthly > 0) counts[id] = value.monthly
    }
    return counts
  }, [allowances, tier])
  const share = totalShare(plan.rows, allocations, plan.poolUsd)
  const plannedPct = Math.min(100, share * 100)
  const leftPct = Math.max(0, 100 - plannedPct)
  const segments = planSegments(plan.rows, allocations, plan.poolUsd)
  const totalRequests = totalPlannedRequests(plan.rows, allocations, publishedRequests)

  // The tab lists only the models the selected tier includes: a tier preview
  // should read as that tier's own catalog, and the list re-filters itself as
  // the reader switches tiers. Attributed spend is the one exception — that money
  // is already in the period's total, so hiding its row would leave a bar segment
  // and a percentage the reader cannot trace back to anything.
  const visibleRows = plan.rows.filter(row => row.excluded !== true || row.pinnedUsd > 0)

  const setAllocation = (row: PlanRow, next: number) => {
    // A free model has no credits to divide: the gateway charges nothing for it,
    // so a budget of dollars would be a slider that means nothing.
    if (row.excluded === true || row.unlisted === true || row.free === true) return
    // The slider states the row's whole amount, pinned spend included, while
    // an allocation is only what the reader adds above that floor.
    const snapped = Math.round(next / STEP_USD) * STEP_USD
    const additional = Math.max(0, snapped - row.pinnedUsd)
    const clamped = clampAllocation(plan.rows, allocations, plan.poolUsd, row.id, additional)
    setAllocations(current => ({ ...current, [row.id]: clamped }))
  }

  const toggle = (row: PlanRow, next: boolean) => {
    if (row.pinned || row.excluded === true || row.free === true) return
    setChecked(current => ({ ...current, [row.id]: next }))
    if (!next) setAllocations(current => ({ ...current, [row.id]: 0 }))
  }

  if (state.models.status === 'ready' && visibleRows.length === 0) {
    return <div className={css.page}><p className={css.note}>{t('planEmpty')}</p></div>
  }

  return <div className={css.page}>
    <section className={css.card}>
      <div className={css.head}>
        <div>
          <h2 className={css.title}>{t('planTitle')}</h2>
          <p className={css.subtitle}>{t('planSubtitle')}</p>
        </div>
        <div className={css.tiers} role="group" aria-label={t('planTierGroup')}>
          {plannerOffers.map(offer => <button key={offer.code} type="button"
            className={offer.code === tier ? css.tierOn : css.tier}
            aria-pressed={offer.code === tier} onClick={() => { setPreview(offer.code) }}>
            {kodoPlanOfferLabel(offer)}
          </button>)}
          {!plannerOffers.some(offer => offer.code === tier) ? <button type="button" disabled className={css.tierOn} aria-pressed>
            {t(`kodoPlan_${tier}` as Parameters<typeof t>[0])}
          </button> : null}
          <Button variant="outline" size="sm" onClick={() => { setAllocations({}); setChecked({}) }}>
            {t('planReset')}
          </Button>
        </div>
      </div>

      <div className={css.progressHead}>
        {pending
          ? <span>{t('usageLoading')}</span>
          : <span>{t('planAllocated', { pct: count(plannedPct, locale) })}</span>}
        {pending ? null : <span className={css.muted}>{t('planLeft', { pct: count(leftPct, locale) })}</span>}
      </div>
      <div className={css.progress} role="progressbar" aria-valuenow={Math.round(plannedPct)}
        aria-valuemin={0} aria-valuemax={100} aria-label={t('planAllocated', { pct: count(plannedPct, locale) })}>
        {/* One segment per allocated model, in row order, so the bar says which
            models hold the plan rather than only how much of it is held. */}
        {segments.map((segment, index) => <span key={`${segment.id}:${segment.pinned ? 'spent' : 'chosen'}`}
          className={segment.pinned ? css.progressPinned : css.progressFill}
          data-model={segment.id}
          data-alternate={String(index % 2 === 1)}
          style={{ width: `${segment.share * 100}%` }} />)}
      </div>

      {visibleRows.map(row => {
        const excluded = row.excluded === true
        // A free model is listed because the tier includes it, but it has no
        // credits to divide: its switch and slider would both be meaningless.
        const free = row.free === true
        // Spend already made cannot be unchecked, but its slider may still
        // add above the floor. Only a row the tier drops, or one the catalog
        // no longer lists, has no slider at all.
        const switchAdjustable = !row.pinned && !excluded && !free
        const sliderAdjustable = !excluded && row.unlisted !== true && !free
        // Included rows start switched on: the reader came here to divide the
        // pool, and an off switch on every row made the first drag a two-step.
        const isChecked = row.pinned || checked[row.id] !== false
        const allocation = allocations[row.id] ?? 0
        const rowUsd = row.pinnedUsd + allocation
        const requests = planRequests(row, rowUsd, publishedRequests?.[row.id])
        const sliderId = `plan-${row.id}`
        return <div key={row.id} className={row.pinned || excluded || free ? css.rowPinned : css.row}>
          <Switch checked={isChecked} disabled={!switchAdjustable}
            label={row.name}
            onChange={next => { toggle(row, next) }} />
          <div className={css.rowMain}>
            <div className={css.rowHead}>
              <label className={css.rowName} htmlFor={sliderId}>
                {row.name}
                {row.pinned ? <span className={css.pinnedTag}>{t('planPinnedTag')}</span> : null}
                {row.unlisted ? <span className={css.pinnedTag}>{t('planUnlistedTag')}</span> : null}
                {excluded ? <span className={css.excludedTag}>{t('planNotIncluded')}</span> : null}
                {free ? <span className={css.pinnedTag}>{t('planFreeTag')}</span> : null}
              </label>
              <span className={css.rowAmount}>{pending ? '…' : free ? t('planFreeTag') : usd(rowUsd, locale)}</span>
              <span className={css.rowRequests}>
                {excluded || free || requests === undefined ? '' : t('planRequests', { count: count(displayRequests(requests), locale) })}
              </span>
            </div>
            <p className={css.rowBudget}>
              {free
                ? t('planBudgetFree')
                : row.capUsd === undefined
                  ? t('planBudgetPool', { usd: usd(plan.poolUsd, locale) })
                  : t('planBudget', { usd: usd(row.capUsd, locale) })}
            </p>
            {/* A free model has no range to drag, so it carries no slider at all
                rather than a control that can never move. */}
            {free ? null : <input id={sliderId} className={css.slider} type="range"
              min={row.pinnedUsd} max={Math.max(row.capUsd ?? plan.poolUsd, row.pinnedUsd)} step={STEP_USD}
              value={rowUsd}
              disabled={!sliderAdjustable || !isChecked}
              aria-label={t('planSliderLabel', { model: row.name })}
              onChange={event => { setAllocation(row, Number(event.target.value)) }} />}
          </div>
        </div>
      })}

      <div className={css.footer}>
        <div>
          <p className={css.footerLabel}>{t('planTotalLabel')}</p>
          <p className={css.footerValue}>{t('planTotalValue', { count: count(displayRequests(totalRequests), locale) })}</p>
        </div>
        <p className={css.footerNote}>
          {t('planWindowNote', { five: count(plan.fiveHourPct ?? 0, locale), weekly: count(plan.weeklyPct ?? 0, locale) })}
        </p>
      </div>
    </section>

    <p className={css.note}>{t('planBasisNote')}</p>
    {plan.capped
      ? <p className={css.note}>{t('planCapNote')}</p>
      : <p className={css.note}>{t('planUncappedNote')}</p>}
    {plan.hasSpend
      ? <p className={css.note}>{t('planAttributionNote')}</p>
      : <p className={css.note}>{t('planNoSpendNote')}</p>}
    {plan.unattributedUsd > 0
      ? <p className={css.note}>{t('planUnattributed', { usd: usd(plan.unattributedUsd, locale) })}</p>
      : null}
    {onOwnTier ? null : <p className={css.note}>{t('planPreviewNote')}</p>}
  </div>
}
