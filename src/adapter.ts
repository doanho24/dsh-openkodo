/** Request snapshots, SDK dispatch, deadlines and seamless account fallback. */
import {
  type OpenKodoModelLimits,
  type KodoAllowances,
  type KodoUsage,
  isModelEnabled,
  isModelInPlan,
  isWalletAccount,
  accountsOf,
  accountRefOf,
  type KodoAccountSwitch,
  modelSettingsKey,
  defaultKodoRetryPolicy,
  type KodoUnavailableModel,
  type KodoFailureFacts,
  type KodoModelPrice,
} from './contracts.ts'
import { resolveActiveKodoPlan, resolveActiveKodoPlanCode, resolveModelCatalogBadge, type HostBadgeTone, type HostCatalogBadge } from './model-badge.ts'
import { normalizeContext } from 'openkodo-pi-ai'
import { estimateContextTokens } from 'openkodo-pi-ai/utils/estimate'
import {
  LlmError,
  attributionHeaders,
  contentHasImage,
  resolveRetryPolicy,
  type ResolvedRetryPolicy,
  type GenerateOptions,
  type ImageAttachmentAccess,
  type StreamChunk,
  LlmAdapter,
  ReasoningEffortId,
  type LlmModelInfo,
  type LlmResolvedModelInfo,
} from '@deepseek-ai/dsh-llm'
import type { AttachmentStore, ImageAttachmentRef } from '@deepseek-ai/dsh-attachment'
import { deadline, idleWatchdog, timeoutOf } from '@deepseek-ai/dsh-timeout'
import type { Api, Model, Provider } from './sdk-types.ts'
import {
  type OpenKodoConfig,
  DEFAULT_REQUEST_PREPARATION_TIMEOUT_MS,
  assertBaseURL,
  DEFAULT_REQUEST_TIMEOUT_MS,
} from './config.ts'
import {
  toPiContext,
  toStreamChunks,
  piContextUsageKey,
  requestImageTargetFor,
  type CompatibleImageRequestTarget,
  type PiImageRequestContext,
} from './conversion.ts'
import { GatewayDiagnostics, waitWithSignal, ProxyTransport } from './transport.ts'
import { estimateRequestCostUsd, type RequestTokens } from './quota-estimate.ts'
import { creditObservingFetch, type FetchLike, type RequestCreditMicros } from './credits.ts'
import {
  reasoningChoices,
  withModelLimit,
  reasoningIntent,
  reasoningRequest,
  PROVIDER_ID,
  DISPLAY_NAME,
  OpenKodoCatalog,
  type CatalogSnapshot,
  catalogKodoModel,
  KodoCatalogManager,
} from './catalog.ts'
import { createHash, randomUUID } from 'node:crypto'
import {
  accountFallback,
  gatewayKeyRejectionTtlMs,
} from './accounts.ts'

/**
 * Bound for the per-reference rejection map. Only account references are ever
 * attempted (the roster is capped at MAX_ACCOUNTS), so this cap is defensive:
 * expired entries are pruned first, and the cap only evicts under artificial
 * reference churn.
 */
const MAX_REJECTED_KEY_REFS = 64

/**
 * Bound for {@link OpenKodoAdapter.credentialVersions}. Account rosters are
 * capped at MAX_ACCOUNTS, so the map only exceeds this under credential events
 * for references that are not current accounts.
 */
const MAX_CREDENTIAL_VERSIONS = 64

/** Diagnostics observers must never turn a working request into a failure. */
function observe(observer: (() => void) | undefined): void {
  if (observer === undefined) return
  try { observer() } catch { /* Diagnostics cannot fail a request. */ }
}

/**
 * Use the model's catalog output capacity unless the caller or settings
 * specify an allowance. Per-model settings continue to cap explicit caller
 * values.
 */
export function requestMaxTokens(
  model: { id: string; maxTokens: number },
  limits: OpenKodoModelLimits,
  requested?: number,
): number | undefined {
  const configured = limits[modelSettingsKey(model)]?.maxTokens ?? undefined
  const allowance = configured === undefined ? requested : Math.min(requested ?? configured, configured)
  return allowance ?? model.maxTokens
}

/**
 * The attachment-service bridges one image request reads. Construction-time
 * (context-dependent); the config-dependent policy numbers are merged per
 * request from the current configuration.
 */
export interface OpenKodoImageAccess {
  /** Resolve the optional durable attachment service at request time. */
  resolveAttachments: () => AttachmentStore | undefined
  /** Bridge one attachment reference into the current model-tool execution world. */
  resolveImageAccess: (attachments: AttachmentStore, ref: ImageAttachmentRef) => ImageAttachmentAccess | undefined
}

/** Host dependencies used by a single attempt, independent of account selection. */
export interface OpenKodoRequestExecutorOptions {
  /** Resolve the credential reference captured with this call's endpoint; missing must fail loud. */
  resolveApiKey: (config: OpenKodoConfig, signal?: AbortSignal) => Promise<string | undefined>
  /**
   * Image input machinery; absent refuses image content, which is the posture
   * for direct construction without a durable attachment service behind it.
   */
  imageAccess?: OpenKodoImageAccess
  /** Observe assistant history degrading to provider-neutral conversion. */
  onReplayDegrade?: (reason: string) => void
  /**
   * Observe a configured thinking budget that was ignored or clamped for one
   * model. Configured budgets never fail resolution; this is the only visible
   * signal that a stale setting was dropped.
   */
  onModelWarning?: (detail: { model: string; reason: string }) => void
  /**
   * Observe the credits the gateway reported for one finished response, with the
   * account that served it. Only reported while `requestCredits` is on.
   */
  onRequestCredits?: (detail: { ref: string; credits: RequestCreditMicros }) => void
  /**
   * Observe a model the gateway advertises but refused to serve. Recorded so the
   * settings listing can explain the failure and the console can show it.
   */
  onModelUnavailable?: (detail: KodoUnavailableModel) => void
  /**
   * Observe one failure as structured facts. The message stays human prose; this
   * carries the parts a reader acts on, and every surface that lists a failure
   * reads these instead of parsing the sentence.
   */
  onFailureFacts?: (detail: { model: string; code: string; facts: KodoFailureFacts }) => void
  /**
   * The published tariff of one model, for costing a stream the gateway did not
   * price itself. Supplied by the host, which owns the catalog.
   */
  priceOf?: (modelId: string) => KodoModelPrice | undefined
}

