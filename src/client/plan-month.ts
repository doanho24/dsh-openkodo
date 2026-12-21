/**
 * Plan a month of spend across models.
 *
 * The gateway's own planner is a pure what-if: every slider starts empty and the
 * reader drags the whole pool into place by hand. This module adds what that
 * cannot do — the models already spending are pinned to what they actually
 * cost as a floor, and their sliders may still add above it.
 *
 * OpenKodo reports no per-model spend for the period, only per-model request
 * counts in the current 5-hour window (`model_windows`) plus the period's total.
 * The pinned amount is therefore that total split by the observed request mix.
 * It is an attribution, not a ledger: a model used earlier in the period but
 * idle for the last five hours is not pinned, and the UI says so.
 *
 * The caps come from the gateway too (`model_allowances`), and they are not
 * independent budgets. Every model draws on the one shared pool and a cap is that
 * model's share of it, so spending half of one model's cap halves what every
 * other model may still spend. A model a tier does not list is not included in
 * it at all.
 */
import {
  KODO_PLAN_INFO,
  type KodoAllowances,
  type KodoModelPrice,
  type KodoPlan,
} from '../contracts.ts'
import { STANDARD_REQUEST_TOKENS, estimateRequestCostUsd } from '../quota-estimate.ts'
import { isCurrentlyFree } from '../pricing.ts'

/** One model the plan can allocate to. */
export interface PlanModel {
  id: string
  name?: string
  price?: KodoModelPrice
  /** Tiers the public catalog says include this model; empty when it named none. */
  planCodes?: readonly string[]
}

/** The period facts a plan is built from; every member may be absent. */
export interface PlanUsage {
  /** Credits the current period has spent, in US dollars. */
  spentUsd?: number
  /** The period's shared pool, in US dollars; absent for a wallet-only account. */
  poolUsd?: number
  /** Per-model request counts in the current 5-hour window. */
  modelWindows?: readonly { model?: string; used: number }[]
}

/** One model's row in the plan. */
export interface PlanRow {
  id: string
  name: string
  /** Cost of one standard request; absent without a usable tariff. */
  requestUsd?: number
  /**
   * The most this tier may spend on the model, in US dollars. Absent when the
   * gateway publishes no caps; zero-cap rows are excluded from the tier instead.
   */
  capUsd?: number
  /** The tier does not include this model, so it cannot be allocated here. */
  excluded?: boolean
  /**
   * Whether the period's spend is attributed here. It floors the row at
   * {@link PlanRow.pinnedUsd} and locks its switch; the slider may still add
   * above the floor.
   */
  pinned: boolean
  /** Attributed period spend in US dollars; zero unless {@link PlanRow.pinned}. */
  pinnedUsd: number
  /** The model was used but the catalog no longer lists it, so it has no tariff. */
  unlisted?: boolean
  /**
   * The gateway serves this model at no charge. Its row stays in the plan — the
   * tier does include it — but it consumes no credits, so nothing is allocated
   * to it and its slider is not a budget.
   */
  free?: boolean
}

export interface MonthPlan {
  rows: readonly PlanRow[]
  /** Credits the plan divides, in US dollars. */
  poolUsd: number
  /** Credits the period has already spent, in US dollars. */
  spentUsd: number
  /** Whether the period spent anything at all. */
  hasSpend: boolean
  /**
   * Whether any spend could not be attributed to a model — no window names one,
   * or the window's counts are all zero. The pinned total then falls short of
   * the period's spend and the reader is told rather than shown a wrong total.
   */
  unattributedUsd: number
  /** Whether the gateway's per-model caps apply to this plan. */
  capped: boolean
  /** Share of the pool one 5-hour window may spend, as a percentage. */
  fiveHourPct?: number
  /** Share of the pool one 7-day window may spend, as a percentage. */
  weeklyPct?: number
}

