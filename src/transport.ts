/** Proxy and HTTP transport, cancellation, bounded reads and redacted errors. */
import { ProxyAgent, Socks5ProxyAgent, buildConnector, type Dispatcher } from 'undici'
import { assertProxyURL, type KodoFailureFacts, type KodoUnavailableModel } from './contracts.ts'
import { setTimeout as delay } from 'node:timers/promises'
import { Readable, Writable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { createGunzip } from 'node:zlib'
import { isContextWindowExceededError } from '@deepseek-ai/dsh-llm'

/**
 * OpenKodo rejects an over-long prompt inside an HTTP 200 SSE `invalid_request`
 * event, so no HTTP status reaches the transport diagnostics. The host
 * classifier does not recognize this wording yet.
 */
const OPENKODO_INPUT_LENGTH_ERROR = /The model could not process this request\. Check the input length and parameters, then retry\./i

export function isKodoContextCapacityError(detail: string): boolean {
  return isContextWindowExceededError(detail) || OPENKODO_INPUT_LENGTH_ERROR.test(detail)
}

const CONTEXT_CAPACITY_HINT = 'For context capacity failures, compact the conversation (/compact) or lower this model\'s Max output in OpenKodo settings, then retry.'

/** Cancel a wait even when an external service does not observe its signal. */
export function waitWithSignal<T>(work: () => PromiseLike<T>, signal?: AbortSignal): Promise<T> {
  if (signal?.aborted) return Promise.reject(signal.reason)
  return new Promise<T>((resolve, reject) => {
    const cleanup = (): void => { signal?.removeEventListener('abort', abort) }
    const abort = (): void => { cleanup(); reject(signal!.reason) }
    signal?.addEventListener('abort', abort, { once: true })
    Promise.resolve().then(() => {
      signal?.throwIfAborted()
      return work()
    }).then(value => { cleanup(); resolve(value) }, error => { cleanup(); reject(error) })
  })
}

/**
 * Give a connector the proxy host without the brackets `URL.hostname` keeps
 * around IPv6 literals. They are URL syntax: the resolver rejects `[::1]` as a
 * name (`ENOTFOUND` on Linux and macOS).
 */
export function bareHostConnector(connector: buildConnector.connector): buildConnector.connector {
  const bare = (host: string) => host.replace(/^\[|\]$/g, '')
  return (options, callback) => connector({ ...options, hostname: bare(options.hostname), host: options.host && bare(options.host) }, callback)
}

// undici's Socks5ProxyAgent hands its proxy URL's bracketed hostname to this
// connector. Keep it until the pinned undici includes nodejs/undici#6243.
const socksProxyConnector = bareHostConnector(buildConnector({ timeout: 10_000 }))

/** Per-mount transport. Fetch closures retain their address across settings changes. */
export class ProxyTransport {
  private current: { address: string; dispatcher: Dispatcher } | undefined
  private readonly retired = new Set<Dispatcher>()
  private disposed = false

  forProxy(raw?: string): typeof globalThis.fetch | undefined {
    const address = assertProxyURL(raw)
    if (!address) { this.retire(); return undefined }
    return (input, init) => {
      if (this.disposed) return Promise.reject(new Error('OpenKodo proxy transport is disposed'))
      const dispatcher = this.dispatcherFor(address)
      const options: RequestInit & { dispatcher?: Dispatcher } = { ...init, ...dispatcher === undefined ? {} : { dispatcher } }
      return globalThis.fetch(input, options)
    }
  }

  /**
   * The dispatcher a proxy address resolves to, created on first use.
   *
   * The credits path drives undici's dispatcher API directly, so it needs the
   * same pooled agent the fetch path uses; sharing it keeps one connection pool
   * and one retirement path per address.
   * @param raw - the configured proxy URL; blank selects the direct transport.
   * @returns the dispatcher, or undefined for the direct transport.
   */
  dispatcherFor(raw?: string): Dispatcher | undefined {
    if (this.disposed) return undefined
    const address = assertProxyURL(raw)
    if (!address) return undefined
    if (this.current?.address !== address) {
      const url = new URL(address)
      const dispatcher = url.protocol === 'socks5:' ? new Socks5ProxyAgent(url, { connect: socksProxyConnector }) : new ProxyAgent(address)
      this.retire()
      this.current = { address, dispatcher }
    }
    return this.current.dispatcher
  }

  /** Close replaced pools after their in-flight response bodies have finished. */
  private retire(): void {
    if (!this.current) return
    const { dispatcher } = this.current
    this.current = undefined
    this.retired.add(dispatcher)
    void dispatcher.close().catch(() => dispatcher.destroy()).catch(() => {})
      .finally(() => { this.retired.delete(dispatcher) })
  }

  /** Unloading the mount cancels remaining requests and releases every pool. */
  async dispose(): Promise<void> {
    this.disposed = true
    const dispatchers = [...this.retired, ...(this.current ? [this.current.dispatcher] : [])]
    this.current = undefined
    this.retired.clear()
    await Promise.all(dispatchers.map(dispatcher => dispatcher.destroy().catch(() => {})))
  }
}

const RETRYABLE_CODES = new Set(['ECONNRESET', 'EPIPE', 'UND_ERR_SOCKET', 'EAI_AGAIN'])

function errorCauses(error: unknown): object[] {
  const causes: object[] = []
  for (let depth = 0; depth < 5 && error !== null && typeof error === 'object'; depth += 1) {
    causes.push(error)
    error = 'cause' in error ? error.cause : undefined
  }
  return causes
}

function retryableTransportFailure(error: unknown): boolean {
  if (error instanceof SyntaxError || error instanceof RangeError) return false
  for (const cause of errorCauses(error)) {
    if (cause instanceof Error && (cause.name === 'TimeoutError' || cause.name === 'AbortError')) return false
    if ('code' in cause && typeof cause.code === 'string') return RETRYABLE_CODES.has(cause.code)
  }
  return false
}

/** Describe transport failures without echoing credentials or upstream response text. */
export function transportFailure(error: unknown): string {
  const causes = errorCauses(error)
  if (causes.some(cause => cause instanceof Error && (cause.name === 'TimeoutError' || cause.name === 'AbortError'))) {
    return 'request timed out or was aborted'
  }
  for (const cause of causes) {
    if ('code' in cause && typeof cause.code === 'string' && /^[A-Z][A-Z0-9_]+$/.test(cause.code)) {
      return `network error (${cause.code})`
    }
  }
  return 'network request failed'
}

/** Keep the endpoint useful in diagnostics without user information or query secrets. */
export function diagnosticURL(raw: string): string {
  const url = new URL(raw)
  url.username = ''
  url.password = ''
  url.search = ''
  url.hash = ''
  return url.href
}

/** The caller's signal covers both attempts, the retry delay, and all response reads. */
export async function fetchJsonResponse(
  url: string, init: RequestInit, maxBytes: number, encoding: 'identity' | 'gzip' = 'identity',
  fetcher: typeof globalThis.fetch = globalThis.fetch,
  readError?: (response: Response) => Promise<unknown>,
): Promise<{ response: Response; body: unknown }> {
  if ((init.method ?? 'GET').toUpperCase() !== 'GET') throw new TypeError('JSON requests must use GET')
  const headers = new Headers(init.headers)
  // Small responses retain the #7 workaround; metadata opts into recoverable gzip.
  headers.set('accept-encoding', encoding)
  const options = { ...init, method: 'GET', headers }
  const signal = init.signal ?? undefined
  for (let attempt = 0; ; attempt += 1) {
    signal?.throwIfAborted()
    try {
      const response = await waitWithSignal(async () => {
        const response = await fetcher(url, options)
        // An uncooperative fetcher may deliver a response after its waiter timed out.
        if (signal?.aborted) {
          cancelResponse(response, signal.reason)
          signal.throwIfAborted()
        }
        return response
      }, signal)
      if (!response.ok) {
        // An opt-in reader owns consuming/cancelling its bounded error body.
        // Diagnostics must never replace the HTTP failure or cause another GET.
        if (readError) {
          let body: unknown
          try { body = await waitWithSignal(() => readError(response), signal) }
          catch {
            // A failed diagnostic preserves HTTP status; caller cancellation still wins.
            signal?.throwIfAborted()
          }
          finally { cancelResponse(response) }
          signal?.throwIfAborted()
          return { response, body }
        }
        cancelResponse(response)
        signal?.throwIfAborted()
        return { response, body: undefined }
      }
      const body = await readJsonResponse(response, maxBytes, { gzip: encoding === 'gzip', signal })
      signal?.throwIfAborted()
      return { response, body }
    } catch (error) {
      signal?.throwIfAborted()
      if (attempt > 0 || !retryableTransportFailure(error)) throw error
      await delay(150, undefined, { signal })
    }
  }
}

function cancelResponse(response: Response, reason?: unknown): void {
  // Cancellation can wait forever (for example on a tee's other branch).
  void response.body?.cancel(reason).catch(() => {})
}

async function readBoundedBody(response: Response, maxBytes: number, signal?: AbortSignal): Promise<Buffer> {
  if (signal?.aborted) { cancelResponse(response, signal.reason); signal.throwIfAborted() }
  if (response.body === null) return Buffer.alloc(0)
  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  try {
    while (true) {
      const { done, value } = await waitWithSignal(() => reader.read(), signal)
      signal?.throwIfAborted()
      if (done) return Buffer.concat(chunks, size)
      // Count actual bytes: Content-Length may be missing, wrong, or refer to compressed bytes.
      if (value.byteLength > maxBytes - size) {
        throw new RangeError(`Response body exceeds ${maxBytes} byte limit`)
      }
      size += value.byteLength
      chunks.push(value)
    }
  } catch (error) {
    void reader.cancel(error).catch(() => {})
    throw error
  } finally {
    reader.releaseLock()
  }
}

/** Bound recovered gzip output and let the request deadline cancel decompression too. */
async function readGzipBody(bytes: Buffer, maxBytes: number, signal?: AbortSignal | null): Promise<Buffer> {
  const chunks: Buffer[] = []
  let size = 0
  await pipeline(Readable.from([bytes]), createGunzip(), new Writable({
    write(chunk: Buffer, _encoding, done) {
      if (chunk.length > maxBytes - size) {
        done(new RangeError(`Response body exceeds ${maxBytes} byte limit`))
        return
      }
      size += chunk.length
      chunks.push(chunk)
      done()
    },
  }), { signal: signal ?? undefined })
  return Buffer.concat(chunks, size)
}

/** Fetch normally decodes HTTP; only negotiated gzip may recover a raw gzip body (#7). */
export async function readJsonResponse(
  response: Response, maxBytes: number, options: { gzip?: boolean; signal?: AbortSignal | null } = {},
): Promise<unknown> {
  const signal = options.signal ?? undefined
  let bytes = await readBoundedBody(response, maxBytes, signal)
  if (options.gzip && bytes[0] === 0x1f && bytes[1] === 0x8b) {
    try {
      bytes = await readGzipBody(bytes, maxBytes, signal)
    } catch (error) {
      options.signal?.throwIfAborted()
      if (error instanceof RangeError) throw error
      throw new SyntaxError('Response is not valid gzip', { cause: error })
    }
  }
  const body = await (() => {
    signal?.throwIfAborted()
    try {
      return JSON.parse(new TextDecoder().decode(bytes)) as unknown
    } catch (error) {
      // Native JSON errors may echo response text. Keep it in the cause, outside the public message.
      throw new SyntaxError('Response is not valid JSON', { cause: error })
    }
  })()
  signal?.throwIfAborted()
  return body
}

interface GatewayContextBudget {
  contextWindow?: number
  maxTokens?: number
  estimatedContextTokens?: number
}

/** One error envelope, in either the OpenAI or the Anthropic shape OpenKodo serves. */
interface KodoErrorEnvelope {
  type?: unknown
  code?: unknown
  message?: unknown
}

/**
 * Read the error envelope of a failed OpenKodo response.
 *
 * OpenAI-style bodies are `{ error: { message, type, code } }` and Anthropic
 * bodies are `{ type: 'error', error: { type, message } }`; a proxy in front of
 * either may answer with plain text or HTML, where the HTTP status stays the
 * only authoritative signal.
 * @param body - the raw response body.
 * @returns the envelope (the `error` member when present) and whether the whole
 *   document was nothing but a model id.
 */
function readErrorEnvelope(body: string): { error?: KodoErrorEnvelope; modelOnly: boolean } {
  try {
    const parsed: unknown = JSON.parse(body)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { modelOnly: false }
    const row = parsed as Record<string, unknown>
    const inner = row.error
    return {
      error: inner && typeof inner === 'object' && !Array.isArray(inner) ? inner as KodoErrorEnvelope : row as KodoErrorEnvelope,
      modelOnly: typeof row.model === 'string' && Object.keys(row).length === 1,
    }
  } catch { /* Proxies may return plain text or HTML. Status remains authoritative. */ }
  return { modelOnly: false }
}

/**
 * A retry delay the response body states, when the header does not.
 *
 * Cloudflare's own 5xx bodies carry `retry_after` in seconds ("back off for at
 * least 60 seconds") but usually no `Retry-After` header, so a gateway behind it
 * can ask for a pause this client would otherwise never see — and then exhaust
 * its five attempts inside a window that was still down.
 * @param body - the raw response body.
 * @returns the delay in whole seconds, or undefined when the body names none.
 */
function retryAfterSecondsFromBody(body: string): number | undefined {
  try {
    const parsed: unknown = JSON.parse(body)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return undefined
    const raw = (parsed as Record<string, unknown>).retry_after
    const seconds = typeof raw === 'number' ? raw : typeof raw === 'string' && /^\d+$/.test(raw.trim()) ? Number(raw) : undefined
    // An hour is the longest pause this client would ever honour; anything beyond
    // that is an outage to report, not a wait to sit through.
    return seconds !== undefined && Number.isFinite(seconds) && seconds > 0 && seconds <= 3600 ? seconds : undefined
  } catch { /* Plain text and HTML bodies state no delay. */ }
  return undefined
}

/**
 * One readable line for a gateway refusal whose body is an ops report.
 *
 * Cloudflare answers an origin failure with a whole JSON document — type URL,
 * detail paragraph, owner_action_required and a footer — and printing that
 * verbatim buries the two facts a reader can act on: what failed, and the ray id
 * to quote when reporting it.
 * @param body - the raw response body.
 * @returns the summarized failure, or undefined when the body is not one.
 */
function upstreamGatewaySummary(body: string): string | undefined {
  try {
    const parsed: unknown = JSON.parse(body)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return undefined
    const row = parsed as Record<string, unknown>
    // `zone` and `ray_id` are Cloudflare's own diagnostics, absent from every
    // gateway error this client already knows how to explain.
    const zone = typeof row.zone === 'string' ? row.zone : undefined
    const name = typeof row.error_name === 'string' ? row.error_name : undefined
    if (zone === undefined && name === undefined) return undefined
    const ray = typeof row.ray_id === 'string' ? row.ray_id : undefined
    const seconds = retryAfterSecondsFromBody(body)
    const parts = [`Cloudflare ${name ?? 'gateway error'}${zone === undefined ? '' : ` at ${zone}`}`]
    if (seconds !== undefined) parts.push(`retry after ${seconds}s`)
    if (ray !== undefined) parts.push(`ray ${ray}`)
    return parts.join(' · ')
  } catch { /* Not JSON: the status stays the only authoritative signal. */ }
  return undefined
}

/**
 * Classify one failed OpenKodo response into the harness failure vocabulary.
 *
 * OpenKodo documents its own status contract: 401 is a rejected credential, 402
 * (`insufficient_credits`, `subscription_required`) is an exhausted account and
 * must never degrade into a model permission, 403 (`model_not_in_plan`) is
 * scoped to the requested model and therefore rejects no key, 404 names an
 * unknown model, 429 is the 5-hour limit or concurrency, and every 5xx is an
 * upstream failure. A rejected request body (400/413/422) is invalid unless the
 * provider says the context window was exceeded.
 * @param status - the HTTP status of the failed response.
 * @param body - the raw response body, read for context-overflow evidence only.
 * @param fallback - the SDK's own classification, used when the status says nothing.
 * @param budget - request capacities used to recognize opaque overflow rejections.
 * @returns the provider-neutral failure code.
 */
/**
 * Failure codes the host retry policy may reasonably retry.
 *
 * Mirrors the codes it treats as transient: a rejected credential, an exhausted
 * pool or a refused body will not change by repeating the request.
 */
const RETRYABLE_FAILURES = new Set(['SERVER', 'TIMEOUT', 'RATE_LIMIT', 'TRANSPORT', 'EMPTY_RESPONSE', 'MALFORMED_RESPONSE', 'STREAM_CLOSED'])

/** Failures that implicate the whole account, so a backup account may serve. */
const ACCOUNT_SCOPED_FAILURES = new Set(['AUTH', 'MISSING_CREDENTIAL', 'INVALID_CREDENTIAL', 'QUOTA', 'RATE_LIMIT'])

/** Failures scoped to the requested model, which no account change can fix. */
const MODEL_SCOPED_FAILURES = new Set(['MODEL_UNSUPPORTED', 'PERMISSION_DENIED', 'UNKNOWN_MODEL', 'CONTEXT_WINDOW_EXCEEDED', 'UNSUPPORTED_CONTENT'])
/**
 * Whether one refusal is the gateway saying it cannot serve this model at all.
 *
 * OpenKodo lists a model in `/v1/models` before the upstream provider behind it
 * is wired up, then answers HTTP 503 `provider_not_configured` for it. That is a
 * standing configuration fact: retrying or switching accounts cannot help, so it
 * must not be classified as a transient server failure.
 * @param error - the parsed error envelope, when the body had one.
 * @returns whether the message or code names an unconfigured provider.
 */
function isProviderNotConfigured(error: { code?: unknown; message?: unknown } | undefined): boolean {
  if (error === undefined) return false
  if (error.code === 'provider_not_configured') return true
  // Both "Provider not configured" and "The anthropic provider is not configured yet."
  return typeof error.message === 'string' && /provider (?:is )?not configured/i.test(error.message)
}

export function classifyKodoError(status: number, body: string, fallback: string, budget: GatewayContextBudget = {}): string {
  const { error, modelOnly } = readErrorEnvelope(body)
  if (status === 401) return 'AUTH'
  if (status === 402) return 'QUOTA'
  if (status === 403) return 'PERMISSION_DENIED'
  if (status === 404) return 'UNKNOWN_MODEL'
  if (status === 429) return 'RATE_LIMIT'
  if (status === 408) return 'TIMEOUT'
  // Before the generic 5xx branch: a provider the gateway has not configured is
  // a property of this model, and the harness retries SERVER failures.
  if (status >= 500 && isProviderNotConfigured(error)) return 'MODEL_UNSUPPORTED'
  if (status >= 500) return 'SERVER'
  if (status === 400 || status === 413 || status === 422) {
    const message = typeof error?.message === 'string' ? error.message : body
    // Read explicit codes too: the SDK can discard an error envelope's code
    // while flattening it into a message.
    if (isKodoContextCapacityError([error?.type, error?.code, message].join(' '))) return 'CONTEXT_WINDOW_EXCEEDED'
    // Some gateways return only the model on overflow. Require request-budget
    // evidence before treating this otherwise opaque rejection as capacity.
    const { contextWindow, estimatedContextTokens, maxTokens = 0 } = budget
    if (status === 400 && modelOnly && contextWindow !== undefined && Number.isFinite(contextWindow) && contextWindow > 0
      && estimatedContextTokens !== undefined && Number.isFinite(estimatedContextTokens) && estimatedContextTokens >= 0
      && Number.isFinite(maxTokens) && maxTokens >= 0
      && estimatedContextTokens + maxTokens >= contextWindow * 0.8) return 'CONTEXT_WINDOW_EXCEEDED'
    return fallback === 'CONTEXT_WINDOW_EXCEEDED' ? fallback : 'INVALID_REQUEST'
  }
  return fallback
}

/**
 * Parse delta-seconds or an HTTP-date `Retry-After`, accounting for a server
 * clock when the response supplies one.
 * @param value - the raw `Retry-After` header value, or null when absent.
 * @param now - the local clock in milliseconds.
 * @param serverDate - the response `Date` header, when present.
 * @returns the absolute deadline in milliseconds, or undefined when unusable.
 */
export function retryAfterDeadline(value: string | null, now = Date.now(), serverDate?: string | null): number | undefined {
  if (value === null) return undefined
  const raw = value.trim()
  let delayMs: number
  if (/^\d+$/.test(raw)) delayMs = Number(raw) * 1000
  else {
    // Date.parse also accepts negative numbers and arbitrary numeric dates.
    if (!/^(?:[A-Za-z]{3},|[A-Za-z]+,|[A-Za-z]{3} [A-Za-z]{3} )/.test(raw)) return undefined
    const date = Date.parse(raw)
    const server = serverDate ? Date.parse(serverDate) : NaN
    delayMs = Math.max(0, date - (Number.isFinite(server) ? server : now))
  }
  const until = now + delayMs
  return Number.isSafeInteger(until) && until >= now && until <= 8.64e15 ? until : undefined
}

const MAX_BODY_BYTES = 16 * 1024

const BODY_READ_TIMEOUT_MS = 1000

interface BodyPreview {
  text: string
  /** Bytes captured before redaction; a truncated read is a lower bound. */
  bytes: number
  truncated: boolean
  readFailed?: boolean
}

/** Read a clone concurrently with the SDK, with bounded memory and waiting. */
async function previewBody(response: Response, callerSignal?: AbortSignal | null): Promise<BodyPreview> {
  const chunks: Uint8Array[] = []
  let bytes = 0
  let truncated = false
  let readFailed = false
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined
  const signal = callerSignal
    ? AbortSignal.any([callerSignal, AbortSignal.timeout(BODY_READ_TIMEOUT_MS)])
    : AbortSignal.timeout(BODY_READ_TIMEOUT_MS)
  const abort = Promise.withResolvers<never>()
  const onAbort = (): void => { abort.reject(signal.reason) }
  try {
    signal.throwIfAborted()
    reader = response.clone().body?.getReader()
    if (reader) {
      signal.addEventListener('abort', onAbort, { once: true })
      while (true) {
        const part = await Promise.race([reader.read(), abort.promise])
        if (part.done) break
        const remaining = MAX_BODY_BYTES - bytes
        chunks.push(part.value.slice(0, remaining))
        bytes += Math.min(part.value.byteLength, remaining)
        if (part.value.byteLength > remaining) { truncated = true; break }
      }
    }
  } catch {
    readFailed = true
  } finally {
    signal.removeEventListener('abort', onAbort)
    // A tee's cancel waits for the SDK branch too; awaiting it can deadlock.
    if (reader) void reader.cancel().catch(() => {})
  }
  return { text: Buffer.concat(chunks, bytes).toString('utf8'), bytes, truncated,
    ...readFailed ? { readFailed: true } : {} }
}

export class GatewayDiagnostics {
  private retryAt: number | undefined
  private transportFailed = false
  private evidence: Promise<{ status: number; requestId: string | null; body: BodyPreview }> | undefined
  private code: Promise<string> | undefined
  private readonly secrets: string[]

  constructor(private readonly options: GatewayContextBudget & {
    provider: string
    model: string
    apiKey: string
    proxyURL?: string
    fetch?: typeof globalThis.fetch
  }) {
    this.secrets = [options.apiKey]
    if (options.proxyURL) {
      const url = new URL(options.proxyURL)
      for (const value of [url.username, url.password]) {
        if (value) this.secrets.push(value, decodeURIComponent(value))
      }
      if (url.username || url.password) {
        this.secrets.push(Buffer.from(`${decodeURIComponent(url.username)}:${decodeURIComponent(url.password)}`).toString('base64'))
      }
    }
    // Upstreams can echo a credential inside JSON, where quotes/backslashes are escaped.
    this.secrets = [...new Set(this.secrets.flatMap(secret => [secret, JSON.stringify(secret).slice(1, -1)]))]
      .sort((a, b) => b.length - a.length)
  }

  private redact(text: string, truncated = false): string {
    for (const secret of this.secrets) {
      if (!secret) continue
      text = text.replaceAll(secret, '[REDACTED]')
      // A byte limit can cut through a credential echoed by the upstream.
      if (truncated) for (let length = Math.min(secret.length - 1, text.length); length > 0; length--) {
        if (text.endsWith(secret.slice(0, length))) {
          text = text.slice(0, -length) + '[REDACTED]'
          break
        }
      }
    }
    return text
  }

  readonly fetch: typeof globalThis.fetch = async (input, init) => {
    let response: Response
    try { response = await (this.options.fetch ?? globalThis.fetch)(input, init) }
    catch (error) { this.transportFailed = true; throw error }
    if (!response.ok) {
      this.retryAt = retryAfterDeadline(response.headers.get('retry-after'), Date.now(), response.headers.get('date'))
      const signal = init?.signal ?? (input instanceof Request ? input.signal : undefined)
      const preview = previewBody(response, signal)
      this.code = preview.then(body => {
        // The header wins when the gateway sent one; otherwise the body's own
        // `retry_after` is the only delay the upstream named.
        if (this.retryAt === undefined) {
          const seconds = retryAfterSecondsFromBody(body.text)
          if (seconds !== undefined) this.retryAt = Date.now() + seconds * 1000
        }
        return classifyKodoError(response.status, body.text, 'PI_AI_ERROR', this.options)
      })
      this.evidence = preview.then(body => ({ status: response.status,
        // The gateway's opaque request id: the one key a reader can quote when
        // asking support, so a failed response keeps it beside its body.
        requestId: response.headers.get('x-openkodo-request-id') ?? response.headers.get('x-request-id'),
        body: { ...body, text: this.redact(body.text, body.truncated || body.readFailed) } }))
    }
    return response
  }

  async failureCode(fallback: string): Promise<string> {
    const code = await this.code
    return code === undefined || code === 'PI_AI_ERROR'
      || code === 'INVALID_REQUEST' && fallback === 'CONTEXT_WINDOW_EXCEEDED' ? fallback : code
  }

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
  async refusal(): Promise<Omit<KodoUnavailableModel, 'model' | 'at'> | undefined> {
    const evidence = await this.evidence
    // Only a 5xx refusal qualifies: 4xx answers are about this request's body,
    // its model plan or the credential, and each already has its own recovery.
    if (!evidence || evidence.status < 500) return undefined
    const envelope = readErrorEnvelope(evidence.body.text).error
    const code = typeof envelope?.code === 'string' ? envelope.code : undefined
    const message = typeof envelope?.message === 'string' ? envelope.message : ''
    if (code !== 'provider_not_configured' && !/provider is not configured/i.test(message)) return undefined
    return { status: evidence.status, reason: this.redact(message || code || 'provider not configured').slice(0, 256) }
  }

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
  async failureFacts(code: string): Promise<KodoFailureFacts> {
    const evidence = await this.evidence
    const retryAt = this.retryAt
    const facts: KodoFailureFacts = {
      // A transport failure never reaches the gateway, so nothing is known.
      retryable: RETRYABLE_FAILURES.has(code),
      accountScoped: ACCOUNT_SCOPED_FAILURES.has(code),
      modelScoped: MODEL_SCOPED_FAILURES.has(code),
      providerUnavailable: code === 'MODEL_UNSUPPORTED',
    }
    if (evidence !== undefined) {
      facts.status = evidence.status
      const envelope = readErrorEnvelope(evidence.body.text).error
      if (typeof envelope?.code === 'string' && envelope.code.length <= 128) {
        facts.upstreamCode = this.redact(envelope.code).slice(0, 512)
      }
      if (typeof envelope?.message === 'string' && envelope.message.length > 0) {
        facts.upstreamMessage = this.redact(envelope.message).slice(0, 512)
      }
      const requestId = evidence.requestId?.trim()
      if (requestId !== undefined && requestId.length > 0 && requestId.length <= 128) facts.requestId = requestId
    }
    if (retryAt !== undefined && facts.retryable) facts.retryAtMs = retryAt
    return facts
  }

  /** Upstream retry deadline consumed by the host retry policy and key cooldown. */
  retryDeadline(): number | undefined { return this.retryAt }

  /** Whether the request never produced an HTTP response at all. */
  get transportFailure(): boolean { return this.transportFailed }

  async failureMessage(original: string): Promise<string> {
    let message = this.redact(original)
    const evidence = await this.evidence
    if (!evidence) {
      if (isKodoContextCapacityError(message)) message += ` [${CONTEXT_CAPACITY_HINT}]`
      return `${this.options.provider}/${this.options.model}: ${message}`
    }
    const { status, body } = evidence
    if (body.bytes > 0 && message.includes('status code (no body)')) message = `${status} ${body.text.slice(0, 1024)}`
    const presence = body.bytes > 0 ? 'nonempty' : body.readFailed ? 'unavailable' : 'empty'
    // A 5xx body that is an ops report is replaced by its summary: the SDK has
    // already pasted the whole document into `message`, and the short form keeps
    // the actionable parts (cause, retry delay, ray id) in front of the reader.
    const summary = status >= 500 ? upstreamGatewaySummary(body.text) : undefined
    if (summary !== undefined) {
      const head = message.indexOf('): ')
      message = `${head >= 0 ? message.slice(0, head + 3) : ''}${summary}`
    }
    message += ` [HTTP ${status}; response body: ${presence}${body.truncated ? ', truncated' : ''}${body.readFailed ? ', incomplete read' : ''}]`
    if ([400, 413, 422].includes(status)) {
      const { maxTokens, contextWindow } = this.options
      const allowance = typeof maxTokens === 'number' ? `max_tokens=${maxTokens}` : 'output allowance unavailable'
      const window = typeof contextWindow === 'number' ? `; context window=${contextWindow}` : ''
      message += ` [${allowance}${window}. ${CONTEXT_CAPACITY_HINT}]`
    }
    return `${this.options.provider}/${this.options.model}: ${message}`
  }
}

/** Bounded, credential-free reasons for usage HTTP failures. */
const MAX_ERROR_BYTES = 16 * 1024

const ERROR_READ_TIMEOUT_MS = 1000

const MAX_REASON_CHARS = 256

interface UsageErrorOptions {
  apiKey: string
  baseURL: string
  proxyURL: string
  signal: AbortSignal
}

function errorMessage(value: unknown): string | undefined {
  if (typeof value === 'string') return value
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
  const error = value as Record<string, unknown>
  for (const field of ['message', 'detail', 'reason', 'error_description']) {
    if (typeof error[field] === 'string' && error[field].trim()) return error[field]
  }
  return errorMessage(error.data) ?? (typeof error.type === 'string' ? error.type
    : typeof error.code === 'string' ? error.code : undefined)
}

function redact(text: string, options: UsageErrorOptions, incomplete: boolean): string {
  const secrets = [options.apiKey]
  for (const endpoint of [options.baseURL, options.proxyURL]) {
    if (!endpoint) continue
    const url = new URL(endpoint)
    for (const credential of [url.username, url.password]) {
      if (credential) secrets.push(credential, decodeURIComponent(credential))
    }
    if (url.username || url.password) {
      secrets.push(Buffer.from(`${decodeURIComponent(url.username)}:${decodeURIComponent(url.password)}`).toString('base64'))
    }
  }
  const variants = [...new Set(secrets.filter(Boolean).flatMap(secret =>
    [secret, JSON.stringify(secret).slice(1, -1), encodeURIComponent(secret)]))]
    .sort((left, right) => right.length - left.length)
  for (const secret of variants) {
    text = text.replaceAll(secret, '[REDACTED]')
    // A capped or interrupted response can end halfway through an echoed key.
    if (incomplete) for (let length = Math.min(secret.length - 1, text.length); length > 0; length--) {
      if (text.endsWith(secret.slice(0, length))) {
        text = text.slice(0, -length) + '[REDACTED]'
        break
      }
    }
  }
  return text
    .replace(/\b(Bearer|Basic)\s+[\w.~+/=-]+/gi, '$1 [REDACTED]')
    .replace(/\b(authorization|proxy-authorization|cookie|set-cookie)\b(["']?\s*:\s*)("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^\r\n]+)/gi,
      '$1$2[REDACTED]')
    .replace(/\b(api[_ -]?key|access[_ -]?token|refresh[_ -]?token|client[_ -]?secret|token|password|secret|authorization|cookie)\b(["']?\s*[:=]\s*)("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^\s,;<>]+)/gi,
      '$1$2[REDACTED]')
    .replace(/https?:\/\/[^\s<>"']+/gi, raw => {
      try {
        const url = new URL(raw)
        url.username = ''; url.password = ''; url.search = ''; url.hash = ''
        return url.href
      } catch { return '[REDACTED URL]' }
    })
}

/** Read only diagnostic text; a slow/broken error body cannot hide its HTTP status. */
export async function readUsageError(response: Response, options: UsageErrorOptions): Promise<string | undefined> {
  const reader = response.body?.getReader()
  if (!reader) return undefined
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(ERROR_READ_TIMEOUT_MS)])
  const abort = Promise.withResolvers<never>()
  const onAbort = (): void => { abort.reject(signal.reason) }
  const chunks: Uint8Array[] = []
  let bytes = 0
  let incomplete = false
  try {
    signal.throwIfAborted()
    signal.addEventListener('abort', onAbort, { once: true })
    while (true) {
      const part = await Promise.race([reader.read(), abort.promise])
      if (part.done) break
      const remaining = MAX_ERROR_BYTES - bytes
      chunks.push(part.value.slice(0, remaining))
      bytes += Math.min(part.value.byteLength, remaining)
      if (bytes === MAX_ERROR_BYTES) { incomplete = true; break }
    }
  } catch {
    incomplete = true
  } finally {
    signal.removeEventListener('abort', onAbort)
    void reader.cancel().catch(() => {})
    reader.releaseLock()
  }
  let text = Buffer.concat(chunks, bytes).toString('utf8').replace(/\uFFFD$/, '')
  try {
    const body: unknown = JSON.parse(text)
    text = errorMessage(body && typeof body === 'object' && 'error' in body ? body.error : undefined)
      ?? errorMessage(body) ?? ''
  } catch {
    // Incomplete/malformed JSON must not expose unrelated fields or credentials.
    if (/^\s*[\[{]/.test(text)) return undefined
  }
  text = redact(text, options, incomplete)
    .replace(/<!--[\s\S]*?(?:-->|$)|<(script|style)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .replace(/\s+/g, ' ').trim()
  return text ? text.slice(0, MAX_REASON_CHARS) + (text.length > MAX_REASON_CHARS || incomplete ? '…' : '') : undefined
}