/** Inputs already resolved by the adapter, including one account and the wire session ID. */
export interface OpenKodoRequestSnapshot {
  config: OpenKodoConfig
  model: Model<Api>
  provider: Provider
  sessionId: string
  apiKey?: string
}

/** Validate on each protocol attempt. Only stale profile defaults may be ignored. */
function resolveReasoningLevel(
  model: Model<Api>,
  explicit: GenerateOptions['reasoningEffort'],
  limits: OpenKodoModelLimits,
  onWarning: (reason: string) => void,
): string | undefined {
  const effort = explicit ?? limits[modelSettingsKey(model)]?.defaultReasoningEffort
  if (effort == null) return undefined
  if (reasoningChoices(model, onWarning).some(choice => choice.id === effort)) return effort
  if (explicit === undefined) {
    onWarning(`default reasoning effort "${effort}" is unavailable for model "${model.id}" on ${model.api}, using gateway default`)
    return undefined
  }
  throw new LlmError(
    `openkodo model "${model.id}" does not support reasoning effort "${effort}"`,
    'UNSUPPORTED_REASONING_EFFORT',
  )
}

/** Shares the adapter's transport without owning its lifetime or retrying accounts. */
export class OpenKodoRequestExecutor {
  constructor(
    private readonly options: OpenKodoRequestExecutorOptions,
    private readonly transport: ProxyTransport,
  ) {}

  /** One account, one SDK attempt; host recovery still owns failures after output. */
  async *stream(options: GenerateOptions, snapshot: OpenKodoRequestSnapshot): AsyncIterable<StreamChunk> {
    yield* this.attempt(options, snapshot)
  }

