/** Browser-safe configuration, account metadata and RPC wire contracts. */
import type { RemoteResult, TypertRemoteContribution } from '@deepseek-ai/dsh-typert-protocol';
/** Public DSH route and the private SDK transport have separate identities. */
export declare const PROVIDER_ID = "dsh-openkodo";
export declare const DISPLAY_NAME = "DSH OpenKodo";
export declare const SDK_PROVIDER_ID = "openkodo";
/**
 * OpenKodo's OpenAI-compatible base. The Anthropic-compatible sibling lives on
 * the same origin without the trailing `/v1`, and the plugin usage endpoint on
 * the origin itself.
 */
export declare const DEFAULT_BASE_URL = "https://api.openkodo.ai/v1";
/** Settings namespace this plugin installs and the Web page edits. */
export declare const SETTINGS_NAMESPACE = "llm-openkodo";
/**
 * Loader profile entry id this plugin ships in `cordis.patch.yml`.
 *
 * DSH settings addresses rows by Loader profile entry id: `SettingsDescriptor.ns`
 * is `entry.options.id` in `@deepseek-ai/dsh-settings`, so this must match the
 * `insert[].id` of the shipped profile patch. Renaming that patch id requires
 * renaming this constant.
 */
export declare const PROFILE_ENTRY_ID = "openkodo";
/** Per-model settings and picker switches are keyed by the plain model id. */
export declare function modelSettingsKey(model: {
    id: string;
}): string;
/** Shared by Host validation and the browser form; never echo proxy credentials. */
export declare function assertProxyURL(raw: string | undefined): string;
/** Usage visibility shared by the Host schema and the browser settings. */
export declare const USAGE_DISPLAY_MODES: readonly ["auto", "always", "off"];
export type UsageDisplayMode = typeof USAGE_DISPLAY_MODES[number];
export declare const DEFAULT_USAGE_DISPLAY: UsageDisplayMode;
export declare const USAGE_PILL_STYLES: readonly ["badge", "concentric", "fill", "bars", "rings"];
export type UsagePillStyle = typeof USAGE_PILL_STYLES[number];
export declare const DEFAULT_USAGE_PILL_STYLE: UsagePillStyle;
export declare const DEFAULT_USAGE_PILL_BORDER = true;
/** Default visibility of per-model request estimates in the conversation model selector. */
export declare const DEFAULT_SHOW_MODEL_BADGE = true;
/** OpenKodo subscription tiers this plugin knows the published caps of. */
export declare const KODO_PLANS: readonly ["lite", "go", "pro", "max"];
export type KodoPlan = typeof KODO_PLANS[number];
export declare const DEFAULT_KODO_PLAN: KodoPlan;
/**
 * A tier code as OpenKodo reports it.
 *
 * The known tiers are listed so an editor still completes them, and any other
 * well-formed code is accepted. A plan the gateway adds later must never make
 * this plugin reject a stored account or refuse to load the profile — which is
 * exactly what a closed list did when `lite` appeared: `assertAccounts` threw
 * and every account became unusable.
 */
export type KodoPlanCode = KodoPlan | (string & {});
/** A tier code: lower-case, short, and free of anything that could reach a URL. */
export declare const KODO_PLAN_CODE_PATTERN: RegExp;
/** Whether a value is shaped like a tier code, known or not. */
export declare function isKodoPlanCode(value: unknown): value is KodoPlanCode;
/** Published list prices and credit caps of one tier, in US dollars. */
export interface KodoPlanInfo {
    /** Monthly subscription price. */
    readonly priceUsd: number;
    /** Shared credit pool granted each billing period. */
    readonly monthlyUsd: number;
    /** Rolling 5-hour spend cap. */
    readonly fiveHourUsd: number;
    /** Rolling 7-day spend cap. */
    readonly weeklyUsd: number;
}
/**
 * The pricing page's published caps, read from `GET /api/public/plans`.
 *
 * The usage endpoint reports the caps that actually apply, so these values only
 * back estimates made without live usage and the plan labels shown in the UI.
 * `scripts/check-plans.mjs` diffs this table against that endpoint, because a
 * silent drift here is invisible until a reader's estimate is wrong.
 */
