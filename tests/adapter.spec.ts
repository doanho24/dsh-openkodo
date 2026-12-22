import { afterEach, expect, it, vi, beforeEach, describe } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import LlmRuntime from '@deepseek-ai/dsh-llm'
import {
  ReasoningEffortId,
  BlockAssembler,
  createUserMessage,
  MessageId,
  userAgent,
  type GenerateOptions,
  type StreamChunk,
} from '@deepseek-ai/dsh-llm'
import { OpenKodoAdapter } from '../src/adapter.ts'
import type { KodoUsage } from '../src/contracts.ts'
import { discoverCatalogModels, discoverSettingsModels, PROVIDER_ID } from '../src/catalog.ts'
import { PlainConfig } from '../src/config.ts'
import { configOf } from './support/host.ts'
import { mockGateway, textEvents, messagesEvents, responsesEvents, fullLiveListing } from './support/gateway.ts'
import { descriptorDocument, descriptorListing, descriptorRow, fixturePublicRows, publicDocument, publicRow } from './support/data.ts'
import { Session } from '@deepseek-ai/dsh-session-store'
import { SessionId, SessionLogOffset, SessionSeq, buildSessionHeader, checkSessionLog, type SessionEvent, type SessionHeader, type SessionHeaderMeta } from '@deepseek-ai/dsh-session'
import { ArraySessionData, buildForkCreation } from '@deepseek-ai/dsh-session-data'
import { AttachmentId, ImageVariantId, type ImageAttachmentRef, type ImageRequestTarget } from '@deepseek-ai/dsh-attachment'
import { randomUUID } from 'node:crypto'

/** Only the inference requests, in order, without their query string. */
const inferencePaths = (gateway: { paths: string[] }): string[] =>
  gateway.paths.map(path => path.split('?')[0]!)
    .filter(path => path.startsWith('/v1/chat') || path.startsWith('/v1/messages') || path.startsWith('/v1/responses'))

