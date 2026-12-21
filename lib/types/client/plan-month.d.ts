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
import { type KodoAllowances, type KodoModelPrice, type KodoPlan } from '../contracts.ts';
/** One model the plan can allocate to. */
export interface PlanModel {
    id: string;
    name?: string;
    price?: KodoModelPrice;
    /** Tiers the public catalog says include this model; empty when it named none. */
    planCodes?: readonly string[];
}
/** The period facts a plan is built from; every member may be absent. */
export interface PlanUsage {
    /** Credits the current period has spent, in US dollars. */
    spentUsd?: number;
    /** The period's shared pool, in US dollars; absent for a wallet-only account. */
    poolUsd?: number;
    /** Per-model request counts in the current 5-hour window. */
    modelWindows?: readonly {
        model?: string;
        used: number;
    }[];
}
/** One model's row in the plan. */
export interface PlanRow {
    id: string;
    name: string;
    /** Cost of one standard request; absent without a usable tariff. */
    requestUsd?: number;
    /**
     * The most this tier may spend on the model, in US dollars. Absent when the
     * gateway publishes no caps; zero-cap rows are excluded from the tier instead.
     */
    capUsd?: number;
    /** The tier does not include this model, so it cannot be allocated here. */
    excluded?: boolean;
    /**
     * Whether the period's spend is attributed here. It floors the row at
     * {@link PlanRow.pinnedUsd} and locks its switch; the slider may still add
     * above the floor.
     */
    pinned: boolean;
    /** Attributed period spend in US dollars; zero unless {@link PlanRow.pinned}. */
    pinnedUsd: number;
    /** The model was used but the catalog no longer lists it, so it has no tariff. */
    unlisted?: boolean;
    /**
     * The gateway serves this model at no charge. Its row stays in the plan — the
     * tier does include it — but it consumes no credits, so nothing is allocated
     * to it and its slider is not a budget.
     */
    free?: boolean;
}
export interface MonthPlan {
    rows: readonly PlanRow[];
    /** Credits the plan divides, in US dollars. */
    poolUsd: number;
    /** Credits the period has already spent, in US dollars. */
    spentUsd: number;
    /** Whether the period spent anything at all. */
    hasSpend: boolean;
    /**
     * Whether any spend could not be attributed to a model — no window names one,
     * or the window's counts are all zero. The pinned total then falls short of
     * the period's spend and the reader is told rather than shown a wrong total.
     */
    unattributedUsd: number;
    /** Whether the gateway's per-model caps apply to this plan. */
    capped: boolean;
    /** Share of the pool one 5-hour window may spend, as a percentage. */
    fiveHourPct?: number;
    /** Share of the pool one 7-day window may spend, as a percentage. */
    weeklyPct?: number;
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
export declare function attributePeriodSpend(windows: readonly {
    model?: string;
    used: number;
}[] | undefined, spentUsd: number): {
    attributed: Map<string, number>;
    unattributedUsd: number;
};
/**
 * Build the rows and totals of one month's plan.
 * @param input - the catalog models, the period's usage, the tier and its caps.
 * @returns the plan; rows without a usable tariff are omitted unless they are pinned.
 */
export declare function buildMonthPlan(input: {
    models: readonly PlanModel[];
    usage?: PlanUsage;
    /** Tier whose published pool is used when the account reports none. */
    plan?: KodoPlan;
    /** Per-model caps the gateway publishes; absent when they could not be read. */
    allowances?: KodoAllowances;
    /**
     * Window caps the account actually reports, for the tier it is on. A published
     * cap is a default, not a promise: a promotional account can be granted more.
     */
    windowCaps?: {
        fiveHourUsd?: number;
        weeklyUsd?: number;
    };
    /** Clock deciding whether a limited-time free window is still active. */
    nowMs?: number;
}): MonthPlan;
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
export declare function planShare(row: Pick<PlanRow, 'capUsd' | 'excluded'>, usd: number, poolUsd: number): number;
/** The share of the pool every row's spend adds up to. */
export declare function totalShare(rows: readonly PlanRow[], allocations: Readonly<Record<string, number>>, poolUsd: number): number;
/**
 * The requests figure the planner shows.
 *
 * The gateway's own planner states whole hundreds from about a hundred upward,
 * which keeps a changing figure readable while a slider moves. Below that the
 * exact count is short enough to state in full.
 * @param count - the exact request count.
 * @returns the figure to display.
 */
export declare function displayRequests(count: number): number;
/** One segment of the plan bar: a model's share of the pool. */
export interface PlanSegment {
    id: string;
    /** Share of the pool this segment occupies, 0..1. */
    share: number;
    /** Whether the row is pinned spend rather than a slider allocation. */
    pinned: boolean;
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
export declare function planSegments(rows: readonly PlanRow[], allocations: Readonly<Record<string, number>>, poolUsd: number): PlanSegment[];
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
export declare function maxAllocation(rows: readonly PlanRow[], allocations: Readonly<Record<string, number>>, poolUsd: number, id: string): number;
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
export declare function clampAllocation(rows: readonly PlanRow[], allocations: Readonly<Record<string, number>>, poolUsd: number, id: string, next: number): number;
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
export declare function planRequests(row: Pick<PlanRow, 'requestUsd' | 'capUsd'>, usd: number, published?: number): number | undefined;
/** Total requests a set of allocations funds, pinned spend included. */
export declare function totalPlannedRequests(rows: readonly PlanRow[], allocations: Readonly<Record<string, number>>, publishedRequests?: Readonly<Record<string, number>>): number;