  private async *attempt(options: GenerateOptions, snapshot: OpenKodoRequestSnapshot): AsyncIterable<StreamChunk> {
    if (options.stop !== undefined) {
      throw new LlmError('llm-openkodo does not support GenerateOptions.stop', 'UNSUPPORTED_OPTION')
    }
    const { config, provider, model, sessionId } = snapshot
    const maxTokens = requestMaxTokens(model, config.modelLimits, options.maxTokens)
    const reasoning = resolveReasoningLevel(model, options.reasoningEffort, config.modelLimits,
      reason => observe(() => this.options.onModelWarning?.({ model: model.id, reason })))

    const consumer = new AbortController()
    const upstream = options.signal === undefined
      ? consumer.signal
      : AbortSignal.any([options.signal, consumer.signal])
    using watchdog = idleWatchdog(upstream, config.streamIdleTimeoutMs, 'LLM_STREAM_IDLE_TIMEOUT')
    using preparation = deadline(watchdog.signal, config.requestPreparationTimeoutMs ?? DEFAULT_REQUEST_PREPARATION_TIMEOUT_MS, 'LLM_PREPARATION_TIMEOUT')

    try {
      const apiKey = snapshot.apiKey ?? await waitWithSignal(
        () => this.options.resolveApiKey(config, preparation.signal), preparation.signal,
      )
      if (!apiKey) throw new LlmError('llm-openkodo: no credential resolved for the route', 'MISSING_CREDENTIAL')
      // Image gate before any provider I/O: only catalog models declaring the
      // image modality accept one, and converting an attachment requires the
      // durable attachment service this executor was constructed with. The gate
      // rides inside the try so a concurrent caller abort classifies a
      // conversion failure as aborted, like every other conversion fault.
      const containsImage = options.messages.some(message => contentHasImage(message.content))
      if (containsImage && !model.input.includes('image')) {
        throw new LlmError(`openkodo model "${model.id}" does not support image input`, 'UNSUPPORTED_CONTENT')
      }
      let imageRequest: PiImageRequestContext | undefined
      if (containsImage) {
        const access = this.options.imageAccess
        const store = access?.resolveAttachments()
        if (access === undefined || store === undefined) {
          throw new LlmError('llm-openkodo image input requires the durable attachment service', 'UNSUPPORTED_CONTENT')
        }
        imageRequest = {
          attachments: store,
          resolveImageAccess: ref => access.resolveImageAccess(store, ref),
          maxImages: config.maxImages ?? undefined,
          maxRequestImageBytes: config.maxRequestImageBytes,
          requestImagePolicy: {
            maxPixels: config.requestImagePixelBudget,
            maxBytes: config.requestImageMaxBytes,
          },
        }
      }
      // The sync overload converts every message from the session log; the
      // images overload additionally converts attachment references through
      // the mounted attachment service. The degrade observer is isolated: a
      // throwing diagnostic callback must not fail the conversion.
      const onReplayDegrade = this.options.onReplayDegrade === undefined ? undefined
        : (reason: string): void => { observe(() => this.options.onReplayDegrade?.(reason)) }
      const context = await waitWithSignal(() => imageRequest === undefined
        ? Promise.resolve(toPiContext(options, undefined, onReplayDegrade))
        : toPiContext({ ...options, signal: preparation.signal }, imageRequest, onReplayDegrade), preparation.signal)
      preparation[Symbol.dispose]()
      watchdog.signal.throwIfAborted()
      // Direct providers accept a transcript, unlike Models which normalizes
      // Context itself. Preserve prompts and tool declarations on every host.
      const transcript = normalizeContext(context)
      const usageContext = piContextUsageKey(context, options.provider, model.id)
      // Trailers carry the credits of a streamed answer, and the diagnostics
      // layer must still read every response, so the observation wraps the
      // transport underneath it. With the reader's switch off, the request stays
      // on the standard fetch path.
      const servedRef = snapshot.config.apiKeyEnv
      const transported: FetchLike = this.transport.forProxy(config.proxyURL) ?? globalThis.fetch
      // Set once a real credit report arrives, so the token-based estimate below
      // never overwrites a figure the gateway actually charged.
      let creditsReported = false
      const creditedFetch: FetchLike = config.requestCredits === false ? transported
        : creditObservingFetch(
          transported,
          () => this.transport.dispatcherFor(config.proxyURL),
          credits => {
            creditsReported = true
            observe(() => this.options.onRequestCredits?.({ ref: servedRef, credits }))
          },
        )
      // The gateway advertises credit trailers on a stream but does not send
      // them (measured: the chunked body ends with an empty trailer block), so a
      // streamed answer never reports. The response does carry its token usage,
      // so cost the request from the published tariff instead of leaving the
      // History tab and the pool balance frozen.
      const reportEstimatedCredits = (): void => {
        if (creditsReported || config.requestCredits === false) return
        const used = streamedUsage
        if (used === undefined) return
        const price = this.options.priceOf?.(model.id)
        if (price === undefined) return
        const requestUsd = estimateRequestCostUsd(price, {
          input: used.inputTokens,
          // The gateway reports the cached portion only when it is non-zero.
          cacheRead: used.cacheReadTokens ?? 0,
          output: used.outputTokens,
        })
        if (requestUsd === undefined) return
        const usedMicros = Math.round(requestUsd * 1_000_000)
        if (!Number.isSafeInteger(usedMicros) || usedMicros <= 0) return
        creditsReported = true
        observe(() => this.options.onRequestCredits?.({
          ref: servedRef,
          credits: {
            usedMicros,
            // The pool after this request is unknown without a gateway report;
            // the next quota poll supplies it. `used` is what the history reads.
            remainingMicros: 0,
            model: model.id,
            at: Date.now(),
            estimated: true,
          },
        }))
      }
      const diagnostics = new GatewayDiagnostics({
        provider: String(options.provider), model: model.id, apiKey, proxyURL: config.proxyURL,
        fetch: creditedFetch,
        contextWindow: model.contextWindow, maxTokens: maxTokens ?? model.maxTokens,
        get estimatedContextTokens(): number { return estimateContextTokens(transcript).tokens },
      })
      // GatewayDiagnostics classifies the HTTP response, but the finish failure
      // contract also carries the provider status and Retry-After. Observe the
      // non-ok status here; retryDeadline() already carries the parsed delay.
      const diagnosticsFetch = diagnostics.fetch
      let httpStatus: number | undefined
      const observedFetch: typeof globalThis.fetch = async (input, init) => {
        const response = await diagnosticsFetch(input, init)
        if (!response.ok) httpStatus = response.status
        return response
      }
      const failureFacts = (): { status?: number; providerRetryAfterMs?: number } => {
        const retryAt = diagnostics.retryDeadline()
        const retryAfterMs = retryAt === undefined ? undefined : retryAt - Date.now()
        return {
          ...httpStatus === undefined ? {} : { status: httpStatus },
          ...retryAfterMs === undefined || !Number.isFinite(retryAfterMs) || retryAfterMs <= 0
            ? {} : { providerRetryAfterMs: retryAfterMs },
        }
      }
      const reasoningOptions = reasoningRequest(reasoningIntent(model, reasoning, reason => observe(() => this.options.onModelWarning?.({ model: model.id, reason }))))
      const events = provider.streamSimple(model, transcript, {
        apiKey,
        fetch: observedFetch,
        ...reasoningOptions,
        ...options.temperature === undefined ? {} : { temperature: options.temperature },
        ...maxTokens === undefined ? {} : { maxTokens },
        sessionId,
        signal: watchdog.signal,
        // OpenKodo receives the harness attribution and nothing else: no
        // provider-specific session header and no foreign client identity.
        headers: { ...attributionHeaders() },
        // The agent recovery layer owns visible attempts; one adapter call is
        // one SDK attempt.
        maxRetries: 0,
      })
      const iterator = toStreamChunks(events, model.contextWindow, options.signal, model.id, options.provider, maxTokens, usageContext)[Symbol.asyncIterator]()
      let exhausted = false
      let streamedUsage: { inputTokens: number; outputTokens: number; cacheReadTokens?: number } | undefined
      try {
        while (true) {
          const result = await waitWithSignal(() => watchdog.next(iterator), watchdog.signal)
          if (timeoutOf(watchdog.signal, 'LLM_REQUEST_TIMEOUT')) throw new LlmError('openkodo whole request timeout', 'TIMEOUT')
          if (timeoutOf(watchdog.signal, 'LLM_STREAM_IDLE_TIMEOUT') !== undefined) {
            throw new LlmError('openkodo stream idle timeout', 'TIMEOUT')
          }
          if (result.done) {
            exhausted = true
            return
          }
          const chunk = result.value
          // Remember the reported tokens: if the gateway never sends the credit
          // trailers it advertises, this is the only way to cost the request.
          if (chunk.type === 'usage') streamedUsage = chunk.usage
          if (chunk.type === 'finish' && chunk.reason.kind === 'error') {
            const failure = chunk.reason.failure
            const message = await waitWithSignal(() => diagnostics.failureMessage(failure.message), watchdog.signal)
            const code = await waitWithSignal(() => diagnostics.failureCode(failure.code), watchdog.signal)
            // Remember a model the gateway refuses to serve at all, so the next
            // list explains it instead of leaving the reader with a raw 503.
            const refusal = await waitWithSignal(() => diagnostics.refusal(), watchdog.signal)
            if (refusal !== undefined) {
              observe(() => this.options.onModelUnavailable?.({ model: model.id, at: Date.now(), ...refusal }))
            }
            // The same failure as structured facts, so a diagnostic surface can
            // say what happened, whether a retry helps and when, without parsing
            // the sentence above.
            const facts = await waitWithSignal(() => diagnostics.failureFacts(code), watchdog.signal)
            observe(() => this.options.onFailureFacts?.({ model: model.id, code, facts }))
            const finished: StreamChunk = { ...chunk, reason: options.signal?.aborted
              ? { kind: 'aborted', failure: { code: 'ABORTED', message: 'openkodo request aborted by caller' } }
              : { ...chunk.reason, failure: { ...chunk.reason.failure, message, code, ...failureFacts() } } }
            yield finished
          } else {
            // A successful finish is the last chance to cost the request: if the
            // gateway never sent its credit trailers, the tokens above are all
            // there is, and without this the history would stay empty forever.
            if (chunk.type === 'finish') reportEstimatedCredits()
            yield chunk
          }
        }
      } finally {
        if (!exhausted) {
          consumer.abort('openkodo stream consumer stopped')
          try {
            void iterator.return(undefined).catch(() => {})
          } catch (_abortedSdkTeardown) {
            // The stable signal already owns SDK termination; return-time abort cannot add an outcome.
          }
        }
      }
    } catch (error: unknown) {
      if (timeoutOf(preparation.signal, 'LLM_PREPARATION_TIMEOUT')) {
        throw new LlmError('openkodo credential/image preparation timeout', 'TIMEOUT', { cause: error })
      }
      if (timeoutOf(watchdog.signal, 'LLM_REQUEST_TIMEOUT')) {
        throw new LlmError('openkodo whole request timeout', 'TIMEOUT', { cause: error })
      }
      if (timeoutOf(watchdog.signal, 'LLM_STREAM_IDLE_TIMEOUT') !== undefined) {
        throw new LlmError('openkodo stream idle timeout', 'TIMEOUT', { cause: error })
      }
      if (options.signal?.aborted) {
        throw new LlmError('openkodo request aborted by caller', 'ABORTED', { cause: error })
      }
      throw error
    }
  }
}

