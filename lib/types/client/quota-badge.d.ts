import { type KodoModel, type KodoPlan } from '../contracts.ts';
import { type en } from './presentation.ts';
export type BadgeTranslate = (key: keyof typeof en, params?: Record<string, unknown>) => string;
export { resolveActiveKodoPlan } from '../model-badge.ts';
export interface ModelRequestBadge {
    readonly text: string;
    readonly title: string;
    readonly ariaLabel: string;
    readonly tone: 'neutral' | 'warning' | 'free' | 'peak';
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
export declare function resolveModelRequestBadge(input: {
    model: Pick<KodoModel, 'id' | 'price'>;
    plan: KodoPlan;
    t: BadgeTranslate;
    locale?: string;
    /** Clock deciding the active peak window and limited-time free status. */
    nowMs?: number;
}): ModelRequestBadge | undefined;
/**
 * Subscribe to a clock that ticks at each UTC hour boundary — covering UTC
 * midnight for the seven-day NEW badge and the 01:00/04:00/06:00/10:00 peak
 * transitions — and whenever the document regains visibility.
 * @returns the current time in milliseconds.
 */
export declare function useUtcDayClock(): number;