describe('requests and deadlines', () => {
  const IMAGE_REF: ImageAttachmentRef = {
    attachmentId: AttachmentId(`sha256:${'a'.repeat(64)}`),
    mediaType: 'image/png',
    bytes: 1,
    width: 1,
    height: 1,
  }

  beforeEach(() => {
    vi.stubEnv('OPENKODO_API_KEY', 'test-key')
  })

  async function drain(stream: AsyncIterable<StreamChunk>): Promise<StreamChunk[]> {
    const chunks: StreamChunk[] = []
    for await (const chunk of stream) chunks.push(chunk)
    return chunks
  }

  function requestOf(overrides: Partial<GenerateOptions> = {}): GenerateOptions {
    return {
      provider: PROVIDER_ID,
      model: 'deepseek-v4.1-flash',
      messages: [createUserMessage({
        content: [{ type: 'text', text: 'hi' }],
        source: { kind: 'plugin', plugin: 'test' },
      })],
      ...overrides,
    }
  }

  async function adapterFor(baseURL: string, apiKey = 'test-key'): Promise<OpenKodoAdapter> {
    return new OpenKodoAdapter({
      config: () => configOf(baseURL),
      resolveApiKey: () => Promise.resolve(apiKey),
    })
  }

  function finishOf(chunks: readonly StreamChunk[]): Extract<StreamChunk, { type: 'finish' }> {
    const finish = chunks.find((chunk): chunk is Extract<StreamChunk, { type: 'finish' }> => chunk.type === 'finish')
    if (finish === undefined) throw new Error('missing finish chunk')
    return finish
  }

  function errorFailure(chunks: readonly StreamChunk[]): { code: string; status?: number; providerRetryAfterMs?: number } {
    const reason = finishOf(chunks).reason
    if (reason.kind !== 'error') throw new Error(`expected an error finish, got ${reason.kind}`)
    return reason.failure
  }

  afterEach(async () => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  describe('OpenKodoAdapter stream', () => {
    it.each(['resolve', 'prepare', 'stream'] as const)('cancels %s during discovery while another caller keeps the shared refresh', async (operation) => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      const original = globalThis.fetch
      const discoveryReads = vi.fn()
      let completeMetadata!: (response: Response) => void
      let metadataSignal: AbortSignal | null | undefined
      const started = Promise.withResolvers<void>()
      vi.stubGlobal('fetch', (input: string | URL | Request, init?: RequestInit) => {
        if (!String(input).endsWith('/v1/models')) return original(input, init)
        discoveryReads()
        metadataSignal = init?.signal
        started.resolve()
        return new Promise<Response>(resolve => { completeMetadata = resolve })
      })
      const adapter = await adapterFor(gateway.baseURL)
      const controller = new AbortController()
      const cancelled = operation === 'resolve'
        ? adapter.resolveModel(PROVIDER_ID, 'deepseek-v4.1-flash', controller.signal)
        : operation === 'prepare'
          ? adapter.prepareCall(PROVIDER_ID, 'deepseek-v4.1-flash', controller.signal)
          : drain(adapter.stream(requestOf({ signal: controller.signal })))
      const outcome = cancelled.then(value => ({ value }), error => ({ error }))
      const other = adapter.resolveModel(PROVIDER_ID, 'deepseek-v4.1-flash')
      await started.promise
      controller.abort()
      try {
        // Observe cancellation before releasing the unrelated shared network read.
        const result = await Promise.race([outcome, new Promise<null>(resolve => setTimeout(() => resolve(null), 2_000))])
        if (operation !== 'stream') expect(result).toMatchObject({ error: { code: 'ABORTED' } })
        else expect(result).toMatchObject({ value: [{ type: 'finish', reason: { kind: 'aborted' } }] })
        expect(metadataSignal?.aborted).toBe(false)
        expect(inferencePaths(gateway)).toEqual([])
      } finally {
        completeMetadata(Response.json(descriptorListing(fullLiveListing())))
        await outcome
        await expect(other).resolves.toMatchObject({ id: 'deepseek-v4.1-flash' })
        await adapter.dispose()
      }
      expect(discoveryReads).toHaveBeenCalledOnce()
    })

    it.each([
      { prompt_tokens_details: { cached_tokens: 80 } },
      { prompt_cache_hit_tokens: 80 },
      { cached_tokens: 80 },
    ])('preserves cached input from the wire usage %j', async (cacheFields) => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: [
        textEvents[0]!, textEvents[1]!,
        JSON.stringify({ choices: [{ delta: {}, index: 0, finish_reason: 'stop' }], usage: {
          prompt_tokens: 100, completion_tokens: 5, ...cacheFields,
        } }), '[DONE]',
      ] })
      const adapter = await adapterFor(gateway.baseURL)
      try {
        const chunks = await drain(adapter.stream(requestOf({ sessionId: 'cache-session' as never })))
        expect(chunks.find(chunk => chunk.type === 'usage')).toMatchObject({
          usage: { inputTokens: 20, outputTokens: 5, cacheReadTokens: 80, totalTokens: 105 },
        })
      } finally { await adapter.dispose() }
    })

    it('streams chat completions with the Harness attribution and no OpenCode session header', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: textEvents })
      const adapter = await adapterFor(gateway.baseURL)

      const chunks = await drain(adapter.stream(requestOf({ sessionId: 'session-1' as never })))

      expect(gateway.paths).toEqual(['/v1/models', '/api/public/models', '/v1/chat/completions'])
      expect(gateway.bodies[0]).toMatchObject({ model: 'deepseek-v4.1-flash' })
      expect(gateway.headers[2]?.['x-opencode-session']).toBeUndefined()
      expect(gateway.headers[2]?.['user-agent']).toBe(userAgent())
      expect(gateway.headers[2]?.authorization).toBe('Bearer test-key')
      const finish = chunks.find(chunk => chunk.type === 'finish')
      expect(finish).toMatchObject({ reason: { kind: 'stop' } })
      expect(chunks.some(chunk => chunk.type === 'text-delta' && chunk.text === 'hello')).toBe(true)
      expect(chunks.find(chunk => chunk.type === 'usage')).toMatchObject({
        usage: { inputTokens: 3, outputTokens: 1, totalTokens: 4 },
      })
      await adapter.dispose()
    })

    it.each([
      { maxTokens: undefined, expected: 384_000, guidance: 'Compact the context (/compact)' },
      { maxTokens: 512, expected: 512, guidance: 'Increase this model\'s "max output"' },
    ])('reports empty length completions with guidance for the $expected-token allowance', async ({ maxTokens, expected, guidance }) => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: [
        JSON.stringify({ choices: [{ delta: {}, index: 0, finish_reason: 'length' }],
          usage: { prompt_tokens: 3, completion_tokens: 0 } }),
        '[DONE]',
      ] })
      const adapter = await adapterFor(gateway.baseURL)
      try {
        const chunks = await drain(adapter.stream(requestOf({ ...maxTokens === undefined ? {} : { maxTokens } })))
        expect(chunks.at(-1)).toMatchObject({ type: 'finish', reason: { kind: 'error', failure: {
          code: 'INVALID_REQUEST', message: expect.stringContaining(guidance),
        } } })
        expect(chunks.find(chunk => chunk.type === 'usage')).toMatchObject({ usage: { inputTokens: 3, outputTokens: 0 } })
        expect(gateway.bodies).toHaveLength(1)
        expect(gateway.bodies[0]).toMatchObject({ model: 'deepseek-v4.1-flash', max_tokens: expected })
      } finally { await adapter.dispose() }
    })

    it('suggests compaction when the SDK clamps a large allowance to one token', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: [
        JSON.stringify({ choices: [{ delta: {}, index: 0, finish_reason: 'length' }] }), '[DONE]',
      ] })
      const adapter = new OpenKodoAdapter({
        config: () => configOf(gateway.baseURL, { modelLimits: { 'deepseek-v4.1-flash': { contextWindow: 4_096 } } }),
        resolveApiKey: async () => 'test-key',
      })
      try {
        const chunks = await drain(adapter.stream(requestOf()))
        expect(gateway.bodies[0]).toMatchObject({ max_tokens: 1 })
        expect(chunks).toHaveLength(1)
        expect(chunks[0]).toMatchObject({ type: 'finish', reason: { kind: 'error', failure: {
          code: 'INVALID_REQUEST', message: expect.stringContaining('Compact the context (/compact)'),
        } } })
      } finally { await adapter.dispose() }
    })

    it.each([200, 400])('clamps a Chinese conversation above 80 percent from replayed usage for HTTP %s', async status => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      const contextWindow = 131_072
      gateway.pushCompletions({ events: [
        textEvents[0]!, textEvents[1]!,
        JSON.stringify({ choices: [{ delta: {}, index: 0, finish_reason: 'stop' }], usage: {
          prompt_tokens: 110_000, completion_tokens: 1_024, prompt_tokens_details: { cached_tokens: 12_000 },
        } }), '[DONE]',
      ] })
      gateway.pushCompletions(status === 400
        ? { status, body: '{"model":"deepseek-v4.1-flash"}' }
        : { events: textEvents })
      const adapter = new OpenKodoAdapter({
        config: () => configOf(gateway.baseURL, { modelLimits: { 'deepseek-v4.1-flash': { contextWindow, maxTokens: 65_536 } } }),
        resolveApiKey: async () => 'test-key',
      })
      try {
        const first = requestOf({ messages: [createUserMessage({
          content: [{ type: 'text', text: '中文'.repeat(30_000) }], source: { kind: 'plugin', plugin: 'test' },
        })] })
        const assembler = new BlockAssembler()
        for (const chunk of await drain(adapter.stream(first))) assembler.push(chunk)
        // Persist and restore exactly as a host session does between turns.
        const previous = JSON.parse(JSON.stringify(assembler.message({
          provider: PROVIDER_ID, model: first.model, replayState: assembler.replayState,
        })))
        expect(previous.source.replayState.response.usage).toEqual({
          input: 98_000, output: 1_024, cacheRead: 12_000, cacheWrite: 0, totalTokens: 111_024,
        })
        const next = createUserMessage({ content: [{ type: 'text', text: '继续' }], source: { kind: 'plugin', plugin: 'test' } })
        const chunks = await drain(adapter.stream(requestOf({ messages: [...first.messages, previous, next] })))
        // Actual prior usage + one trailing token + the SDK's 4096-token reserve.
        expect(gateway.bodies[0]).toMatchObject({ max_tokens: 65_536 })
        expect(gateway.bodies[1]).toMatchObject({ max_tokens: contextWindow - 111_024 - 1 - 4_096 })
        expect(chunks.at(-1)).toMatchObject({ type: 'finish', reason: status === 400
          ? { kind: 'error', failure: { code: 'CONTEXT_WINDOW_EXCEEDED' } }
          : { kind: 'stop' } })
      } finally { await adapter.dispose() }
    })

    it.each(['compaction', 'pruning', 'system', 'tools', 'response', 'legacy'] as const)(
      'discards stale context usage after %s instead of clamping a short request to one token', async change => {
        const gateway = await mockGateway()
        gateway.setListings(fullLiveListing())
        gateway.pushCompletions({ events: [
          textEvents[0]!, textEvents[1]!,
          JSON.stringify({ choices: [{ delta: {}, index: 0, finish_reason: 'stop' }], usage: {
            prompt_tokens: 124_000, completion_tokens: 3_072, total_tokens: 127_072,
          } }), '[DONE]',
        ] })
        gateway.pushCompletions({ events: textEvents })
        const adapter = new OpenKodoAdapter({
          config: () => configOf(gateway.baseURL, { modelLimits: { 'deepseek-v4.1-flash': { contextWindow: 131_072, maxTokens: 65_536 } } }),
          resolveApiKey: async () => 'test-key',
        })
        const user = (text: string) => createUserMessage({
          content: [{ type: 'text', text }], source: { kind: 'plugin', plugin: 'test' },
        })
        const large = 'a'.repeat(420_000)
        const first = requestOf({
          system: change === 'system' ? large : 'System instructions',
          messages: [...(change === 'compaction' || change === 'pruning' ? [user(large)] : []), user('Keep this recent turn.')],
          tools: [{ name: 'lookup', description: change === 'tools' ? large : 'Look up a path', parameters: { type: 'object' } }],
        })
        try {
          const assembler = new BlockAssembler()
          for (const chunk of await drain(adapter.stream(first))) assembler.push(chunk)
          const previous = JSON.parse(JSON.stringify(assembler.message({
            provider: PROVIDER_ID, model: first.model, replayState: assembler.replayState,
          })))
          expect(previous.source.replayState.response.usage.totalTokens).toBe(127_072)
          if (change === 'legacy') delete previous.source.replayState.response.usageContext
          if (change === 'response') previous.content[0].text = 'Edited answer.'
          const next = {
            ...first,
            system: change === 'system' ? 'Updated system instructions' : first.system,
            tools: change === 'tools' ? [{ ...first.tools![0], description: 'Updated tool description' }] : first.tools,
            messages: [
              ...(change === 'compaction' ? [user('Compacted summary.'), first.messages.at(-1)!]
                : change === 'pruning' ? [first.messages.at(-1)!] : first.messages),
              previous, user('Continue.'),
            ],
          }
          const chunks = await drain(adapter.stream(next))
          expect(gateway.bodies[1]).toMatchObject({ max_tokens: 65_536 })
          expect(chunks.at(-1)).toMatchObject({ type: 'finish', reason: { kind: 'stop' } })
        } finally { await adapter.dispose() }
      },
    )

    it('keeps a model-only 400 as invalid request for a small context', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ status: 400, body: '{"model":"deepseek-v4.1-flash"}' })
      const adapter = await adapterFor(gateway.baseURL)
      try {
        const chunks = await drain(adapter.stream(requestOf()))
        expect(chunks.at(-1)).toMatchObject({ type: 'finish', reason: { kind: 'error', failure: { code: 'INVALID_REQUEST' } } })
      } finally { await adapter.dispose() }
    })

    it('forwards supported reasoning efforts and refuses unsupported ones before I/O', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: textEvents })
      const adapter = await adapterFor(gateway.baseURL)

      await drain(adapter.stream(requestOf({ reasoningEffort: ReasoningEffortId('high') })))
      expect(gateway.bodies[0]).toMatchObject({ reasoning_effort: 'high' })

      await expect(drain(adapter.stream(requestOf({ reasoningEffort: ReasoningEffortId('medium') }))))
        .rejects.toMatchObject({ code: 'UNSUPPORTED_REASONING_EFFORT' })
      // The refusal happened before the second request went out.
      expect(inferencePaths(gateway)).toHaveLength(1)
      await adapter.dispose()
    })

    it('omits the reasoning option for the off effort', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: textEvents })
      const adapter = await adapterFor(gateway.baseURL)

      // DeepSeek declares the wire `none` effort, so Off disables thinking natively.
      await drain(adapter.stream(requestOf({ model: 'deepseek-v4-pro', reasoningEffort: ReasoningEffortId('off') })))

      expect(gateway.bodies[0]).toMatchObject({ thinking: { type: 'disabled' } })
      expect(gateway.bodies[0]).not.toHaveProperty('reasoning_effort')
      await adapter.dispose()
    })

    it.each(['stream', 'prepare'] as const)('refuses GenerateOptions.stop as unsupported through %s', async operation => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      const adapter = await adapterFor(gateway.baseURL)

      const request = requestOf({ stop: ['now'] })
      const stream = operation === 'prepare'
        ? (await adapter.prepareCall(PROVIDER_ID, request.model)).stream(request)
        : adapter.stream(request)
      await expect(drain(stream)).rejects.toMatchObject({ code: 'UNSUPPORTED_OPTION' })
      // Direct streaming refuses the option before reading the catalog.
      if (operation === 'stream') expect(gateway.paths).toEqual([])
      expect(gateway.bodies).toHaveLength(0)
      await adapter.dispose()
    })

    it('reports an abort mid-stream as aborted, not as a server fault', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: textEvents.slice(0, 1), hangOpen: true })
      const adapter = await adapterFor(gateway.baseURL)
      const controller = new AbortController()

      const reading = drain(adapter.stream(requestOf({ signal: controller.signal })))
      // Let the request reach the gateway, then cancel it while the response hangs.
      await vi.waitFor(() => {
        if (inferencePaths(gateway).length < 1) throw new Error('waiting for the completions request')
      })
      controller.abort()

      // The shared event mapper turns an in-band terminal error under an aborted
      // caller into an aborted finish chunk rather than a thrown fault.
      const chunks = await reading
      expect(chunks.find(chunk => chunk.type === 'finish')).toMatchObject({
        reason: { kind: 'aborted' },
      })
      await adapter.dispose()
    })

    it('fails the stream when events stall past the idle timeout', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: textEvents, delayMs: 1_000 })
      const adapter = new OpenKodoAdapter({
        config: () => configOf(gateway.baseURL, { streamIdleTimeoutMs: 100 }),
        resolveApiKey: () => Promise.resolve('test-key'),
      })

      await expect(drain(adapter.stream(requestOf()))).rejects.toMatchObject({ code: 'TIMEOUT' })
      await adapter.dispose()
    })

    it('teardown abandons the upstream stream when the consumer stops early', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: textEvents })
      const adapter = await adapterFor(gateway.baseURL)

      let received = 0
      for await (const _chunk of adapter.stream(requestOf())) {
        received += 1
        break
      }

      // The generator's finally abandoned the SSE request; the next stream on a
      // fresh route works exactly the same.
      expect(received).toBe(1)
      await adapter.dispose()
    })

    it('reports a caller abort before the request starts as an aborted finish', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: textEvents })
      const adapter = await adapterFor(gateway.baseURL)
      const controller = new AbortController()
      controller.abort()

      const chunks = await drain(adapter.stream(requestOf({ signal: controller.signal })))
      expect(chunks.find(chunk => chunk.type === 'finish')).toMatchObject({
        reason: { kind: 'aborted' },
      })
      expect(gateway.paths).toEqual([])
      await adapter.dispose()
    })

    it('classifies a conversion failure under a concurrent caller abort as aborted', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      const adapter = await adapterFor(gateway.baseURL)
      const controller = new AbortController()
      const original = new Error('conversion lost its caller')
      const message = Object.defineProperty({}, 'content', {
        get() {
          controller.abort('caller cancelled during conversion')
          throw original
        },
      })
      const failing = requestOf({ signal: controller.signal })
      failing.messages = [message as never]

      expect((await drain(adapter.stream(failing))).at(-1)).toMatchObject({ reason: { kind: 'aborted', failure: { code: 'ABORTED' } } })
      await adapter.dispose()
    })

    it('rethrows conversion failures that are neither timeouts nor aborts', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      const adapter = await adapterFor(gateway.baseURL)
      const original = new Error('conversion exploded')
      const message = Object.defineProperty({}, 'content', {
        get() {
          throw original
        },
      })
      const failing = requestOf()
      failing.messages = [message as never]

      await expect(drain(adapter.stream(failing))).rejects.toBe(original)
      // The refusal happened before any provider request went out.
      expect(inferencePaths(gateway)).toEqual([])
      await adapter.dispose()
    })

    it('surfaces a provider error event as an error finish, not a throw', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ status: 500, body: '{"error":"boom"}' })
      const adapter = await adapterFor(gateway.baseURL)

      const chunks = await drain(adapter.stream(requestOf()))
      expect(chunks.find(chunk => chunk.type === 'finish')).toMatchObject({
        reason: { kind: 'error' },
      })
      await adapter.dispose()
    })

    it('reports the provider HTTP status and Retry-After wait on an error finish', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({
        status: 429,
        headers: { 'retry-after': '120' },
        body: JSON.stringify({ error: { type: 'rate_limit_error', message: 'slow down' } }),
      })
      const adapter = await adapterFor(gateway.baseURL)

      const failure = errorFailure(await drain(adapter.stream(requestOf())))

      expect(failure).toMatchObject({ code: 'RATE_LIMIT', status: 429 })
      expect(failure.providerRetryAfterMs).toBeGreaterThan(100_000)
      expect(failure.providerRetryAfterMs).toBeLessThanOrEqual(120_000)
      await adapter.dispose()
    })

    it('does not invent a Retry-After wait for a 429 without the header', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ status: 429, body: JSON.stringify({ error: { type: 'rate_limit_error', message: 'slow down' } }) })
      const adapter = await adapterFor(gateway.baseURL)

      const failure = errorFailure(await drain(adapter.stream(requestOf())))

      expect(failure).toMatchObject({ code: 'RATE_LIMIT', status: 429 })
      expect(failure).not.toHaveProperty('providerRetryAfterMs')
      await adapter.dispose()
    })

    it('omits Retry-After facts the failed response did not provide', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ status: 503, body: JSON.stringify({ error: { message: 'unavailable' } }) })
      const adapter = await adapterFor(gateway.baseURL)

      const failure = errorFailure(await drain(adapter.stream(requestOf())))

      expect(failure).toMatchObject({ code: 'SERVER', status: 503 })
      expect(failure).not.toHaveProperty('providerRetryAfterMs')
      await adapter.dispose()
    })

    it('classifies an in-band model_error SSE frame as a retryable server failure', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: ['{"error":{"code":"model_error","message":"The model could not complete this request. Please retry.","type":"server_error"}}'] })
      const adapter = await adapterFor(gateway.baseURL)

      const failure = errorFailure(await drain(adapter.stream(requestOf())))

      expect(failure).toMatchObject({ code: 'SERVER' })
      await adapter.dispose()
    })

    it('classifies a temporary unavailable model message as a retryable server failure', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: ['{"error":{"code":"model_error","message":"This model is unavailable right now. Please retry in a moment or switch models.","type":"server_error"}}'] })
      const adapter = await adapterFor(gateway.baseURL)

      const failure = errorFailure(await drain(adapter.stream(requestOf())))

      expect(failure).toMatchObject({ code: 'SERVER' })
      await adapter.dispose()
    })

    it.each([
      { status: 401, body: '{"error":{"message":"Invalid API key","type":"authentication_error"}}', code: 'AUTH' },
      { status: 402, body: '{"error":{"message":"Out of credits","code":"insufficient_credits"}}', code: 'QUOTA' },
      { status: 403, body: '{"error":{"message":"Model is not in your plan","code":"model_not_in_plan"}}', code: 'PERMISSION_DENIED' },
      { status: 404, body: '{"error":{"message":"Unknown model","code":"model_not_found"}}', code: 'UNKNOWN_MODEL' },
      { status: 502, body: '{"error":{"message":"Upstream error"}}', code: 'SERVER' },
      { status: 400, body: '{"error":{"message":"Invalid request"}}', code: 'INVALID_REQUEST' },
    ])('classifies an OpenKodo HTTP $status body as $code', async ({ status, body, code }) => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ status, body })
      const adapter = await adapterFor(gateway.baseURL)
      try {
        expect(errorFailure(await drain(adapter.stream(requestOf())))).toMatchObject({ code, status })
      } finally { await adapter.dispose() }
    })

    it('records a model the gateway advertises but cannot serve', async () => {
      const gateway = await mockGateway()
      gateway.setListings(['claude-haiku-5-5'])
      // What OpenKodo answers for an Anthropic model whose provider is not wired up.
      gateway.pushCompletions({
        status: 503,
        body: JSON.stringify({ error: { code: 'provider_not_configured', message: 'The anthropic provider is not configured yet.', type: 'server_error' }, type: 'error' }),
      })
      const recorded: { model: string; status: number; reason: string }[] = []
      const adapter = new OpenKodoAdapter({
        config: () => configOf(gateway.baseURL),
        resolveApiKey: () => Promise.resolve('test-key'),
        onModelUnavailable: detail => { recorded.push(detail) },
      })
      try {
        const failure = errorFailure(await drain(adapter.stream(requestOf({ model: 'claude-haiku-5-5' }))))
        // A standing configuration fact, not a transient server fault: the host
        // retry policy retries SERVER, which would spin on this forever.
        expect(failure).toMatchObject({ code: 'MODEL_UNSUPPORTED', status: 503 })
        expect(recorded).toHaveLength(1)
        expect(recorded[0]).toMatchObject({ model: 'claude-haiku-5-5', status: 503 })
        expect(recorded[0]!.reason).toContain('not configured')
      } finally { await adapter.dispose() }
    })

    it('does not record an ordinary transient 503', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ status: 503, body: '{"error":{"message":"upstream unavailable"}}' })
      const recorded: unknown[] = []
      const adapter = new OpenKodoAdapter({
        config: () => configOf(gateway.baseURL),
        resolveApiKey: () => Promise.resolve('test-key'),
        onModelUnavailable: detail => { recorded.push(detail) },
      })
      try {
        expect(errorFailure(await drain(adapter.stream(requestOf())))).toMatchObject({ code: 'SERVER', status: 503 })
        expect(recorded).toHaveLength(0)
      } finally { await adapter.dispose() }
    })

    it('classifies an Anthropic-shaped error body by its status', async () => {
      const gateway = await mockGateway()
      gateway.setListings(['claude-sonnet-5-5'])
      gateway.pushCompletions({ status: 402, body: '{"type":"error","error":{"type":"insufficient_credits","message":"Out of credits"}}', headers: { 'content-type': 'application/json' } })
      const adapter = await adapterFor(gateway.baseURL)
      try {
        const failure = errorFailure(await drain(adapter.stream(requestOf({ model: 'claude-sonnet-5-5' }))))
        expect(failure).toMatchObject({ code: 'QUOTA', status: 402, message: expect.stringContaining('Out of credits') })
      } finally { await adapter.dispose() }
    })

    it('degrades unusable replay state to provider-neutral history and reports it', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: textEvents })
      const degraded: string[] = []
      const adapter = new OpenKodoAdapter({
        config: () => configOf(gateway.baseURL),
        resolveApiKey: () => Promise.resolve('test-key'),
        onReplayDegrade: (reason) => {
          degraded.push(reason)
        },
      })
      const history = requestOf()
      history.messages = [
        createUserMessage({
          content: [{ type: 'text', text: 'hi' }],
          source: { kind: 'plugin', plugin: 'test' },
        }),
        {
          id: MessageId('m1'),
          role: 'assistant',
          content: [{ type: 'text', text: 'earlier answer' }],
          // Another adapter family's replay envelope: unusable here, so the
          // message converts provider-neutrally and the degradation is reported.
          source: {
            kind: 'model',
            provider: PROVIDER_ID,
            model: 'deepseek-v4.1-flash',
            replayState: { kind: 'foreign-adapter' },
          },
        },
      ]

      const chunks = await drain(adapter.stream(history))

      expect(degraded).toHaveLength(1)
      expect(chunks.find(chunk => chunk.type === 'finish')).toMatchObject({ reason: { kind: 'stop' } })
      await adapter.dispose()
    })

    it('keeps a successful stream when diagnostics observers throw', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: textEvents })
      const thrower = (): never => { throw new Error('observer exploded') }
      const adapter = new OpenKodoAdapter({
        config: () => configOf(gateway.baseURL),
        resolveApiKey: () => Promise.resolve('test-key'),
        onAccountSettled: thrower,
        onAccountSwitch: thrower,
        onReplayDegrade: thrower,
      })
      // A foreign replay envelope normally reports a degradation; a throwing
      // diagnostics observer must not turn conversion into a request failure.
      const history = requestOf()
      history.messages = [
        createUserMessage({ content: [{ type: 'text', text: 'hi' }], source: { kind: 'plugin', plugin: 'test' } }),
        {
          id: MessageId('m1'),
          role: 'assistant',
          content: [{ type: 'text', text: 'earlier answer' }],
          source: { kind: 'model', provider: PROVIDER_ID, model: 'deepseek-v4.1-flash', replayState: { kind: 'foreign-adapter' } },
        },
      ]

      const chunks = await drain(adapter.stream(history))

      expect(chunks.find(chunk => chunk.type === 'finish')).toMatchObject({ reason: { kind: 'stop' } })
      await adapter.dispose()
    })

    it('forwards temperature and maxTokens', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: textEvents })
      const adapter = await adapterFor(gateway.baseURL)

      await drain(adapter.stream(requestOf({ temperature: 0.2, maxTokens: 77 })))

      expect(gateway.bodies[0]).toMatchObject({ temperature: 0.2, max_tokens: 77 })
      await adapter.dispose()
    })

    it('refuses a model the live catalog does not serve', async () => {
      const gateway = await mockGateway()
      gateway.setListings(['kimi-k3'])
      const adapter = await adapterFor(gateway.baseURL)

      await expect(drain(adapter.stream(requestOf({ model: 'deepseek-v4.1-flash' }))))
        .rejects.toMatchObject({ code: 'UNKNOWN_MODEL' })
      expect(inferencePaths(gateway)).toEqual([])
      await adapter.dispose()
    })

    it('fails loud when no credential resolves', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      const adapter = new OpenKodoAdapter({
        config: () => configOf(gateway.baseURL),
        resolveApiKey: () => Promise.resolve(undefined),
      })

      await expect(drain(adapter.stream(requestOf())))
        .rejects.toMatchObject({ code: 'MISSING_CREDENTIAL' })
      expect(inferencePaths(gateway)).toEqual([])
      await adapter.dispose()
    })

    it('refuses image content without the durable attachment service', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      const adapter = await adapterFor(gateway.baseURL)

      const image = requestOf()
      image.messages = [createUserMessage({
        content: [{ type: 'image', attachment: IMAGE_REF }],
        source: { kind: 'plugin', plugin: 'test' },
      })]

      await expect(drain(adapter.stream(image))).rejects.toMatchObject({ code: 'UNSUPPORTED_CONTENT' })
      expect(inferencePaths(gateway)).toEqual([])
      await adapter.dispose()
    })

    it('refuses image content when the attachment service stays unmounted', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      const adapter = new OpenKodoAdapter({
        config: () => configOf(gateway.baseURL),
        resolveApiKey: () => Promise.resolve('test-key'),
        imageAccess: {
          resolveAttachments: () => undefined,
          resolveImageAccess: () => undefined,
        },
      })

      const image = requestOf()
      image.messages = [createUserMessage({
        content: [{ type: 'image', attachment: IMAGE_REF }],
        source: { kind: 'plugin', plugin: 'test' },
      })]

      await expect(drain(adapter.stream(image))).rejects.toMatchObject({ code: 'UNSUPPORTED_CONTENT' })
      expect(inferencePaths(gateway)).toEqual([])
      await adapter.dispose()
    })

    it('refuses image content on a text-only model before provider I/O', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      const adapter = await adapterFor(gateway.baseURL)

      const image = requestOf({ model: 'deepseek-v4-pro' })
      image.messages = [createUserMessage({
        content: [{ type: 'image', attachment: IMAGE_REF }],
        source: { kind: 'plugin', plugin: 'test' },
      })]

      await expect(drain(adapter.stream(image))).rejects.toMatchObject({ code: 'UNSUPPORTED_CONTENT' })
      expect(inferencePaths(gateway)).toEqual([])
      await adapter.dispose()
    })

    it('lists only the models the active plan includes', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      const publicRows = fixturePublicRows()
      gateway.setPublicListing(200, publicDocument({ ...publicRows, 'kimi-k3': { ...publicRows['kimi-k3'], wallet_only: true } }))
      let plan = 'go'
      let usage: KodoUsage | undefined
      const adapter = new OpenKodoAdapter({
        config: () => configOf(gateway.baseURL, { kodoPlan: plan }),
        resolveApiKey: () => Promise.resolve('test-key'),
        accountUsage: () => Promise.resolve(usage),
        allowances: () => Promise.resolve({
          enforced: true,
          caps: {
            go: { 'deepseek-v4.1-flash': 18 },
            pro: { 'deepseek-v4.1-flash': 18, 'claude-opus-5-5': 36 },
            scale: { 'claude-opus-5-5': 50 },
          },
          requests: {},
        }),
      })
      const listed = async (): Promise<string[]> => (await adapter.listModels(PROVIDER_ID)).map(model => model.id)

      const go = await listed()
      expect(go).toContain('deepseek-v4.1-flash')
      expect(go).toContain('glm-4.6') // in no tier's allowances: not plan-gated
      expect(go).not.toContain('kimi-k3') // wallet-only: not part of any plan
      expect(go).not.toContain('claude-opus-5-5')

      plan = 'pro'
      expect(await listed()).toContain('claude-opus-5-5')

      // A future tier code is honoured from live allowances rather than falling back to Go.
      plan = 'scale'
      expect(await listed()).not.toContain('deepseek-v4.1-flash')
      expect(await listed()).toContain('claude-opus-5-5')
      expect(await listed()).toContain('glm-4.6')

      // A funded wallet with no plan pool sees every enabled model, including wallet-only ones.
      plan = 'go'
      usage = { rolling: { status: 'ok', percent: 0 }, weekly: { status: 'ok', percent: 0 }, monthly: { status: 'ok', percent: 0 }, balance: 5 }
      expect(await listed()).toEqual(expect.arrayContaining(['deepseek-v4.1-flash', 'kimi-k3', 'claude-opus-5-5']))

      // An empty wallet is not wallet mode and falls back to the plan filter.
      usage = { ...usage, balance: 0 }
      expect(await listed()).not.toContain('kimi-k3')
      expect(await listed()).not.toContain('claude-opus-5-5')

      // Wallet credit unlocks the full list even while a plan pool is still active.
      usage = { ...usage, monthly: { status: 'ok', percent: 10, limit: 120 }, balance: 5 }
      expect(await listed()).toEqual(expect.arrayContaining(['deepseek-v4.1-flash', 'kimi-k3', 'claude-opus-5-5']))
      await adapter.dispose()
    })

    it('describes models with capacities and selectable reasoning levels', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      const adapter = await adapterFor(gateway.baseURL)

      const models = await adapter.listModels(PROVIDER_ID)
      const flash = models.find(model => model.id === 'deepseek-v4.1-flash')
      expect(flash).toMatchObject({ provider: PROVIDER_ID, name: 'DeepSeek V4.1 Flash', inputModalities: ['text', 'image'] })

      const resolved = await adapter.resolveModel(PROVIDER_ID, 'deepseek-v4.1-flash')
      expect(resolved.context?.contextWindow).toBeGreaterThan(0)
      expect(resolved.reasoning?.efforts.map(effort => effort.id)).toContain(ReasoningEffortId('high'))
      expect(resolved.reasoning).not.toHaveProperty('defaultEffort')

      // A model that declares no reasoning exposes no controls at all.
      const noReasoning = await adapter.resolveModel(PROVIDER_ID, 'kimi-k3')
      expect(noReasoning.reasoning).toBeUndefined()

      await expect(adapter.resolveModel(PROVIDER_ID, 'absent'))
        .rejects.toMatchObject({ code: 'UNKNOWN_MODEL' })
      expect(adapter.providerInfo(PROVIDER_ID)).toEqual({ id: PROVIDER_ID, name: 'DSH OpenKodo' })
      await adapter.dispose()
    })

    it('bounds rejection and credential-version bookkeeping without changing cooldowns', async () => {
      const gateway = await mockGateway()
      gateway.setListings(['deepseek-v4.1-flash'])
      const adapter = await adapterFor(gateway.baseURL)
      const internals = adapter as unknown as {
        rejectedKeys: Map<string, Map<string, { until: number; reason: 'credential' }>>
        credentialVersions: Map<string, number>
        rememberRejectedKey(ref: string, gateway: string, ttlMs: number, reason: 'credential'): void
      }

      // Expired rejections are pruned before a new rejection is remembered.
      internals.rejectedKeys.set('EXPIRED', new Map([['https://gateway.invalid', { until: Date.now() - 1, reason: 'credential' }]]))
      internals.rememberRejectedKey('ACCOUNT_A', 'https://gateway.invalid', 300_000, 'credential')
      expect(internals.rejectedKeys.has('EXPIRED')).toBe(false)
      expect(internals.rejectedKeys.get('ACCOUNT_A')?.get('https://gateway.invalid')?.until).toBeGreaterThan(Date.now())

      // Credential events for references that are not accounts cannot grow the
      // version map past its cap, and the current reference survives pressure.
      for (let index = 0; index < 200; index += 1) adapter.forgetRejectedKey(`UNUSED_REF_${index}`)
      expect(internals.credentialVersions.size).toBeLessThanOrEqual(64)
      adapter.forgetRejectedKey('OPENKODO_API_KEY')
      expect(internals.credentialVersions.has('OPENKODO_API_KEY')).toBe(true)
      expect(internals.credentialVersions.size).toBeLessThanOrEqual(64)
      await adapter.dispose()
    })

    it('reports configured thinking budgets it ignores without failing resolution', async () => {
      const gateway = await mockGateway({
        models: { status: 200, body: descriptorDocument({ budgeted: descriptorRow({ id: 'budgeted', max_output_tokens: 5_000 }) }) },
        public: { status: 200, body: publicDocument({ budgeted: publicRow({ id: 'budgeted', code: 'budgeted', provider: 'anthropic', capabilities: ['text', 'reasoning'] }) }) },
      })
      const warnings: { model: string; reason: string }[] = []
      const adapter = new OpenKodoAdapter({
        config: () => configOf(gateway.baseURL, { modelLimits: { budgeted: { thinkingBudgets: [60_000, 3000] } } }),
        resolveApiKey: () => Promise.resolve('test-key'),
        onModelWarning: detail => warnings.push(detail),
      })

      const resolved = await adapter.resolveModel(PROVIDER_ID, 'budgeted')

      const ids = resolved.reasoning?.efforts.map(effort => String(effort.id)) ?? []
      expect(ids).toContain('budget:3000')
      expect(ids).not.toContain('budget:60000')
      expect(warnings).toHaveLength(1)
      expect(warnings[0]).toMatchObject({ model: 'budgeted' })
      expect(warnings[0]!.reason).toContain('60000')
      expect(warnings[0]!.reason).toContain('1024-3976')

      // A usable configuration reports nothing.
      const quiet = new OpenKodoAdapter({
        config: () => configOf(gateway.baseURL, { modelLimits: { budgeted: { thinkingBudgets: [3000] } } }),
        resolveApiKey: () => Promise.resolve('test-key'),
        onModelWarning: detail => warnings.push(detail),
      })
      await quiet.resolveModel(PROVIDER_ID, 'budgeted')
      expect(warnings).toHaveLength(1)
      await Promise.all([adapter.dispose(), quiet.dispose()])
    })

    it('applies and removes capacities immediately without dropping the catalog cache', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      let modelLimits: Record<string, { contextWindow?: number; maxTokens?: number }> = {}
      const adapter = new OpenKodoAdapter({
        config: () => configOf(gateway.baseURL, { modelLimits }),
        resolveApiKey: () => Promise.resolve('test-key'),
      })

      const advertised = (await adapter.resolveModel(PROVIDER_ID, 'deepseek-v4.1-flash')).context!.contextWindow
      expect(advertised).toBeGreaterThan(0)

      modelLimits = { 'deepseek-v4.1-flash': { contextWindow: 123_456, maxTokens: 5_432 } }
      expect((await adapter.resolveModel(PROVIDER_ID, 'deepseek-v4.1-flash')).context?.contextWindow).toBe(123_456)

      modelLimits = {}
      expect((await adapter.resolveModel(PROVIDER_ID, 'deepseek-v4.1-flash')).context?.contextWindow).toBe(advertised)
      expect(gateway.modelListings).toBe(1)
      await adapter.dispose()
    })
  })

  it.each(['caller', 'preparation', 'whole'] as const)('bounds an unresponsive credential resolver by %s cancellation', async kind => {
    const gateway = await mockGateway()
    gateway.setListings(['deepseek-v4.1-flash'])
    const started = Promise.withResolvers<void>()
    const late = Promise.withResolvers<string>()
    const controller = new AbortController()
    let warmed = false
    let stalled = false
    const adapter = new OpenKodoAdapter({ config: () => configOf(gateway.baseURL, {
      requestPreparationTimeoutMs: warmed && kind === 'preparation' ? 30 : 1000,
      requestTimeoutMs: kind === 'whole' ? 30 : 1000,
    }), resolveApiKey: () => {
      if (!stalled) return Promise.resolve('test-key')
      started.resolve()
      return late.promise
    } })
    // Warm the catalog while the credential still resolves; only the request's own key stalls.
    await adapter.resolveModel(PROVIDER_ID, 'deepseek-v4.1-flash')
    warmed = true
    stalled = true
    const pending = drain(adapter.stream(requestOf({ signal: controller.signal })))
    const outcome = pending.then(value => ({ value }), error => ({ error }))
    await started.promise
    if (kind === 'caller') controller.abort()
    try {
      const result = await Promise.race([outcome, new Promise(resolve => setTimeout(() => resolve('stalled'), 2_000))])
      if (kind === 'caller') expect(result).toMatchObject({ value: [{ reason: { kind: 'aborted', failure: { code: 'ABORTED' } } }] })
      else expect(result).toMatchObject({ error: { code: 'TIMEOUT' } })
      expect(gateway.bodies).toHaveLength(0)
    } finally { late.resolve('late-key'); await outcome }
    await Promise.resolve()
    expect(gateway.bodies).toHaveLength(0)
    await adapter.dispose()
  })

  it('times out image preparation even when the attachment service ignores cancellation', async () => {
    const gateway = await mockGateway()
    gateway.setListings(['deepseek-v4.1-flash'])
    const late = Promise.withResolvers<never>()
    const read = vi.fn(() => late.promise)
    let warmed = false
    const adapter = new OpenKodoAdapter({ config: () => configOf(gateway.baseURL, { requestPreparationTimeoutMs: warmed ? 30 : 1000 }),
      resolveApiKey: async () => 'fixture-key', imageAccess: {
        resolveAttachments: () => ({ readImageRequest: read }) as never,
        resolveImageAccess: () => undefined,
      } })
    await adapter.resolveModel(PROVIDER_ID, 'deepseek-v4.1-flash')
    warmed = true
    const pending = drain(adapter.stream(requestOf({ messages: [createUserMessage({
      content: [{ type: 'image', attachment: IMAGE_REF }], source: { kind: 'plugin', plugin: 'test' },
    })] })))
    const outcome = pending.then(value => ({ value }), error => ({ error }))
    try {
      expect(await Promise.race([outcome, new Promise(resolve => setTimeout(() => resolve('stalled'), 2_000))]))
        .toMatchObject({ error: { code: 'TIMEOUT' } })
      expect(read).toHaveBeenCalledTimes(1)
      expect(gateway.bodies).toHaveLength(0)
    } finally { late.reject(new Error('late attachment failure')); await outcome; await Promise.resolve(); await adapter.dispose() }
  })

  it('keeps one whole-request deadline across account fallback', async () => {
    const gateway = await mockGateway()
    gateway.setListings(['deepseek-v4.1-flash'])
    const started = Promise.withResolvers<void>()
    const release = Promise.withResolvers<string>()
    const accounts = [{ id: 'a', name: 'A', apiKeyEnv: 'ACCOUNT_A' }, { id: 'b', name: 'B', apiKeyEnv: 'ACCOUNT_B' }]
    const adapter = new OpenKodoAdapter({ config: () => configOf(gateway.baseURL, {
      accounts, autoSwitch: true, apiKeyEnv: 'ACCOUNT_A', requestTimeoutMs: 250, requestPreparationTimeoutMs: 1000,
    }), resolveApiKey: async config => {
      if (config.apiKeyEnv === 'ACCOUNT_A') {
        await new Promise(resolve => setTimeout(resolve, 45))
        return undefined
      }
      started.resolve()
      return release.promise
    } })
    await adapter.resolveModel(PROVIDER_ID, 'deepseek-v4.1-flash')
    const pending = drain(adapter.stream(requestOf()))
    const outcome = pending.then(value => ({ value }), error => ({ error }))
    await started.promise
    try {
      expect(await Promise.race([outcome, new Promise(resolve => setTimeout(() => resolve('stalled'), 2_000))]))
        .toMatchObject({ error: { code: 'TIMEOUT' } })
    } finally { release.resolve('late-key'); await outcome }
    expect(gateway.bodies).toHaveLength(0)
    await adapter.dispose()
  })

  describe('image request target', () => {
    const image: ImageAttachmentRef = {
      attachmentId: AttachmentId(`sha256:${'c'.repeat(64)}`),
      mediaType: 'image/png',
      bytes: 4_000_000,
      width: 4096,
      height: 4096,
    }

    function imageRequest(adapter: OpenKodoAdapter): Promise<StreamChunk[]> {
      return drain(adapter.stream(requestOf({ messages: [createUserMessage({
        content: [{ type: 'image', attachment: image }],
        source: { kind: 'plugin', plugin: 'test' },
      })] })))
    }

    it('reports the same resized target conversion serializes under live budgets', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: textEvents })
      let requestImagePixelBudget = 2048 * 2048
      let requestImageMaxBytes = 300_000
      const targets: ImageRequestTarget[] = []
      const store = {
        readImageRequest: vi.fn(async (ref: ImageAttachmentRef, target: ImageRequestTarget) => {
          targets.push(target)
          return {
            variantId: ImageVariantId(`sha256:${'d'.repeat(64)}`),
            attachment: ref,
            data: Uint8Array.of(1),
            mediaType: ref.mediaType,
            bytes: 1,
            width: target.width,
            height: target.height,
            depth: 'uchar',
            space: 'srgb',
            hasAlpha: false,
          }
        }),
      }
      const adapter = new OpenKodoAdapter({
        config: () => configOf(gateway.baseURL, { requestImagePixelBudget, requestImageMaxBytes }),
        resolveApiKey: async () => 'test-key',
        imageAccess: { resolveAttachments: () => store as never, resolveImageAccess: () => undefined },
      })

      await adapter.resolveModel(PROVIDER_ID, 'deepseek-v4.1-flash')
      const reported = adapter.imageRequestTarget(PROVIDER_ID, 'deepseek-v4.1-flash', image)
      expect(reported).toEqual({
        width: 2048,
        height: 2048,
        maxBytes: requestImageMaxBytes,
        maxImageBytes: requestImageMaxBytes,
        imageTargetBytes: requestImageMaxBytes,
      })

      expect(finishOf(await imageRequest(adapter)).reason).toMatchObject({ kind: 'stop' })
      expect(targets).toHaveLength(1)
      const serialized = targets[0]! as typeof reported
      expect({
        width: serialized.width,
        height: serialized.height,
        maxBytes: serialized.maxBytes,
        maxImageBytes: serialized.maxImageBytes,
        imageTargetBytes: serialized.imageTargetBytes,
      }).toEqual(reported)

      // A live settings edit moves the serialized target and the reported one together.
      requestImagePixelBudget = 1024 * 1024
      requestImageMaxBytes = 100_000
      expect(adapter.imageRequestTarget(PROVIDER_ID, 'deepseek-v4.1-flash', image))
        .toEqual({
          width: 1024,
          height: 1024,
          maxBytes: 100_000,
          maxImageBytes: 100_000,
          imageTargetBytes: 100_000,
        })
      await adapter.dispose()
    })
  })
})