export declare const KODO_PLAN_INFO: Readonly<Record<KodoPlan, KodoPlanInfo>>;
/** Whether a value names a tier whose published caps this plugin knows. */
export declare function isKodoPlan(value: unknown): value is KodoPlan;
/** A plan currently offered by the gateway, with its display name and monthly price. */
export interface KodoPlanOffer {
    code: KodoPlanCode;
    name: string;
    priceUsd: number;
}
/** Plans shown when the gateway cannot be read: the current public tiers, never the legacy Max. */
export declare const FALLBACK_KODO_PLAN_OFFERS: readonly KodoPlanOffer[];
/** Client-safe account metadata. Secrets stay in the host credential service. */
export type KodoAccount = {
    id: string;
    name: string;
    apiKeyEnv: string;
    /**
     * Optional display-only subscription tier used for per-model request estimates.
     * Stored as a code rather than a known tier so a plan added upstream survives
     * a round trip; an unknown code falls back for estimates via {@link accountPlanOf}.
     */
    plan?: KodoPlanCode;
};
/** Resolve one account's display-only tier, falling back to the profile default. */
export declare function accountPlanOf(account: Pick<KodoAccount, 'plan'> | undefined, fallback?: KodoPlan): KodoPlan;
/** The selected account's plan code, including tiers newer than the built-in estimate table. */
export declare function accountPlanCodeOf(account: Pick<KodoAccount, 'plan'> | undefined, fallback?: KodoPlanCode): KodoPlanCode;
export declare const MAX_ACCOUNTS = 20;
/**
 * Upper bound for one configured thinking budget, in tokens. Shared with the
 * browser form so a stored value always fits a model's advertised ceiling while
 * staying far below any tokenizer/timer limit.
 */
export declare const MAX_THINKING_BUDGET_TOKENS = 1000000;
/** Data-only schema shared with the settings client. Budget IDs span 1..1,000,000. */
export declare const REASONING_CHOICE_PATTERN: RegExp;
export interface KodoReasoningChoice {
    id: string;
    name: string;
}
/** Format numeric presets identically in the Host picker and the live settings draft. */
export declare function budgetChoice(tokens: number): KodoReasoningChoice;
export declare const ACCOUNT_REF_PREFIX = "DSH_OPENKODO_ACCOUNT_";
export declare const DEFAULT_ACCOUNT_REF = "OPENKODO_API_KEY";
/** A credential reference is a bare environment variable name, never empty or decorated. */
export declare const ACCOUNT_REF_PATTERN: RegExp;
export interface AccountSettings {
    apiKeyEnv?: string;
    /** Omission/null preserves the legacy credential; an explicit empty list removes all accounts. */
    accounts?: readonly KodoAccount[] | null;
    autoSwitch?: boolean;
    kodoPlan?: KodoPlanCode;
}
export declare function accountRefOf(settings: AccountSettings): string;
/** Promote one account while preserving every other account's relative order. */
export declare function moveAccountFirst(accounts: readonly KodoAccount[], ref: string): readonly KodoAccount[];
/** Read a legacy selection as the first account until the host persists the order. */
export declare function accountsOf(settings: AccountSettings): readonly KodoAccount[];
export declare function assertAccounts(accounts: readonly KodoAccount[] | null | undefined, selectedRef?: string): void;
/** Safe UI notice for a successful request using a fallback account. */
export interface KodoAccountSwitch {
    fromRef: string;
    toRef: string;
    reason: 'quota' | 'rate-limit' | 'credential';
    at: number;
}
/**
 * One model's configured capacities. Every field is optional so a deployment
 * can override only the value it needs. Null explicitly selects the catalog
 * value even when a lower profile/settings layer supplies an override.
 */
