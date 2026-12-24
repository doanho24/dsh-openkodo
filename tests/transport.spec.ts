import { gzipSync } from 'node:zlib'
import { createServer, type RequestListener } from 'node:http'
import { once } from 'node:events'
import { Socket } from 'node:net'
import { setTimeout as delay } from 'node:timers/promises'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  bareHostConnector,
  classifyKodoError,
  diagnosticURL,
  fetchJsonResponse,
  readJsonResponse,
  retryAfterDeadline,
  transportFailure,
  GatewayDiagnostics,
  ProxyTransport,
} from '../src/transport.ts'
import { Context } from '@deepseek-ai/cordis'
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import { OpenKodoAdapter } from '../src/adapter.ts'
import { OpenKodoCatalog } from '../src/catalog.ts'
import { assertProxyURL, PROVIDER_ID } from '../src/contracts.ts'
import { KodoUsageService } from '../src/accounts.ts'
import { configOf } from './support/host.ts'
import { mockProxy } from './support/proxy.ts'
import { mockGateway, textEvents, messagesEvents, responsesEvents } from './support/gateway.ts'
import { descriptorDocument, descriptorListing, descriptorRow, publicDocument, publicListing, publicRow, usageBody } from './support/data.ts'

describe('bounded HTTP', () => {
  const cleanups: Array<() => Promise<unknown>> = []

  afterEach(async () => { for (const cleanup of cleanups.splice(0).reverse()) await cleanup() })

  async function localEndpoint(listener: RequestListener): Promise<string> {
    const server = createServer(listener)
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    cleanups.push(() => new Promise<void>((resolve, reject) => {
      server.closeAllConnections()
      server.close(error => error ? reject(error) : resolve())
    }))
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('missing server address')
    return `http://127.0.0.1:${address.port}/models`
  }

  describe('readJsonResponse', () => {
    it('accepts ordinary UTF-8 JSON, including a leading BOM', async () => {
      const document = { name: '模型', data: ['a', 'b'] }
      const body = Buffer.from(JSON.stringify(document))

      await expect(readJsonResponse(new Response(body), 1024)).resolves.toEqual(document)
      await expect(readJsonResponse(new Response(Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), body])), 1024))
        .resolves.toEqual(document)
    })

    it('allows the exact input byte limit and counts UTF-8 bytes', async () => {
      const document = { name: '模型' }
      const body = Buffer.from(JSON.stringify(document))

      await expect(readJsonResponse(new Response(body), body.byteLength)).resolves.toEqual(document)
      await expect(readJsonResponse(new Response(body), body.byteLength - 1))
        .rejects.toThrow(/exceeds.*byte limit/i)
    })

    it.each([
      { description: 'missing Content-Length', headers: undefined },
      { description: 'dishonest Content-Length', headers: { 'content-length': '1' } },
    ])('cancels an oversized stream early with $description', async ({ headers }) => {
      let reads = 0
      let cancelled = false
      const body = new ReadableStream<Uint8Array>({
        pull(controller) {
          reads += 1
          controller.enqueue(Buffer.from('0123456789'))
          if (reads === 3) controller.close()
        },
        cancel() { cancelled = true },
      }, { highWaterMark: 0 })

      const result = readJsonResponse(new Response(body, { headers }), 16)

      await expect(result).rejects.toBeInstanceOf(RangeError)
      await expect(result).rejects.toThrow(/exceeds.*byte limit/i)
      expect(cancelled).toBe(true)
      expect(reads).toBe(2)
    })

    it.each([
      { description: 'malformed JSON', body: Buffer.from('{"private-token": broken}') },
      { description: 'an HTML error page', body: Buffer.from('<html>upstream error</html>') },
      { description: 'unlabeled compressed bytes', body: gzipSync(Buffer.from('{"data":[]}')) },
    ])('reports $description without echoing the response body', async ({ body }) => {
      const error: unknown = await readJsonResponse(new Response(body), 1024).catch(error => error)
      expect(error).toBeInstanceOf(SyntaxError)
      expect((error as Error).message).toBe('Response is not valid JSON')
      expect((error as Error).cause).toBeInstanceOf(SyntaxError)
    })

    it('rejects an oversized body without waiting for stream cancellation', async () => {
      const cancelled = Promise.withResolvers<void>()
      const response = new Response(new ReadableStream({
        start(stream) { stream.enqueue(new TextEncoder().encode('{"ok":true}')) },
        cancel() { return cancelled.promise },
      }))
      const pending = readJsonResponse(response, 1).catch(error => error)
      try {
        expect(await Promise.race([pending, delay(200, 'still waiting')])).toBeInstanceOf(RangeError)
        expect(response.body!.locked).toBe(false)
      } finally { cancelled.resolve(); await pending }
    })
  })

  describe('fetchJsonResponse', () => {
    it('bounds a fetcher that ignores cancellation and cancels its late response', async () => {
      const headers = Promise.withResolvers<Response>()
      const started = Promise.withResolvers<void>()
      const cancel = vi.fn()
      const fetcher = vi.fn(() => { started.resolve(); return headers.promise })
      const controller = new AbortController()
      const reason = new DOMException('fixture deadline', 'TimeoutError')
      const pending = fetchJsonResponse('https://fixture.invalid/models', { signal: controller.signal }, 1024, 'identity', fetcher)
      const outcome = pending.catch(error => error)
      await started.promise
      controller.abort(reason)
      try {
        expect(await Promise.race([outcome, delay(200, 'still waiting')])).toBe(reason)
      } finally {
        let stream!: ReadableStreamDefaultController<Uint8Array>
        headers.resolve(new Response(new ReadableStream({
          start(controller) { stream = controller; controller.enqueue(new TextEncoder().encode('{"ok":true}')) }, cancel,
        })))
        await Promise.race([outcome, delay(50)])
        if (cancel.mock.calls.length === 0) stream.close()
        await outcome
      }
      await expect.poll(() => cancel.mock.calls.length).toBe(1)
      expect(fetcher).toHaveBeenCalledOnce()
    })

    it('bounds a stalled body even when stream cancellation never settles', async () => {
      const reading = Promise.withResolvers<void>()
      const cancelled = Promise.withResolvers<void>()
      let stream!: ReadableStreamDefaultController<Uint8Array>
      const cancel = vi.fn(() => cancelled.promise)
      const response = new Response(new ReadableStream<Uint8Array>({
        start(controller) { stream = controller; controller.enqueue(new TextEncoder().encode('{"ok":true}')) },
        pull() { reading.resolve() }, cancel,
      }, { highWaterMark: 0 }))
      const controller = new AbortController()
      const reason = new DOMException('fixture deadline', 'TimeoutError')
      const fetcher = vi.fn().mockResolvedValue(response)
      const pending = fetchJsonResponse('https://fixture.invalid/models', { signal: controller.signal }, 1024, 'identity', fetcher)
      const outcome = pending.catch(error => error)
      await reading.promise
      controller.abort(reason)
      try {
        expect(await Promise.race([outcome, delay(200, 'still waiting')])).toBe(reason)
        expect(cancel).toHaveBeenCalledOnce()
        expect(response.body!.locked).toBe(false)
        expect(fetcher).toHaveBeenCalledOnce()
      } finally {
        if (cancel.mock.calls.length === 0) stream.close()
        cancelled.resolve()
        await outcome
      }
    })

    it('does not wait for a failed HTTP response to finish cancellation', async () => {
      const cancelled = Promise.withResolvers<void>()
      const cancel = vi.fn(() => cancelled.promise)
      const response = new Response(new ReadableStream({ cancel }), { status: 503 })
      const fetcher = vi.fn().mockResolvedValue(response)
      const pending = fetchJsonResponse('https://fixture.invalid/models', {}, 1024, 'identity', fetcher)
      try {
        expect(await Promise.race([pending, delay(200, 'still waiting')])).toEqual({ response, body: undefined })
        expect(cancel).toHaveBeenCalledOnce()
        expect(fetcher).toHaveBeenCalledOnce()
      } finally { cancelled.resolve(); await pending }
    })

    it('bounds an error-body reader that ignores the request signal', async () => {
      const reading = Promise.withResolvers<void>()
      const body = Promise.withResolvers<unknown>()
      const response = new Response(new ReadableStream(), { status: 403 })
      const controller = new AbortController()
      const reason = new DOMException('fixture deadline', 'TimeoutError')
      const fetcher = vi.fn().mockResolvedValue(response)
      const pending = fetchJsonResponse('https://fixture.invalid/usage', { signal: controller.signal }, 1024, 'identity', fetcher,
        () => { reading.resolve(); return body.promise })
      const outcome = pending.catch(error => error)
      await reading.promise
      controller.abort(reason)
      try {
        expect(await Promise.race([outcome, delay(200, 'still waiting')])).toBe(reason)
        expect(fetcher).toHaveBeenCalledOnce()
      } finally { body.resolve(undefined); await outcome }
    })

    it('accepts gzip already decoded by Fetch without decompressing it twice', async () => {
      const document = { data: [{ id: 'compressed-model' }] }
      const endpoint = await localEndpoint((request, response) => {
        expect(request.headers['accept-encoding']).toBe('gzip')
        response.writeHead(200, { 'content-encoding': 'gzip', etag: '"compressed-version"' })
        response.end(gzipSync(Buffer.from(JSON.stringify(document))))
      })
      const result = await fetchJsonResponse(endpoint, { signal: AbortSignal.timeout(2000) }, 1024, 'gzip')
      expect(result.body).toEqual(document)
      expect(result.response.headers.get('etag')).toBe('"compressed-version"')
    })

    it.each([undefined, { 'content-encoding': 'gzip' }])('bounds recovered gzip output with headers %j', async (headers) => {
      const document = { data: 'x'.repeat(4096) }
      const plain = Buffer.from(JSON.stringify(document))
      const compressed = gzipSync(plain)
      expect(compressed.length).toBeLessThan(plain.length - 1)
      const fetch = vi.fn().mockImplementation(() => Promise.resolve(new Response(compressed, { headers })))
      vi.stubGlobal('fetch', fetch)
      expect((await fetchJsonResponse('https://fixture.invalid/metadata', {}, plain.length, 'gzip')).body).toEqual(document)
      await expect(fetchJsonResponse('https://fixture.invalid/metadata', {}, plain.length - 1, 'gzip'))
        .rejects.toBeInstanceOf(RangeError)
      expect(fetch).toHaveBeenCalledTimes(2)
    })

    it('bounds the raw gzip input before decompression', async () => {
      const compressed = gzipSync(Buffer.from('{"ok":true}'))
      const fetch = vi.fn().mockResolvedValue(new Response(compressed))
      vi.stubGlobal('fetch', fetch)
      await expect(fetchJsonResponse('https://fixture.invalid/metadata', {}, compressed.length - 1, 'gzip'))
        .rejects.toBeInstanceOf(RangeError)
      expect(fetch).toHaveBeenCalledOnce()
    })

    it.each([
      { description: 'truncated gzip', body: gzipSync(Buffer.from('{"private":"upstream text"}')).subarray(0, 12), message: 'Response is not valid gzip' },
      { description: 'gzip containing invalid JSON', body: gzipSync(Buffer.from('{"private":invalid}')), message: 'Response is not valid JSON' },
    ])('does not retry or expose $description', async ({ body, message }) => {
      const fetch = vi.fn().mockResolvedValue(new Response(body))
      vi.stubGlobal('fetch', fetch)
      await expect(fetchJsonResponse('https://fixture.invalid/metadata', {}, 1024, 'gzip'))
        .rejects.toMatchObject({ name: 'SyntaxError', message })
      expect(fetch).toHaveBeenCalledOnce()
    })

    it('cancels raw gzip recovery with the original request signal', async () => {
      const compressed = gzipSync(Buffer.from(JSON.stringify({ data: 'x'.repeat(8 * 1024 * 1024) })))
      const fetch = vi.fn().mockResolvedValue(new Response(compressed))
      vi.stubGlobal('fetch', fetch)
      const controller = new AbortController()
      const reason = new DOMException('fixture cancellation', 'AbortError')
      const pending = fetchJsonResponse('https://fixture.invalid/metadata', { signal: controller.signal }, 16 * 1024 * 1024, 'gzip')
      const result = expect(pending).rejects.toBe(reason)
      // gzip recovery is asynchronous, so a caller can cancel while it is decoding.
      setImmediate(() => controller.abort(reason))
      await result
      expect(fetch).toHaveBeenCalledOnce()
    })

    it('recovers a GET when the first connection closes before headers arrive', async () => {
      let requests = 0
      const endpoint = await localEndpoint((request, response) => {
        requests += 1
        expect(request.headers['accept-encoding']).toBe('identity')
        expect(request.headers.authorization).toBe('Bearer fixture-key')
        if (requests === 1) { response.destroy(); return }
        response.setHeader('content-type', 'application/json')
        response.setHeader('etag', '"fixture-version"')
        response.end('{"data":[{"id":"recovered"}]}')
      })
      const headers = new Headers({ authorization: 'Bearer fixture-key', 'accept-encoding': 'gzip' })
      const result = await fetchJsonResponse(endpoint, { method: 'GET', headers, signal: AbortSignal.timeout(2000) }, 1024)
      expect(result.body).toEqual({ data: [{ id: 'recovered' }] })
      expect(result.response.headers.get('etag')).toBe('"fixture-version"')
      expect(requests).toBe(2)
      expect(headers.get('accept-encoding')).toBe('gzip')
    })

    it('retries a connection lost during the response body, after headers have arrived', async () => {
      let requests = 0
      let receivedHeaders = 0
      const originalFetch = globalThis.fetch
      vi.stubGlobal('fetch', async (input: string | URL | Request, init?: RequestInit) => {
        const response = await originalFetch(input, init)
        receivedHeaders += 1
        return response
      })
      const endpoint = await localEndpoint((_request, response) => {
        requests += 1
        response.writeHead(200, { 'content-type': 'application/json' })
        if (requests === 1) {
          response.write('{"data":')
          setTimeout(() => response.destroy(), 20)
        } else response.end('{"data":[]}')
      })
      expect((await fetchJsonResponse(endpoint, { signal: AbortSignal.timeout(2000) }, 1024)).body).toEqual({ data: [] })
      expect(receivedHeaders).toBe(2)
      expect(requests).toBe(2)
    })

    it('stops after two attempts when the endpoint keeps disconnecting', async () => {
      let requests = 0
      const endpoint = await localEndpoint((_request, response) => { requests += 1; response.destroy() })
      await expect(fetchJsonResponse(endpoint, { signal: AbortSignal.timeout(2000) }, 1024)).rejects.toBeInstanceOf(Error)
      expect(requests).toBe(2)
    })

    it.each([304, 401, 503])('returns HTTP %i without retrying or parsing the error body', async (status) => {
      const cancel = vi.fn()
      const response = new Response(status === 304 ? null : new ReadableStream({
        start(controller) { controller.enqueue(new TextEncoder().encode('upstream private text')) },
        cancel,
      }), { status })
      const fetch = vi.fn().mockResolvedValue(response)
      vi.stubGlobal('fetch', fetch)
      expect(await fetchJsonResponse('https://fixture.invalid/models', {}, 1024)).toEqual({ response, body: undefined })
      expect(fetch).toHaveBeenCalledTimes(1)
      expect(cancel).toHaveBeenCalledTimes(status === 304 ? 0 : 1)
    })

    it.each(['throw', 'reject'])('keeps the HTTP status and cancels the body when an error reader fails by %s', async mode => {
      const cancel = vi.fn()
      const response = new Response(new ReadableStream({ cancel }), { status: 403 })
      const fetcher = vi.fn().mockResolvedValue(response)
      const failure = Object.assign(new Error('private diagnostic failure'), { code: 'ECONNRESET' })
      const readError = () => { if (mode === 'throw') throw failure; return Promise.reject(failure) }
      expect(await fetchJsonResponse('https://fixture.invalid/usage', {}, 1024, 'identity', fetcher, readError))
        .toEqual({ response, body: undefined })
      expect(fetcher).toHaveBeenCalledOnce()
      expect(cancel).toHaveBeenCalledOnce()
    })

    it.each([
      { body: '{"private":invalid}', maxBytes: 1024, error: SyntaxError },
      { body: '{"data":"oversized"}', maxBytes: 2, error: RangeError },
    ])('does not retry JSON parsing or response limits: $error.name', async ({ body, maxBytes, error }) => {
      const fetch = vi.fn().mockImplementation(() => Promise.resolve(new Response(body)))
      vi.stubGlobal('fetch', fetch)
      await expect(fetchJsonResponse('https://fixture.invalid/models', {}, maxBytes)).rejects.toBeInstanceOf(error)
      expect(fetch).toHaveBeenCalledTimes(1)
    })

    it.each(['ECONNRESET', 'EPIPE', 'UND_ERR_SOCKET', 'EAI_AGAIN'])('recovers the nested transient transport code %s', async (code) => {
      const cause = new Error('private upstream detail', { cause: Object.assign(new Error('private transport detail'), { code }) })
      const fetch = vi.fn().mockRejectedValueOnce(new TypeError('fetch failed', { cause })).mockResolvedValue(Response.json({ ok: true }))
      vi.stubGlobal('fetch', fetch)
      const signal = AbortSignal.timeout(2000)
      expect((await fetchJsonResponse('https://fixture.invalid/models', { signal }, 1024)).body).toEqual({ ok: true })
      expect(fetch).toHaveBeenCalledTimes(2)
      expect(fetch.mock.calls.every(([, options]) => options.signal === signal)).toBe(true)
    })

    it.each(['CERT_HAS_EXPIRED', 'DEPTH_ZERO_SELF_SIGNED_CERT', 'ENOTFOUND', 'ECONNREFUSED'])('does not retry %s', async (code) => {
      const error = new TypeError('fetch failed', { cause: Object.assign(new Error('private transport detail'), { code }) })
      const fetch = vi.fn().mockRejectedValue(error)
      vi.stubGlobal('fetch', fetch)
      await expect(fetchJsonResponse('https://fixture.invalid/models', {}, 1024)).rejects.toBe(error)
      expect(fetch).toHaveBeenCalledTimes(1)
    })

    it('does not follow more than five error objects in a cause chain', async () => {
      let error = Object.assign(new Error('socket closed'), { code: 'ECONNRESET' }) as Error
      for (let depth = 0; depth < 5; depth += 1) error = new Error('wrapped', { cause: error })
      const fetch = vi.fn().mockRejectedValue(error)
      vi.stubGlobal('fetch', fetch)
      await expect(fetchJsonResponse('https://fixture.invalid/models', {}, 1024)).rejects.toBe(error)
      expect(fetch).toHaveBeenCalledTimes(1)
    })

    it('cancels the backoff without starting a second request when the caller aborts', async () => {
      const controller = new AbortController()
      const fetch = vi.fn().mockRejectedValue(Object.assign(new Error('closed'), { code: 'ECONNRESET' }))
      vi.stubGlobal('fetch', fetch)
      const pending = fetchJsonResponse('https://fixture.invalid/models', { signal: controller.signal }, 1024)
      const result = expect(pending).rejects.toMatchObject({ name: 'AbortError' })
      await delay(20)
      controller.abort()
      await result
      await delay(170)
      expect(fetch).toHaveBeenCalledTimes(1)
    })

    it('uses the original deadline while reading the retried response body', async () => {
      let requests = 0
      const endpoint = await localEndpoint((_request, response) => {
        requests += 1
        if (requests === 1) { response.destroy(); return }
        response.writeHead(200, { 'content-type': 'application/json' })
        response.write('{"data":')
      })
      const signal = AbortSignal.timeout(500)
      const error: unknown = await fetchJsonResponse(endpoint, { signal }, 1024).catch(error => error)
      expect(signal.aborted).toBe(true)
      expect(error).toBe(signal.reason)
      expect(requests).toBe(2)
    })

    it('rejects methods other than GET before issuing any request', async () => {
      const fetch = vi.fn()
      vi.stubGlobal('fetch', fetch)
      await expect(fetchJsonResponse('https://fixture.invalid/models', { method: 'POST' }, 1024)).rejects.toThrow('must use GET')
      expect(fetch).not.toHaveBeenCalled()
    })
  })

  describe('safe transport diagnostics', () => {
    it('keeps nested error codes but never includes the original error message', () => {
      const error = new TypeError('private fetch detail', { cause: new Error('private wrapper', {
        cause: Object.assign(new Error('secret credential'), { code: 'ECONNRESET' }),
      }) })
      expect(transportFailure(error)).toBe('network error (ECONNRESET)')
      expect(transportFailure(new Error('secret credential'))).toBe('network request failed')
      expect(transportFailure(new DOMException('secret credential', 'TimeoutError'))).toBe('request timed out or was aborted')
    })

    it('strips credentials, query strings and fragments from diagnostic URLs', () => {
      expect(diagnosticURL('https://user:password@example.invalid/v1/models?key=secret#private'))
        .toBe('https://example.invalid/v1/models')
    })
  })
})

