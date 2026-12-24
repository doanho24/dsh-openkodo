/** Proxy and HTTP transport, cancellation, bounded reads and redacted errors. */
import { buildConnector, type Dispatcher } from 'undici';
import { type KodoFailureFacts, type KodoUnavailableModel } from './contracts.ts';
export declare function isKodoContextCapacityError(detail: string): boolean;
/** Cancel a wait even when an external service does not observe its signal. */
export declare function waitWithSignal<T>(work: () => PromiseLike<T>, signal?: AbortSignal): Promise<T>;
/**
 * Give a connector the proxy host without the brackets `URL.hostname` keeps
 * around IPv6 literals. They are URL syntax: the resolver rejects `[::1]` as a
 * name (`ENOTFOUND` on Linux and macOS).
 */
export declare function bareHostConnector(connector: buildConnector.connector): buildConnector.connector;
/** Per-mount transport. Fetch closures retain their address across settings changes. */
export declare class ProxyTransport {
    private current;
    private readonly retired;
    private disposed;
    forProxy(raw?: string): typeof globalThis.fetch | undefined;
    /**
     * The dispatcher a proxy address resolves to, created on first use.
     *
     * The credits path drives undici's dispatcher API directly, so it needs the
     * same pooled agent the fetch path uses; sharing it keeps one connection pool
     * and one retirement path per address.
     * @param raw - the configured proxy URL; blank selects the direct transport.
     * @returns the dispatcher, or undefined for the direct transport.
     */
    dispatcherFor(raw?: string): Dispatcher | undefined;
    /** Close replaced pools after their in-flight response bodies have finished. */
    private retire;
    /** Unloading the mount cancels remaining requests and releases every pool. */
    dispose(): Promise<void>;
}
/** Describe transport failures without echoing credentials or upstream response text. */
export declare function transportFailure(error: unknown): string;
/** Keep the endpoint useful in diagnostics without user information or query secrets. */
export declare function diagnosticURL(raw: string): string;
/** The caller's signal covers both attempts, the retry delay, and all response reads. */
export declare function fetchJsonResponse(url: string, init: RequestInit, maxBytes: number, encoding?: 'identity' | 'gzip', fetcher?: typeof globalThis.fetch, readError?: (response: Response) => Promise<unknown>): Promise<{
    response: Response;
    body: unknown;
}>;
/** Fetch normally decodes HTTP; only negotiated gzip may recover a raw gzip body (#7). */
export declare function readJsonResponse(response: Response, maxBytes: number, options?: {
    gzip?: boolean;
    signal?: AbortSignal | null;
}): Promise<unknown>;
interface GatewayContextBudget {
    contextWindow?: number;
    maxTokens?: number;
    estimatedContextTokens?: number;
}
export declare function classifyKodoError(status: number, body: string, fallback: string, budget?: GatewayContextBudget): string;
/**
 * Parse delta-seconds or an HTTP-date `Retry-After`, accounting for a server
 * clock when the response supplies one.
 * @param value - the raw `Retry-After` header value, or null when absent.
 * @param now - the local clock in milliseconds.
 * @param serverDate - the response `Date` header, when present.
 * @returns the absolute deadline in milliseconds, or undefined when unusable.
 */
export declare function retryAfterDeadline(value: string | null, now?: number, serverDate?: string | null): number | undefined;
export declare class GatewayDiagnostics {
    private readonly options;
    private retryAt;
    private transportFailed;
    private evidence;
    private code;
    private readonly secrets;
    constructor(options: GatewayContextBudget & {
        provider: string;
        model: string;
        apiKey: string;
        proxyURL?: string;
        fetch?: typeof globalThis.fetch;
    });
    private redact;
    readonly fetch: typeof globalThis.fetch;
    failureCode(fallback: string): Promise<string>;
    /**
     * The gateway's own explanation of why it cannot serve this model right now,
     * when the refusal names a provider it has not configured.
     *
     * OpenKodo lists a model in `/v1/models` before the upstream provider behind
     * it is wired up, then answers every request for it with HTTP 503
     * `provider_not_configured`. That is a standing configuration fact, not a
     * transient outage: retrying the same model or failing over to another account
     * cannot help, so the caller records it and the console explains it.
     * @returns the refusal to record, or undefined for every other failure.
     */
    refusal(): Promise<Omit<KodoUnavailableModel, 'model' | 'at'> | undefined>;
    /**
     * The failure as structured facts.
     *
     * The message keeps the human sentence; this carries the parts a reader acts
     * on — what the gateway returned, whether a retry can help and when, and
     * whether the account or only the model is implicated. Every branch mirrors
     * one recovery path the adapter already takes, so the facts never promise a
     * remedy the code does not attempt.
     * @param code - the provider-neutral failure code for this attempt.
     * @returns the facts, with absent members when the gateway gave no answer.
     */
    failureFacts(code: string): Promise<KodoFailureFacts>;
    /** Upstream retry deadline consumed by the host retry policy and key cooldown. */
    retryDeadline(): number | undefined;
    /** Whether the request never produced an HTTP response at all. */
    get transportFailure(): boolean;
    failureMessage(original: string): Promise<string>;
}
interface UsageErrorOptions {
    apiKey: string;
    baseURL: string;
    proxyURL: string;
    signal: AbortSignal;
}
/** Read only diagnostic text; a slow/broken error body cannot hide its HTTP status. */
export declare function readUsageError(response: Response, options: UsageErrorOptions): Promise<string | undefined>;
export {};