export interface OpenKodoModelLimit {
    /** Context window in tokens, overriding what the catalog advertised. */
    contextWindow?: number | null;
    /** Output cap per request, overriding what the catalog advertised. */
    maxTokens?: number | null;
    /** Additional selectable thinking budgets, in tokens; null keeps the standard presets. */
    thinkingBudgets?: number[] | null;
    /** Applied only when the session has no selection. Null leaves the gateway in control. */
    defaultReasoningEffort?: string | null;
}
/** Per-model overrides. A null entry resets all fields for that model. */
export type OpenKodoModelLimits = Record<string, OpenKodoModelLimit | null>;
/** Wire protocols OpenKodo serves for chat models. */
export declare const KODO_PROTOCOLS: readonly ["openai-completions", "openai-responses", "anthropic-messages"];
export type KodoProtocol = typeof KODO_PROTOCOLS[number];
export declare function isKodoProtocol(value: unknown): value is KodoProtocol;
/** Browser-safe retry-policy vocabulary mirroring `@deepseek-ai/dsh-llm`. */
export declare const RETRY_MODES: readonly ["normal", "always"];
export type RetryMode = typeof RETRY_MODES[number];
export declare const DEFAULT_RETRY_MODE: RetryMode;
export declare const DEFAULT_RETRY_MAX_RETRIES = 5;
export declare const DEFAULT_RETRY_INITIAL_DELAY_MS = 500;
/**
 * Match the 1–300s upstream retry delay range. DSH's normal retry mode skips
 * the retry entirely when a provider hint exceeds this cap, so a smaller value
 * turns Cloudflare's 60s 502 retry_after into a failed turn.
 */