describe('OpenKodo HTTP classification', () => {
  it.each([
    [401, { error: { message: 'Invalid API key', type: 'authentication_error' } }, 'AUTH'],
    [401, { type: 'error', error: { type: 'authentication_error', message: 'Invalid API key' } }, 'AUTH'],
    [402, { error: { message: 'Out of credits', code: 'insufficient_credits' } }, 'QUOTA'],
    [402, { error: { message: 'A plan is required', code: 'subscription_required' } }, 'QUOTA'],
    [402, { error: { message: 'Payment required' } }, 'QUOTA'],
    [403, { error: { message: 'Model is not in your plan', code: 'model_not_in_plan' } }, 'PERMISSION_DENIED'],
    [403, { error: { message: 'Access denied' } }, 'PERMISSION_DENIED'],
    [404, { error: { message: 'Unknown model', code: 'model_not_found' } }, 'UNKNOWN_MODEL'],
    [429, { error: { message: '5-hour limit reached', type: 'rate_limit_error' } }, 'RATE_LIMIT'],
    [429, { error: { message: 'Concurrency limit reached' } }, 'RATE_LIMIT'],
    [502, { error: { message: 'Upstream error' } }, 'SERVER'],
    // A provider the gateway has not wired up is a standing fact about the model,
    // not a transient outage: the harness retries SERVER failures.
    [503, { error: { message: 'Provider not configured' } }, 'MODEL_UNSUPPORTED'],
    [503, { error: { code: 'provider_not_configured', message: 'The anthropic provider is not configured yet.' } }, 'MODEL_UNSUPPORTED'],
    // Every other 5xx stays transient.
    [503, { error: { message: 'upstream unavailable' } }, 'SERVER'],
    [504, { error: { message: 'Gateway timeout' } }, 'SERVER'],
    [400, { error: { message: 'Invalid request' } }, 'INVALID_REQUEST'],
  ] as const)('classifies HTTP %s from the OpenKodo status contract', (status, body, expected) => {
    expect(classifyKodoError(status, JSON.stringify(body), 'PI_AI_ERROR')).toBe(expected)
  })

  it('never turns an exhausted account into a model permission or a 5xx into a quota', () => {
    // A 402 is the only signal that the account itself is exhausted.
    expect(classifyKodoError(402, 'insufficient credits', 'AUTH')).toBe('QUOTA')
    expect(classifyKodoError(403, 'insufficient credits', 'AUTH')).toBe('PERMISSION_DENIED')
    expect(classifyKodoError(500, '{"error":{"message":"Previous request had insufficient credits"}}', 'QUOTA')).toBe('SERVER')
    // A model-scoped 401 stays a credential rejection.
    expect(classifyKodoError(401, '{"error":{"type":"ModelError","message":"invalid API key for this model"}}', 'PI_AI_ERROR')).toBe('AUTH')
  })

  it('reads explicit context-overflow evidence on a rejected request body', () => {
    expect(classifyKodoError(400, '{"error":{"code":"context_length_exceeded","message":"Limit reached"}}', 'INVALID_REQUEST')).toBe('CONTEXT_WINDOW_EXCEEDED')
    expect(classifyKodoError(422, '{"error":{"type":"context_window_exceeded","message":"Limit reached"}}', 'INVALID_REQUEST')).toBe('CONTEXT_WINDOW_EXCEEDED')
    expect(classifyKodoError(400, '{"message":"Prompt exceeds the model context window"}', 'INVALID_REQUEST')).toBe('CONTEXT_WINDOW_EXCEEDED')
    expect(classifyKodoError(400, '{}', 'CONTEXT_WINDOW_EXCEEDED')).toBe('CONTEXT_WINDOW_EXCEEDED')
    expect(classifyKodoError(413, 'request body too large', 'INVALID_REQUEST')).toBe('INVALID_REQUEST')
    expect(classifyKodoError(502, '{"error":{"message":"previous request: context_length_exceeded"}}', 'CONTEXT_WINDOW_EXCEEDED')).toBe('SERVER')
  })

  it('parses delta-seconds and HTTP-date Retry-After values', () => {
    const now = Date.parse('2026-11-20T00:00:00Z')
    expect(retryAfterDeadline('120', now)).toBe(now + 120_000)
    expect(retryAfterDeadline(' 8 ', now)).toBe(now + 8_000)
    expect(retryAfterDeadline('Fri, 20 Nov 2026 00:02:00 GMT', now)).toBe(now + 120_000)
    // A server clock ahead of the local one keeps the delay relative to the server.
    expect(retryAfterDeadline('Fri, 20 Nov 2026 00:02:00 GMT', now, 'Fri, 20 Nov 2026 00:01:00 GMT')).toBe(now + 60_000)
    for (const value of [null, '', 'soon', '-5', '12.5']) expect(retryAfterDeadline(value, now)).toBeUndefined()
  })

  it.each([
    { estimatedContextTokens: 70_000, maxTokens: 10_000, contextWindow: 100_000, expected: 'CONTEXT_WINDOW_EXCEEDED' },
    { estimatedContextTokens: 79_999, maxTokens: 0, contextWindow: 100_000, expected: 'INVALID_REQUEST' },
    { estimatedContextTokens: 80_000, maxTokens: 0, contextWindow: 100_000, expected: 'CONTEXT_WINDOW_EXCEEDED' },
    { estimatedContextTokens: 95_000, maxTokens: 10_000, contextWindow: 100_000, expected: 'CONTEXT_WINDOW_EXCEEDED' },
    { estimatedContextTokens: 1_000, maxTokens: 10_000, contextWindow: 100_000, expected: 'INVALID_REQUEST' },
    { estimatedContextTokens: 95_000, maxTokens: undefined, contextWindow: 100_000, expected: 'CONTEXT_WINDOW_EXCEEDED' },
    { estimatedContextTokens: 95_000, maxTokens: 10_000, contextWindow: undefined, expected: 'INVALID_REQUEST' },
    { estimatedContextTokens: undefined, maxTokens: 100_000, contextWindow: 100_000, expected: 'INVALID_REQUEST' },
    { estimatedContextTokens: 95_000, maxTokens: 10_000, contextWindow: 0, expected: 'INVALID_REQUEST' },
  ])('uses request capacity to classify a model-only 400: %j', async ({ expected, ...budget }) => {
    const diagnostics = new GatewayDiagnostics({ provider: 'test', model: 'test', apiKey: 'fixture-key', ...budget,
      fetch: async () => Response.json({ model: 'test' }, { status: 400 }) })
    await diagnostics.fetch('https://api.openkodo.dev/v1')
    expect(await diagnostics.failureCode('INVALID_REQUEST')).toBe(expected)
  })

  it.each([
    { status: 400, body: { model: 'test', message: 'Invalid parameter' }, expected: 'INVALID_REQUEST' },
    { status: 400, body: { model: 'test', error: {} }, expected: 'INVALID_REQUEST' },
    { status: 400, body: { model: 'test', message: '' }, expected: 'INVALID_REQUEST' },
    { status: 400, body: {}, expected: 'INVALID_REQUEST' },
    { status: 400, body: { model: 123 }, expected: 'INVALID_REQUEST' },
    { status: 413, body: { model: 'test' }, expected: 'INVALID_REQUEST' },
    { status: 422, body: { model: 'test' }, expected: 'INVALID_REQUEST' },
    { status: 500, body: { model: 'test' }, expected: 'SERVER' },
  ])('keeps unrelated failures unchanged near capacity: %j', async ({ status, body, expected }) => {
    const diagnostics = new GatewayDiagnostics({ provider: 'test', model: 'test', apiKey: 'fixture-key',
      estimatedContextTokens: 95_000, maxTokens: 10_000, contextWindow: 100_000,
      fetch: async () => Response.json(body, { status }) })
    await diagnostics.fetch('https://api.openkodo.dev/v1')
    expect(await diagnostics.failureCode('INVALID_REQUEST')).toBe(expected)
  })

  it('takes the retry delay a Cloudflare body states, since that body sends no header', async () => {
    // The 502 a reader saw on 2026-12-10 carried `retry_after: 60` in the body
    // and no Retry-After header, so the client retried for about 15 seconds and
    // gave up while the origin was still down.
    const cloudflare = {
      type: 'https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/error-502/',
      title: 'Error 502: Bad gateway', status: 502, detail: 'The origin web server returned an invalid or incomplete response to Cloudflare.',
      instance: 'a6784c23394f0f65', error_name: 'origin_bad_gateway', error_category: 'origin',
      ray_id: 'a6784c23394f0f65', zone: 'api.openkodo.dev', cloudflare_error: true,
      retryable: true, retry_after: 60, owner_action_required: true,
    }
    const diagnostics = new GatewayDiagnostics({ provider: 'dsh-openkodo', model: 'muse-ember-1.1', apiKey: 'ok_live_secret',
      fetch: async () => Response.json(cloudflare, { status: 502 }) })
    await diagnostics.fetch('https://api.openkodo.dev/v1/responses')
    expect(await diagnostics.failureCode('PI_AI_ERROR')).toBe('SERVER')
    const now = Date.now()
    const deadline = diagnostics.retryDeadline()
    expect(deadline).toBeGreaterThanOrEqual(now + 59_000)
    expect(deadline).toBeLessThanOrEqual(now + 61_000)
    const message = await diagnostics.failureMessage('openkodo API error (502): 502 {the whole document}')
    expect(message).toContain('origin_bad_gateway')
    expect(message).toContain('retry after 60s')
    expect(message).toContain('ray a6784c23394f0f65')
    // The operational advice and the type URL are not the reader's problem.
    expect(message).not.toContain('owner_action_required')
    expect(message).not.toContain('developers.cloudflare.com')
  })

  it('keeps the Retry-After header authoritative over a body that names another delay', async () => {
    const diagnostics = new GatewayDiagnostics({ provider: 'dsh-openkodo', model: 'muse-ember-1.1', apiKey: 'ok_live_secret',
      fetch: async () => Response.json({ error_name: 'origin_bad_gateway', zone: 'api.openkodo.dev', retry_after: 60 },
        { status: 502, headers: { 'retry-after': '5' } }) })
    await diagnostics.fetch('https://api.openkodo.dev/v1/responses')
    await diagnostics.failureCode('PI_AI_ERROR')
    expect(diagnostics.retryDeadline()! - Date.now()).toBeLessThan(10_000)
  })

  it('redacts the credential from a failure message and keeps the HTTP evidence', async () => {
    const diagnostics = new GatewayDiagnostics({ provider: 'dsh-openkodo', model: 'deepseek-v4.1-flash', apiKey: 'ok_live_secret',
      proxyURL: 'http://proxy-user:proxy-secret@proxy.invalid:8080',
      fetch: async () => Response.json({ error: { message: 'Invalid API key ok_live_secret', authorization: 'Bearer ok_live_secret' } }, { status: 401 }) })
    await diagnostics.fetch('https://api.openkodo.dev/v1')
    expect(await diagnostics.failureCode('PI_AI_ERROR')).toBe('AUTH')
    const message = await diagnostics.failureMessage('401 status code (no body)')
    expect(message).toContain('[HTTP 401; response body: nonempty]')
    expect(message).not.toContain('ok_live_secret')
    expect(message).not.toContain('proxy-secret')
  })

  it('reports a transport failure without inventing an HTTP status', async () => {
    const diagnostics = new GatewayDiagnostics({ provider: 'dsh-openkodo', model: 'deepseek-v4.1-flash', apiKey: 'ok_live_secret',
      fetch: async () => { throw Object.assign(new Error('socket closed'), { code: 'ECONNRESET' }) } })
    await expect(diagnostics.fetch('https://api.openkodo.dev/v1')).rejects.toThrow('socket closed')
    expect(diagnostics.transportFailure).toBe(true)
    expect(await diagnostics.failureCode('TRANSPORT')).toBe('TRANSPORT')
    expect(await diagnostics.failureMessage('fetch failed')).toBe('dsh-openkodo/deepseek-v4.1-flash: fetch failed')
  })

  it('classifies an in-band SSE input-length rejection as context overflow with recovery advice', async () => {
    const diagnostics = new GatewayDiagnostics({ provider: 'dsh-openkodo', model: 'deepseek-v4.1-flash-1214', apiKey: 'ok_live_secret',
      fetch: async () => new Response('', { status: 200 }) })
    const original = 'The model could not process this request. Check the input length and parameters, then retry.'
    expect(await diagnostics.failureCode('PI_AI_ERROR')).toBe('PI_AI_ERROR')
    const message = await diagnostics.failureMessage(original)
    expect(message).toContain(original)
    expect(message).toContain('compact the conversation (/compact)')
    expect(message).not.toContain('[HTTP')
  })
})

