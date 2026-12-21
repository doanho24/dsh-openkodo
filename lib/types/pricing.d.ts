/** OpenKodo public-catalog tariffs, normalized to US dollars per million tokens. */
import type { KodoModelPrice } from './contracts.ts';
export { validReleaseDate } from './contracts.ts';
/**
 * Whether a tariff charges nothing at all.
 *
 * A free model still draws on the plan's request budget, so the console and the
 * picker say "free" instead of a multiplier of `0.00×`.
 * @param price - the normalized tariff, when the model published one.
 * @returns whether both input and output are published as zero.
 */
export declare function isFreeTariff(price: KodoModelPrice | undefined): boolean;
/** Milliseconds of a valid `free_until` instant, when published. */
export declare function freeUntilMs(price: KodoModelPrice | undefined): number | undefined;
/**
 * Whether the gateway currently charges nothing for this model: either every
 * rate is zero, or its published free-until window has not elapsed yet.
 * @param price - the normalized tariff, when the model published one.
 * @param nowMs - clock used to decide whether a `free_until` window is active.
 * @returns whether the model is free right now.
 */
export declare function isCurrentlyFree(price: KodoModelPrice | undefined, nowMs?: number): boolean;
/**
 * Whether `nowMs` falls inside OpenKodo's published DeepSeek peak windows:
 * Monday–Friday 01:00–04:00 and 06:00–10:00 UTC. Weekends are off-peak all day.
 * ponytail: Chinese public holidays are not modelled; a weekday holiday can read
 * as peak until a holiday calendar is published alongside the tariff.
 */
export declare function isPeakTime(nowMs?: number): boolean;
/** A tariff's rates, without the metadata fields that describe promotions or tiers. */
export interface KodoTokenRates {
    input: number;
    output: number;
    cacheRead: number;
    cacheWrite: number;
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
export declare function effectiveRates(price: KodoModelPrice, nowMs?: number): KodoTokenRates;
/** The peak-window rates a model publishes, when it has a peak factor. */
export declare function peakRates(price: KodoModelPrice | undefined): KodoTokenRates | undefined;
/**
 * Whether the tariff advertises a promotional discount, either by publishing
 * the percentage or by listing higher rates than the ones currently charged.
 */
export declare function isDiscounted(price: KodoModelPrice | undefined): boolean;
/**
 * The promotional discount to show for a tariff: the published percentage, or
 * the saving implied by the list rates when only those are supplied.
 * @returns the percentage in (0, 100], or undefined when there is no discount.
 */
export declare function discountPercentOf(price: KodoModelPrice | undefined): number | undefined;
/**
 * Read one public-catalog row's text tariff.
 *
 * A tariff is display-and-estimate only: a malformed row drops the price, never
 * the model. Cache reads fall back to zero, which the estimator reads as "no
 * published cache discount" and prices at the input rate.
 * @param row - one `models[]` entry of `GET /api/public/models`.
 * @returns the normalized tariff, or undefined when input or output is unusable.
 */
export declare function readModelCost(row: Record<string, unknown>): KodoModelPrice | undefined;
