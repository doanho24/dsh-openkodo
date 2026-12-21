/** Serialized account commands, primary selection and plugin usage reads. */
import { type SettingsWriteResult, type KodoAccountSwitch, type KodoSessionAccount, type AccountCommand, type KodoAllowances, type KodoSessionUsage, type KodoUsage, type KodoLastFailure } from './contracts.ts';
import { type CredentialProvider } from '@deepseek-ai/dsh-credentials';
import type { KodoAccountSettlement } from './adapter.ts';
import { type OpenKodoConfig } from './config.ts';
import type { Context } from '@deepseek-ai/cordis';
import type { SessionEvent, SessionId } from '@deepseek-ai/dsh-session';
import { TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol';
import { ProxyTransport } from './transport.ts';
import type { RequestCreditMicros } from './credits.ts';
export interface AccountSettingsWriter {
    describe(): readonly {
        ns: string;
        revision: number;
        value: unknown;
    }[];
    mutate(ns: string, ops: readonly {
        op: 'set';
        path: string[];
        value: unknown;
    }[], expectedRevision?: number): Promise<unknown>;
}
/** Locate the profile entry that owns this mount's account metadata. */
export declare function accountSettingsRow(settings: AccountSettingsWriter): {
    ns: string;
    revision: number;
    value: unknown;
} | undefined;
export interface AttemptOutcome {
    failure?: {
        code: string;
    };
    emitted: boolean;
    totalTokens: number;
    aborted: boolean;
    hasNext: boolean;
}
/** Switching accounts must never replay output, charged work or model permission failures. */
export declare function accountFallback(outcome: AttemptOutcome): KodoAccountSwitch['reason'] | undefined;
/** Default key cooldown (5 minutes) for quota exhaustion and rejected credentials. */
export declare const REJECTED_KEY_TTL_MS: number;
/** Default key cooldown (15 seconds) for transient HTTP 429 rate limits without a Retry-After header. */
export declare const DEFAULT_RATE_LIMIT_KEY_TTL_MS = 15000;
/** Minimum key cooldown for transient HTTP 429 rate limits. */
export declare const MIN_RATE_LIMIT_KEY_TTL_MS = 1000;
/** Only credential, rate and quota failures cool down a key; PERMISSION_DENIED is model-scoped. */
export declare function isGatewayKeyRejection(failure: {
    code: string;
}): boolean;
/**
 * Compute how long a gateway-rejected key should be cooled down before being
 * retried. Credential and quota rejections use the 5-minute window; transient
 * `RATE_LIMIT` failures honor `providerRetryAfterMs` (defaulting to 15s, bounded
 * to `[1s, 5m]`).
 */
export declare function gatewayKeyRejectionTtlMs(failure: {
    code: string;
    providerRetryAfterMs?: number;
}): number | undefined;
type AccountCredentials = Pick<CredentialProvider, 'describe' | 'resolve' | 'set' | 'unset'>;
/** Profile changes are serialized. Request selections belong to the individual session. */
export declare class KodoAccountManager {
    private readonly config;
    private readonly logger;
    private connection;
    private queue;
    private generation;
    private signature;
    private credentialGeneration;
    private settingsGeneration;
    private latestSeq;
    private notice;
    private sessionRevision;
    private readonly sessions;
    constructor(config: () => OpenKodoConfig, logger: {
        warn(message: string): void;
    });
    connect(settings: AccountSettingsWriter, credentials: AccountCredentials): () => void;
    private enqueue;
    private read;
    private write;
    execute(raw: AccountCommand): Promise<SettingsWriteResult>;
    /**
     * Write one or more profile fields on the same serialized lane as account
     * commands. Used by native surfaces that manage settings the Web UI owns in
     * its own form (model visibility, auto-switch, ...).
     */
    updateProfile(patch: Record<string, unknown>): Promise<SettingsWriteResult>;
    private executeCommand;
    /**
     * The Host announces every revision of this profile entry, including edits
     * made outside this manager (forms, native config, `A -> C -> A` round
     * trips). Counting them keeps `capture()` free of `settings.describe()`,
     * which deep-clones every namespace, on request and usage-poll hot paths.
     */
    settingsChanged(): void;
    /** A freshness fence prevents an old request from overriding a later user choice. */
    capture(): number;
    credentialChanged(): void;
    lastSwitch(): KodoAccountSwitch | undefined;
    sessionAccount(sessionId: string, config?: OpenKodoConfig): KodoSessionAccount & {
        revision: number;
    };
    /** Give a pending dispatch a revision without pinning the default
     * account before settlement or creating state from UI reads. */
    captureSession(sessionId: string, config?: OpenKodoConfig): {
        ref: string;
        revision: number;
    };
    selectSession(sessionId: string, ref: string): KodoSessionAccount;
    removeSession(sessionId: string): void;
    settle(event: KodoAccountSettlement): void;
}
/** The browser sends commands; the host owns credentials and metadata writes. */
export declare class KodoAccountsService extends TypertRemoteService {
    private readonly options;
    constructor(ctx: Context, options: {
        manager: KodoAccountManager;
    });
    execute(command: AccountCommand): Promise<SettingsWriteResult>;
    readSession(sessionId: string): KodoSessionAccount;
    selectSession(sessionId: string, ref: string): KodoSessionAccount;
    private requireOwner;
}
/** OpenKodo allows 60 usage reads a minute per account and caches for ~10 s. */
export declare const USAGE_MIN_INTERVAL_MS = 10000;
interface UsageOptions {
    baseURL: () => string;
    proxyURL?: () => string;
    transport?: ProxyTransport;
    resolveApiKey: (ref?: string) => Promise<string | undefined>;
    activeRef?: () => string;
    accountRefs?: () => readonly string[];
    lastSwitch?: () => KodoAccountSwitch | undefined;
    /** The most recent request failure, for the console's diagnostic line. */
    lastFailure?: () => KodoLastFailure | undefined;
    /** Host session store, when the profile exposes one. */
    sessions?: () => {
        get(id: SessionId): {
            readEvents(): Promise<readonly SessionEvent[]>;
        } | undefined;
    } | undefined;
}
/** Account statistics are fetched on the Host; credentials never enter the browser. */
export declare class KodoUsageService extends TypertRemoteService {
    private readonly options;
    private readonly identities;
    private readonly transport;
    private allowances;
    private allowancesUntil;
    constructor(ctx: Context, options: UsageOptions);
    read(): Promise<KodoUsage>;
    readAccount(ref: string): Promise<KodoUsage>;
    /** Token usage of this plugin's committed replies in one DSH session. */
    readSessionUsage(sessionId: string): Promise<KodoSessionUsage>;
    /**
     * The per-model spend allowances OpenKodo publishes for every tier.
     *
     * The endpoint is public, carries no account state and changes only when the
     * gateway re-publishes its plans, so one answer is reused for a long while
     * rather than fetched per page view. A failure keeps the last good answer: a
     * planner showing slightly stale caps is better than one that cannot open.
     * @returns the published allowances.
     */
    readAllowances(): Promise<KodoAllowances>;
    /**
     * Record what the gateway said one finished request cost.
     *
     * The value arrives between quota reads, so the pool balance is patched into
     * the last reading instead of forcing another upstream call; the next read
     * inside the spacing window then returns the patched snapshot, and a later one
     * refreshes the rolling windows from upstream.
     * @param ref - the account that served the request.
     * @param credits - the amounts the gateway reported, in micro-credits.
     */
    recordRequestCredits(ref: string, credits: RequestCreditMicros): void;
    private readRef;
    private fetchUsage;
}
export {};