export declare const DEFAULT_RETRY_MAX_DELAY_MS = 300000;
export declare const DEFAULT_RETRY_JITTER_RATIO = 0.1;
export declare const DEFAULT_RETRYABLE_CODES: readonly ["EMPTY_RESPONSE", "RATE_LIMIT", "SERVER", "TIMEOUT", "TRANSPORT"];
export interface KodoRetryBackoffConfig {
    initialDelayMs?: number;
    maxDelayMs?: number;
    jitterRatio?: number;
}
export type KodoRetryPolicyConfig = {
    mode: 'normal';
    maxRetries?: number;
    retryableCodes?: string[];
    backoff?: KodoRetryBackoffConfig;
} | {
    mode: 'always';
    backoff?: KodoRetryBackoffConfig;
};
/** Fresh default route retry policy safe for configuration defaults and mutations. */
export declare function defaultKodoRetryPolicy(): KodoRetryPolicyConfig;
export interface ResolvedKodoRetryFields {
    mode: RetryMode;
    maxRetries: number;
    initialDelayMs: number;
    maxDelayMs: number;
    jitterRatio: number;
    retryableCodes: string[];
}
/** Resolve UI-friendly scalar fields from a stored or omitted retry policy. */
export declare function resolveKodoRetryFields(policy?: KodoRetryPolicyConfig): ResolvedKodoRetryFields;
/** Build a valid `KodoRetryPolicyConfig` by patching mode, maxRetries, retryableCodes and/or maxDelayMs onto an existing policy. */
export declare function mergeKodoRetryPolicy(base: KodoRetryPolicyConfig | undefined, patch: {
    mode?: RetryMode;
    maxRetries?: number;
    maxDelayMs?: number;
    retryableCodes?: readonly string[];
}): KodoRetryPolicyConfig;
/** Runtime configuration for one plugin mount. */
export interface OpenKodoConfig {
    /**
     * Master switch. False withdraws the route and its models without unloading
     * the settings page. The route additionally requires a usable configured key.
     */
    enabled: boolean;
    /**
     * Draw the OpenKodo row in the sidebar and expose its console page. Off by
     * default: installing the plugin must not add a permanent sidebar row, so a
     * reader opts in from the settings Overview tab. While off, the page is not
     * registered at all and every "open the console" entry point is hidden.
     */
    sidebarEntry: boolean;
    /** Usage pill visibility; auto follows only the selected OpenKodo route. */
    usageDisplay: UsageDisplayMode;
    /** Show quota in the sidebar independently of the selected conversation model. */
    showSidebarQuota: boolean;
    /** Show per-model request estimates in the conversation model picker. */
    showModelBadge: boolean;
    /** Appearance of the conversation input's quota trigger. */
    usagePillStyle: UsagePillStyle;
    /** Draw an outer border and background frame around the conversation input's quota trigger. */
    usagePillBorder: boolean;
    /** Active OpenKodo subscription tier for per-model request estimates. */
    kodoPlan: KodoPlanCode;
    /** Per-model picker switches; absent entries default to enabled unless deprecated. */
    modelVisibility?: Record<string, boolean>;
    /** Legacy credential reference, kept in sync with the first/current account. */
    apiKeyEnv: string;
    /** The first account is current; subsequent accounts are tried in order. */
    accounts?: KodoAccount[] | null;
    /** Try other saved accounts on quota/credential rejection before any content is emitted. */
    autoSwitch?: boolean;
    /** OpenAI-compatible base URL; usage lives on the same origin. */
    baseURL: string;
    /** Optional HTTP(S) or SOCKS5 proxy; blank uses the default network transport. */
    proxyURL: string;
    /** Request/picker cache lifetime in minutes; explicit discovery bypasses it. */
    refreshMinutes: number;
    /** Largest idle gap between stream events before the request fails. */
    streamIdleTimeoutMs: number;
    /** Bound discovery and each attempt's credential/image preparation. */
    requestPreparationTimeoutMs?: number;
    /** Whole dispatch deadline, including discovery and account fallback. */
    requestTimeoutMs?: number;
    /** Host-executed request retry policy for the route. */
    retryPolicy?: KodoRetryPolicyConfig;
    /** Optional retained image occurrence cap per request; omission or null leaves the count unlimited. */
    maxImages?: number | null;
    /** Request-level bound on base64-encoded image payload, in bytes. */
    maxRequestImageBytes: number;
    /** Total-pixel budget for one request image. */
    requestImagePixelBudget: number;
    /** Raw encoded-byte target for one request image before base64 expansion. */
    requestImageMaxBytes: number;
    /** Per-model capacity overrides; an absent field inherits the catalog value. */
    modelLimits: OpenKodoModelLimits;
    /** Per-model wire protocol overrides; absent entries follow the catalog's protocol choice. */
    modelProtocols: Record<string, KodoProtocol>;
    /**
     * Read `X-OpenKodo-Credits-*` response headers and HTTP trailers so the UI can
     * show what the last request cost. Turning it off sends every request through
     * the standard fetch transport.
     */
    requestCredits: boolean;
}
/** Settings snapshots may omit fields inherited from their base layer. */
export type OpenKodoSettings = Partial<OpenKodoConfig>;
export interface KodoModel {
    id: string;
    name?: string;
    contextWindow?: number;
    maxTokens?: number;
    /** Token budget controls available to this model, including their catalog bounds. */
    reasoningBudget?: ThinkingBudgetRange;
    /** Reasoning effort ids the gateway accepts, in the gateway's own vocabulary (e.g. `none`, `low`, `high`, `max`). */
    reasoningEfforts?: readonly string[];
    /** Validated Host choices for the selected protocol, including usable presets. */
    reasoningChoices?: readonly KodoReasoningChoice[];
    deprecated?: boolean;
    releaseDate?: string;
    /** Input modalities the gateway declares, in {@link INPUT_MODALITIES} order. */
    inputModalities?: readonly InputModality[];
    /** Wire protocol the adapter uses for this model. */
    protocol?: KodoProtocol;
    /** The text tariff the public catalog publishes; absent when it declares none. */
    price?: KodoModelPrice;
    /** Vendor family as published by the public catalog, e.g. `DeepSeek`. */
    family?: string;
    /** The public catalog bills this model only from the credit wallet, never from a plan. */
    walletOnly?: boolean;
    /**
     * Subscription tiers the public catalog says include this model, e.g.
     * `['lite', 'go', 'pro', 'max']`. Empty or absent means the catalog named none:
     * membership then falls back to whether the tier publishes a cap for it.
     *
     * The two disagree for a model the gateway serves at no charge: it belongs to
     * every tier but has no cap, because there is no credit to divide.
     */
    planCodes?: readonly string[];
    /** Capability tokens the public catalog publishes, e.g. `reasoning`, `vision`, `cache`. */
    capabilities?: readonly string[];
    /** Advertised by the gateway but lacking a usable protocol and capability configuration. */
    configurationMissing?: boolean;
    /**
     * The gateway advertises this model but refused to serve it last time it was
     * tried. Absent when nothing has failed; cleared on the next successful reply.
     */
    unavailable?: KodoUnavailableModel;
}
/** A published text tariff in US dollars per million tokens. */
export interface KodoModelPrice {
    input: number;
    output: number;
    cacheRead: number;
    cacheWrite: number;
    /** Rates that replace the base ones above a context threshold, in ascending order. */
    tiers?: readonly KodoModelPriceTier[];
    /** Peak-window multiplier relative to the standard rates (DeepSeek peak hours), when published. */
    peakFactor?: number;
    /** List rates before a promotional discount, when the catalog publishes one. */
    list?: KodoModelListPrice;
    /** Promotional discount percentage applied to the list rates, when positive. */
    discountPercent?: number;
    /** ISO-8601 instant until which the gateway serves this model at no charge. */
    freeUntil?: string;
}
/** Pre-discount standard rates; the gateway publishes no cache-write list rate. */
export interface KodoModelListPrice {
    input: number;
    output: number;
    cacheRead?: number;
}
/** One context-tier tariff; `inputTokensAbove` is the last context still on the previous tier. */
export interface KodoModelPriceTier {
    inputTokensAbove: number;
    input: number;
    output: number;
    cacheRead: number;
    cacheWrite: number;
}
export interface ThinkingBudgetRange {
    min: number;
    max: number;
}
/**
 * A price is display-only: a malformed declaration drops the price, never the
 * model, so one drifted field cannot make the whole listing unusable.
 * @param value - the `price` field of a Host model row.
 * @returns the validated tariff, or undefined when the field is unusable.
 */
