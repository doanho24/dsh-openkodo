/**
 * Month planning: what the period already spent is pinned, the sliders divide
 * the rest, and every model draws on one shared pool through its own cap.
 *
 * Two things are delicate. The attribution has to add back up to the period's
 * spend exactly. And the caps are shares of one pool rather than private
 * budgets, so spending half of one model's cap has to halve what every other
 * model may still spend — which is what the gateway's own planner states.
 */
import { describe, expect, it } from 'vitest'
import {
  attributePeriodSpend,
  buildMonthPlan,
  clampAllocation,
  displayRequests,
  maxAllocation,
  planRequests,
  planSegments,
  planShare,
  totalPlannedRequests,
  totalShare,
} from '../src/client/plan-month.ts'
import type { KodoAllowances, KodoModelPrice } from '../src/contracts.ts'

const flash: KodoModelPrice = { input: 0.15, output: 0.6, cacheRead: 0.003, cacheWrite: 0 }
const expensive: KodoModelPrice = { input: 8, output: 40, cacheRead: 0.2, cacheWrite: 10 }

/** The Go caps OpenKodo publishes: Haiku $20, V4 Pro $70, Flash $100, M4 $15. */
const goAllowances: KodoAllowances = {
  enforced: true,
  caps: {
    go: {
      'deepseek-v4.1-flash-1017': 100,
      'deepseek-v4-pro-0813': 70,
      'claude-haiku-5-5': 20,
      'MiniMax-M4': 15,
    },
  },
  requests: {
    go: {
      'deepseek-v4.1-flash-1017': { monthly: 48000 },
      'claude-haiku-5-5': { monthly: 9300 },
      'MiniMax-M4': { monthly: 1000 },
    },
  },
}

describe('attributing the period spend', () => {
  it('splits by the share of observed requests', () => {
    const { attributed, unattributedUsd } = attributePeriodSpend(
      [{ model: 'a', used: 75 }, { model: 'b', used: 25 }],
      10,
    )
    expect(attributed.get('a')).toBe(7.5)
    expect(attributed.get('b')).toBe(2.5)
    expect(unattributedUsd).toBe(0)
  })

  it('adds back up to the total exactly, to the cent', () => {
    // Three equal shares of a dollar cannot each be a whole cent.
    const { attributed } = attributePeriodSpend(
      [{ model: 'a', used: 1 }, { model: 'b', used: 1 }, { model: 'c', used: 1 }],
      1,
    )
    const sum = [...attributed.values()].reduce((total, value) => total + value, 0)
    expect(sum).toBe(1)
  })

  it('reports spend no window can claim', () => {
    expect(attributePeriodSpend(undefined, 10)).toEqual({ attributed: new Map(), unattributedUsd: 10 })
    expect(attributePeriodSpend([], 10).unattributedUsd).toBe(10)
    expect(attributePeriodSpend([{ model: 'a', used: 0 }], 10).unattributedUsd).toBe(10)
    expect(attributePeriodSpend([{ used: 5 }], 10).unattributedUsd).toBe(10)
  })

  it('pins nothing when the period has spent nothing', () => {
    const { attributed, unattributedUsd } = attributePeriodSpend([{ model: 'a', used: 5 }], 0)
    expect(attributed.size).toBe(0)
    expect(unattributedUsd).toBe(0)
  })

  it('ignores a malformed count instead of dividing by it', () => {
    const { attributed } = attributePeriodSpend(
      [{ model: 'a', used: 1 }, { model: 'b', used: Number.NaN }, { model: 'c', used: -3 }],
      4,
    )
    expect([...attributed.keys()]).toEqual(['a'])
    expect(attributed.get('a')).toBe(4)
  })
})