describe('session routing', () => {
  const model = 'deepseek-v4.1-flash'

  function prompt(session: Session, text: string): void {
    session.append('user/message', createUserMessage({ content: [{ type: 'text', text }], source: { kind: 'plugin', plugin: 'test' } }), { surfaceOp: 'append' })
  }

  /** Array-backed session data bound to no state service: these tests read no session state. */
  const dataService = {} as never
  function sessionData(id: SessionId, meta?: SessionHeaderMeta, seed?: readonly SessionEvent[], inheritedEventCount = SessionLogOffset(0)): ArraySessionData {
    const header = buildSessionHeader(id, meta)
    return new ArraySessionData(checkSessionLog(id, header, seed, inheritedEventCount, 'snapshot'), dataService)
  }
  function newSession(id: SessionId, meta?: SessionHeaderMeta): Session {
    return Session.fromData(sessionData(id, meta), { mode: 'create', projections: [] })
  }
  function restoreSession(saved: { header: SessionHeader; events: readonly SessionEvent[]; inheritedEventCount: SessionLogOffset }): Session {
    const header = saved.header
    return Session.fromData(new ArraySessionData(checkSessionLog(header.id, header, saved.events, saved.inheritedEventCount, 'snapshot'), dataService), { mode: 'restore', projections: [] })
  }
  function forkSession(parent: Session, childId: SessionId): Session {
    const creation = buildForkCreation(parent.readonlyView(), childId, { at: SessionSeq(parent.snapshotEvents().length - 1) })
    return Session.fromData(new ArraySessionData(checkSessionLog(childId, creation.header, creation.options.seed, creation.options.inheritedEventCount, 'snapshot'), dataService), { mode: 'create', projections: [] })
  }

  /** The Responses protocol carries the prompt-cache key, the only wire-visible session identity. */
  async function gatewayFor(): ReturnType<typeof mockGateway> extends Promise<infer T> ? Promise<T> : never {
    const gateway = await mockGateway()
    gateway.setListings([model])
    return gateway
  }

  function responsesAdapter(gateway: { baseURL: string }): OpenKodoAdapter {
    return new OpenKodoAdapter({
      config: () => configOf(gateway.baseURL, { modelProtocols: { [model]: 'openai-responses' } }),
      resolveApiKey: async () => 'fixture-key',
    })
  }

  async function generate(adapter: OpenKodoAdapter, session: Session): Promise<StreamChunk[]> {
    const chunks = []
    for await (const chunk of adapter.stream({ provider: PROVIDER_ID, model,
      sessionId: session.id, messages: session.deriveMessages(),
    })) chunks.push(chunk)
    return chunks
  }

  /** The prompt-cache key of the last inference request. */
  function cacheKeyOf(gateway: { bodies: unknown[] }): string {
    return (gateway.bodies.at(-1) as { prompt_cache_key: string }).prompt_cache_key
  }

  it('keeps the Host session identity across continuation, host retry, durable restore and adapter recreation', async () => {
    const gateway = await gatewayFor()
    let current = responsesAdapter(gateway)
    try {
      const original = newSession(SessionId(randomUUID()))
      prompt(original, 'first turn')
      gateway.pushCompletions({ events: responsesEvents() })
      expect(await generate(current, original)).toContainEqual(expect.objectContaining({ type: 'finish', reason: { kind: 'stop' } }))
      prompt(original, 'continue this conversation')
      gateway.pushCompletions({ status: 503, body: '{"error":{"message":"temporarily unavailable"}}' })
      expect(await generate(current, original)).toContainEqual(expect.objectContaining({ type: 'finish', reason: expect.objectContaining({ kind: 'error' }) }))
      gateway.pushCompletions({ events: responsesEvents() })
      await generate(current, original)
      // The Host owns persistence. Round-trip the exact durable header and log;
      // recreate both Session and adapter so no in-memory adapter identity can help.
      const saved = JSON.parse(JSON.stringify({ header: original.header, events: original.snapshotEvents(), inheritedEventCount: original.inheritedEventCount }))
      const restored = restoreSession(saved)
      expect(restored).not.toBe(original)
      expect(restored.deriveMessages()).toEqual(original.deriveMessages())
      await current.dispose()
      current = responsesAdapter(gateway)
      gateway.pushCompletions({ events: responsesEvents() })
      await generate(current, restored)
      expect(gateway.bodies).toHaveLength(4)
      expect(gateway.bodies.map(body => (body as { prompt_cache_key: string }).prompt_cache_key)).toEqual(Array(4).fill(original.id))
      expect((gateway.bodies[3] as { input: unknown[] }).input).toHaveLength(2)
    } finally {
      await current.dispose()
    }
  })

  // Exercises real Session/fork construction from dsh-session-store and
  // dsh-session-data (0.3 moved both off the store's create/fork shortcuts).
  it('uses distinct durable identities for a real fork and subagent child, including concurrent requests and child restore', async () => {
    const gateway = await gatewayFor()
    const adapter = responsesAdapter(gateway)
    try {
      const parent = newSession(SessionId(randomUUID()))
      prompt(parent, 'shared parent history')
      const fork = forkSession(parent, SessionId(randomUUID()))
      const child = newSession(SessionId(randomUUID()), { parentSession: parent.id, origin: 'subagent', delegationDepth: 1 })
      prompt(child, 'delegated task')
      // 0.3 forks are seeded but no longer name their source in the header.
      expect(fork.header.parentSession).toBeUndefined()
      expect(fork.header.origin).toBeUndefined()
      expect(fork.header.isSeeded).toBe(true)
      expect(fork.deriveMessages()[0]).toEqual(parent.deriveMessages()[0])
      expect(child.header.origin).toBe('subagent')
      for (let i = 0; i < 3; i++) gateway.pushCompletions({ events: responsesEvents() })
      await Promise.all([parent, fork, child].map(session => generate(adapter, session)))
      expect(new Set(gateway.bodies.map(body => (body as { prompt_cache_key: string }).prompt_cache_key)))
        .toEqual(new Set([parent.id, fork.id, child.id]))
      expect(new Set([parent.id, fork.id, child.id]).size).toBe(3)
      for (const session of [fork, child]) {
        const saved = JSON.parse(JSON.stringify({ header: session.header, events: session.snapshotEvents(), inheritedEventCount: session.inheritedEventCount }))
        const restored = restoreSession(saved)
        gateway.pushCompletions({ events: responsesEvents() })
        await generate(adapter, restored)
        expect(cacheKeyOf(gateway)).toBe(session.id)
        expect(cacheKeyOf(gateway)).not.toBe(parent.id)
      }
    } finally {
      await adapter.dispose()
    }
  })

  it.each([
    { label: 'Chinese', id: '会话-a' },
    { label: 'Latin-1', id: 'café-session' },
    { label: 'CRLF', id: 'session\r\ninvalid' },
    { label: 'trailing newline', id: 'session\n' },
    { label: 'only spaces', id: '   ' },
    { label: 'surrounding spaces', id: ' session ' },
    { label: 'tabs', id: 'session\twith\ttabs' },
    { label: 'NUL', id: '\u0000session' },
    { label: 'lone surrogate', id: '\ud800' },
  ])('keeps a $label session stable through restore, prepared title and compaction calls', async ({ id }) => {
    const gateway = await gatewayFor()
    const adapters = [responsesAdapter(gateway), responsesAdapter(gateway)]
    try {
      const original = newSession(SessionId(id))
      prompt(original, 'first turn')
      gateway.pushCompletions({ events: responsesEvents() })
      expect((await generate(adapters[0]!, original)).at(-1)).toMatchObject({ reason: { kind: 'stop' } })
      const identity = cacheKeyOf(gateway)
      expect(identity).toMatch(/^[\x21-\x7e]+$/)
      expect(identity.length).toBeLessThanOrEqual(64)
      expect(identity).not.toBe(id)

      const saved = JSON.parse(JSON.stringify({ header: original.header, events: original.snapshotEvents(), inheritedEventCount: original.inheritedEventCount }))
      const restored = restoreSession(saved)
      const prepared = await adapters[1]!.prepareCall(PROVIDER_ID, model)
      for (const purpose of ['session-title', 'compaction'] as const) {
        gateway.pushCompletions({ events: responsesEvents() })
        const input = Object.freeze({ provider: PROVIDER_ID, model,
          sessionId: restored.id, messages: restored.deriveMessages(), purpose })
        const chunks = await Array.fromAsync(purpose === 'session-title' ? prepared.stream(input) : adapters[1]!.stream(input))
        expect(chunks.at(-1)).toMatchObject({ reason: { kind: 'stop' } })
        expect(cacheKeyOf(gateway)).toBe(identity)
        expect(input.sessionId).toBe(id)
      }
      expect(original.id).toBe(id)
      expect(restored.id).toBe(id)
    } finally {
      await Promise.all(adapters.map(adapter => adapter.dispose()))
    }
  })

  it('keeps distinct special IDs and a literal mapped value in separate sessions', async () => {
    const gateway = await gatewayFor()
    const adapter = responsesAdapter(gateway)
    try {
      const ids = ['会话-a', '会话-b', 'session', ' session', 'session ', '\ud800', '\ud801', '\ufffd']
      const identities = []
      for (const id of ids) {
        const session = newSession(SessionId(id))
        prompt(session, 'distinct session')
        gateway.pushCompletions({ events: responsesEvents() })
        expect((await generate(adapter, session)).at(-1)).toMatchObject({ reason: { kind: 'stop' } })
        identities.push(cacheKeyOf(gateway))
      }
      expect(new Set(identities).size).toBe(ids.length)

      // A caller may legitimately choose a string equal to another session's wire ID.
      const literal = newSession(SessionId(String(identities[0])))
      prompt(literal, 'literal mapped header')
      for (let i = 0; i < 2; i++) {
        gateway.pushCompletions({ events: responsesEvents() })
        expect((await generate(adapter, literal)).at(-1)).toMatchObject({ reason: { kind: 'stop' } })
        expect(cacheKeyOf(gateway)).not.toBe(identities[0])
      }
      expect(cacheKeyOf(gateway)).toBe((gateway.bodies.at(-2) as { prompt_cache_key: string }).prompt_cache_key)
    } finally {
      await adapter.dispose()
    }
  })

  it('sends a fresh random session value per request when none arrived', async () => {
    const gateway = await gatewayFor()
    const adapter = responsesAdapter(gateway)
    try {
      gateway.pushCompletions({ events: responsesEvents() })
      gateway.pushCompletions({ events: responsesEvents() })
      const chunks = []
      for await (const chunk of adapter.stream({ provider: PROVIDER_ID, model, messages: [] })) chunks.push(chunk)
      for await (const chunk of adapter.stream({ provider: PROVIDER_ID, model, messages: [] })) chunks.push(chunk)
      const first = (gateway.bodies[0] as { prompt_cache_key: string }).prompt_cache_key
      const second = (gateway.bodies[1] as { prompt_cache_key: string }).prompt_cache_key
      expect(first).toBeTruthy()
      expect(second).toBeTruthy()
      expect(first).not.toBe(second)
    } finally { await adapter.dispose() }
  })
})