export declare function parseKodoModelPrice(value: unknown): KodoModelPrice | undefined;
/**
 * Input modalities this page can name; MIME types are normalized to these tokens.
 */
export declare const INPUT_MODALITIES: readonly ["text", "image", "audio", "video", "pdf"];
export type InputModality = typeof INPUT_MODALITIES[number];
/**
 * Normalize one input-modality array into display order.
 * @param value - the raw gateway declaration or Host response.
 * @returns the declared modalities in {@link INPUT_MODALITIES} order, or
 *   `undefined` when nothing recognizable was declared.
 */
export declare function normalizeInputModalities(value: unknown): readonly InputModality[] | undefined;
/** Calendar dates are supplied without a timezone; compare UTC dates consistently. */
export declare function validReleaseDate(value: unknown): value is string;
/** Last successful check of one catalog source, plus any current refresh failure. */
export interface KodoCatalogSourceStatus {
    readonly updatedAt?: number;
    readonly error?: string;
    readonly warning?: string;
}
/** A failed refresh retains the Host's usable data with an explicit diagnostic. */
export interface KodoModelCatalog {
    readonly models: readonly KodoModel[];
    readonly stale: boolean;
    readonly error?: string;
    /** Optional for clients reading an older Host response. Timestamps are Unix milliseconds. */
    readonly sources?: {
        readonly account: KodoCatalogSourceStatus;
        readonly public: KodoCatalogSourceStatus;
    };
}
/** Missing configuration cannot be enabled; configured models follow explicit switches or lifecycle defaults. */
export declare function isModelEnabled(model: Pick<KodoModel, 'id' | 'deprecated' | 'configurationMissing'>, modelVisibility?: Readonly<Record<string, boolean>>): boolean;
/**
 * Whether the account's plan may call a model.
 *
 * A model listed in any tier's allowance map is plan-gated: only the tiers
 * naming it include it. Models in no tier (free or promo) are not gated here;
 * wallet-only models are excluded by the caller. Unknown plans or unavailable
 * allowance data leave the list untouched.
 */