describe('building the plan', () => {
  const models = [
    { id: 'deepseek-v4.1-flash-1017', name: 'Flash', price: flash },
    { id: 'deepseek-v4-pro-0813', name: 'V4 Pro', price: expensive },
    { id: 'claude-haiku-5-5', name: 'Haiku', price: flash },
    { id: 'MiniMax-M4', name: 'M4', price: flash },
  ]

  it('pins the used models and leaves the rest to the sliders', () => {
    const plan = buildMonthPlan({
      models,
      usage: { spentUsd: 8.82, poolUsd: 100, modelWindows: [{ model: 'deepseek-v4.1-flash-1017', used: 8 }] },
      plan: 'go',
      allowances: goAllowances,
    })
    const row = plan.rows.find(entry => entry.id === 'deepseek-v4.1-flash-1017')!
    expect(row.pinned).toBe(true)
    expect(row.pinnedUsd).toBe(8.82)
    expect(row.capUsd).toBe(100)
    expect(plan.rows.find(entry => entry.id === 'MiniMax-M4')!.pinned).toBe(false)
    expect(plan.poolUsd).toBe(100)
    expect(plan.capped).toBe(true)
  })

  it('states each model its own cap, not the pool', () => {
    // This is what the previous version got wrong: every row claimed the pool.
    const plan = buildMonthPlan({ models, plan: 'go', allowances: goAllowances })
    expect(plan.rows.find(entry => entry.id === 'deepseek-v4.1-flash-1017')!.capUsd).toBe(100)
    expect(plan.rows.find(entry => entry.id === 'deepseek-v4-pro-0813')!.capUsd).toBe(70)
    expect(plan.rows.find(entry => entry.id === 'claude-haiku-5-5')!.capUsd).toBe(20)
    expect(plan.rows.find(entry => entry.id === 'MiniMax-M4')!.capUsd).toBe(15)
  })

  it('keeps a model the tier does not list, marked as not included', () => {
    // A tier preview needs to say what it leaves out, so the row stays; it just
    // cannot be allocated to.
    const plan = buildMonthPlan({
      models: [...models, { id: 'glm-5.3-flashx', name: 'FlashX', price: flash }],
      plan: 'go',
      allowances: goAllowances,
    })
    const row = plan.rows.find(entry => entry.id === 'glm-5.3-flashx')!
    expect(row).toMatchObject({ excluded: true, pinned: false, pinnedUsd: 0 })
    expect(row.capUsd).toBeUndefined()
  })

  it('keeps an excluded model that carries real spend, marked as excluded', () => {
    // Dropping it would make the pinned total fall short of the period.
    const plan = buildMonthPlan({
      models,
      usage: { spentUsd: 5, poolUsd: 100, modelWindows: [{ model: 'glm-5.3-flashx', used: 4 }] },
      plan: 'go',
      allowances: goAllowances,
    })
    const row = plan.rows.find(entry => entry.id === 'glm-5.3-flashx')!
    expect(row).toMatchObject({ pinned: true, pinnedUsd: 5, excluded: true, unlisted: true })
  })

  it('treats every model as uncapped when the gateway enforces nothing', () => {
    const plan = buildMonthPlan({
      models,
      plan: 'go',
      allowances: { enforced: false, caps: {}, requests: {} },
    })
    expect(plan.capped).toBe(false)
    for (const row of plan.rows) expect(row.capUsd).toBeUndefined()
  })

  it('treats every model as uncapped when no allowances were read at all', () => {
    expect(buildMonthPlan({ models, plan: 'go' }).capped).toBe(false)
  })

  it('states the window shares the tier allows', () => {
    // Go: $25 per 5 hours and $50 per week out of a $100 pool.
    const plan = buildMonthPlan({ models, plan: 'go' })
    expect(plan.fiveHourPct).toBe(15)
    expect(plan.weeklyPct).toBe(30)
  })

  it('prefers the caps the account actually reports', () => {
    // A promotional account can be granted more than the published cap.
    const plan = buildMonthPlan({
      models,
      plan: 'go',
      usage: { poolUsd: 100 },
      windowCaps: { fiveHourUsd: 40, weeklyUsd: 80 },
    })
    expect(plan.fiveHourPct).toBe(40)
    expect(plan.weeklyPct).toBe(80)
  })

  it('falls back to the tier pool when the account reports none', () => {
    expect(buildMonthPlan({ models, plan: 'pro' }).poolUsd).toBe(250)
    expect(buildMonthPlan({ models, plan: 'max' }).poolUsd).toBe(1250)
  })

  it('keeps a used model the catalog no longer lists', () => {
    const plan = buildMonthPlan({
      models: [models[0]!],
      usage: { spentUsd: 5, poolUsd: 100, modelWindows: [{ model: 'retired', used: 4 }] },
    })
    expect(plan.rows.find(entry => entry.id === 'retired')).toMatchObject({ pinned: true, pinnedUsd: 5, unlisted: true })
  })

  it('omits a model with neither a tariff nor spend', () => {
    const plan = buildMonthPlan({ models: [{ id: 'x', name: 'X' }, ...models] })
    expect(plan.rows.map(row => row.id)).not.toContain('x')
  })

  it('survives an account with no usage at all', () => {
    const plan = buildMonthPlan({ models })
    expect(plan.hasSpend).toBe(false)
    expect(plan.rows.every(row => !row.pinned)).toBe(true)
  })
})

