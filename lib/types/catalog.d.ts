import { type LlmDiscoveredModel } from '@deepseek-ai/dsh-llm';
import type { Api, Model, ModelThinkingLevel, ThinkingBudgets, ThinkingLevelMap, Provider } from './sdk-types.ts';
import { type ThinkingBudgetRange, type OpenKodoModelLimits, type KodoModel, type OpenKodoConfig, type KodoCatalogSourceStatus, type KodoModelCatalog, type KodoProtocol, type ConnectionProbeInput, type ConnectionProbeResult, type ProbeEndpointResult, type KodoUnavailableModel } from './contracts.ts';
import { type ProxyTransport } from './transport.ts';
import type { Context } from '@deepseek-ai/cordis';
import { TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol';
export declare const THINKING_LEVELS: readonly ModelThinkingLevel[];
/** Protocol formats whose switch/budget is understood by pi-ai. */
export declare const NATIVE_THINKING_FLAGS: ReadonlySet<string>;
/** Expose budgets only when the SDK knows where to serialize a numeric limit. */
export declare function supportsThinkingBudget(api: Api, compat: Model<Api>['compat']): boolean;
/** Apply one request's capacities without changing the shared catalog or its fallbacks. */
export declare function withModelLimit(model: Model<Api>, limits: OpenKodoModelLimits): Model<Api>;
export declare function reasoningBudgetRange(model: Model<Api>): ThinkingBudgetRange | undefined;
export declare function unsupportedThinkingLevels(): ThinkingLevelMap;
/**
 * Selectable reasoning choices, configured budgets included. Configured budgets
 * are user data: unusable entries (outside the model's range, non-integers or
 * above {@link MAX_THINKING_BUDGET_TOKENS}) are dropped rather than throwing,
 * so a stale setting can never make its model unresolvable. `onWarning`
 * receives one explanation per dropped entry so the Host can surface it.
 * @param model - model whose selectable reasoning controls are resolved.
 * @param onWarning - optional observer for each ignored configured budget.
 * @returns the selectable thinking choices in display order.
 */
export declare function reasoningChoices(model: Model<Api>, onWarning?: (reason: string) => void): readonly {
    id: string;
    name: string;
}[];
export type ReasoningIntent = {
    kind: 'default';
} | {
    kind: 'off';
} | {
    kind: 'on';
} | {
    kind: 'effort';
    level: Exclude<ModelThinkingLevel, 'off'>;
} | {
    kind: 'budget';
    tokens: number;
    min: number;
};
/**
 * Called after validation against the model's choices.
 * @param model - model that owns the selection.
 * @param level - selected effort id (effort, toggle, off or `budget:N`).
 * @param onWarning - optional observer for one clamped stale budget selection.
 * @returns the serialization intent for the selection.
 */
export declare function reasoningIntent(model: Model<Api>, level: string | undefined, onWarning?: (reason: string) => void): ReasoningIntent;
/**
 * The SDK serializes explicit choices. Default must leave all thinking controls
 * to the service; a switch's On must not acquire an invented effort spelling.
 */
export declare function reasoningRequest(intent: ReasoningIntent): {
    reasoning?: Exclude<ModelThinkingLevel, 'off'>;
    thinkingBudgets?: ThinkingBudgets;
    onPayload: (payload: unknown) => unknown;
};
/** Non-capacity metadata one directory entry publishes to the settings listing. */
export type ModelDetails = Pick<KodoModel, 'releaseDate' | 'inputModalities' | 'reasoningEfforts' | 'family' | 'walletOnly' | 'capabilities' | 'price' | 'protocol' | 'planCodes'>;
export interface ModelDirectory {
    readonly models: ReadonlyMap<string, Model<Api>>;
    readonly details: ReadonlyMap<string, ModelDetails>;
    readonly errors: ReadonlyMap<string, string>;
    readonly warning?: string;
}
/**
 * The endpoint a protocol sends inference to. OpenAI-compatible protocols use
 * the configured base as it stands; the Anthropic SDK appends `/v1/messages`
 * itself, so its base drops the trailing `/v1`.
 * @param api - the wire protocol of one model.
 * @param baseURL - the configured OpenAI-compatible base URL.
 * @returns the model base URL for pi-ai.
 */
export declare function modelBaseURL(api: Api, baseURL: string): string;
/**
 * The model ids one authenticated `GET {baseURL}/models` body advertises.
 * @param body - the parsed listing body.
 * @param onInvalidRows - optional observer for a bounded warning about ignored rows.
 * @returns the distinct advertised ids in listing order.
 */
export declare function readLiveModelIds(body: unknown, onInvalidRows?: (warning: string) => void): readonly string[];
/**
 * Merge the authenticated listing with the public catalog into one directory.
 *
 * The authenticated listing decides *which* models exist; the public catalog
 * supplies price, vendor family, capabilities and the release date, and decides
 * which wire protocol the model speaks. A model without a usable context window
 * or output cap is retained as a diagnostic instead of being served.
 * @param accountBody - the parsed `GET {baseURL}/models` body, when it was read.
 * @param publicBody - the parsed `GET {origin}/api/public/models` body, when it was read.
 * @param baseURL - the configured OpenAI-compatible base URL.
 * @param modelProtocols - per-model protocol overrides from the profile.
 * @param accountAvailable - false when the authenticated listing must not decide membership.
 * @returns the models, their published details and the diagnostics of unusable rows.
 */
export declare function readKodoDirectory(accountBody: unknown, publicBody: unknown, baseURL: string, modelProtocols?: Readonly<Record<string, KodoProtocol>>, accountAvailable?: boolean): ModelDirectory;
export declare const MODEL_LISTING_MAX_BYTES: number;
export interface CachedDirectory {
    readonly body: unknown;
    readonly etag?: string;
    readonly savedAtMs: number;
}
/** The two documents one catalog reads. */
export type CatalogSource = 'account' | 'public';
/**
 * The on-disk cache file of one catalog source. The authenticated listing is
 * scoped to one account reference, so switching accounts never reuses another
 * account's saved document.
 * @param source - which document the path belongs to.
 * @param accountRef - the active account reference, for the account source.
 * @returns an absolute path under `${DSH_HOME}/cache/dsh-openkodo/`.
 */
export declare function catalogCachePath(source: CatalogSource, accountRef?: string): string;
export declare function catalogETag(value: unknown): string | undefined;
export declare function readCatalogCache(path: string, sourceURL: string): Promise<CachedDirectory | undefined>;
export declare function writeCatalogCache(path: string, sourceURL: string, value: CachedDirectory): Promise<boolean>;
export { PROVIDER_ID, DISPLAY_NAME, SDK_PROVIDER_ID, DEFAULT_BASE_URL } from './contracts.ts';
export interface CatalogSnapshot {
    readonly details: ModelDirectory['details'];
    readonly models: ReadonlyMap<string, Model<Api>>;
    readonly unavailable: ReadonlyMap<string, string>;
    readonly provider: Provider;
    readonly live: boolean;
    readonly failure?: unknown;
    readonly warning?: string;
    readonly updatedAtMs?: number;
    readonly fetchedAtMs: number;
    readonly sources: {
        readonly account: KodoCatalogSourceStatus;
        readonly public: KodoCatalogSourceStatus;
    };
}
export interface OpenKodoCatalogOptions {
    /** Successful refresh lifetime in milliseconds. */
    refreshMs: number;
    /** Per-model protocol overrides from the profile. */
    modelProtocols?: Readonly<Record<string, KodoProtocol>>;
    /** Resolve the active account's key for the authenticated listing. */
    resolveApiKey?: () => Promise<string | undefined>;
    /** Active account reference; keys the account disk cache. */
    accountRef?: string;
    /** Observe a refresh retaining its last successful directory. */
    onFallback?: (detail: {
        url: string;
        error: unknown;
        kept: number;
    }) => void;
    /** Observe rows with invalid or unsupported declarations. */
    onOmitted?: (ids: readonly string[]) => void;
    /** Re-read picker models after a background refresh commits. */
    onRefresh?: () => void;
    /** Observe a bounded warning about an incomplete listing. */
    onWarning?: (warning: string) => void;
    /** Injected fetch, used by the proxy transport and by tests. */
    fetcher?: typeof globalThis.fetch;
}
/** One gateway owns its membership, disk caches, validators, refresh and failure backoff. */
export declare class OpenKodoCatalog {
    private readonly options;
    private served;
    private pending;
    private initialized;
    private startupCache;
    private refreshAtMs;
    private failures;
    private readonly baseURL;
    private readonly urls;
    private readonly paths;
    private readonly sources;
    constructor(baseURL: string, options: OpenKodoCatalogOptions);
    /**
     * The last snapshot already discovered, without touching the network.
     *
     * A request path that needs one model's tariff must not start a catalog
     * refresh to get it, so this answers from the snapshot in hand and from the
     * startup cache the restore path loaded.
     * @returns the snapshot, or undefined before the first discovery settles.
     */
    current(): CatalogSnapshot | undefined;
    snapshot(force?: boolean, signal?: AbortSignal): Promise<CatalogSnapshot>;
    private empty;
    private build;
    private restore;
    /** Refresh one source, retaining its last verified document on failure. */
    private refreshSource;
    /** Resolve the active account's key under the same deadline as the listing read. */
    private accountKey;
    private refresh;
    forModel(id: string, signal?: AbortSignal): Promise<CatalogSnapshot>;
}
/**
 * One directory entry in the shape the settings listing and the quota math read.
 * @param snapshot - the catalog snapshot the entry was parsed from.
 * @param model - the parsed directory entry.
 * @returns the model id, name, capacities and declared quota details.
 */
export declare function catalogKodoModel(snapshot: CatalogSnapshot, model: Model<Api>): KodoModel;
/**
 * Discover one catalog's models, forced through the shared refresh.
 * @param catalog - the catalog to interrogate.
 * @param signal - optional caller cancellation. Only this waiter is cancelled;
 *   the shared refresh keeps running for other readers and the next discovery.
 * @returns the discovered models.
 */
export declare function discoverCatalogModels(catalog: OpenKodoCatalog, signal?: AbortSignal): Promise<readonly LlmDiscoveredModel[]>;
/**
 * The settings listing of one catalog: every served model plus the status of
 * each source, so a degraded source is visible instead of silently empty.
 * @param catalog - the catalog to interrogate.
 * @returns the wire shape the browser validates.
 */
export declare function discoverSettingsModels(catalog: OpenKodoCatalog, refusals?: ReadonlyMap<string, KodoUnavailableModel>, limits?: OpenKodoModelLimits): Promise<KodoModelCatalog>;
export interface KodoCatalogManagerOptions {
    transport: ProxyTransport;
    /** Resolve the active account's key for the authenticated listing. */
    resolveApiKey?: (config: OpenKodoConfig) => Promise<string | undefined>;
    onFallback?: (detail: {
        url: string;
        error: unknown;
        kept: number;
    }) => void;
    onOmitted?: (ids: readonly string[]) => void;
    onRefresh?: () => void;
    onWarning?: (warning: string) => void;
}
export declare class KodoCatalogManager {
    private readonly options;
    private current;
    constructor(options: KodoCatalogManagerOptions);
    forConfig(config: OpenKodoConfig): OpenKodoCatalog;
}
/** Probe the authenticated model listing of one base URL. */
export declare function probeKodoModelsEndpoint(rawBaseURL: string, apiKey?: string, fetcher?: typeof globalThis.fetch): Promise<ProbeEndpointResult>;
/** Probe the plugin usage endpoint of one base URL. */
export declare function probeKodoUsageEndpoint(rawBaseURL: string, apiKey?: string, fetcher?: typeof globalThis.fetch): Promise<ProbeEndpointResult>;
export declare class KodoModelsService extends TypertRemoteService {
    private readonly options;
    constructor(ctx: Context, options: {
        catalog: () => OpenKodoCatalog;
        config?: () => OpenKodoConfig;
        transport?: ProxyTransport;
        resolveApiKey?: (config: OpenKodoConfig) => Promise<string | undefined>;
        onRefresh?: () => void;
        /** Per-model refusals the request path recorded, keyed by model id. */
        unavailable?: () => ReadonlyMap<string, KodoUnavailableModel>;
    });
    read(): Promise<KodoModelCatalog>;
    probe(input?: ConnectionProbeInput): Promise<ConnectionProbeResult>;
}
