import { type en } from './presentation.ts';
import type { KodoAccountsActions, KodoAccountsState, OpenKodoModelLimit, OpenKodoModelLimits, OpenKodoModels, TextField, EditableField, OpenKodoSectionFace, OpenKodoSectionState } from './controller.ts';
import { type ConnectionProbeInput, type ConnectionProbeResult, type KodoUsage, type KodoAllowances, type KodoPlan, type KodoPlanCode } from '../contracts.ts';
import type { InjectFace } from '@deepseek-ai/dsh-client-ui-slots';
export declare function HintMark(props: {
    hint: string;
}): import("react").JSX.Element;
export declare function HintText(props: {
    id: string;
    hint: string;
}): import("react").JSX.Element;
type AccountTranslate = (key: keyof typeof en, params?: Record<string, unknown>) => string;
export declare function AccountsCard({ state, actions, writable, t, locale, fallbackPlan, readAllowances, addRequest, defaultOpen, surface }: {
    state: KodoAccountsState;
    actions: KodoAccountsActions;
    writable: boolean;
    t: AccountTranslate;
    locale?: string;
    fallbackPlan?: KodoPlanCode;
    readAllowances?: () => Promise<KodoAllowances>;
    /**
     * Rising counter from a page-level "Add account" action. The page owns the
     * button, the card owns the editor: asking through a counter keeps one add
     * form (and its draft state) instead of a second copy on the page.
     */
    addRequest?: number;
    /** The console page shows the rows by default; the settings section keeps its fold. */
    defaultOpen?: boolean;
    /** Settings keeps the hairline card; the console page draws a real card. */
    surface?: 'settings' | 'page';
}): import("react").JSX.Element;
type ModelTranslate = (key: keyof typeof en, params?: Record<string, unknown>) => string;
export declare function hasCapacityOverride(limit: OpenKodoModelLimit | null | undefined): boolean;
type ModelSortMode = 'default' | 'requests' | 'context' | 'release';
type ModelFilterMode = 'all' | 'enabled' | 'disabled' | 'new' | 'custom' | 'deprecated';
interface BatchUndoState {
    keys: readonly string[];
    restoreTo: boolean;
    action: 'enable' | 'disable';
    count: number;
}
interface ModelViewState {
    query: string;
    filter: ModelFilterMode;
    sortMode: ModelSortMode;
    batchUndo: BatchUndoState | null;
    setQuery: (next: string) => void;
    setFilter: (next: ModelFilterMode) => void;
    setSortMode: (next: ModelSortMode) => void;
    setBatchUndo: (next: BatchUndoState | null) => void;
}
/** Every control here applies immediately; the editor only stages what the
 *  reader is still typing (Capacity commits a settled value). */
export declare function ModelEditor({ models, draft, modelVisibility, t, locale, disabled, visibilitySaving, onEdit, onModelEnabled, plan, usage, view }: {
    models: OpenKodoModels;
    draft: OpenKodoModelLimits;
    modelVisibility: Readonly<Record<string, boolean>>;
    t: ModelTranslate;
    locale?: string;
    disabled: boolean;
    visibilitySaving: boolean;
    onEdit: (next: OpenKodoModelLimits) => void;
    onModelEnabled: (id: string | readonly string[], enabled: boolean) => void;
    plan?: KodoPlan;
    /** Live usage of the active account, for the per-model 5-hour request guardrail. */
    usage?: KodoUsage;
    view?: ModelViewState;
}): import("react").JSX.Element;
export type { OpenKodoSectionState } from './controller.ts';
/** Section copy lookup, including the optional `{name}` template params. */
type SectionTranslate = (key: keyof typeof en, params?: Record<string, unknown>) => string;
/** Injected dependencies of {@link OpenKodoSection} (slot `inject`). */
export interface OpenKodoSectionInjected extends OpenKodoSectionFace {
    /** Section copy. */
    t: SectionTranslate;
    /** Read at render time because the Host caches injected values across locale changes. */
    getLocale?: () => string;
    /**
     * Opens the full sidebar page from the settings section. Optional: hosts that
     * never register the page simply leave the secondary button out.
     */
    openPage?: () => void;
    /** Safely probes gateway reachability from the Host without exposing credentials. */
    probeConnection?: (input: ConnectionProbeInput) => Promise<ConnectionProbeResult>;
    /** Reads the public plan catalog so the selector follows the gateway's current tiers. */
    readAllowances?: () => Promise<KodoAllowances>;
}
/** Props delivered by the slot outlet: the inject face spread flat. */
export type OpenKodoSectionProps = Partial<InjectFace<OpenKodoSectionInjected>>;
/**
 * The Appearance tab's card, organized into two clear domains:
 * 1) Conversation input bar (display mode + causal muted style/sandbox grid + border),
 * 2) Sidebar & model picker toggles.
 * One native theme follows the Host tokens, so there is no theme picker here.
 */
export declare function AppearanceSettings({ state, t, disabled, saving, onEdit, resetField, surface }: {
    state: OpenKodoSectionState;
    t: SectionTranslate;
    disabled: boolean;
    saving: boolean;
    onEdit: (field: TextField, text: string) => void;
    resetField: (field: EditableField) => void;
    surface?: 'settings' | 'page';
}): import("react").JSX.Element;
/**
 * The Advanced tab's card: connection overrides, cache/timeout tuning and the
 * image budget, closed by the reset-all row. Extracted from `Loaded` unchanged
 * so the full page can carry the same fields.
 */
export declare function AdvancedSettings({ state, t, locale, disabled, saving, invalidLabel, edit, resetField, probeConnection, surface }: {
    state: OpenKodoSectionState;
    t: SectionTranslate;
    locale?: string;
    disabled: boolean;
    saving: boolean;
    invalidLabel: string;
    edit: (field: TextField, text: string) => void;
    resetField: (field: EditableField) => void;
    probeConnection?: (input: ConnectionProbeInput) => Promise<ConnectionProbeResult>;
    surface?: 'settings' | 'page';
}): import("react").JSX.Element;
/**
 * The Models tab's card: the catalog status, the batch menu and the capacity
 * editor. The catalog is one merged listing (the account's models enriched by
 * the public catalog), so there are no source tabs.
 */
export declare function ModelsSettings({ state, t, locale, disabled, onEdit, setModelEnabled, loadModels, surface }: {
    state: OpenKodoSectionState;
    t: SectionTranslate;
    locale?: string;
    disabled: boolean;
    onEdit: (value: OpenKodoModelLimits) => void;
    setModelEnabled: (id: string | readonly string[], next: boolean) => void;
    loadModels: () => void;
    surface?: 'settings' | 'page';
}): import("react").JSX.Element;
/**
 * Render the OpenKodo settings page.
 * @param props - locale copy, the page snapshot, and its form actions.
 * @returns the section.
 */
export declare function OpenKodoSection(props: OpenKodoSectionProps): import("react").JSX.Element | null;