describe('one shared pool behind every cap', () => {
  const rows = [
    { id: 'flash', name: 'Flash', requestUsd: 0.00207, capUsd: 100, pinned: false, pinnedUsd: 0 },
    { id: 'haiku', name: 'Haiku', requestUsd: 0.00215, capUsd: 20, pinned: false, pinnedUsd: 0 },
  ]

  it('measures a dollar against the model its own cap', () => {
    // $10 of a $20 cap is half the plan; $10 of a $100 cap is a tenth of it.
    expect(planShare(rows[1]!, 10, 100)).toBe(0.5)
    expect(planShare(rows[0]!, 10, 100)).toBe(0.1)
  })

  it('falls back to the pool for a model without a cap', () => {
    expect(planShare({ capUsd: undefined }, 10, 100)).toBe(0.1)
  })

  it('halves every other model when one model spends half its cap', () => {
    // The gateway's own example: $10 of Haiku's $20 leaves Flash at most $50.
    const allocations = { haiku: 10 }
    expect(totalShare(rows, allocations, 100)).toBeCloseTo(0.5, 6)
    expect(maxAllocation(rows, allocations, 100, 'flash')).toBe(50)
  })

  it('lets a model take its whole cap when nothing else is spent', () => {
    expect(maxAllocation(rows, {}, 100, 'flash')).toBe(100)
    expect(maxAllocation(rows, {}, 100, 'haiku')).toBe(20)
  })

  it('stops a slider at zero once the plan is used up', () => {
    expect(maxAllocation(rows, { flash: 100 }, 100, 'haiku')).toBe(0)
    expect(maxAllocation(rows, { haiku: 20 }, 100, 'flash')).toBe(0)
  })

  it('counts pinned spend as already spoken for', () => {
    const pinned = [{ ...rows[0]!, pinned: true, pinnedUsd: 50 }]
    expect(totalShare(pinned, {}, 100)).toBeCloseTo(0.5, 6)
    expect(maxAllocation(pinned, {}, 100, 'flash')).toBe(50)
  })

  it('never lets an excluded row be allocated', () => {
    const excluded = [{ ...rows[0]!, excluded: true }]
    expect(maxAllocation(excluded, {}, 100, 'flash')).toBe(0)
  })
})