/** One request's serving account, with the identity captured before discovery. */
export interface KodoAccountSettlement {
  seq: number
  generation: number
  sessionId?: string
  sessionRevision?: number
  config: OpenKodoConfig
  ref: string
  notice?: KodoAccountSwitch
}

/** Constructor inputs for {@link OpenKodoAdapter}. */
export interface OpenKodoAdapterOptions extends OpenKodoRequestExecutorOptions {
  /**
   * Transport shared with the Host composition (usage reads, model discovery).
   * Injected ownership stays with the caller: {@link OpenKodoAdapter.dispose}
   * releases only an adapter-created transport.
   */
  transport?: ProxyTransport
  /** Mount-owned discovery; direct construction supplies its own manager. */
  catalog?: (config: OpenKodoConfig) => OpenKodoCatalog
  /**
   * The current configuration, re-read at every operation: a settings write
   * reaches the next request without a restart, and one operation never mixes
   * two configuration generations.
   */
  config: () => OpenKodoConfig
  /** Observe discovery retaining its last successful directory. */
  onFallback?: (detail: { url: string; error: unknown; kept: number }) => void
  /** Observe chat rows with invalid or unsupported declarations. */
  onOmitted?: (ids: readonly string[]) => void
  onCatalogWarning?: (warning: string) => void
  /** Re-read picker models after a background catalog refresh commits. */
  onCatalogRefresh?: () => void
  /** Published plan allowances; undefined keeps every catalog model selectable. */
  allowances?: () => Promise<KodoAllowances | undefined>
  /** Current account usage; a funded wallet-only account sees every catalog model. */
  accountUsage?: () => Promise<KodoUsage | undefined>
  /** Host account-state version for actual requests, captured before asynchronous model discovery. */
  accountGeneration?: () => number
  sessionAccount?: (sessionId: string, config: OpenKodoConfig) => { ref: string; revision: number }
  /** Monotonic call sequence shared with the Host so settlement ordering is stable. */
  nextCallSequence?: () => number
  /** One outcome for both the displayed notice and the persisted selection. */
  onAccountSettled?: (event: KodoAccountSettlement) => void
  /** Legacy notice observer. Hosts that persist selection should use onAccountSettled. */
  onAccountSwitch?: (notice: KodoAccountSwitch | undefined, config: OpenKodoConfig, seq: number) => void
}

/** Configuration, model and provider captured together before discovery yields. */
interface OpenKodoModelSnapshot {
  config: OpenKodoConfig
  catalog: CatalogSnapshot
  model: Model<Api>
}

/** Only a request that can settle an account needs an account-state fence. */
interface OpenKodoCallSnapshot extends OpenKodoModelSnapshot {
  generation: number
}

/** One logical call's wire identity, shared by all account attempts and SDK cache keys. */
interface OpenKodoDispatchSnapshot extends OpenKodoCallSnapshot {
  sessionId: string
  routeSessionId?: string
  sessionAccount?: { ref: string; revision: number }
}

interface AccountCandidate {
  ref: string
  apiKey?: string
  credentialVersion: number
  skippedRef?: string
}

/** Reserved output namespace; literal IDs in this namespace must be mapped too. */
const SESSION_HEADER_PREFIX = 'dsh-kodo-session-'

/**
 * Keep visible ASCII IDs unless they occupy the mapped namespace. Hash every
 * other non-empty string without trimming or Unicode normalization, so special
 * IDs survive HTTP serialization without merging distinct conversations.
 * UTF-16LE preserves lone surrogates too; base64url keeps the result under the
 * SDK's 64-character prompt-cache-key limit. Missing IDs get a per-call UUID.
 */
function kodoSessionValue(sessionId: string | undefined): string {
  if (sessionId === undefined || sessionId.length === 0) return randomUUID()
  if (!/[^\x21-\x7e]/.test(sessionId) && !sessionId.startsWith(SESSION_HEADER_PREFIX)) return sessionId
  return SESSION_HEADER_PREFIX + createHash('sha256').update(sessionId, 'utf16le').digest('base64url')
}