describe('deadline configuration', () => {
  it('provides finite preparation and whole-request deadlines', () => {
    expect(PlainConfig()).toMatchObject({ requestPreparationTimeoutMs: 60_000, requestTimeoutMs: 1_800_000 })
  })

  it.each(['requestPreparationTimeoutMs', 'requestTimeoutMs'])('rejects invalid %s values before installing timer policy', field => {
    for (const value of [0, -1, Infinity, NaN, 2_147_483_648, '30']) {
      expect(() => PlainConfig({ [field]: value })).toThrow()
    }
    expect(PlainConfig({ [field]: 30 })[field as 'requestTimeoutMs']).toBe(30)
  })
})

describe('host and wire capacity alignment', () => {
  it.each([
    { configured: undefined, requested: undefined, expected: 384_000 },
    { configured: 131_072, requested: undefined, expected: 131_072 },
    { configured: undefined, requested: 98_304, expected: 98_304 },
    { configured: 32_768, requested: 98_304, expected: 32_768 },
  ])('aligns the host reservation with the wire allowance ($configured, $requested)', async ({ configured, requested, expected }) => {
    const model = 'deepseek-v4.1-flash'
    const gateway = await mockGateway()
    gateway.setListings([model])
    gateway.pushCompletions({ events: textEvents })
    const config = configOf(gateway.baseURL, { modelLimits: configured === undefined ? {} : { [model]: { maxTokens: configured } } })
    const adapter = new OpenKodoAdapter({ config: () => config, resolveApiKey: async () => 'test-key' })
    const ctx = new Context()
    await ctx.plugin(LlmRuntime)
    ctx.llm.registerAdapter([PROVIDER_ID], adapter)
    try {
      const info = await adapter.resolveModel(PROVIDER_ID, model)
      expect(info.defaultMaxTokens).toBe(configured ?? 384_000)
      const prepared = await ctx.llm.prepareCall({ provider: PROVIDER_ID, model,
        ...requested === undefined ? {} : { maxTokens: requested } })
      expect(prepared.config.maxTokens).toBe(requested ?? info.defaultMaxTokens)
      for await (const chunk of prepared.stream({ provider: PROVIDER_ID, model, messages: [], ...prepared.config })) void chunk
      expect(gateway.bodies[0]).toMatchObject({ max_tokens: expected })
    } finally { await ctx.fiber.dispose(); await adapter.dispose() }
  })

  it('uses a smaller declared output capacity as the default allowance without changing the catalog', async () => {
    const model = 'deepseek-v4.1-flash'
    const gateway = await mockGateway({
      models: { status: 200, body: descriptorDocument({ [model]: descriptorRow({ id: model, max_output_tokens: 8192, max_completion_tokens: 8192 }) }) },
      public: { status: 200, body: publicDocument({ [model]: publicRow({ id: model, code: model, max_output: 8192 }) }) },
    })
    gateway.pushCompletions({ events: textEvents })
    const config = configOf(gateway.baseURL)
    const adapter = new OpenKodoAdapter({ config: () => config, resolveApiKey: async () => 'test-key' })
    try {
      expect((await adapter.resolveModel(PROVIDER_ID, model)).defaultMaxTokens).toBe(8192)
      for await (const chunk of adapter.stream({ provider: PROVIDER_ID, model, messages: [] })) void chunk
      expect(gateway.bodies[0]).toMatchObject({ max_tokens: 8192 })
      expect(await discoverCatalogModels(adapter.catalogOf(config))).toContainEqual(expect.objectContaining({ id: model, maxTokens: 8192 }))
    } finally { await adapter.dispose() }
  })

  it.each([
    ['deepseek-v4-pro', 384_000],
    ['deepseek-v4.1-flash', 384_000],
    ['kimi-k3', 131_072],
    ['future-model', 131_072],
  ])('uses the catalog output capacity as the default allowance for %s', async (model, expected) => {
    const gateway = await mockGateway()
    gateway.setListings([model])
    gateway.pushCompletions({ events: textEvents })
    gateway.pushCompletions({ events: textEvents })
    const adapter = new OpenKodoAdapter({ config: () => configOf(gateway.baseURL), resolveApiKey: async () => 'test-key' })
    const ctx = new Context()
    await ctx.plugin(LlmRuntime)
    ctx.llm.registerAdapter([PROVIDER_ID], adapter)
    try {
      expect((await adapter.resolveModel(PROVIDER_ID, model)).defaultMaxTokens).toBe(expected)
      const prepared = await ctx.llm.prepareCall({ provider: PROVIDER_ID, model })
      expect(prepared.config.maxTokens).toBe(expected)
      for await (const chunk of prepared.stream({ provider: PROVIDER_ID, model, messages: [], ...prepared.config })) void chunk
      expect(gateway.bodies[0]).toMatchObject({ max_tokens: expected })
      for await (const chunk of adapter.stream({ provider: PROVIDER_ID, model, messages: [], maxTokens: 196_608 })) void chunk
      expect(gateway.bodies[1]).toMatchObject({ max_tokens: 196_608 })
    } finally { await ctx.fiber.dispose(); await adapter.dispose() }
  })

  it('preserves an explicit output override for another model', async () => {
    const model = 'deepseek-v4-pro'
    const gateway = await mockGateway()
    gateway.setListings([model])
    gateway.pushCompletions({ events: textEvents })
    const adapter = new OpenKodoAdapter({ config: () => configOf(gateway.baseURL, {
      modelLimits: { [model]: { maxTokens: 98_304 } },
    }), resolveApiKey: async () => 'test-key' })
    try {
      for await (const chunk of adapter.stream({ provider: PROVIDER_ID, model, messages: [] })) void chunk
      expect(gateway.bodies[0]).toMatchObject({ max_tokens: 98_304 })
    } finally { await adapter.dispose() }
  })

  it.each([undefined, 'high'])('keeps an Anthropic default allowance inside the model cap with reasoning=%s', async effort => {
    const model = 'claude-opus-5-5'
    const gateway = await mockGateway()
    gateway.setListings([model])
    gateway.pushCompletions({ status: 400, body: '{"message":"fixture rejection"}' })
    const adapter = new OpenKodoAdapter({ config: () => configOf(gateway.baseURL), resolveApiKey: async () => 'test-key' })
    try {
      const prepared = await adapter.prepareCall(PROVIDER_ID, model)
      expect(prepared.model.defaultMaxTokens).toBe(32_000)
      for await (const chunk of prepared.stream({ provider: PROVIDER_ID, model, messages: [],
        ...effort === undefined ? {} : { reasoningEffort: ReasoningEffortId(effort) },
      })) void chunk
      expect(inferencePaths(gateway).at(-1)).toBe('/v1/messages')
      const body = gateway.bodies[0] as { max_tokens: number; thinking?: { budget_tokens?: number } }
      expect(body.max_tokens).toBeLessThanOrEqual(32_000)
      if (effort === undefined) expect(body).not.toHaveProperty('thinking')
      else {
        expect(body.thinking?.budget_tokens).toBe(16_384)
        expect(body.max_tokens - body.thinking!.budget_tokens!).toBeGreaterThanOrEqual(1024)
      }
    } finally { await adapter.dispose() }
  })

  it('keeps original catalog references when runtime capacities are overridden', async () => {
    const gateway = await mockGateway()
    gateway.setListings(['deepseek-v4.1-flash'])
    const config = configOf(gateway.baseURL, { modelLimits: { 'deepseek-v4.1-flash': { contextWindow: 123456, maxTokens: 5432 } } })
    const adapter = new OpenKodoAdapter({ config: () => config, resolveApiKey: async () => 'test-key' })
    try {
      expect((await adapter.resolveModel(PROVIDER_ID, 'deepseek-v4.1-flash')).context?.contextWindow).toBe(123456)
      expect(await discoverCatalogModels(adapter.catalogOf(config))).toContainEqual(expect.objectContaining({
        id: 'deepseek-v4.1-flash', contextWindow: 1_000_000, maxTokens: 384_000,
      }))
    } finally { await adapter.dispose() }
  })

  it.each([undefined, 8192, 512])('caps explicit and default request output (%s)', async (requested) => {
    const gateway = await mockGateway()
    gateway.setListings(['deepseek-v4.1-flash'])
    gateway.pushCompletions({ events: textEvents })
    const config = configOf(gateway.baseURL, { modelLimits: { 'deepseek-v4.1-flash': { maxTokens: 1024 } } })
    const adapter = new OpenKodoAdapter({ config: () => config, resolveApiKey: async () => 'test-key' })
    try {
      for await (const chunk of adapter.stream({ provider: PROVIDER_ID, model: 'deepseek-v4.1-flash', messages: [],
        ...(requested === undefined ? {} : { maxTokens: requested }),
      })) void chunk
      const body = gateway.bodies[0] as Record<string, number>
      expect(body.max_tokens ?? body.max_completion_tokens).toBe(Math.min(requested ?? 1024, 1024))
    } finally { await adapter.dispose() }
  })

  it('retains last known online metadata when limits change during an outage', async () => {
    const gateway = await mockGateway()
    gateway.setListings(['deepseek-v4.1-flash'])
    let config = configOf(gateway.baseURL)
    const adapter = new OpenKodoAdapter({ config: () => config, resolveApiKey: async () => 'test-key' })
    try {
      expect((await adapter.resolveModel(PROVIDER_ID, 'deepseek-v4.1-flash')).context?.contextWindow).toBe(1_000_000)
      gateway.setModelListing(503, {})
      config = { ...config, modelLimits: { 'deepseek-v4.1-flash': { contextWindow: 123456 } } }
      await expect(adapter.resolveModel(PROVIDER_ID, 'deepseek-v4.1-flash')).resolves.toMatchObject({ context: { contextWindow: 123456 } })
      // An explicit refresh must preserve the learned model too, not just the TTL hit.
      expect((await discoverSettingsModels(adapter.catalogOf(config))).models).toContainEqual(expect.objectContaining({
        id: 'deepseek-v4.1-flash', contextWindow: 1_000_000,
      }))
      config = { ...config, modelLimits: {} }
      expect((await adapter.resolveModel(PROVIDER_ID, 'deepseek-v4.1-flash')).context?.contextWindow).toBe(1_000_000)
    } finally { await adapter.dispose() }
  })

  it('keeps capacities captured before an in-flight fetch across a settings change', async () => {
    const gateway = await mockGateway()
    gateway.setListings(['deepseek-v4.1-flash'])
    let config = configOf(gateway.baseURL, { modelLimits: { 'deepseek-v4.1-flash': { contextWindow: 123456 } } })
    const adapter = new OpenKodoAdapter({ config: () => config, resolveApiKey: async () => 'test-key' })
    const priorFetch = globalThis.fetch
    let release!: () => void
    const gate = new Promise<void>(resolve => { release = resolve })
    vi.stubGlobal('fetch', async (input: string | URL | Request, init?: RequestInit) => {
      if (String(input).endsWith('/models')) await gate
      return priorFetch(input, init)
    })
    try {
      const pending = adapter.resolveModel(PROVIDER_ID, 'deepseek-v4.1-flash')
      // Keep the nested object shared: model reads still need an owned config snapshot.
      config.modelLimits['deepseek-v4.1-flash']!.contextWindow = 42
      config = { ...config }
      release()
      expect((await pending).context?.contextWindow).toBe(123456)
      expect((await adapter.resolveModel(PROVIDER_ID, 'deepseek-v4.1-flash')).context?.contextWindow).toBe(42)
    } finally { vi.unstubAllGlobals(); await adapter.dispose() }
  })
})