export declare function isModelInPlan(modelId: string, plan: string | undefined, allowances: KodoAllowances | undefined): boolean;
export declare function isNewModel(model: KodoModel, now?: number): boolean;
export declare function sortModels(models: readonly KodoModel[], now?: number): KodoModel[];
export declare function parseKodoModels(value: unknown): KodoModel[];
export declare function parseKodoModelCatalog(value: unknown): KodoModelCatalog;
/** Input to the connectivity probe; the active account's key authenticates it. */
export interface ConnectionProbeInput {
    baseURL?: string;
    proxyURL?: string;
}
/** Sanitized connectivity probe outcome for one endpoint (never carries credentials). */
export interface ProbeEndpointResult {
    readonly ok: boolean;
    readonly url?: string;
    readonly status?: number;
    readonly latencyMs: number;
    readonly modelCount?: number;
    readonly error?: string;
}
/** Connectivity probe outcomes for the model listing and the usage endpoint. */
export interface ConnectionProbeResult {
    readonly models: ProbeEndpointResult;
    readonly usage: ProbeEndpointResult;
}
export declare function parseConnectionProbeInput(value: unknown): ConnectionProbeInput;
export declare function parseConnectionProbeResult(value: unknown): ConnectionProbeResult;
declare module '@deepseek-ai/dsh-typert-protocol' {
    interface TypertRemoteNamespaceMap {
        openkodoModels: {
            read(): Promise<RemoteResult<KodoModelCatalog>>;
            probe(input: ConnectionProbeInput): Promise<RemoteResult<ConnectionProbeResult>>;
        };
    }
}
export declare const modelsRemote: TypertRemoteContribution;
/** One spend window of the shared credit pool. */
export interface UsageWindow {
    status: 'ok' | 'rate-limited';
    /** Share of the window's cap already spent, 0..100. */
    percent: number;
    /** When the oldest spend in this rolling window ages out; absent while nothing has been spent. */
    resetsAt?: string;
    /** Credits spent in the window, when absolute amounts are known. */
    used?: number;
    /** The window's credit cap, when absolute amounts are known. */
    limit?: number;
}
/** A 5-hour request guardrail, scoped to one model when the gateway says so. */
export interface RequestWindow {
    model?: string;
    used: number;
    limit: number;
    percent: number;
    resetsAt?: string;
}
/** Credits the gateway reported for one finished request of an account. */
export interface KodoRequestCredits {
    /** Credits this request deducted, in US dollars. */
    used: number;
    /** Shared-pool balance after the request, in US dollars. */
    remaining: number;
    /** Model the gateway billed, when it names one. */
    model?: string;
    /** Gateway request id, for support diagnostics. */
    requestId?: string;
    /** Unix milliseconds when the response finished. */
    at: number;
}
export interface KodoUsage {
    /** Opaque Host identity for this endpoint/account; never a credential or its hash. */
    source?: string;
    lastSwitch?: KodoAccountSwitch;
    /** Plan display name reported by OpenKodo, e.g. `Pro`. */
    plan?: string;
    /** Plan code reported by OpenKodo, e.g. `pro`. */
    planCode?: string;
    /** Rolling 5-hour spend window. */
    rolling: UsageWindow;
    /** Rolling 7-day spend window. */
    weekly: UsageWindow;
    /** The current billing period's shared pool. */
    monthly: UsageWindow;
    /** Credits left in the shared pool, including wallet balance beyond the plan grant. */
    balance?: number;
    /** The 5-hour request guardrail with the largest share, when one is active. */
    requests?: RequestWindow;
    /** Every model-scoped 5-hour request guardrail the gateway reports. */
    modelWindows?: readonly RequestWindow[];
    /** Account-wide 5-hour request counters, when reported. */
    requests5h?: {
        used: number;
        limit: number;
    };
    /** When the monthly pool resets. */
    periodEnd?: string;
    /**
     * What the current billing period has used, as the gateway counts it.
     *
     * The windows above answer "how much is left in each rolling window"; this
     * answers "how much has this period consumed in total", which is the figure
     * the console's summary row shows. Absent when the gateway omits `usage`.
     */
    period?: KodoPeriodTotals;
    /** Credits of the most recent finished request, when the gateway reported them. */
    lastRequest?: KodoRequestCredits;
    /**
     * The most recent request failure as structured facts, so the console can say
     * what happened — and whether retrying helps — without parsing a sentence.
     */
    lastFailure?: KodoLastFailure;
}
/** Token usage of one committed assistant reply, attributed to its provider model. */
export interface KodoSessionTurnUsage {
    model: string;
    inputTokens: number;
    outputTokens: number;
    cacheReadTokens: number;
    cacheWriteTokens: number;
}
/** Tokens and requests this plugin has completed in one DSH session. */
export interface KodoSessionUsage {
    sessionId: string;
    requests: number;
    inputTokens: number;
    outputTokens: number;
    cacheReadTokens: number;
    cacheWriteTokens: number;
    /** Per-request rows, so context tiers and peak rates are priced per request. */
    turns: readonly KodoSessionTurnUsage[];
}
/**
 * One billing period's totals, as the gateway counts them.
 *
 * Every field is a whole non-negative count that the gateway reported; nothing
 * here is derived, so the console can present these as the account's own
 * figures rather than the plugin's estimate.
 */