describe('the plan bar', () => {
  const rows = [
    { id: 'flash', name: 'Flash', requestUsd: 0.00207, capUsd: 100, pinned: false, pinnedUsd: 0 },
    { id: 'haiku', name: 'Haiku', requestUsd: 0.00215, capUsd: 20, pinned: false, pinnedUsd: 0 },
    { id: 'v4pro', name: 'V4 Pro', requestUsd: 0.00957, capUsd: 70, pinned: false, pinnedUsd: 0 },
  ]

  it('draws one segment per allocated model, in row order', () => {
    // The gateway's planner shows which models hold the plan, not only how much
    // of it is held, so $60 of Flash and $14 of V4 Pro are two segments.
    const segments = planSegments(rows, { flash: 60, v4pro: 14 }, 100)
    expect(segments.map(segment => segment.id)).toEqual(['flash', 'v4pro'])
    expect(segments[0]!.share).toBeCloseTo(0.6, 6)
    expect(segments[1]!.share).toBeCloseTo(0.2, 6)
  })

  it('follows row order rather than the order rows were dragged', () => {
    // Allocating V4 Pro first must not put its segment before Flash's.
    const segments = planSegments(rows, { v4pro: 14, flash: 60 }, 100)
    expect(segments.map(segment => segment.id)).toEqual(['flash', 'v4pro'])
  })

  it('leaves an unallocated model out of the bar', () => {
    expect(planSegments(rows, { flash: 60 }, 100).map(segment => segment.id)).toEqual(['flash'])
  })

  it('marks pinned segments so they read apart from chosen ones', () => {
    const pinned = [{ ...rows[0]!, pinned: true, pinnedUsd: 30 }, rows[1]!]
    const segments = planSegments(pinned, { haiku: 10 }, 100)
    expect(segments[0]).toMatchObject({ id: 'flash', pinned: true })
    expect(segments[1]).toMatchObject({ id: 'haiku', pinned: false })
  })

  it('splits a pinned row topped up by the reader into spent and chosen segments', () => {
    const pinned = [{ ...rows[0]!, pinned: true, pinnedUsd: 30 }, rows[1]!]
    const segments = planSegments(pinned, { flash: 20 }, 100)
    expect(segments).toHaveLength(2)
    expect(segments[0]).toMatchObject({ id: 'flash', pinned: true })
    expect(segments[0]!.share).toBeCloseTo(0.3, 6)
    expect(segments[1]).toMatchObject({ id: 'flash', pinned: false })
    expect(segments[1]!.share).toBeCloseTo(0.2, 6)
  })

  it('adds up to the same total the percentage states', () => {
    const allocations = { flash: 60, haiku: 10 }
    const segments = planSegments(rows, allocations, 100)
    const sum = segments.reduce((total, segment) => total + segment.share, 0)
    expect(sum).toBeCloseTo(totalShare(rows, allocations, 100), 6)
  })
})

describe('a drag that would overrun the pool', () => {
  const rows = [
    { id: 'flash', name: 'Flash', requestUsd: 0.00207, capUsd: 100, pinned: false, pinnedUsd: 0 },
    { id: 'haiku', name: 'Haiku', requestUsd: 0.00215, capUsd: 20, pinned: false, pinnedUsd: 0 },
  ]

  it('stops at what is left instead of shrinking the slider', () => {
    // The slider's own range stays the model's cap; only the stored value stops.
    const allocations = { haiku: 10 }
    expect(clampAllocation(rows, allocations, 100, 'flash', 100)).toBe(50)
  })

  it('keeps a request that fits', () => {
    expect(clampAllocation(rows, {}, 100, 'haiku', 10)).toBe(10)
    expect(clampAllocation(rows, {}, 100, 'flash', 100)).toBe(100)
  })

  it('stops at zero once the plan is full', () => {
    expect(clampAllocation(rows, { flash: 100 }, 100, 'haiku', 5)).toBe(0)
  })

  it('refuses a negative or unusable value', () => {
    expect(clampAllocation(rows, {}, 100, 'haiku', -5)).toBe(0)
    expect(clampAllocation(rows, {}, 100, 'haiku', Number.NaN)).toBe(0)
  })

  it('leaves an excluded row at zero', () => {
    const excluded = [{ ...rows[1]!, excluded: true }]
    expect(clampAllocation(excluded, {}, 100, 'haiku', 5)).toBe(0)
  })
})

describe('the requests figure', () => {
  it('states whole hundreds from a hundred upward', () => {
    expect(displayRequests(8835)).toBe(8800)
    expect(displayRequests(28800)).toBe(28800)
    expect(displayRequests(28849)).toBe(28800)
    expect(displayRequests(48000)).toBe(48000)
  })

  it('states the exact count below a hundred, where rounding would lose it', () => {
    expect(displayRequests(43)).toBe(43)
    expect(displayRequests(99)).toBe(99)
  })

  it('reports nothing for an unusable count', () => {
    expect(displayRequests(0)).toBe(0)
    expect(displayRequests(Number.NaN)).toBe(0)
  })
})