describe('proxy dispatch', () => {
  const cleanups: Array<() => Promise<unknown>> = []

  afterEach(async () => {
    for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
    vi.restoreAllMocks()
  })

  async function generate(adapter: OpenKodoAdapter, model = 'deepseek-v4.1-flash') {
    return Array.fromAsync(adapter.stream({
      provider: PROVIDER_ID, model, sessionId: 'proxy-session' as never,
      messages: [createUserMessage({ content: [{ type: 'text', text: 'hi' }], source: { kind: 'plugin', plugin: 'test' } })],
    }))
  }

  describe('proxy address validation', () => {
    it('accepts supported addresses and blank, and never echoes credentials in errors', () => {
      expect(assertProxyURL('  ')).toBe('')
      expect(assertProxyURL(' http://localhost:7890 ')).toBe('http://localhost:7890/')
      expect(assertProxyURL('https://localhost')).toBe('https://localhost/')
      expect(assertProxyURL('socks5://user:password@localhost:1080')).toContain('socks5:')
      for (const value of ['localhost:7890', 'socks4://localhost', 'http://localhost:0', 'socks5://',
        'http://user:private-password@localhost/path', 'http://localhost?x=1', 'http://localhost#x', 'http://%zz:password@localhost']) {
        expect(() => assertProxyURL(value)).toThrow()
        try { assertProxyURL(value) } catch (error) { expect(String(error)).not.toContain('private-password') }
      }
    })
  })

  describe('SOCKS5 proxy connector', () => {
    // Windows' resolver accepts "[::1]", so only the Linux runners watched the
    // proxy test below fail before the fix. This pins the connector everywhere.
    it('hands the proxy connector IPv6 literals without their URL brackets', () => {
      const seen: { hostname: string; host?: string }[] = []
      const socket = new Socket()
      const connector = bareHostConnector((options, callback) => { seen.push(options); callback(null, socket) })
      connector({ hostname: '[::1]', host: '[::1]', port: 1080, protocol: 'http:' }, () => {})
      connector({ hostname: '[2001:db8::1]', port: 1080, protocol: 'http:' }, () => {})
      connector({ hostname: '127.0.0.1', port: 1080, protocol: 'http:' }, () => {})
      expect(seen).toEqual([
        { hostname: '::1', host: '::1', port: 1080, protocol: 'http:' },
        { hostname: '2001:db8::1', host: undefined, port: 1080, protocol: 'http:' },
        { hostname: '127.0.0.1', host: undefined, port: 1080, protocol: 'http:' },
      ])
    })
  })

  describe.each(['http', 'socks5'] as const)('%s proxy', protocol => {
    it.each([
      { label: 'chat completions', model: 'deepseek-v4.1-flash', path: '/v1/chat/completions', events: textEvents, namedEvents: false, overrides: {} },
      { label: 'Anthropic messages', model: 'claude-sonnet-5-5', path: '/v1/messages', events: messagesEvents('claude-sonnet-5-5'), namedEvents: true, overrides: {} },
      { label: 'OpenAI responses', model: 'deepseek-v4.1-flash', path: '/v1/responses', events: responsesEvents(), namedEvents: false,
        overrides: { modelProtocols: { 'deepseek-v4.1-flash': 'openai-responses' as const } } },
    ])('streams $label and discovers models through an authenticated proxy', async ({ model, path, events, namedEvents, overrides }) => {
      const gateway = await mockGateway()
      gateway.setListings([model])
      gateway.pushCompletions({ events, namedEvents })
      const proxy = await mockProxy(protocol, { target: gateway.url, username: 'user', password: 'p@ss' })
      cleanups.push(proxy.close)
      const adapter = new OpenKodoAdapter({
        config: () => configOf('http://gateway.invalid:4321/v1', { proxyURL: proxy.url.replace('://', '://user:p%40ss@'), ...overrides }),
        resolveApiKey: async () => 'test-key',
        onFallback: ({ error }) => { throw error },
      })
      cleanups.push(() => adapter.dispose())
      const chunks = await generate(adapter, model)
      expect(chunks).toContainEqual(expect.objectContaining({ type: 'text-delta', text: 'hello' }))
      expect(gateway.paths.map(requestPath => requestPath.split('?')[0])).toEqual(['/v1/models', '/api/public/models', path])
      expect(proxy.destinations.length).toBeGreaterThan(0)
      expect(proxy.destinations.every(destination => destination === 'gateway.invalid:4321')).toBe(true)
      expect(proxy.authorizations).toContain(protocol === 'http' ? `Basic ${Buffer.from('user:p@ss').toString('base64')}` : 'user:p@ss')
      expect(gateway.headers.at(-1)?.['x-opencode-session']).toBeUndefined()
      expect(gateway.headers.at(-1)?.['proxy-authorization']).toBeUndefined()
      expect(JSON.stringify(gateway.headers)).not.toContain('p@ss')
    })

    it('routes usage and model metadata through the proxy, and resets usage identity on change', async () => {
      const paths: string[] = []
      const server = createServer((req, res) => {
        paths.push(req.url!)
        res.setHeader('content-type', 'application/json')
        if (req.url === '/v1/models') res.end(JSON.stringify(descriptorDocument({ future: descriptorRow({ id: 'future' }) })))
        else if (req.url === '/api/public/models') res.end(JSON.stringify(publicDocument({ future: publicRow({ id: 'future', code: 'future' }) })))
        else res.end(JSON.stringify(usageBody()))
      })
      await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
      cleanups.push(() => new Promise<void>(resolve => server.close(() => resolve())))
      const address = server.address() as { port: number }
      const proxy = await mockProxy(protocol, { target: `http://127.0.0.1:${address.port}` })
      cleanups.push(proxy.close)
      const transport = new ProxyTransport()
      cleanups.push(() => transport.dispose())
      const ctx = new Context()
      cleanups.push(() => ctx.fiber.dispose())
      let proxyURL = proxy.url
      const service = new KodoUsageService(ctx, {
        baseURL: () => 'http://gateway.invalid:4321/v1', proxyURL: () => proxyURL,
        transport, resolveApiKey: async () => 'test-key',
      })
      const first = await service.read()
      expect(first.rolling.percent).toBe(25)
      // Exercise the same catalog metadata fetch path as the adapter.
      await new OpenKodoCatalog('http://gateway.invalid:4321/v1', {
        refreshMs: 60_000, resolveApiKey: async () => 'test-key', fetcher: transport.forProxy(proxyURL),
      }).snapshot(true)
      expect(paths).toContain('/v1/models')
      expect(paths).toContain('/api/public/models')
      expect(paths).toContain('/api/plugin/usage')
      expect(proxy.destinations).toContain('gateway.invalid:4321')
      const secondProxy = await mockProxy(protocol, { target: `http://127.0.0.1:${address.port}` })
      cleanups.push(secondProxy.close)
      proxyURL = secondProxy.url
      const second = await service.read()
      expect(second.source).not.toBe(first.source)
      expect(secondProxy.destinations).toContain('gateway.invalid:4321')
    })

    it('reaches a proxy whose address is an IPv6 literal', async () => {
      const gateway = await mockGateway()
      gateway.setListings(['deepseek-v4.1-flash'])
      const proxy = await mockProxy(protocol, { host: '::1', target: gateway.url })
      cleanups.push(proxy.close)
      expect(new URL(proxy.url).hostname).toBe('[::1]')
      const transport = new ProxyTransport()
      cleanups.push(() => transport.dispose())
      await (await transport.forProxy(proxy.url)('http://gateway.invalid:4321/models')).json()
      expect(proxy.destinations).toEqual(['gateway.invalid:4321'])
    })

    it('does not fall back to a direct connection when the proxy is unavailable', async () => {
      const gateway = await mockGateway()
      gateway.setListings(['deepseek-v4.1-flash'])
      const proxy = await mockProxy(protocol)
      await proxy.close()
      const transport = new ProxyTransport()
      cleanups.push(() => transport.dispose())
      await expect(transport.forProxy(proxy.url)!(gateway.baseURL + '/models')).rejects.toThrow()
      expect(gateway.paths).toEqual([])
    })

    it('preserves an active response when switching proxies and cancels stream reads on abort', async () => {
      const gateway = await mockGateway()
      gateway.setListings(['deepseek-v4.1-flash'])
      const first = await mockProxy(protocol)
      const second = await mockProxy(protocol)
      cleanups.push(first.close, second.close)
      const transport = new ProxyTransport()
      cleanups.push(() => transport.dispose())
      gateway.pushCompletions({ events: ['hello'], delayMs: 20 })
      const response = await transport.forProxy(first.url)!(gateway.baseURL + '/chat/completions', { method: 'POST', body: '{}' })
      await (await transport.forProxy(second.url)!(gateway.baseURL + '/models')).json()
      expect(await response.text()).toBe('data: hello\n\n')
      gateway.pushCompletions({ events: ['started'], hangOpen: true })
      const controller = new AbortController()
      const pending = await transport.forProxy(first.url)!(gateway.baseURL + '/chat/completions', {
        method: 'POST', body: '{}', signal: controller.signal,
      })
      const reader = pending.body!.getReader()
      await reader.read()
      const read = reader.read()
      controller.abort()
      await expect(read).rejects.toMatchObject({ name: 'AbortError' })
    })
  })

  it('switches proxies and clears the address without a restart, while preserving captured calls', async () => {
    const gateway = await mockGateway()
    gateway.setListings(['deepseek-v4.1-flash'])
    const first = await mockProxy('http')
    const second = await mockProxy('socks5')
    cleanups.push(first.close, second.close)
    let config = configOf(gateway.baseURL, { proxyURL: first.url })
    const adapter = new OpenKodoAdapter({ config: () => config, resolveApiKey: async () => 'test-key' })
    cleanups.push(() => adapter.dispose())
    for (const proxyURL of [first.url, second.url, '']) {
      config = { ...config, proxyURL }
      gateway.pushCompletions({ events: textEvents })
      expect(await generate(adapter)).toContainEqual(expect.objectContaining({ type: 'text-delta', text: 'hello' }))
    }
    // One catalog refresh per proxy address.
    expect(gateway.modelListings).toBe(3)
    expect(first.destinations.length).toBeGreaterThan(0)
    expect(second.destinations.length).toBeGreaterThan(0)
    const transport = new ProxyTransport()
    cleanups.push(() => transport.dispose())
    const captured = transport.forProxy(first.url)!
    await (await captured(gateway.baseURL + '/models')).json()
    await (await transport.forProxy(second.url)!(gateway.baseURL + '/models')).json()
    const before = first.destinations.length
    await (await captured(gateway.baseURL + '/models')).json()
    expect(first.destinations.length).toBeGreaterThan(before)
    expect(transport.forProxy('')).toBeUndefined()
  })
})