export interface KodoPeriodTotals {
    /** Requests the period has made. */
    requests: number;
    /** Input tokens billed this period, cache reads included as the gateway counts them. */
    inputTokens: number;
    /** Output tokens billed this period. */
    outputTokens: number;
}
/** One recorded request failure, with the model that produced it. */
export interface KodoLastFailure extends KodoFailureFacts {
    model: string;
    /** The provider-neutral failure code for that attempt. */
    code: string;
    /** Unix milliseconds when the failure was observed. */
    at: number;
}
export declare function parseAccountSwitch(value: unknown): KodoAccountSwitch;
/**
 * One request's failure, as structured facts rather than a formatted sentence.
 *
 * A reader diagnosing a failure needs the parts: what the gateway said, whether
 * retrying can help, when, and whether another account would. A single string
 * forces them to parse prose, so every surface that lists a failure reads the
 * fields and formats only what it shows.
 */
export interface KodoFailureFacts {
    /** Upstream HTTP status, when the gateway answered at all. */
    status?: number;
    /** The gateway's own error code, e.g. `provider_not_configured`. */
    upstreamCode?: string;
    /** The gateway's own message, redacted and truncated. */
    upstreamMessage?: string;
    /** Opaque request id, when the gateway reported one; the key to ask support with. */
    requestId?: string;
    /** Retrying the same request may succeed later. */
    retryable: boolean;
    /** When a retry may succeed, in Unix milliseconds; absent when unknown or not retryable. */
    retryAtMs?: number;
    /** The failure concerns the whole account, so another account may serve it. */
    accountScoped: boolean;
    /** The failure concerns this model only, so another model may serve it. */
    modelScoped: boolean;
    /** The provider behind the model is not configured upstream; retrying cannot help. */
    providerUnavailable: boolean;
}
/**
 * Validate one failure fact set off the wire.
 * @param value - the wire value.
 * @returns the validated facts.
 */
export declare function parseFailureFacts(value: unknown): KodoFailureFacts;
/**
 * Validate one recorded failure off the wire.
 * @param value - the wire value.
 * @returns the validated record.
 */
export declare function parseLastFailure(value: unknown): KodoLastFailure;
/**
 * What the gateway said about one model it advertises but cannot serve.
 *
 * OpenKodo lists models in `/v1/models` before the upstream provider behind them
 * is wired up; the route then answers 503 for every request. The plugin records
 * that refusal per model so the console can explain it and the failure is not
 * retried as if it were transient.
 */
export interface KodoUnavailableModel {
    /** Gateway model id. */
    model: string;
    /** Upstream HTTP status of the refusal (503 while a provider is not configured). */
    status: number;
    /** The gateway's own reason, redacted and truncated. */
    reason: string;
    /** Unix milliseconds of the refusal the record came from. */
    at: number;
}
/** Reject missing statistics rather than turning unavailable data into zero. */
/**
 * Validate one billing period's totals off the wire.
 * @param value - the wire value.
 * @returns the validated totals.
 */
export declare function parsePeriodTotals(value: unknown): KodoPeriodTotals;
/** Request counts one tier buys when the whole plan is spent on one model. */
export interface KodoAllowanceRequests {
    /** Requests the rolling 5-hour window allows. */
    fiveHour?: number;
    /** Requests the billing period allows. */
    monthly?: number;
}
/**
 * What one tier may spend on each model, as OpenKodo publishes it.
 *
 * The caps are not independent budgets: every model draws on the one shared
 * pool, and a cap is that model's share of it. Spending half of one model's cap
 * therefore halves what every other model may still spend, which is what the
 * gateway's own planner shows. `enforced` false means the gateway publishes no
 * caps at all, and a model absent from a tier is not included in it.
 */