/**
 * The OpenKodo route adapter. The catalog snapshot freezes at each operation,
 * so a refresh between two requests never mixes model generations inside one
 * call.
 */
/** A body-level refusal that names which request member it did not accept. */
const REFUSED_MEMBER_REASON = new RegExp([
  // `unsupported parameter: text.format`, `unknown field "foo"`, `invalid option bar`
  String.raw`(?:unsupported|not supported|does not support|unrecognized|unknown|invalid)\s+(?:field|parameter|property|option|argument|key|attribute)\b`,
  // `unsupported 'text.format'`, `unknown "foo"`
  String.raw`(?:unsupported|not supported|unrecognized|unknown|invalid)\s+["'\x60][^"'\x60]+["'\x60]`,
].join('|'), 'i')

/**
 * A Responses refusal that a Chat Completions retry can answer.
 *
 * Only endpoint-level rejections qualify: a missing or unimplemented endpoint,
 * or a body-level rejection that names the member it refused. A bare "unsupported
 * protocol" is a gateway decision about the request as a whole, so retrying it
 * over another wire format would only hide the answer. Account-level failures
 * (authentication, quota, rate limit) and transient ones (server, timeout,
 * abort) keep their own recovery paths.
 * @param failure - the finish failure of one attempt.
 * @returns whether the request may be retried on Chat Completions.
 */
function responsesFallbackEligible(failure: { code: string; message?: string; status?: number }): boolean {
  if (['AUTH', 'QUOTA', 'RATE_LIMIT', 'SERVER', 'TIMEOUT', 'ABORTED', 'MISSING_CREDENTIAL', 'INVALID_CREDENTIAL']
    .includes(failure.code)) return false
  if (failure.status === 404 || failure.status === 405 || failure.status === 501) return true
  if (failure.status !== 400 && failure.status !== 422) return false
  return REFUSED_MEMBER_REASON.test(failure.message ?? '')
}

export class OpenKodoAdapter extends LlmAdapter {
  private readonly resolveCatalog: (config: OpenKodoConfig) => OpenKodoCatalog
  private readonly transport: ProxyTransport
  /** An injected transport is shared with the Host and must not be disposed here. */
  private readonly ownsTransport: boolean
  private readonly requestExecutor: OpenKodoRequestExecutor

  /** Per-reference rejection deadlines, isolated by the gateway that rejected it. */
  private readonly rejectedKeys = new Map<string, Map<string, { until: number; reason: KodoAccountSwitch['reason'] }>>()
  /**
   * Reference updates invalidate rejections from attempts using an older key.
   * Values are globally monotonic epochs, so pruning never reuses a version.
   */
  private readonly credentialVersions = new Map<string, number>()
  private credentialEpoch = 0

  /** Monotonic sequence of the latest request this adapter started. */
  private callSeq = 0

  /**
   * Models that refused the Responses protocol. A gateway that advertises
   * `responses` in its public catalog can still refuse the endpoint for one
   * model, so the refusal is remembered and later requests go straight to Chat
   * Completions instead of paying for a rejection per call.
   */
  private readonly responsesUnsupported = new Set<string>()

  private nextCallSequence(): number { return this.options.nextCallSequence?.() ?? ++this.callSeq }

  constructor(private readonly options: OpenKodoAdapterOptions) {
    super()
    this.ownsTransport = options.transport === undefined
    this.transport = options.transport ?? new ProxyTransport()
    this.requestExecutor = new OpenKodoRequestExecutor(options, this.transport)
    const catalogs = options.catalog ? undefined : new KodoCatalogManager({
      transport: this.transport, onFallback: options.onFallback, onOmitted: options.onOmitted,
      onRefresh: options.onCatalogRefresh, onWarning: options.onCatalogWarning,
      resolveApiKey: config => options.resolveApiKey(config),
    })
    this.resolveCatalog = options.catalog ?? (config => catalogs!.forConfig(config))
  }

  /**
   * Release this adapter's own resources. The Host composition shares one
   * ProxyTransport across the adapter and its services, so only an
   * adapter-created transport is disposed here.
   */
  async dispose(): Promise<void> {
    if (this.ownsTransport) await this.transport.dispose()
  }

  /**
   * The catalog resolver for one configuration, rebuilding on the facts it
   * owns. Public for the plugin's discovery registration, which resolves the
   * current configuration the same way the adapter does.
   * @param config - the endpoint and refresh interval for the raw catalog.
   * @returns the resolver caching catalog values, independent of deployment limits.
   */
  catalogOf(config: OpenKodoConfig): OpenKodoCatalog {
    return this.resolveCatalog(config)
  }

  override providerInfo(provider: string): { id: string; name: string } {
    return { id: provider, name: DISPLAY_NAME }
  }

  /**
   * Expose the route's configured retry policy so `@deepseek-ai/dsh-llm-retry`
   * honors longer upstream `Retry-After` delays instead of falling back to the
   * 10s host default.
   */
  override providerRetryPolicy(_provider: string): ResolvedRetryPolicy | undefined {
    const config = this.options.config()
    return resolveRetryPolicy(config.retryPolicy ?? defaultKodoRetryPolicy(), 'llm-openkodo.retryPolicy')
  }

  /**
   * Report the exact request-image projection this route serializes: the
   * configured pixel budget decides the dimensions and the configured
   * encoded-byte target caps the bytes, matching conversion.ts's per-request
   * target. The token meter must price what is sent, not the normalized source.
   * Synchronous by contract; the live configuration is readable without I/O.
   */
  override imageRequestTarget(_provider: string, _model: string, image: ImageAttachmentRef): CompatibleImageRequestTarget {
    const config = this.options.config()
    const target = requestImageTargetFor(image, {
      maxPixels: config.requestImagePixelBudget,
      maxBytes: config.requestImageMaxBytes,
    })
    return {
      width: target.width,
      height: target.height,
      maxBytes: target.maxBytes,
      maxImageBytes: target.maxImageBytes,
      imageTargetBytes: target.imageTargetBytes,
    }
  }