describe('provider retry policy', () => {
  it('exposes the configured OpenKodo retry policy on LlmRuntime', async () => {
    const config = configOf('https://gateway.example/v1')
    const adapter = new OpenKodoAdapter({ config: () => config, resolveApiKey: async () => 'test-key' })
    expect(adapter.providerRetryPolicy(PROVIDER_ID)).toMatchObject({
      mode: 'normal',
      maxRetries: 5,
      maxDelayMs: 300_000,
    })

    const customAdapter = new OpenKodoAdapter({
      config: () => configOf('https://gateway.example/v1', {
        retryPolicy: { mode: 'normal', maxRetries: 7, backoff: { initialDelayMs: 500, maxDelayMs: 45_000, jitterRatio: 0.2 } },
      }),
      resolveApiKey: async () => 'test-key',
    })
    const ctx = new Context()
    await ctx.plugin(LlmRuntime)
    ctx.llm.registerAdapter([PROVIDER_ID], customAdapter)
    try {
      // A subset, not equality: the host adds retryable codes over time (0.2.3
      // added `INVALID_TOOL_ARGUMENTS`), and the plugin's contract is the codes
      // it configures, not the host's full vocabulary.
      expect(ctx.llm.providerRetryPolicy(PROVIDER_ID)).toMatchObject({
        mode: 'normal',
        maxRetries: 7,
        initialDelayMs: 500,
        maxDelayMs: 45_000,
        jitterRatio: 0.2,
      })
      expect(ctx.llm.providerRetryPolicy(PROVIDER_ID).retryableCodes)
        .toEqual(expect.arrayContaining(['EMPTY_RESPONSE', 'RATE_LIMIT', 'SERVER', 'TIMEOUT', 'TRANSPORT']))
    } finally {
      await ctx.fiber.dispose()
      await Promise.all([adapter.dispose(), customAdapter.dispose()])
    }
  })
})

describe('session-scoped usage', () => {
  it('keeps the wire free of OpenCode identity while the prompt cache key stays stable', async () => {
    const gateway = await mockGateway()
    gateway.setListings(['deepseek-v4.1-flash'])
    gateway.pushCompletions({ events: responsesEvents() })
    const adapter = new OpenKodoAdapter({
      config: () => configOf(gateway.baseURL, { modelProtocols: { 'deepseek-v4.1-flash': 'openai-responses' } }),
      resolveApiKey: async () => 'fixture-key',
    })
    try {
      const chunks = []
      for await (const chunk of adapter.stream({ provider: PROVIDER_ID, model: 'deepseek-v4.1-flash', messages: [], sessionId: 'stable-session' as never })) chunks.push(chunk)
      expect(chunks.at(-1)).toMatchObject({ type: 'finish', reason: { kind: 'stop' } })
      const headers = gateway.headers.at(-1)!
      expect(headers['x-opencode-session']).toBeUndefined()
      expect(headers['user-agent']).toBe(userAgent())
      expect((gateway.bodies[0] as { prompt_cache_key: string }).prompt_cache_key).toBe('stable-session')
    } finally { await adapter.dispose() }
  })
})
