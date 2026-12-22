/** The catalog badge shown beside OpenKodo models in the picker. */
import { type AccountSettings, type KodoModel, type KodoPlan, type KodoPlanCode } from './contracts.ts';
export type CatalogBadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'free';
/** The tones the Host's own catalog understands; it predates "free". */
export type HostBadgeTone = Exclude<CatalogBadgeTone, 'free'>;
/**
 * The badge as the Host's catalog declares it.
 *
 * `LlmModelInfo.badge` on DSH 0.2.2+ is `{ text, tone }` with a four-value tone
 * union, so the plugin's own `free` tone cannot travel through it: a published
 * badge is restated in the Host's vocabulary before it leaves the adapter.
 */
export interface HostCatalogBadge {
    text: CatalogBadge['text'];
    tone: HostBadgeTone;
}
export interface CatalogBadge {
    text: string | {
        readonly en: string;
        readonly [locale: string]: string;
    };
    tone: CatalogBadgeTone;
}
/**
 * The badge a zero-priced model carries.
 *
 * `free` is its own tone: the stylesheet draws it in the success colour, which
 * neither "warning" nor "neutral" would. The text is a locale table because the
 * Host publishes this badge on the catalog itself, where no translator exists.
 */
export declare const FREE_CATALOG_BADGE: CatalogBadge;
/** The tier requests are sent with: the selected account's plan, else the profile default. */
export declare function resolveActiveKodoPlan(settings: AccountSettings): KodoPlan;
/** The tier code requests are sent with, preserving newer gateway plan codes. */
export declare function resolveActiveKodoPlanCode(settings: AccountSettings): KodoPlanCode;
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
export declare function resolveModelCatalogBadge(input: {
    model: Pick<KodoModel, 'id' | 'price'>;
    plan: KodoPlan;
    /** Clock deciding the active peak window and limited-time free status. */
    nowMs?: number;
}): CatalogBadge | undefined;