  /**
   * Advertise the route's models, each row with the request estimate it carries
   * right now. `badge` travels only this catalog path: DSH 0.2.2+ hands it to
   * whichever contribution holds the single-occupant model-label slot. An older
   * registry drops the key, and exact-route resolution never carries it into a
   * request.
   */
  override async listModels(_provider: string): Promise<readonly LlmModelInfo[]> {
    const config = this.options.config()
    // Picker notifications only change local visibility. Settings discovery
    // explicitly refreshes this same catalog before notifying open pickers.
    const snapshot = await this.catalogOf(config).snapshot()
    const plan = resolveActiveKodoPlanCode(config)
    const [allowances, usage] = await Promise.all([
      this.options.allowances?.().catch(() => undefined),
      this.options.accountUsage?.().catch(() => undefined),
    ])
    const wallet = isWalletAccount(usage)
    // DSH resolves every listed model before showing the provider. Unconfigured
    // ids belong in settings discovery diagnostics, not this selectable list.
    const listed = [...snapshot.models.values()]
      .filter(model => isModelEnabled({ id: model.id, ...snapshot.details.get(model.id) }, config.modelVisibility)
        && (wallet || (snapshot.details.get(model.id)?.walletOnly !== true && isModelInPlan(model.id, plan, allowances))))
    const badgeOf = this.badgePublisherOf(config, snapshot)
    return listed.map(model => ({
      provider: PROVIDER_ID,
      id: model.id,
      name: model.name,
      inputModalities: [...model.input],
      ...badgeOf?.(model),
    }))
  }

  /**
   * The badge publisher for one listing, or undefined while the route publishes
   * none: the reader can turn the per-model estimate off. A published badge
   * would otherwise come straight back through the Host's own label fallback
   * once this plugin vacates the slot.
   */
  private badgePublisherOf(config: OpenKodoConfig, snapshot: CatalogSnapshot):
    ((model: Model<Api>) => { badge: HostCatalogBadge } | undefined) | undefined {
    if (config.showModelBadge === false) return undefined
    const plan = resolveActiveKodoPlan(config)
    return model => {
      const badge = resolveModelCatalogBadge({ model: catalogKodoModel(snapshot, model), plan })
      // Spread, never a literal `badge` key: the pinned 0.2.1 Host types have no such
      // field on `LlmModelInfo`. `undefined` is "no badge"; a `null` would throw inside
      // the registry and take the whole provider out of the catalog.
      if (badge === undefined) return undefined
      // The Host's label fallback draws this with its `Tag`, whose tone vocabulary
      // predates "free": publish the success tone there and keep the plugin's own
      // `free` tone for the surface that has the stylesheet.
      const tone: HostBadgeTone = badge.tone === 'free' ? 'success' : badge.tone
      return { badge: { text: badge.text, tone } }
    }
  }

  override async resolveModel(
    _provider: string,
    model: string,
    signal?: AbortSignal,
  ): Promise<LlmResolvedModelInfo> {
    const snapshot = await this.modelSnapshot(model, signal)
    return this.modelInfo(snapshot.model, snapshot.config.modelLimits)
  }

  /** Capture limits and protocol before discovery can yield to a settings update. */
  private async modelSnapshot(model: string, signal?: AbortSignal,
    config = structuredClone(this.options.config()),
  ): Promise<OpenKodoModelSnapshot> {
    using preparation = deadline(signal, config.requestPreparationTimeoutMs ?? DEFAULT_REQUEST_PREPARATION_TIMEOUT_MS, 'LLM_PREPARATION_TIMEOUT')
    let catalog: CatalogSnapshot
    try { catalog = await this.catalogOf(config).forModel(model, preparation.signal) }
    catch (error) {
      if (timeoutOf(preparation.signal, 'LLM_PREPARATION_TIMEOUT')) throw new LlmError('openkodo discovery preparation timeout', 'TIMEOUT', { cause: error })
      throw error
    }
    const resolved = catalog.models.get(model)
    if (resolved === undefined) {
      throw new LlmError(`openkodo has no model "${model}"`, 'UNKNOWN_MODEL')
    }
    return { config, catalog, model: withModelLimit(resolved, config.modelLimits) }
  }

  /** Keep capability resolution and eventual dispatch on the same configuration. */
  override async prepareCall(_provider: string, model: string, signal?: AbortSignal): Promise<{
    model: LlmResolvedModelInfo
    stream: (options: GenerateOptions) => AsyncIterable<StreamChunk>
  }> {
    const seq = this.nextCallSequence()
    const generation = this.options.accountGeneration?.() ?? 0
    const snapshot = { generation, ...await this.modelSnapshot(model, signal) }
    return {
      model: this.modelInfo(snapshot.model, snapshot.config.modelLimits),
      stream: options => this.streamWithSnapshot(options, snapshot, seq),
    }
  }

  /** Report the same default allowance used by dispatch so the host can budget compaction. */
  private modelInfo(model: Model<Api>, limits: OpenKodoModelLimits): LlmResolvedModelInfo {
    const defaultMaxTokens = requestMaxTokens(model, limits)
    const reasoning: Pick<LlmResolvedModelInfo, 'reasoning'> = {}
    const choices = reasoningChoices(model, reason => observe(() => this.options.onModelWarning?.({ model: model.id, reason })))
    if (choices.length > 0) {
      // Harness copies defaultEffort into the session and hides "Default" when set.
      // Resolve only at dispatch so unpinned sessions follow subsequent profile edits.
      reasoning.reasoning = {
        efforts: choices.map(choice => ({ ...choice, id: ReasoningEffortId(choice.id) })),
      }
    }
    return {
      provider: PROVIDER_ID,
      id: model.id,
      name: model.name,
      inputModalities: [...model.input],
      context: { contextWindow: model.contextWindow },
      ...defaultMaxTokens === undefined ? {} : { defaultMaxTokens },
      ...reasoning,
    }
  }