/** Round to cents, the precision every dollar figure in the plan is stated in. */
function round2(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * Split a period's spend across models by their share of observed requests.
 *
 * The shares are rounded to cents with the largest-remainder method so the parts
 * add up to exactly the total: rounding each part on its own would leave the
 * plan's own arithmetic a cent or two off, which the reader cannot reconcile.
 * @param windows - per-model request counts in the current 5-hour window.
 * @param spentUsd - credits the period has spent.
 * @returns the attributed spend per model id, plus the amount no window could claim.
 */
export function attributePeriodSpend(
  windows: readonly { model?: string; used: number }[] | undefined,
  spentUsd: number,
): { attributed: Map<string, number>; unattributedUsd: number } {
  const attributed = new Map<string, number>()
  if (!Number.isFinite(spentUsd) || spentUsd <= 0) return { attributed, unattributedUsd: 0 }

  const counted = (windows ?? []).filter(
    (window): window is { model: string; used: number } =>
      typeof window.model === 'string' && window.model.length > 0 && Number.isFinite(window.used) && window.used > 0,
  )
  const total = counted.reduce((sum, window) => sum + window.used, 0)
  if (total <= 0) return { attributed, unattributedUsd: round2(spentUsd) }

  // Largest remainder: floor every part to cents, then hand the leftover cents to
  // the parts that were rounded down the most.
  const parts = counted.map(window => {
    const exact = (spentUsd * window.used) / total
    const cents = Math.floor(exact * 100 + 1e-9)
    return { model: window.model, cents, remainder: exact * 100 - cents }
  })
  let leftover = Math.round(spentUsd * 100) - parts.reduce((sum, part) => sum + part.cents, 0)
  for (const part of [...parts].sort((a, b) => b.remainder - a.remainder)) {
    if (leftover <= 0) break
    part.cents += 1
    leftover -= 1
  }
  for (const part of parts) {
    attributed.set(part.model, (attributed.get(part.model) ?? 0) + part.cents / 100)
  }
  return { attributed, unattributedUsd: 0 }
}

/**
 * Build the rows and totals of one month's plan.
 * @param input - the catalog models, the period's usage, the tier and its caps.
 * @returns the plan; rows without a usable tariff are omitted unless they are pinned.
 */
export function buildMonthPlan(input: {
  models: readonly PlanModel[]
  usage?: PlanUsage
  /** Tier whose published pool is used when the account reports none. */
  plan?: KodoPlan
  /** Per-model caps the gateway publishes; absent when they could not be read. */
  allowances?: KodoAllowances
  /**
   * Window caps the account actually reports, for the tier it is on. A published
   * cap is a default, not a promise: a promotional account can be granted more.
   */
  windowCaps?: { fiveHourUsd?: number; weeklyUsd?: number }
  /** Clock deciding whether a limited-time free window is still active. */
  nowMs?: number
}): MonthPlan {
  const tier = KODO_PLAN_INFO[input.plan ?? 'go']
  // An unusable figure is no figure: planning with NaN would state NaN% and
  // NaN dollars rather than fall back to what is known.
  const spentRaw = input.usage?.spentUsd
  const spentUsd = round2(Number.isFinite(spentRaw) ? Math.max(0, spentRaw as number) : 0)
  const poolRaw = input.usage?.poolUsd
  const poolUsd = Number.isFinite(poolRaw) && (poolRaw as number) > 0
    ? round2(poolRaw as number)
    : tier.monthlyUsd
  const { attributed, unattributedUsd } = attributePeriodSpend(input.usage?.modelWindows, spentUsd)

  const tierCaps = input.allowances?.enforced === true ? input.allowances.caps[input.plan ?? 'go'] : undefined
  const capped = tierCaps !== undefined
  const tierCode = input.plan ?? 'go'

  const rows: PlanRow[] = []
  const seen = new Set<string>()
  for (const model of input.models) {
    // A catalog that lists one id twice would otherwise plan it twice: two
    // rows sharing an allocation, its spend counted in every total twice.
    if (seen.has(model.id)) continue
    seen.add(model.id)
    // A model the gateway serves at no charge has no per-request cost to
    // estimate; it still gets a row, because the tier does include it.
    const free = isCurrentlyFree(model.price, input.nowMs)
    const requestUsd = free ? undefined : estimateRequestCostUsd(model.price, STANDARD_REQUEST_TOKENS, input.nowMs)
    const pinnedUsd = attributed.get(model.id) ?? 0
    const capUsd = tierCaps?.[model.id]
    // The public catalog names the tiers that include a model, and that answer
    // outranks the caps: OpenKodo serves `subq-savant-1.4` free on every tier and
    // publishes no cap for it, because a free model has no credits to divide.
    // Most other rows leave the list empty, which means "not stated" rather than
    // "no tier" — the pricing page lists them on every plan anyway.
    const listedIn = model.planCodes !== undefined && model.planCodes.length > 0
      ? model.planCodes.includes(tierCode) : undefined
    // A tier that lists caps excludes the models it does not name; without caps
    // every model may draw on the whole pool. A published zero is a name with
    // no room in it, so it excludes just the same — left in, its share would
    // fall through to the pool denominator and claim the whole plan.
    const excluded = capped && (listedIn === undefined ? (capUsd === undefined || capUsd <= 0) : !listedIn)
    // A model with neither a tariff nor attributed spend has nothing to plan
    // with, so it would be a dead row. An excluded model that does have a tariff
    // stays: "this tier does not include it" is what a tier preview needs to say.
    if (requestUsd === undefined && !free && pinnedUsd <= 0) continue
    rows.push({
      id: model.id,
      name: model.name ?? model.id,
      ...(requestUsd === undefined ? {} : { requestUsd }),
      ...(capUsd === undefined || capUsd <= 0 ? {} : { capUsd }),
      ...(excluded ? { excluded: true } : {}),
      ...(free ? { free: true } : {}),
      pinned: pinnedUsd > 0,
      pinnedUsd,
    })
  }
  // A model the period used but the catalog no longer lists still holds part of
  // the spend; dropping it would make the pinned total fall short of the period.
  for (const [id, pinnedUsd] of attributed) {
    if (seen.has(id) || pinnedUsd <= 0) continue
    const capUsd = tierCaps?.[id]
    rows.push({
      id, name: id, pinned: true, pinnedUsd, unlisted: true,
      ...(capUsd === undefined || capUsd <= 0 ? {} : { capUsd }),
      ...(capped && (capUsd === undefined || capUsd <= 0) ? { excluded: true } : {}),
    })
  }

  const fiveHourUsd = input.windowCaps?.fiveHourUsd ?? tier.fiveHourUsd
  const weeklyUsd = input.windowCaps?.weeklyUsd ?? tier.weeklyUsd
  const fiveHourPct = poolUsd > 0 ? round2((fiveHourUsd / poolUsd) * 100) : undefined
  const weeklyPct = poolUsd > 0 ? round2((weeklyUsd / poolUsd) * 100) : undefined

  return {
    rows,
    poolUsd,
    spentUsd,
    hasSpend: spentUsd > 0,
    unattributedUsd,
    capped,
    ...(fiveHourPct === undefined ? {} : { fiveHourPct }),
    ...(weeklyPct === undefined ? {} : { weeklyPct }),
  }
}

/**
 * The share of the shared pool one model's spend consumes.
 *
 * The caps are shares of one pool, so a dollar on a model with a small cap
 * consumes more of the plan than a dollar on a model with a large one — which is
 * what the gateway's planner means by "using half of one model's quota leaves
 * half for every other model". Without a cap the model's share is the pool
 * itself, so a dollar consumes `1/pool` of the plan.
 * @param row - the model's row.
 * @param usd - credits spent on it.
 * @param poolUsd - the shared pool.
 * @returns the consumed share, where 1 is the whole plan.
 */
export function planShare(row: Pick<PlanRow, 'capUsd' | 'excluded'>, usd: number, poolUsd: number): number {
  if (!Number.isFinite(usd) || usd <= 0 || !Number.isFinite(poolUsd) || poolUsd <= 0) return 0
  const denominator = row.capUsd !== undefined && row.capUsd > 0 ? row.capUsd : poolUsd
  return usd / denominator
}

/**
 * What one row's slider currently adds above its pinned spend.
 *
 * An allocation can outlive the row's eligibility — the caps arrive after the
 * reader has dragged, a tier switch drops the model, the catalog retires it.
 * Such a stale figure must not claim pool the tier cannot spend, so every
 * total reads allocations through here. Pinned spend is different: it already
 * happened, and stays spoken for whatever the tier now says.
 * @param row - the model's row.
 * @param allocations - what every adjustable row currently holds, by model id.
 * @returns the allocation that counts, in US dollars.
 */
function countedAllocation(
  row: Pick<PlanRow, 'id' | 'excluded' | 'unlisted'>,
  allocations: Readonly<Record<string, number>>,
): number {
  if (row.excluded === true || row.unlisted === true) return 0
  const value = allocations[row.id] ?? 0
  return Number.isFinite(value) && value > 0 ? value : 0
}

/** The share of the pool every row's spend adds up to. */
export function totalShare(
  rows: readonly PlanRow[],
  allocations: Readonly<Record<string, number>>,
  poolUsd: number,
): number {
  let total = 0
  for (const row of rows) {
    total += planShare(row, row.pinnedUsd + countedAllocation(row, allocations), poolUsd)
  }
  return total
}

/**
 * The requests figure the planner shows.
 *
 * The gateway's own planner states whole hundreds from about a hundred upward,
 * which keeps a changing figure readable while a slider moves. Below that the
 * exact count is short enough to state in full.
 * @param count - the exact request count.
 * @returns the figure to display.
 */
export function displayRequests(count: number): number {
  if (!Number.isFinite(count) || count <= 0) return 0
  if (count < 100) return Math.round(count)
  return Math.round(count / 100) * 100
}

/** One segment of the plan bar: a model's share of the pool. */
export interface PlanSegment {
  id: string
  /** Share of the pool this segment occupies, 0..1. */
  share: number
  /** Whether the row is pinned spend rather than a slider allocation. */
  pinned: boolean
}

/**
 * The bar's segments, in row order.
 *
 * The gateway's planner draws one segment per allocated model rather than a
 * single fill, so a reader can see which models hold the plan. A pinned row
 * the reader tops up draws two: the spend already made, then the chosen
 * addition, so the two never read as one another. Segments follow the row
 * order rather than the order they were dragged, which keeps the bar
 * stable while the reader moves between sliders.
 * @param rows - every row of the plan.
 * @param allocations - what every adjustable row currently holds, by model id.
 * @param poolUsd - the shared pool.
 * @returns the non-empty segments, in row order.
 */
export function planSegments(
  rows: readonly PlanRow[],
  allocations: Readonly<Record<string, number>>,
  poolUsd: number,
): PlanSegment[] {
  const segments: PlanSegment[] = []
  for (const row of rows) {
    const pinnedShare = planShare(row, row.pinnedUsd, poolUsd)
    if (pinnedShare > 0) segments.push({ id: row.id, share: pinnedShare, pinned: true })
    const chosenShare = planShare(row, countedAllocation(row, allocations), poolUsd)
    if (chosenShare > 0) segments.push({ id: row.id, share: chosenShare, pinned: false })
  }
  return segments
}

/**
 * The most one row's slider may take without pushing the plan past the pool.
 *
 * The ceiling is stated in allocation dollars — what the reader adds above
 * the row's pinned spend, which already counts as spoken for.
 * @param rows - every row of the plan.
 * @param allocations - what every adjustable row currently holds, by model id.
 * @param poolUsd - the shared pool.
 * @param id - the row being dragged.
 * @returns that row's ceiling in US dollars.
 */
export function maxAllocation(
  rows: readonly PlanRow[],
  allocations: Readonly<Record<string, number>>,
  poolUsd: number,
  id: string,
): number {
  const row = rows.find(entry => entry.id === id)
  if (row === undefined || row.excluded === true || row.unlisted === true) return 0
  // Everything already spoken for, this row's own spend included; its ceiling is
  // whatever share of the pool is still free, converted back to its own dollars.
  const others = totalShare(rows, allocations, poolUsd) - planShare(row, countedAllocation(row, allocations), poolUsd)
  const free = Math.max(0, 1 - others)
  const denominator = row.capUsd !== undefined && row.capUsd > 0 ? row.capUsd : poolUsd
  return round2(Math.max(0, free * denominator))
}

/**
 * Resolve a dragged value against the pool, without resizing the slider.
 *
 * The slider's own range is the model's cap, so it keeps one length whatever the
 * other rows hold; a drag that would overrun the pool stops at what is left. This
 * is the behaviour the gateway's planner shows: the handle stops rather than the
 * track shortening under the pointer.
 * @param rows - every row of the plan.
 * @param allocations - what every adjustable row currently holds, by model id.
 * @param poolUsd - the shared pool.
 * @param id - the row being dragged.
 * @param next - the value the pointer asked for.
 * @returns the value to store.
 */
export function clampAllocation(
  rows: readonly PlanRow[],
  allocations: Readonly<Record<string, number>>,
  poolUsd: number,
  id: string,
  next: number,
): number {
  if (!Number.isFinite(next) || next <= 0) return 0
  const ceiling = maxAllocation(rows, allocations, poolUsd, id)
  return round2(Math.max(0, Math.min(ceiling, next)))
}

/**
 * Requests one allocation buys.
 *
 * The gateway publishes the requests a tier's full cap buys, so a partial
 * allocation is that count scaled by its share of the cap. Without a published
 * count the tariff's own standard request price is the fallback.
 * @param row - the model's row.
 * @param usd - credits allocated to it.
 * @param published - requests the tier's whole cap buys on this model.
 * @returns the whole requests it funds, or undefined without either basis.
 */
export function planRequests(
  row: Pick<PlanRow, 'requestUsd' | 'capUsd'>,
  usd: number,
  published?: number,
): number | undefined {
  if (!Number.isFinite(usd) || usd <= 0) return undefined
  if (published !== undefined && published > 0 && row.capUsd !== undefined && row.capUsd > 0) {
    return Math.floor((usd / row.capUsd) * published)
  }
  if (row.requestUsd === undefined || !Number.isFinite(row.requestUsd) || row.requestUsd <= 0) return undefined
  return Math.floor(usd / row.requestUsd)
}

/** Total requests a set of allocations funds, pinned spend included. */
export function totalPlannedRequests(
  rows: readonly PlanRow[],
  allocations: Readonly<Record<string, number>>,
  publishedRequests?: Readonly<Record<string, number>>,
): number {
  let total = 0
  for (const row of rows) {
    const usd = row.pinnedUsd + countedAllocation(row, allocations)
    const requests = planRequests(row, usd, publishedRequests?.[row.id])
    if (requests !== undefined) total += requests
  }
  return total
}