export interface KodoAllowances {
    /** Whether the gateway enforces per-model allowances. */
    enforced: boolean;
    /** Tier code -> model id -> the most that tier may spend on it, in US dollars. */
    caps: Record<string, Record<string, number>>;
    /** Tier code -> model id -> the requests that cap buys. */
    requests: Record<string, Record<string, KodoAllowanceRequests>>;
    /** Subscription plans currently on sale, in display order. */
    plans?: readonly KodoPlanOffer[];
}
/** Plans to offer in the selector: live catalog when readable, otherwise the public fallback. */
export declare function kodoPlanOffers(allowances: Pick<KodoAllowances, 'plans'> | undefined): readonly KodoPlanOffer[];
/** Selector label for one plan offer. */
export declare function kodoPlanOfferLabel(offer: KodoPlanOffer): string;
/**
 * Whether the account is a funded wallet without a subscription pool.
 *
 * A plan grants a monthly pool, so `monthly.limit` is present; a wallet-only
 * account has no pool limit but carries a positive credit balance. Wallet
 * accounts may pick every model the catalog serves, including wallet-only ones.
 */
export declare function isWalletAccount(usage: Pick<KodoUsage, 'monthly' | 'balance'> | undefined): boolean;
/**
 * Read `GET {origin}/api/public/plans`.
 *
 * The endpoint is public and carries far more than the allowances, so this keeps
 * only the two maps the planner needs and drops anything malformed rather than
 * failing: a planner without caps is still useful, a planner that throws is not.
 * @param value - the parsed response body.
 * @returns the published allowances.
 */
export declare function parseKodoAllowances(value: unknown): KodoAllowances;
export declare function parseKodoUsage(value: unknown): KodoUsage;
export declare function parseKodoSessionUsage(value: unknown): KodoSessionUsage;
declare module '@deepseek-ai/dsh-typert-protocol' {
    interface RemoteErrorDetailsMap {
        'openkodo/usage-unavailable': {
            readonly retryable: boolean;
            readonly retainPrevious: boolean;
            readonly missingCredential?: true;
            /** Upstream HTTP status of a refused usage read, when the gateway answered. */
            readonly status?: number;
            readonly source?: string;
            readonly lastSwitch?: KodoAccountSwitch;
        };
        'openkodo/allowances-unavailable': {
            readonly retryable: boolean;
            readonly retainPrevious: boolean;
            /** Upstream HTTP status of a refused plans read, when the gateway answered. */
            readonly status?: number;
        };
    }
    interface TypertRemoteNamespaceMap {
        openkodoUsage: {
            read(): Promise<RemoteResult<KodoUsage>>;
            readAccount(ref: string): Promise<RemoteResult<KodoUsage>>;
            readAllowances(): Promise<RemoteResult<KodoAllowances>>;
            readSessionUsage(sessionId: string): Promise<RemoteResult<KodoSessionUsage>>;
        };
    }
}
export declare const usageRemote: TypertRemoteContribution;
export type AccountCommand = {
    kind: 'add';
    id: string;
    name: string;
    key: string;
    plan?: KodoPlanCode;
} | {
    kind: 'remove';
    ref: string;
} | {
    kind: 'select';
    ref: string;
} | {
    kind: 'rename';
    ref: string;
    name: string;
} | {
    kind: 'replace-key';
    ref: string;
    key: string;
} | {
    kind: 'move';
    ref: string;
    toIndex: number;
} | {
    kind: 'auto-switch';
    value: boolean;
} | {
    kind: 'set-plan';
    ref: string;
    plan: KodoPlanCode;
};
export declare function parseAccountCommand(value: unknown): AccountCommand;
declare module '@deepseek-ai/dsh-typert-protocol' {
    interface TypertRemoteNamespaceMap {
        openkodoAccounts: {
            execute(command: AccountCommand): Promise<RemoteResult<SettingsWriteResult>>;
            readSession(sessionId: string): Promise<RemoteResult<KodoSessionAccount>>;
            selectSession(sessionId: string, ref: string): Promise<RemoteResult<KodoSessionAccount>>;
        };
    }
}
export interface KodoSessionAccount {
    ref: string;
    notice?: KodoAccountSwitch;
}
export declare const accountsRemote: TypertRemoteContribution;
export type SettingsWriteResult = 'applied' | 'rejected' | 'unknown';
/** A registry owns one contribution per package; mount all plugin endpoints together. */
export declare const kodoRemote: TypertRemoteContribution;
/** Default image budgets, overridable through the adapter configuration. */
export declare const DEFAULT_MAX_REQUEST_IMAGE_BYTES: number;
export declare const DEFAULT_REQUEST_IMAGE_PIXEL_BUDGET: number;
export declare const DEFAULT_REQUEST_IMAGE_MAX_BYTES: number;
