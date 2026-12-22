/** Request snapshots, SDK dispatch, deadlines and seamless account fallback. */
import { type OpenKodoModelLimits, type KodoAllowances, type KodoUsage, type KodoAccountSwitch, type KodoUnavailableModel, type KodoFailureFacts, type KodoModelPrice } from './contracts.ts';
import { type ResolvedRetryPolicy, type GenerateOptions, type ImageAttachmentAccess, type StreamChunk, LlmAdapter, type LlmModelInfo, type LlmResolvedModelInfo } from '@deepseek-ai/dsh-llm';
import type { AttachmentStore, ImageAttachmentRef } from '@deepseek-ai/dsh-attachment';
import type { Api, Model, Provider } from './sdk-types.ts';
import { type OpenKodoConfig } from './config.ts';
import { type CompatibleImageRequestTarget } from './conversion.ts';
import { ProxyTransport } from './transport.ts';
import { type RequestCreditMicros } from './credits.ts';
import { OpenKodoCatalog } from './catalog.ts';
/**
 * Use the model's catalog output capacity unless the caller or settings
 * specify an allowance. Per-model settings continue to cap explicit caller
 * values.
 */
export declare function requestMaxTokens(model: {
    id: string;
    maxTokens: number;
}, limits: OpenKodoModelLimits, requested?: number): number | undefined;
/**
 * The attachment-service bridges one image request reads. Construction-time
 * (context-dependent); the config-dependent policy numbers are merged per
 * request from the current configuration.
 */