  override async *stream(options: GenerateOptions): AsyncIterable<StreamChunk> {
    if (options.stop !== undefined) {
      throw new LlmError('llm-openkodo does not support GenerateOptions.stop', 'UNSUPPORTED_OPTION')
    }
    yield* this.dispatch(options, this.nextCallSequence())
  }

  private async *streamWithSnapshot(options: GenerateOptions, snapshot: OpenKodoCallSnapshot, seq: number): AsyncIterable<StreamChunk> {
    yield* this.dispatch(options, seq, snapshot)
  }

  private async *dispatch(options: GenerateOptions, seq: number, prepared?: OpenKodoCallSnapshot): AsyncIterable<StreamChunk> {
    const captured = prepared ?? { generation: this.options.accountGeneration?.() ?? 0, config: structuredClone(this.options.config()) }
    const routeSessionId = options.sessionId === undefined ? undefined : String(options.sessionId) || undefined
    const sessionId = kodoSessionValue(routeSessionId)
    const sessionAccount = routeSessionId ? this.options.sessionAccount?.(routeSessionId, captured.config) : undefined
    using whole = deadline(options.signal, captured.config.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS, 'LLM_REQUEST_TIMEOUT')
    try {
      const snapshot = prepared ?? {
        generation: captured.generation,
        ...await this.modelSnapshot(options.model, whole.signal, captured.config),
      }
      for await (const chunk of this.streamAccounts({ ...options, signal: whole.signal }, { ...snapshot, sessionId, routeSessionId, sessionAccount }, seq)) {
        yield chunk
      }
    } catch (error) {
      if (timeoutOf(whole.signal, 'LLM_REQUEST_TIMEOUT')) {
        throw new LlmError('openkodo whole request timeout', 'TIMEOUT', { cause: error })
      }
      if (options.signal?.aborted) {
        yield { type: 'finish', reason: { kind: 'aborted', failure: { code: 'ABORTED', message: 'openkodo request aborted by caller' } } }
        return
      }
      throw error
    }
  }

  private async *streamAccounts(options: GenerateOptions, snapshot: OpenKodoDispatchSnapshot, seq: number): AsyncIterable<StreamChunk> {
    const accounts = accountsOf(snapshot.config)
    if (accounts.length === 0) throw new LlmError('OpenKodo has no accounts', 'MISSING_CREDENTIAL')
    // The preferred reference resolves through accountRefOf: an empty string
    // keeps the default reference's semantics rather than naming no account.
    const preferred = snapshot.sessionAccount?.ref ?? accountRefOf(snapshot.config)
    const ordered = snapshot.config.autoSwitch
      ? [...new Set([preferred, ...accounts.map(account => account.apiKeyEnv)])]
      : [preferred]
    // Keys the gateway rejected lately are skipped for a bounded window:
    // re-sending a full transcript to a rejected key is pure waste. If every
    // candidate is in that window the original order stands, so the gateway's
    // own error — not a synthetic local one — reaches the caller.
    const now = Date.now()
    const gateway = assertBaseURL(snapshot.config.baseURL)
    // Expired rejections are pruned before every attempt, so the map stays
    // bounded by recently rejected references instead of growing with history.
    this.pruneRejectedKeys(now)
    const usable = ordered.filter(ref => {
      return now >= (this.rejectedKeys.get(ref)?.get(gateway)?.until ?? 0)
    })
    const candidates = this.accountCandidates(ordered, usable)
    let candidate = await candidates.next()
    if (candidate.done) return
    let switchReason: KodoAccountSwitch['reason'] | undefined
    let failedRef: string | undefined
    while (!candidate.done) {
      const { ref, apiKey, credentialVersion, skippedRef } = candidate.value
      let emitted = false
      let usage: Extract<StreamChunk, { type: 'usage' }> | undefined
      let retry = false
      const retryFailure = async (failure: { code: string; providerRetryAfterMs?: number } | undefined): Promise<boolean> => {
        const reason = accountFallback({ failure, emitted, totalTokens: usage?.usage.totalTokens ?? 0,
          aborted: options.signal?.aborted === true, hasNext: snapshot.config.autoSwitch === true })
        const rejectionTtlMs = failure ? gatewayKeyRejectionTtlMs(failure) : undefined
        if (!emitted && !options.signal?.aborted && !usage?.usage.totalTokens && rejectionTtlMs !== undefined
          && credentialVersion === (this.credentialVersions.get(ref) ?? 0)) {
          const rejectionReason = failure?.code === 'RATE_LIMIT' ? 'rate-limit' : failure?.code === 'QUOTA' ? 'quota' : 'credential'
          this.rememberRejectedKey(ref, gateway, rejectionTtlMs, rejectionReason)
        }
        if (!reason || !failure) return false
        if (snapshot.config.autoSwitch) {
          const next = await candidates.next()
          if (!next.done) {
            switchReason ??= reason
            failedRef ??= ref
            candidate = next
            return true
          }
        }
        return false
      }
      const announce = (): void => {
        if (emitted) return
        const serving = ref
        const skippedMain = skippedRef === preferred ? this.rejectedKeys.get(preferred)?.get(gateway) : undefined
        const replaced = skippedMain ? preferred : failedRef ?? skippedRef ?? preferred
        const notice: KodoAccountSwitch | undefined = serving === preferred ? undefined : {
          // The notice names the account the journey left: the first one that
          // failed this request, else the first one skipped for a remembered
          // rejection.
          fromRef: replaced,
          toRef: serving,
          reason: skippedMain?.reason ?? switchReason ?? this.rejectedKeys.get(replaced)?.get(gateway)?.reason ?? 'credential',
          at: Date.now(),
        }
        // Account observers track session selection and drive UI notices; a throwing
        // observer must not turn an already-successful stream into a failure.
        observe(() => this.options.onAccountSettled?.({
          seq, generation: snapshot.generation, config: snapshot.config, ref: serving, notice,
          ...(snapshot.sessionAccount ? { sessionId: snapshot.routeSessionId, sessionRevision: snapshot.sessionAccount.revision } : {}),
        }))
        observe(() => this.options.onAccountSwitch?.(notice, snapshot.config, seq))
      }
      try {
        for await (const chunk of this.attemptWithProtocolFallback(options, {
          config: { ...snapshot.config, apiKeyEnv: ref },
          model: snapshot.model, provider: snapshot.catalog.provider, sessionId: snapshot.sessionId,
          ...apiKey === undefined ? {} : { apiKey },
        })) {
          if (chunk.type === 'usage') { usage = chunk; continue }
          if (chunk.type === 'finish') {
            const failure = chunk.reason.kind === 'error' ? chunk.reason.failure : undefined
            if (await retryFailure(failure)) { retry = true; break }
            if (chunk.reason.kind === 'stop' || chunk.reason.kind === 'tool-calls' || chunk.reason.kind === 'max-tokens') announce()
            if (usage) yield usage
            yield chunk
            return
          }
          announce()
          emitted = true
          yield chunk
        }
        if (!retry) return
      } catch (error) {
        if (!await retryFailure(error instanceof LlmError ? error : undefined)) throw error
      }
    }
  }