describe('requests an allocation buys', () => {
  it('prefers the count the gateway publishes for the cap', () => {
    // Go publishes 48,000 requests for Flash's $100 cap, so $50 buys half of them.
    const row = { requestUsd: 0.00207, capUsd: 100 }
    expect(planRequests(row, 50, 48000)).toBe(24000)
    expect(planRequests(row, 100, 48000)).toBe(48000)
  })

  it('falls back to the tariff when the gateway publishes no count', () => {
    expect(planRequests({ requestUsd: 0.00207, capUsd: 100 }, 1)).toBe(483)
    expect(planRequests({ requestUsd: 0.00207 }, 1)).toBe(483)
  })

  it('counts whole requests only', () => {
    expect(planRequests({ requestUsd: 0.00207 }, 0)).toBeUndefined()
    expect(planRequests({}, 10)).toBeUndefined()
  })

  it('counts pinned and allocated spend in the total the plan funds', () => {
    const rows = [
      { id: 'a', name: 'A', requestUsd: 0.002, capUsd: 100, pinned: true, pinnedUsd: 2 },
      { id: 'b', name: 'B', requestUsd: 0.001, capUsd: 100, pinned: false, pinnedUsd: 0 },
    ]
    // 2/0.002 = 1000 pinned plus 3/0.001 = 3000 allocated.
    expect(totalPlannedRequests(rows, { b: 3 })).toBe(4000)
  })

  it('reports nothing for a zero tariff instead of dividing by it', () => {
    expect(planRequests({ requestUsd: 0 }, 10)).toBeUndefined()
    expect(planRequests({ requestUsd: Number.NaN }, 10)).toBeUndefined()
  })
})