export interface OpenKodoImageAccess {
    /** Resolve the optional durable attachment service at request time. */
    resolveAttachments: () => AttachmentStore | undefined;
    /** Bridge one attachment reference into the current model-tool execution world. */
    resolveImageAccess: (attachments: AttachmentStore, ref: ImageAttachmentRef) => ImageAttachmentAccess | undefined;
}
/** Host dependencies used by a single attempt, independent of account selection. */
export interface OpenKodoRequestExecutorOptions {
    /** Resolve the credential reference captured with this call's endpoint; missing must fail loud. */
    resolveApiKey: (config: OpenKodoConfig, signal?: AbortSignal) => Promise<string | undefined>;
    /**
     * Image input machinery; absent refuses image content, which is the posture
     * for direct construction without a durable attachment service behind it.
     */
    imageAccess?: OpenKodoImageAccess;
    /** Observe assistant history degrading to provider-neutral conversion. */
    onReplayDegrade?: (reason: string) => void;
    /**
     * Observe a configured thinking budget that was ignored or clamped for one
     * model. Configured budgets never fail resolution; this is the only visible
     * signal that a stale setting was dropped.
     */
    onModelWarning?: (detail: {
        model: string;
        reason: string;
    }) => void;
    /**
     * Observe the credits the gateway reported for one finished response, with the
     * account that served it. Only reported while `requestCredits` is on.
     */
    onRequestCredits?: (detail: {
        ref: string;
        credits: RequestCreditMicros;
    }) => void;
    /**
     * Observe a model the gateway advertises but refused to serve. Recorded so the
     * settings listing can explain the failure and the console can show it.
     */
    onModelUnavailable?: (detail: KodoUnavailableModel) => void;
    /**
     * Observe one failure as structured facts. The message stays human prose; this
     * carries the parts a reader acts on, and every surface that lists a failure
     * reads these instead of parsing the sentence.
     */
    onFailureFacts?: (detail: {
        model: string;
        code: string;
        facts: KodoFailureFacts;
    }) => void;
    /**
     * The published tariff of one model, for costing a stream the gateway did not
     * price itself. Supplied by the host, which owns the catalog.
     */
    priceOf?: (modelId: string) => KodoModelPrice | undefined;
}
/** Inputs already resolved by the adapter, including one account and the wire session ID. */
export interface OpenKodoRequestSnapshot {
    config: OpenKodoConfig;
    model: Model<Api>;
    provider: Provider;
    sessionId: string;
    apiKey?: string;
}
/** Shares the adapter's transport without owning its lifetime or retrying accounts. */
export declare class OpenKodoRequestExecutor {
    private readonly options;
    private readonly transport;
    constructor(options: OpenKodoRequestExecutorOptions, transport: ProxyTransport);
    /** One account, one SDK attempt; host recovery still owns failures after output. */
    stream(options: GenerateOptions, snapshot: OpenKodoRequestSnapshot): AsyncIterable<StreamChunk>;
    private attempt;
}
/** One request's serving account, with the identity captured before discovery. */
export interface KodoAccountSettlement {
    seq: number;
    generation: number;
    sessionId?: string;
    sessionRevision?: number;
    config: OpenKodoConfig;
    ref: string;
    notice?: KodoAccountSwitch;
}
/** Constructor inputs for {@link OpenKodoAdapter}. */
export interface OpenKodoAdapterOptions extends OpenKodoRequestExecutorOptions {
    /**
     * Transport shared with the Host composition (usage reads, model discovery).
     * Injected ownership stays with the caller: {@link OpenKodoAdapter.dispose}
     * releases only an adapter-created transport.
     */
    transport?: ProxyTransport;
    /** Mount-owned discovery; direct construction supplies its own manager. */
    catalog?: (config: OpenKodoConfig) => OpenKodoCatalog;
    /**
     * The current configuration, re-read at every operation: a settings write
     * reaches the next request without a restart, and one operation never mixes
     * two configuration generations.
     */
    config: () => OpenKodoConfig;
    /** Observe discovery retaining its last successful directory. */
    onFallback?: (detail: {
        url: string;
        error: unknown;
        kept: number;
    }) => void;
    /** Observe chat rows with invalid or unsupported declarations. */
    onOmitted?: (ids: readonly string[]) => void;
    onCatalogWarning?: (warning: string) => void;
    /** Re-read picker models after a background catalog refresh commits. */
    onCatalogRefresh?: () => void;
    /** Published plan allowances; undefined keeps every catalog model selectable. */
    allowances?: () => Promise<KodoAllowances | undefined>;
    /** Current account usage; a funded wallet-only account sees every catalog model. */
    accountUsage?: () => Promise<KodoUsage | undefined>;
    /** Host account-state version for actual requests, captured before asynchronous model discovery. */
    accountGeneration?: () => number;
    sessionAccount?: (sessionId: string, config: OpenKodoConfig) => {
        ref: string;
        revision: number;
    };
    /** Monotonic call sequence shared with the Host so settlement ordering is stable. */
    nextCallSequence?: () => number;
    /** One outcome for both the displayed notice and the persisted selection. */
    onAccountSettled?: (event: KodoAccountSettlement) => void;
    /** Legacy notice observer. Hosts that persist selection should use onAccountSettled. */
    onAccountSwitch?: (notice: KodoAccountSwitch | undefined, config: OpenKodoConfig, seq: number) => void;
}
export declare class OpenKodoAdapter extends LlmAdapter {
    private readonly options;
    private readonly resolveCatalog;
    private readonly transport;
    /** An injected transport is shared with the Host and must not be disposed here. */
    private readonly ownsTransport;
    private readonly requestExecutor;
    /** Per-reference rejection deadlines, isolated by the gateway that rejected it. */
    private readonly rejectedKeys;
    /**
     * Reference updates invalidate rejections from attempts using an older key.
     * Values are globally monotonic epochs, so pruning never reuses a version.
     */
    private readonly credentialVersions;
    private credentialEpoch;
    /** Monotonic sequence of the latest request this adapter started. */
    private callSeq;
    /**
     * Models that refused the Responses protocol. A gateway that advertises
     * `responses` in its public catalog can still refuse the endpoint for one
     * model, so the refusal is remembered and later requests go straight to Chat
     * Completions instead of paying for a rejection per call.
     */
    private readonly responsesUnsupported;
    private nextCallSequence;
    constructor(options: OpenKodoAdapterOptions);
    /**
     * Release this adapter's own resources. The Host composition shares one
     * ProxyTransport across the adapter and its services, so only an
     * adapter-created transport is disposed here.
     */
    dispose(): Promise<void>;
    /**
     * The catalog resolver for one configuration, rebuilding on the facts it
     * owns. Public for the plugin's discovery registration, which resolves the
     * current configuration the same way the adapter does.
     * @param config - the endpoint and refresh interval for the raw catalog.
     * @returns the resolver caching catalog values, independent of deployment limits.
     */
    catalogOf(config: OpenKodoConfig): OpenKodoCatalog;
    providerInfo(provider: string): {
        id: string;
        name: string;
    };
    /**
     * Expose the route's configured retry policy so `@deepseek-ai/dsh-llm-retry`
     * honors longer upstream `Retry-After` delays instead of falling back to the
     * 10s host default.
     */
    providerRetryPolicy(_provider: string): ResolvedRetryPolicy | undefined;
    /**
     * Report the exact request-image projection this route serializes: the
     * configured pixel budget decides the dimensions and the configured
     * encoded-byte target caps the bytes, matching conversion.ts's per-request
     * target. The token meter must price what is sent, not the normalized source.
     * Synchronous by contract; the live configuration is readable without I/O.
     */
    imageRequestTarget(_provider: string, _model: string, image: ImageAttachmentRef): CompatibleImageRequestTarget;
    /**
     * Advertise the route's models, each row with the request estimate it carries
     * right now. `badge` travels only this catalog path: DSH 0.2.2+ hands it to
     * whichever contribution holds the single-occupant model-label slot. An older
     * registry drops the key, and exact-route resolution never carries it into a
     * request.
     */
    listModels(_provider: string): Promise<readonly LlmModelInfo[]>;
    /**
     * The badge publisher for one listing, or undefined while the route publishes
     * none: the reader can turn the per-model estimate off. A published badge
     * would otherwise come straight back through the Host's own label fallback
     * once this plugin vacates the slot.
     */
    private badgePublisherOf;
    resolveModel(_provider: string, model: string, signal?: AbortSignal): Promise<LlmResolvedModelInfo>;
    /** Capture limits and protocol before discovery can yield to a settings update. */
    private modelSnapshot;
    /** Keep capability resolution and eventual dispatch on the same configuration. */
    prepareCall(_provider: string, model: string, signal?: AbortSignal): Promise<{
        model: LlmResolvedModelInfo;
        stream: (options: GenerateOptions) => AsyncIterable<StreamChunk>;
    }>;
    /** Report the same default allowance used by dispatch so the host can budget compaction. */
    private modelInfo;
    stream(options: GenerateOptions): AsyncIterable<StreamChunk>;
    private streamWithSnapshot;
    private dispatch;
    private streamAccounts;
    /**
     * Run one attempt, retrying once on Chat Completions when the Responses
     * protocol is refused before anything was emitted.
     * @param options - the assembled request.
     * @param snapshot - one attempt's account, model and provider.
     * @returns the chunk stream, from the primary protocol or the fallback.
     */
    private attemptWithProtocolFallback;
    /** Every candidate is attempted; the executor resolves each key itself. */
    private accountCandidates;
    /** Drop expired rejections so the maps stay bounded by the recent window. */
    private pruneRejectedKeys;
    private rememberRejectedKey;
    /** A stored change to a reference outranks the gateway's last rejection of it. */
    forgetRejectedKey(ref: string): void;
    /**
     * Keep the version map bounded: account rosters are at most MAX_ACCOUNTS, so
     * only references that are not current accounts can push it over the cap.
     * Those are evicted first; the roster entries are kept. A pruned entry reads
     * as version 0 (unchanged), which cannot falsely match an attempt that saw a
     * real epoch (>= 1); requests started before a reference's first change keep
     * their 0 and are only reachable in the artificial overflow/rename window.
     */
    private pruneCredentialVersions;
}