  /**
   * Run one attempt, retrying once on Chat Completions when the Responses
   * protocol is refused before anything was emitted.
   * @param options - the assembled request.
   * @param snapshot - one attempt's account, model and provider.
   * @returns the chunk stream, from the primary protocol or the fallback.
   */
  private async *attemptWithProtocolFallback(
    options: GenerateOptions, snapshot: OpenKodoRequestSnapshot,
  ): AsyncIterable<StreamChunk> {
    const model = snapshot.model
    if (String(model.api) !== 'openai-responses') {
      yield* this.requestExecutor.stream(options, snapshot)
      return
    }
    const fallback = { ...model, ...model.chatFallback, api: 'openai-completions' as Api }
    const first = this.responsesUnsupported.has(model.id) ? fallback : model
    for (const [index, attempt] of [first, fallback].entries()) {
      let emitted = false
      let charged = false
      let fallthrough = false
      for await (const chunk of this.requestExecutor.stream(options, { ...snapshot, model: attempt })) {
        if (chunk.type === 'usage') { charged = true; yield chunk; continue }
        if (chunk.type === 'finish') {
          const failure = chunk.reason.kind === 'error' ? chunk.reason.failure : undefined
          if (failure !== undefined && index === 0 && attempt === model && !emitted && !charged
            && responsesFallbackEligible(failure)) {
            this.responsesUnsupported.add(model.id)
            fallthrough = true
            break
          }
          yield chunk
          return
        }
        emitted = true
        yield chunk
      }
      if (!fallthrough) return
    }
  }

  /** Every candidate is attempted; the executor resolves each key itself. */
  private async *accountCandidates(ordered: readonly string[], usable: readonly string[]): AsyncGenerator<AccountCandidate> {
    const refs = usable.length > 0 ? usable : ordered
    const skippedRef = ordered.find(ref => !refs.includes(ref))
    for (const ref of refs) yield { ref, skippedRef, credentialVersion: this.credentialVersions.get(ref) ?? 0 }
  }

  /** Drop expired rejections so the maps stay bounded by the recent window. */
  private pruneRejectedKeys(now: number): void {
    for (const [ref, gateways] of this.rejectedKeys) {
      for (const [gateway, { until }] of gateways) if (now >= until) gateways.delete(gateway)
      if (gateways.size === 0) this.rejectedKeys.delete(ref)
    }
  }

  private rememberRejectedKey(ref: string, gateway: string, ttlMs: number, reason: KodoAccountSwitch['reason']): void {
    const now = Date.now()
    this.pruneRejectedKeys(now)
    const rejected = this.rejectedKeys.get(ref) ?? new Map()
    rejected.set(gateway, { until: now + ttlMs, reason })
    this.rejectedKeys.set(ref, rejected)
    // Defensive cap: only account references are attempted, so this can only
    // evict under artificial reference churn. Expired entries were pruned first,
    // which keeps the normal working set at the live roster size.
    while (this.rejectedKeys.size > MAX_REJECTED_KEY_REFS) {
      const oldest = this.rejectedKeys.keys().next().value
      if (oldest === undefined || oldest === ref) break
      this.rejectedKeys.delete(oldest)
    }
  }

  /** A stored change to a reference outranks the gateway's last rejection of it. */
  forgetRejectedKey(ref: string): void {
    // Globally monotonic epochs: pruning the map can never reuse a version, so
    // a request that captured a stale version still fails the guard.
    this.credentialEpoch += 1
    this.credentialVersions.set(ref, this.credentialEpoch)
    this.rejectedKeys.delete(ref)
    this.pruneCredentialVersions()
  }

  /**
   * Keep the version map bounded: account rosters are at most MAX_ACCOUNTS, so
   * only references that are not current accounts can push it over the cap.
   * Those are evicted first; the roster entries are kept. A pruned entry reads
   * as version 0 (unchanged), which cannot falsely match an attempt that saw a
   * real epoch (>= 1); requests started before a reference's first change keep
   * their 0 and are only reachable in the artificial overflow/rename window.
   */
  private pruneCredentialVersions(): void {
    if (this.credentialVersions.size <= MAX_CREDENTIAL_VERSIONS) return
    const roster = new Set(accountsOf(this.options.config()).map(account => account.apiKeyEnv))
    for (const ref of this.credentialVersions.keys()) {
      if (this.credentialVersions.size <= MAX_CREDENTIAL_VERSIONS) return
      if (!roster.has(ref)) this.credentialVersions.delete(ref)
    }
    while (this.credentialVersions.size > MAX_CREDENTIAL_VERSIONS) {
      const oldest = this.credentialVersions.keys().next().value
      if (oldest === undefined) return
      this.credentialVersions.delete(oldest)
    }
  }
}