describe('rows the tier cannot spend on', () => {
  const base = { id: 'flash', name: 'Flash', requestUsd: 0.00207, pinned: false, pinnedUsd: 0 }

  it('treats a published zero cap as not included', () => {
    // The row type promises zero-cap rows are excluded; a cap of 0 must not
    // fall through to the pool denominator and claim the whole plan.
    const plan = buildMonthPlan({
      models: [{ id: 'flash', name: 'Flash', price: flash }],
      plan: 'go',
      allowances: { enforced: true, caps: { go: { flash: 0 } }, requests: {} },
    })
    const row = plan.rows.find(entry => entry.id === 'flash')!
    expect(row.excluded).toBe(true)
    expect(row.capUsd).toBeUndefined()
    expect(maxAllocation(plan.rows, {}, plan.poolUsd, 'flash')).toBe(0)
  })

  it('keeps a free model the catalog names for every tier, although it has no cap', () => {
    // subq-savant-1.4 is served at no charge on lite/go/pro/max and has no
    // published cap, because a free model has no credits to divide. Reading the
    // missing cap as "not included" hid it from the planner entirely.
    const free: KodoModelPrice = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }
    const plan = buildMonthPlan({
      models: [{ id: 'subq-savant-1.4', name: 'SubQ Savant 1.4', price: free, planCodes: ['lite', 'go', 'pro', 'max'] }],
      plan: 'go',
      allowances: goAllowances,
    })
    const row = plan.rows.find(entry => entry.id === 'subq-savant-1.4')!
    expect(row.excluded).toBeUndefined()
    expect(row.free).toBe(true)
    // Free spend cannot move the plan: nothing is allocated and no share is held.
    expect(planShare(row, row.pinnedUsd, plan.poolUsd)).toBe(0)
    expect(totalShare(plan.rows, {}, plan.poolUsd)).toBe(0)
  })

  it('treats a published free-until window as free while it is open, then plans its regular rates', () => {
    const price: KodoModelPrice = { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0, freeUntil: '2027-12-31T00:00:00Z' }
    const input = {
      models: [{ id: 'subq-savant-1.4', name: 'SubQ Savant 1.4', price, planCodes: ['lite', 'go', 'pro', 'max'] }],
      plan: 'go' as const,
      allowances: goAllowances,
    }
    const open = buildMonthPlan({ ...input, nowMs: Date.UTC(2026, 11, 21) })
    expect(open.rows.find(entry => entry.id === 'subq-savant-1.4')?.free).toBe(true)
    // After the cutoff the regular tariff returns; without enforced caps the
    // formerly free row is planned like any other paid model.
    const closed = buildMonthPlan({ models: input.models, plan: input.plan, nowMs: Date.parse('2028-01-01T00:00:00Z') })
    const row = closed.rows.find(entry => entry.id === 'subq-savant-1.4')!
    expect(row.free).toBeUndefined()
    expect(row.excluded).toBeUndefined()
  })

  it('hides a model whose own tier list leaves this tier out', () => {
    // The catalog is explicit here, so it outranks a cap the tier happens to
    // publish: a Max-only model is not part of the Go plan.
    const plan = buildMonthPlan({
      models: [{ id: 'flash', name: 'Flash', price: flash, planCodes: ['max'] }],
      plan: 'go',
      allowances: { enforced: true, caps: { go: { flash: 100 } }, requests: {} },
    })
    expect(plan.rows.find(entry => entry.id === 'flash')?.excluded).toBe(true)
  })

  it('falls back to the caps when the catalog names no tier', () => {
    // Most rows publish an empty list even though the pricing page lists them on
    // every plan, so an empty list must not mean "included in nothing".
    const plan = buildMonthPlan({
      models: [{ id: 'flash', name: 'Flash', price: flash, planCodes: [] }],
      plan: 'go',
      allowances: { enforced: true, caps: { go: { flash: 100 } }, requests: {} },
    })
    expect(plan.rows.find(entry => entry.id === 'flash')?.excluded).toBeUndefined()
  })

  it('ignores a stale allocation on an excluded row but keeps its pinned spend', () => {
    // An allocation can outlive the row's eligibility (caps arriving late, a
    // tier switch); the totals must not let it claim pool the tier cannot
    // spend, while spend already made stays spoken for.
    const rows = [
      { ...base, capUsd: undefined, excluded: true, pinned: true, pinnedUsd: 10 },
      { id: 'haiku', name: 'Haiku', requestUsd: 0.00215, capUsd: 20, pinned: false, pinnedUsd: 0 },
    ]
    const allocations = { flash: 50, haiku: 10 }
    // Only the $10 pinned (pool rate) and Haiku's $10 of $20 count: 0.1 + 0.5.
    expect(totalShare(rows, allocations, 100)).toBeCloseTo(0.6, 6)
    expect(maxAllocation(rows, allocations, 100, 'haiku')).toBe(18)
    const segments = planSegments(rows, allocations, 100)
    expect(segments.filter(segment => segment.id === 'flash')).toHaveLength(1)
    expect(segments.find(segment => segment.id === 'flash')!.pinned).toBe(true)
    // Pinned requests count; the stale $50 allocation's do not.
    expect(totalPlannedRequests(rows, allocations)).toBe(Math.floor(10 / 0.00207) + Math.floor(10 / 0.00215))
  })

  it('never lets an unlisted row be allocated', () => {
    const rows = [{ ...base, capUsd: 100, pinned: true, pinnedUsd: 5, unlisted: true }]
    expect(maxAllocation(rows, {}, 100, 'flash')).toBe(0)
    expect(clampAllocation(rows, {}, 100, 'flash', 10)).toBe(0)
  })

  it('survives unusable usage figures instead of planning with NaN', () => {
    const plan = buildMonthPlan({
      models: [{ id: 'flash', name: 'Flash', price: flash }],
      usage: { spentUsd: Number.NaN, poolUsd: Number.NaN },
      plan: 'go',
    })
    expect(plan.spentUsd).toBe(0)
    expect(plan.poolUsd).toBe(120)
    expect(totalShare(plan.rows, { flash: 10 }, plan.poolUsd)).toBeCloseTo(10 / 120, 6)
  })

  it('plans a duplicated catalog id once, not twice', () => {
    // Two rows with one id would share an allocation and a React key, and
    // count the model's spend twice in every total.
    const plan = buildMonthPlan({
      models: [
        { id: 'flash', name: 'Flash', price: flash },
        { id: 'flash', name: 'Flash again', price: flash },
      ],
      usage: { spentUsd: 10, poolUsd: 100, modelWindows: [{ model: 'flash', used: 3 }] },
    })
    expect(plan.rows.filter(row => row.id === 'flash')).toHaveLength(1)
    expect(totalShare(plan.rows, {}, plan.poolUsd)).toBeCloseTo(0.1, 6)
  })
})
