import { afterEach, expect, it, vi, describe } from 'vitest'
import { Context, Service } from '@deepseek-ai/cordis'
import LlmRuntime from '@deepseek-ai/dsh-llm'
import {
  createMessage,
  createUserMessage,
  LlmAdapter,
  ReasoningEffortId,
  type GenerateOptions,
  type StreamChunk,
  MessageId,
  userAgent,
} from '@deepseek-ai/dsh-llm'
import * as OpenKodo from '../src/index.ts'
import { apply } from '../src/index.ts'
import { configOf, context, mountRemotes, invokeRemote } from './support/host.ts'
import { mockGateway, textEvents, messagesEvents, fullLiveListing } from './support/gateway.ts'
import SettingsForms from '@deepseek-ai/dsh-settings'
import { readFile, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { satisfies } from 'semver'
import Include from '@deepseek-ai/cordis-plugin-include'
import Loader from '@deepseek-ai/cordis-plugin-loader'
import {
  AttachmentId,
  AttachmentStore,
  ImageVariantId,
  type ImageAttachmentLimits,
  type ImageAttachmentRef,
  type ImageRequestTarget,
  type RequestImageAttachment,
  type SaveImageAttachment,
  type StoredImageAttachment,
} from '@deepseek-ai/dsh-attachment'
import { Config, DEFAULT_CONFIG, type LiveConfig } from '../src/config.ts'
import { OpenKodoCatalog } from '../src/catalog.ts'
import { ProxyTransport } from '../src/transport.ts'
import { descriptorDocument, descriptorListing, descriptorRow, publicDocument, publicListing, publicRow } from './support/data.ts'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { LocalCredentialProvider } from '@deepseek-ai/dsh-credentials-local'

const ROUTE = 'dsh-openkodo'
const DISPLAY = 'DSH OpenKodo'

describe('route lifecycle', () => {
  const HOST_IMAGE_PATH = '/host/.dsh/attachments/objects/aa/object'

  const MODEL_IMAGE_PATH = '/model/.dsh/attachments/objects/aa/object'

  async function waitForRoute(ctx: Context): Promise<void> {
    await expect.poll(() => ctx.llm.listProviders(), { timeout: 10_000 }).toContainEqual({ id: ROUTE, name: DISPLAY })
  }

  class MappedFileSystem extends Service {
    constructor(ctx: Context) {
      super(ctx, 'fs')
    }

    processPathFromHostPath(hostPath: string): string | undefined {
      return hostPath === HOST_IMAGE_PATH ? MODEL_IMAGE_PATH : undefined
    }
  }

  class StubAdapter extends LlmAdapter {
    override async *stream(_options: GenerateOptions): AsyncIterable<StreamChunk> {
      throw new Error('stub')
    }
  }

  afterEach(async () => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  describe('llm-openkodo plugin mount', () => {
    it('notifies the host picker when a disk-backed startup finishes refreshing metadata', async () => {
      const id = 'persisted-model'
      const gateway = await mockGateway()
      gateway.setListings([id, 'new-model'])
      const original = globalThis.fetch
      const catalogBody = (ids: readonly string[]) => (input: string | URL | Request) => String(input).endsWith('/api/public/models')
        ? Promise.resolve(Response.json(publicListing(ids)))
        : Promise.resolve(Response.json(descriptorListing(ids)))
      vi.stubGlobal('fetch', (input: string | URL | Request, init?: RequestInit) => String(input) === `${gateway.baseURL}/models`
        ? catalogBody([id])(input) : original(input, init))
      await new OpenKodoCatalog(gateway.baseURL, { refreshMs: 60_000, accountRef: 'OPENKODO_API_KEY', resolveApiKey: async () => 'test-key' }).snapshot(true)
      const metadata = Promise.withResolvers<Response>()
      vi.stubGlobal('fetch', (input: string | URL | Request, init?: RequestInit) => String(input) === `${gateway.baseURL}/models`
        ? metadata.promise : original(input, init))
      vi.stubEnv('OPENKODO_API_KEY', 'test-key')
      const ctx = new Context()
      await ctx.plugin(LlmRuntime)
      apply(ctx, configOf(gateway.baseURL))
      const updated = vi.fn()
      ctx.on('llm/adapters-updated', updated)
      try {
        expect((await ctx.llm.listModels(ROUTE)).map(model => model.id)).toEqual([id])
        expect(updated).not.toHaveBeenCalled()
        metadata.resolve(Response.json(descriptorListing([id, 'new-model'])))
        await expect.poll(() => updated.mock.calls.length).toBe(1)
        expect((await ctx.llm.listModels(ROUTE)).map(model => model.id)).toEqual([id, 'new-model'])
      } finally {
        metadata.resolve(Response.json(descriptorListing([])))
        await ctx.fiber.dispose()
      }
    })

    it('releases the route and the shared transport when the plugin unloads', async () => {
      vi.stubEnv('OPENKODO_API_KEY', 'test-key')
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      const ctx = new Context()
      await ctx.plugin(LlmRuntime)
      const transportDispose = vi.spyOn(ProxyTransport.prototype, 'dispose')
      try {
        apply(ctx, configOf(gateway.baseURL))
        await expect.poll(() => ctx.llm.listProviders().map(provider => provider.id)).toEqual([ROUTE])

        await ctx.fiber.dispose()

        // The Host owns the shared ProxyTransport; the adapter must not dispose
        // a transport it did not create.
        expect(transportDispose).toHaveBeenCalledTimes(1)
      } finally {
        transportDispose.mockRestore()
        await ctx.fiber.dispose()
      }
    })

    it('registers the route and answers model discovery from the live listing', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      const ctx = new Context()
      await ctx.plugin(LlmRuntime)
      apply(ctx, configOf(gateway.baseURL))

      const models = await ctx.llm.discoverModels('llm-openkodo', { provider: ROUTE })

      expect(models.map(model => model.id)).toContain('deepseek-v4.1-flash')
      await ctx.fiber.dispose()
    })

    it('refuses discovery for endpoints that are not OpenKodo', async () => {
      const ctx = new Context()
      await ctx.plugin(LlmRuntime)
      apply(ctx, configOf('https://api.openkodo.dev/v1'))

      await expect(ctx.llm.discoverModels('llm-openkodo', { baseURL: 'https://gateway.example/v1' }))
        .rejects.toMatchObject({ code: 'DISCOVERY_UNSUPPORTED' })
      // A draft naming another provider with no endpoint at all is equally not ours.
      await expect(ctx.llm.discoverModels('llm-openkodo', { provider: 'someone-else' }))
        .rejects.toMatchObject({ code: 'DISCOVERY_UNSUPPORTED' })
      await ctx.fiber.dispose()
    })

    it('discovers by an OpenKodo baseURL alone, without the route name', async () => {
      vi.stubEnv('OPENKODO_API_KEY', 'test-key')
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      const ctx = new Context()
      await ctx.plugin(LlmRuntime)
      apply(ctx, configOf(gateway.baseURL))

      const models = await ctx.llm.discoverModels('llm-openkodo', { baseURL: 'https://api.openkodo.dev/v1' })

      expect(models.map(model => model.id)).toContain('deepseek-v4.1-flash')
      await ctx.fiber.dispose()
    })

    it('accepts the canonical api.openkodo.ai endpoint for discovery', async () => {
      vi.stubEnv('OPENKODO_API_KEY', 'test-key')
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      const ctx = new Context()
      await ctx.plugin(LlmRuntime)
      apply(ctx, configOf(gateway.baseURL))

      const models = await ctx.llm.discoverModels('llm-openkodo', { baseURL: 'https://api.openkodo.ai/v1' })

      expect(models.map(model => model.id)).toContain('deepseek-v4.1-flash')
      await ctx.fiber.dispose()
    })

    it('keeps discovery working when another adapter family owns the route', async () => {
      vi.stubEnv('OPENKODO_API_KEY', 'test-key')
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      const ctx = new Context()
      await ctx.plugin(LlmRuntime)
      ctx.llm.registerAdapter([ROUTE], new StubAdapter())

      // The conflicting registration is logged, not thrown, and discovery — whose
      // value does not depend on owning the route — still registers.
      apply(ctx, configOf(gateway.baseURL))

      const models = await ctx.llm.discoverModels('llm-openkodo', { provider: ROUTE })
      expect(models.map(model => model.id)).toContain('deepseek-v4.1-flash')
      await ctx.fiber.dispose()
    })

    it('keeps a duplicate mount loading when it already owns the discovery namespace', async () => {
      vi.stubEnv('OPENKODO_API_KEY', 'test-key')
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      const ctx = new Context()
      await ctx.plugin(LlmRuntime)
      apply(ctx, configOf(gateway.baseURL))
      const errors: string[] = []
      ctx.logger.error = ((message: string) => { errors.push(message) }) as typeof ctx.logger.error

      // A second mount on the same context meets the first one's discovery
      // registration; the refusal must degrade the way the route's does instead
      // of failing the whole entry.
      apply(ctx, configOf(gateway.baseURL))

      expect(errors.some(message => message.includes('not registering model discovery'))).toBe(true)
      const models = await ctx.llm.discoverModels('llm-openkodo', { provider: ROUTE })
      expect(models.map(model => model.id)).toContain('deepseek-v4.1-flash')
      await ctx.fiber.dispose()
    })

    it('keeps private inference data on the gateway while fetching public model metadata', async () => {
      const apiKey = 'private-fixture-key'
      const prompt = 'private fixture conversation'
      const sessionId = 'private-fixture-session'
      vi.stubEnv('OPENKODO_API_KEY', apiKey)
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: textEvents })
      const fetch = globalThis.fetch
      const accountRequests: Request[] = []
      const publicRequests: Request[] = []
      const destinations: string[] = []
      vi.stubGlobal('fetch', (input: string | URL | Request, init?: RequestInit) => {
        const url = input instanceof Request ? input.url : String(input)
        destinations.push(url)
        if (url === `${gateway.baseURL}/models`) accountRequests.push(new Request(input, init))
        if (url === `${gateway.url}/api/public/models`) publicRequests.push(new Request(input, init))
        return fetch(input, init)
      })
      const ctx = new Context()
      await ctx.plugin(LlmRuntime)
      try {
        apply(ctx, configOf(gateway.baseURL))
        const chunks: StreamChunk[] = []
        for await (const chunk of ctx.llm.stream({
          provider: ROUTE, model: 'deepseek-v4.1-flash', sessionId: sessionId as never,
          messages: [createUserMessage({ content: [{ type: 'text', text: prompt }], source: { kind: 'plugin', plugin: 'test' } })],
        })) chunks.push(chunk)
        expect(chunks).toContainEqual(expect.objectContaining({ type: 'text-delta', text: 'hello' }))
        expect(gateway.headers.at(-1)?.authorization).toBe(`Bearer ${apiKey}`)
        expect(JSON.stringify(gateway.bodies)).toContain(prompt)
        expect(accountRequests.length).toBeGreaterThan(0)
        expect(publicRequests.length).toBeGreaterThan(0)
        for (const request of [...accountRequests, ...publicRequests]) {
          expect(request.method).toBe('GET')
          expect(request.body).toBeNull()
          expect(request.headers.get('cookie')).toBeNull()
          expect(request.headers.get('x-opencode-session')).toBeNull()
          const serialized = JSON.stringify([request.url, [...request.headers]])
          // The listing carries the account credential and nothing else private.
          for (const privateValue of [prompt, sessionId]) expect(serialized).not.toContain(privateValue)
        }
        // The public catalog is keyless: it must never receive the credential.
        for (const request of publicRequests) {
          expect(request.headers.get('authorization')).toBeNull()
          expect(JSON.stringify([request.url, [...request.headers]])).not.toContain(apiKey)
        }
        for (const request of accountRequests) expect(request.headers.get('authorization')).toBe(`Bearer ${apiKey}`)
        expect(destinations.every(url => url.startsWith(gateway.url))).toBe(true)
      } finally { await ctx.fiber.dispose() }
    })

    it('streams through the mounted route, resolving the credential from the environment', async () => {
      vi.stubEnv('OPENKODO_API_KEY', 'test-key')
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: textEvents })
      const ctx = new Context()
      await ctx.plugin(LlmRuntime)
      // A trailing slash must not corrupt the derived listing path.
      apply(ctx, configOf(`${gateway.baseURL}/`))

      const chunks: StreamChunk[] = []
      for await (const chunk of ctx.llm.stream({
        provider: ROUTE,
        model: 'deepseek-v4.1-flash',
        messages: [createUserMessage({
          content: [{ type: 'text', text: 'hi' }],
          source: { kind: 'plugin', plugin: 'test' },
        })],
        sessionId: 'mounted-session' as never,
      })) chunks.push(chunk)

      expect(gateway.paths).toEqual(['/v1/models', '/api/public/models', '/v1/chat/completions'])
      expect(gateway.headers.at(-1)?.['x-opencode-session']).toBeUndefined()
      expect(gateway.headers.at(-1)?.['user-agent']).toBe(userAgent())
      expect(chunks.find(chunk => chunk.type === 'finish')).toMatchObject({ reason: { kind: 'stop' } })
      await ctx.fiber.dispose()
    })

    it('leaves thinking to the service when the picker is left on default', async () => {
      vi.stubEnv('OPENKODO_API_KEY', 'test-key')
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: textEvents })
      const ctx = new Context()
      await ctx.plugin(LlmRuntime)
      apply(ctx, configOf(gateway.baseURL))

      // No `reasoningEffort`: this is the "Default" entry of the model picker.
      for await (const _chunk of ctx.llm.stream({
        provider: ROUTE,
        model: 'deepseek-v4.1-flash',
        messages: [createUserMessage({
          content: [{ type: 'text', text: 'hi' }],
          source: { kind: 'plugin', plugin: 'test' },
        })],
        sessionId: 'default-effort' as never,
      })) { /* drain the stream: only the request body is asserted */ }

      expect(gateway.bodies[0]).not.toHaveProperty('thinking')
      expect(gateway.bodies[0]).not.toHaveProperty('reasoning_effort')
      await ctx.fiber.dispose()
    })

    it('refuses to call a model never confirmed by the gateway', async () => {
      vi.stubEnv('OPENKODO_API_KEY', 'test-key')
      const gateway = await mockGateway()
      gateway.setModelListing(503, {}); gateway.setPublicListing(503, {})
      gateway.pushCompletions({ events: textEvents })
      const ctx = new Context()
      await ctx.plugin(LlmRuntime)
      apply(ctx, configOf(gateway.baseURL))

      const chunks: StreamChunk[] = []
      for await (const chunk of ctx.llm.stream({
        provider: ROUTE,
        model: 'deepseek-v4.1-flash',
        messages: [createUserMessage({
          content: [{ type: 'text', text: 'hi' }],
          source: { kind: 'plugin', plugin: 'test' },
        })],
      })) chunks.push(chunk)

      expect(chunks.find(chunk => chunk.type === 'finish')).toMatchObject({ reason: { kind: 'error' } })
      expect(gateway.bodies).toEqual([])
      await ctx.fiber.dispose()
    })

    it('resolves the credential through the credentials seam when one is mounted', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: textEvents })
      const ctx = new Context()
      await ctx.plugin(LlmRuntime)
      ctx.provide('credentials', {
        resolve: () => Promise.resolve({ value: 'seam-key', source: 'test' }),
        describe: () => Promise.resolve({ configured: true, writable: true }),
      } as never)
      apply(ctx, configOf(gateway.baseURL))
      await waitForRoute(ctx)

      const chunks: StreamChunk[] = []
      for await (const chunk of ctx.llm.stream({
        provider: ROUTE,
        model: 'deepseek-v4.1-flash',
        messages: [createUserMessage({
          content: [{ type: 'text', text: 'hi' }],
          source: { kind: 'plugin', plugin: 'test' },
        })],
      })) chunks.push(chunk)

      expect(gateway.headers.at(-1)?.authorization).toBe('Bearer seam-key')
      expect(chunks.find(chunk => chunk.type === 'finish')).toMatchObject({ reason: { kind: 'stop' } })
      await ctx.fiber.dispose()
    })

    it('keeps unconfigured live ids visible with an explicit diagnostic', async () => {
      vi.stubEnv('OPENKODO_API_KEY', 'test-key')
      const gateway = await mockGateway({
        models: { status: 200, body: descriptorDocument({
          ...Object.fromEntries(fullLiveListing().map(id => [id, { id }])),
          'mystery-model': descriptorRow({ id: 'mystery-model', context_length: undefined }),
        }) },
        public: { status: 200, body: publicDocument({ 'mystery-model': publicRow({ id: 'mystery-model', code: 'mystery-model', context_window: undefined }) }) },
      })
      gateway.pushCompletions({ events: textEvents })
      const ctx = new Context()
      await ctx.plugin(LlmRuntime)
      apply(ctx, configOf(gateway.baseURL))

      const models = await ctx.llm.discoverModels('llm-openkodo', { provider: ROUTE })
      expect(models.find(model => model.id === 'mystery-model')?.name).toContain('configuration unavailable')
      expect(models.map(model => model.id)).toContain('deepseek-v4.1-flash')
      await ctx.fiber.dispose()
    })

    it('reports replay degradation through the mounted adapter', async () => {
      vi.stubEnv('OPENKODO_API_KEY', 'test-key')
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: textEvents })
      const warnings: string[] = []
      const ctx = new Context()
      await ctx.plugin(LlmRuntime)
      ctx.logger.warn = ((message: string) => {
        warnings.push(message)
      }) as typeof ctx.logger.warn
      apply(ctx, configOf(gateway.baseURL))

      const chunks: StreamChunk[] = []
      for await (const chunk of ctx.llm.stream({
        provider: ROUTE,
        model: 'deepseek-v4.1-flash',
        messages: [
          createUserMessage({
            content: [{ type: 'text', text: 'hi' }],
            source: { kind: 'plugin', plugin: 'test' },
          }),
          {
            id: MessageId('m1'),
            role: 'assistant',
            content: [{ type: 'text', text: 'earlier answer' }],
            source: {
              kind: 'model',
              provider: ROUTE,
              model: 'deepseek-v4.1-flash',
              replayState: { kind: 'foreign-adapter' },
            },
          },
        ],
      })) chunks.push(chunk)

      expect(warnings.some(message => message.includes('unusable replay state'))).toBe(true)
      expect(chunks.find(chunk => chunk.type === 'finish')).toMatchObject({ reason: { kind: 'stop' } })
      await ctx.fiber.dispose()
    })

    it('honors discovery cancellation while the shared catalog refresh continues', async () => {
      vi.stubEnv('OPENKODO_API_KEY', 'test-key')
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      const original = globalThis.fetch
      let modelsRequests = 0
      const metadata = Promise.withResolvers<Response>()
      vi.stubGlobal('fetch', (input: string | URL | Request, init?: RequestInit) => {
        if (String(input) !== `${gateway.baseURL}/models`) return original(input, init)
        modelsRequests += 1
        return modelsRequests === 1 ? metadata.promise : Promise.resolve(Response.json(descriptorListing(fullLiveListing())))
      })
      const ctx = new Context()
      await ctx.plugin(LlmRuntime)
      apply(ctx, configOf(gateway.baseURL))
      try {
        const controller = new AbortController()
        const reason = new Error('caller cancelled discovery')
        const discovery = ctx.llm.discoverModels('llm-openkodo', { provider: ROUTE }, controller.signal)
        await vi.waitFor(() => expect(modelsRequests).toBe(1))
        controller.abort(reason)
        // The callback forwards the signal into the shared snapshot waiter, so
        // this caller settles with the catalog abort error instead of waiting
        // for the shared catalog refresh.
        const cancelled = await discovery.catch(error => error)
        expect(cancelled).toMatchObject({ code: 'ABORTED', message: expect.stringContaining('aborted by caller') })
        expect(cancelled.cause).toBe(reason)
        expect(modelsRequests).toBe(1)

        // An already-aborted caller never starts a catalog request at all.
        const preAborted = new AbortController()
        preAborted.abort(new Error('already cancelled discovery'))
        await expect(ctx.llm.discoverModels('llm-openkodo', { provider: ROUTE }, preAborted.signal))
          .rejects.toMatchObject({ code: 'ABORTED', message: expect.stringContaining('aborted by caller') })
        expect(modelsRequests).toBe(1)

        // The shared refresh itself was not aborted: a later discovery answers.
        metadata.resolve(Response.json(descriptorListing(fullLiveListing())))
        await expect.poll(async () => (await ctx.llm.discoverModels('llm-openkodo', { provider: ROUTE })).length)
          .toBeGreaterThan(0)
      } finally {
        await ctx.fiber.dispose()
      }
    })

    it('keeps the route dormant until a usable credential enables it', async () => {
      Reflect.deleteProperty(process.env, 'OPENKODO_API_KEY')
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      const ctx = new Context()
      await ctx.plugin(LlmRuntime)
      apply(ctx, configOf(gateway.baseURL))

      // No key anywhere: the route stays dormant so first-run onboarding never
      // mistakes it for a usable provider, and no request reaches the gateway.
      await new Promise(resolve => setTimeout(resolve, 200))
      expect(ctx.llm.listProviders()).toEqual([])
      expect(gateway.paths).toEqual([])
      await ctx.fiber.dispose()
    })

    it.each([
      ['blank', '   \t\n  '],
      ['illegal-characters', 'bad\nkey'],
      ['non-ascii', 'ok_live_密钥'],
    ])('keeps the route dormant when the resolved API key is unusable (%s)', async (_label, invalidKey) => {
      vi.stubEnv('OPENKODO_API_KEY', invalidKey)
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      const ctx = new Context()
      await ctx.plugin(LlmRuntime)
      try {
        apply(ctx, configOf(gateway.baseURL))
        await new Promise(resolve => setTimeout(resolve, 200))
        expect(ctx.llm.listProviders()).toEqual([])
        expect(gateway.paths).toEqual([])
      } finally {
        await ctx.fiber.dispose()
      }
    })

    it('trims surrounding whitespace from a usable API key', async () => {
      vi.stubEnv('OPENKODO_API_KEY', '  padded-key\n')
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: textEvents })
      const ctx = new Context()
      await ctx.plugin(LlmRuntime)
      try {
        apply(ctx, configOf(gateway.baseURL))
        const chunks: StreamChunk[] = []
        for await (const chunk of ctx.llm.stream({
          provider: ROUTE,
          model: 'deepseek-v4.1-flash',
          sessionId: 'trimmed-key-session' as never,
          messages: [createUserMessage({ content: [{ type: 'text', text: 'hi' }], source: { kind: 'plugin', plugin: 'test' } })],
        })) chunks.push(chunk)
        expect(chunks).toContainEqual(expect.objectContaining({ type: 'text-delta', text: 'hello' }))
        expect(gateway.headers.at(-1)?.authorization).toBe('Bearer padded-key')
      } finally {
        await ctx.fiber.dispose()
      }
    })

    it('converts image attachments for the multimodal model end to end', async () => {
      vi.stubEnv('OPENKODO_API_KEY', 'test-key')
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: textEvents })
      const attachmentId = AttachmentId(`sha256:${'a'.repeat(64)}`)
      const ref: ImageAttachmentRef = {
        attachmentId,
        mediaType: 'image/png',
        bytes: 1,
        width: 4096,
        height: 4096,
      }
      const readImageRequest = vi.fn((
        value: ImageAttachmentRef,
        _policy: ImageRequestTarget,
        _signal?: AbortSignal,
      ): Promise<RequestImageAttachment> => (
        Promise.resolve({
          variantId: ImageVariantId(`sha256:${'b'.repeat(64)}`),
          attachment: value,
          data: Uint8Array.of(1),
          mediaType: value.mediaType,
          bytes: 1,
          width: value.width,
          height: value.height,
          depth: 'uchar',
          space: 'srgb',
          hasAlpha: true,
        })
      ))

      class LateAttachmentStore extends AttachmentStore {
        readonly imageLimits: ImageAttachmentLimits = {
          maxImageBytes: 1,
          maxImagesPerMessage: 1,
          maxMessageImageBytes: 1,
          maxImagePixels: 1,
          maxImageDimension: 2000,
          mediaTypes: ['image/png'],
        }

        validateImage(_input: SaveImageAttachment): Promise<void> {
          return Promise.reject(new Error('not used'))
        }

        saveImage(_input: SaveImageAttachment): Promise<ImageAttachmentRef> {
          return Promise.reject(new Error('not used'))
        }

        readImage(_value: ImageAttachmentRef): Promise<StoredImageAttachment> {
          return Promise.reject(new Error('not used'))
        }

        override imageHostPath(_ref: ImageAttachmentRef): string {
          return HOST_IMAGE_PATH
        }

        override readImageRequest(
          value: ImageAttachmentRef,
          policy: ImageRequestTarget,
          signal?: AbortSignal,
        ): Promise<RequestImageAttachment> {
          return readImageRequest(value, policy, signal)
        }
      }

      const ctx = new Context()
      await ctx.plugin(LlmRuntime)
      apply(ctx, configOf(gateway.baseURL))
      await ctx.plugin(LateAttachmentStore)
      await ctx.plugin(MappedFileSystem)

      const chunks: StreamChunk[] = []
      for await (const chunk of ctx.llm.stream({
        provider: ROUTE,
        model: 'deepseek-v4.1-flash',
        messages: [createUserMessage({
          content: [{ type: 'image', attachment: ref }],
          source: { kind: 'plugin', plugin: 'test' },
        })],
      })) chunks.push(chunk)

      expect(readImageRequest).toHaveBeenCalledWith(ref, {
        width: 2048,
        height: 2048,
        maxPixels: 2048 * 2048,
        maxBytes: 1024 * 1024,
        maxImageBytes: 1024 * 1024,
        imageTargetBytes: 1024 * 1024,
      }, expect.any(AbortSignal))
      expect(JSON.stringify(gateway.bodies[0])).toContain(MODEL_IMAGE_PATH)
      expect(chunks.find(chunk => chunk.type === 'finish')).toMatchObject({ reason: { kind: 'stop' } })
      await ctx.fiber.dispose()
    })

    it('fails loud at load on an unusable baseURL', () => {
      const ctx = new Context()
      return expect(Promise.resolve().then(async () => {
        await ctx.plugin(LlmRuntime)
        apply(ctx, configOf('not-a-url'))
      })).rejects.toThrow(/baseURL "not-a-url" is not a valid URL/)
    })

    it.each([
      ['ftp://gateway.example/v1', /must be http or https/],
      ['https://gateway.example/v1?tenant=1', /must not carry a query or fragment/],
      ['https://gateway.example/v1#frag', /must not carry a query or fragment/],
    ])('refuses the unusable baseURL %s at load', (baseURL, message) => {
      const ctx = new Context()
      return expect(Promise.resolve().then(async () => {
        await ctx.plugin(LlmRuntime)
        apply(ctx, configOf(baseURL))
      })).rejects.toThrow(message)
    })

    it('refuses an empty selected apiKeyEnv instead of silently deregistering the route', async () => {
      const ctx = new Context()
      await ctx.plugin(LlmRuntime)
      // Composition layer: the schema pattern fails the load rather than letting
      // an empty reference match no account while the default credential works.
      expect(() => apply(ctx, { ...configOf('https://gateway.example/v1'), apiKeyEnv: '' })).toThrow(/match regexp/)
      // A live reference carries the field-level message.
      const config = { ...configOf('https://gateway.example/v1'), apiKeyEnv: '' }
      const live = Object.fromEntries(Object.keys(Config()).map(key => [key, { get: () => config[key as keyof typeof config] }])) as LiveConfig
      expect(() => apply(ctx, live)).toThrow(/apiKeyEnv "" must be an environment variable name/)
      await ctx.fiber.dispose()
    })
  })
})

/**
 * The two suites below drive a real cordis Loader: a YAML composition is read
 * and its entries mounted, which is how DSH itself loads a profile.
 *
 * On the DSH 0.2.2 line (cordis 4.1) that composition cannot mount child entries
 * from a test-built context: `Entry#id` reads `parent.tree.ctx.fiber.entry` and
 * every child-load path fails with `Cannot read properties of null (reading
 * 'entry')`. The shipped desktop runtime works because its Loader sits under the
 * real boot chain; a bare `new Context()` does not reproduce that chain, and the
 * plugin cannot change either side. The suites therefore run on the baseline line
 * and are reported as skipped on 0.2.2 — `tests/compat.spec.ts` records why, so
 * the gap shows up in the log instead of hiding behind a green run.
 */
const loaderSuites = process.env.DSH_COMPAT_LINE !== undefined && process.env.DSH_COMPAT_LINE !== 'baseline'
  ? describe.skip
  : describe

loaderSuites('Loader composition', () => {
  let root: string | undefined

  const contexts: Context[] = []

  const tempDirs: string[] = []

  afterEach(async () => {
    await Promise.all(contexts.splice(0).map(ctx => ctx.fiber.dispose()))
    if (root !== undefined) await rm(root, { recursive: true, force: true })
    root = undefined
    await Promise.all(tempDirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })))
    vi.unstubAllEnvs()
  })

  async function loadComposition(lines: readonly string[]): Promise<Context> {
    root = await mkdtemp(join(tmpdir(), 'dsh-openkodo-loader-'))
    const configPath = join(root, 'cordis.yml')
    await writeFile(configPath, [...lines, ''].join('\n'))
    const ctx = new Context()
    contexts.push(ctx)
    ctx.baseUrl = pathToFileURL(root).href + '/'
    // Mount the Loader from inside a plugin rather than on the root context.
    // cordis 4.1 (shipped with DSH 0.2.2) guards `ctx.parent` behind an
    // injection, and the Loader's own entry tree reads that chain while it
    // starts an entry; its `root` context has no fiber to hang the chain on.
    // On 4.0.5 both placements behave the same, so one code path serves both
    // supported Host lines.
    await ctx.plugin({ name: 'test:loader-host', apply(child: Context) { child.plugin(Loader) } })
    await expect.poll(() => ctx.get('loader') !== undefined).toBe(true)
    ctx.loader.builtins.include = Include
    const modules = new Map<string, unknown>([
      ['@deepseek-ai/dsh-llm', LlmRuntime],
      ['@deepseek-ai/dsh-credentials-local', LocalCredentialProvider],
      ['dsh-openkodo', OpenKodo],
    ])
    ctx.loader.internal = {
      version: 'v2',
      async import(specifier: string) {
        if (!modules.has(specifier)) throw new Error(`unexpected Loader import: ${specifier}`)
        return modules.get(specifier)
      },
    } as unknown as NonNullable<typeof ctx.loader.internal>
    await ctx.loader.create({
      name: 'cordis:include',
      config: { path: pathToFileURL(configPath).href },
    })
    await ctx.loader.await()
    const unloaded = [...ctx.loader.entries()]
      .filter(entry => entry.fiber === undefined && !entry.disabled)
      .map(entry => entry.options.name)
    expect(unloaded).toEqual([])
    return ctx
  }

  describe('llm-openkodo through a real Loader composition', () => {
    it('loads profile entries with fields outside the plugin schema', async () => {
      vi.stubEnv('OPENKODO_API_KEY', 'loader-key')
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      const ctx = await loadComposition([
        "- name: '@deepseek-ai/dsh-llm'",
        "- name: 'dsh-openkodo'",
        '  config:',
        `    baseURL: ${gateway.baseURL}`,
        '    modelLimits:',
        '      deepseek-v4.1-flash:',
        '        contextWindow: 123456',
        // Schemastery preserves unknown profile fields without wrapping them
        // in volatile references. None of these values has a callable get().
        '    provider: dsh-openkodo',
        '    legacyEnabled: true',
        '    legacyLimit: 42',
        '    legacyOption: null',
        '    legacyModels: []',
        '    legacySettings: { get: false }',
      ])

      await expect.poll(() => ctx.llm.listProviders())
        .toContainEqual({ id: ROUTE, name: DISPLAY })
      expect((await ctx.llm.resolveModelInfo(ROUTE, 'deepseek-v4.1-flash')).context?.contextWindow)
        .toBe(123456)
      expect(gateway.paths).toEqual(['/v1/models', '/api/public/models'])
    })

    it('serves the gateway catalog and routes a stream with the Harness attribution', async () => {
      vi.stubEnv('OPENKODO_API_KEY', 'loader-key')
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      gateway.pushCompletions({ events: textEvents })
      const ctx = await loadComposition([
        "- name: '@deepseek-ai/dsh-llm'",
        "- name: 'dsh-openkodo'",
        '  config:',
        `    baseURL: ${gateway.baseURL}`,
      ])

      await expect.poll(() => ctx.llm.listProviders(), { timeout: 10_000 })
        .toContainEqual({ id: ROUTE, name: DISPLAY })
      // The supplemented model reaches the picker through the loaded row.
      await expect(ctx.llm.listModels(ROUTE)).resolves.toContainEqual(
        expect.objectContaining({ id: 'deepseek-v4.1-flash' }),
      )

      const chunks: StreamChunk[] = []
      for await (const chunk of ctx.llm.stream({
        provider: ROUTE,
        model: 'deepseek-v4.1-flash',
        messages: [createUserMessage({
          content: [{ type: 'text', text: 'hi' }],
          source: { kind: 'plugin', plugin: 'loader-test' },
        })],
        sessionId: 'loader-session' as never,
      })) chunks.push(chunk)

      expect(chunks.some(chunk => chunk.type === 'text-delta')).toBe(true)
      expect(gateway.paths).toEqual(['/v1/models', '/api/public/models', '/api/public/plans', '/api/plugin/usage', '/v1/chat/completions'])
      const request = gateway.headers.at(-1)
      expect(request?.['x-opencode-session']).toBeUndefined()
      expect(request?.['user-agent']).toBe(userAgent())
      expect(request?.authorization).toBe('Bearer loader-key')
    })

    it('registers the route when the credentials seam becomes active after the plugin', async () => {
      const gateway = await mockGateway()
      gateway.setListings(fullLiveListing())
      const credDir = await mkdtemp(join(tmpdir(), 'dsh-openkodo-cred-'))
      tempDirs.push(credDir)
      const credPath = join(credDir, '.credentials.yaml')
      await writeFile(credPath, 'version: 1\nrefs:\n  OPENKODO_API_KEY: loader-key\n', { mode: 0o600 })
      // The Loader starts every entry concurrently, and this plugin injects only
      // `llm`, so it applies before the credential provider finishes its
      // asynchronous document load. The stored key must still register the route
      // at boot, not only at the next credentials write.
      const ctx = await loadComposition([
        "- name: '@deepseek-ai/dsh-llm'",
        "- name: 'dsh-openkodo'",
        '  config:',
        `    baseURL: ${gateway.baseURL}`,
        "- name: '@deepseek-ai/dsh-credentials-local'",
        '  config:',
        `    path: ${credPath}`,
        '    watch: false',
      ])

      await expect.poll(() => ctx.llm.listProviders(), { timeout: 10_000 })
        .toContainEqual({ id: ROUTE, name: DISPLAY })
    })
  })
})

loaderSuites('profile forms and live configuration', () => {  it('defaults the appearance switches and refuses an unknown value', () => {
    expect(DEFAULT_CONFIG).toMatchObject({
      showSidebarQuota: false, showModelBadge: true, usagePillStyle: 'badge', usagePillBorder: true,
      sidebarEntry: false, usageDisplay: 'auto', kodoPlan: 'go',
    })
    expect(() => Config({ usagePillStyle: 'neon' as never })).toThrow()
    expect(() => Config({ usagePillBorder: 'false' as never })).toThrow()
    expect(() => Config({ showSidebarQuota: 'true' as never })).toThrow()
  })

  async function profile(baseURL: string) {
    const ctx = context()
    const secrets = new Map([['OPENKODO_API_KEY', 'profile-key']])
    ctx.provide('credentials', {
      resolve: async (ref: string) => secrets.has(ref) ? { value: secrets.get(ref), source: 'test' } : undefined,
      describe: async (ref: string) => ({ configured: secrets.has(ref), writable: true }),
      set: async (ref: string, value: string) => { secrets.set(ref, value); ctx.emit('credentials/reference-updated', ref) },
      unset: async (ref: string) => { secrets.delete(ref); ctx.emit('credentials/reference-updated', ref) },
    } as never)
    await ctx.plugin(Loader)
    await mountRemotes(ctx, false)
    ctx.loader.internal = { version: 'v2', import: async (name: string) => {
      if (name === 'runtime') return { default: LlmRuntime }
      if (name === 'openkodo') return OpenKodo
      throw new Error(`Unexpected test profile module ${name}`)
    } } as never
    await ctx.loader.create({ id: 'runtime', name: 'runtime' })
    const id = await ctx.loader.create({ id: 'openkodo', name: 'openkodo', config: { baseURL } })
    await ctx.loader.await()
    const entry = ctx.loader.resolve(id), fiber = entry.fiber!
    expect(fiber).toBeDefined()
    ctx.provide('profileContext', { home: process.env.DSH_HOME! } as never)
    // The persistence boundary delegates validation and hot updates to the real Loader.
    ctx.provide('configEditor', {
      entries: () => [entry],
      configuration: () => [{ entry, inherited: {}, override: structuredClone(entry.options.config) }],
      edit: async (_entry: unknown, change: (current: Record<string, unknown>, inherited: Record<string, unknown>) => unknown) => {
        const next = change(structuredClone(entry.options.config ?? {}), {})
        // Like the real config editor: validate the candidate, commit the raw config.
        fiber.resolveConfig(next)
        await entry.update({ config: next })
      },
    } as never)
    await ctx.plugin(SettingsForms)
    await ctx.loader.await()
    const view = () => ctx.settings.describe().find(row => row.ns === 'openkodo')!
    expect(view().autoGenerate).toBe(false)
    return { ctx, entry, fiber, view, secrets }
  }

  it('exposes one custom form and changes activation, model visibility and capacities without remounting', async () => {
    const gateway = await mockGateway()
    gateway.setListings(['deepseek-v4.1-flash'])
    const { ctx, entry, fiber, view } = await profile(gateway.baseURL)
    await expect.poll(() => ctx.llm.listProviders()).toContainEqual({ id: ROUTE, name: DISPLAY })
    expect((await ctx.llm.listModels(ROUTE)).map(model => model.id)).toEqual(['deepseek-v4.1-flash'])
    const before = view()
    await ctx.settings.update('openkodo', { enabled: false }, before.revision)
    await expect.poll(() => ctx.llm.listProviders()).toEqual([])
    expect(entry.fiber).toBe(fiber)
    await ctx.settings.update('openkodo', { enabled: true, modelVisibility: { 'deepseek-v4.1-flash': false } })
    await expect.poll(() => ctx.llm.listProviders()).toHaveLength(1)
    expect(await ctx.llm.listModels(ROUTE)).toEqual([])
    await ctx.settings.update('openkodo', { modelVisibility: {}, modelLimits: { 'deepseek-v4.1-flash': { contextWindow: 123456, maxTokens: 2048 } } })
    const resolved = await ctx.llm.resolveModelInfo(ROUTE, 'deepseek-v4.1-flash')
    expect(resolved).toMatchObject({ context: { contextWindow: 123456 }, defaultMaxTokens: 2048 })
    await expect(ctx.settings.update('openkodo', { proxyURL: 'ftp://bad-proxy' })).rejects.toThrow(/proxy/)
    await expect(ctx.settings.update('openkodo', { maxImages: 0 })).rejects.toThrow()
    await expect(ctx.settings.update('openkodo', { enabled: false }, before.revision)).rejects.toMatchObject({ code: 'SETTINGS_CONFLICT' })
    expect(view().value).toMatchObject({ enabled: true, proxyURL: '' })
    expect(entry.fiber).toBe(fiber)
    expect(gateway.modelListings).toBe(1)
  })

  it('warns once about an ignored configured thinking budget and keeps the model usable', async () => {
    const gateway = await mockGateway({
      models: { status: 200, body: descriptorDocument({ budgeted: descriptorRow({ id: 'budgeted', max_output_tokens: 5_000 }) }) },
      public: { status: 200, body: publicDocument({ budgeted: publicRow({ id: 'budgeted', code: 'budgeted', provider: 'anthropic', capabilities: ['text', 'reasoning'] }) }) },
    })
    const { ctx } = await profile(gateway.baseURL)
    const warnings: string[] = []
    ctx.logger.warn = ((message: string) => { warnings.push(message) }) as typeof ctx.logger.warn
    const budgetWarnings = () => warnings.filter(message => message.includes('thinking budget'))

    await ctx.settings.update('openkodo', { modelLimits: { budgeted: { thinkingBudgets: [60_000, 3000] } } })
    const resolved = await ctx.llm.resolveModelInfo(ROUTE, 'budgeted')
    expect(String(resolved.reasoning?.efforts.map(effort => effort.id))).not.toContain('budget:60000')
    await ctx.llm.resolveModelInfo(ROUTE, 'budgeted')

    // De-duplicated per (model, reason): one warning for the stale setting.
    expect(budgetWarnings()).toHaveLength(1)
    expect(budgetWarnings()[0]).toContain('budgeted')
    expect(budgetWarnings()[0]).toContain('60000')

    // A usable configuration is silent.
    await ctx.settings.update('openkodo', { modelLimits: { budgeted: { thinkingBudgets: [3000] } } })
    await ctx.llm.resolveModelInfo(ROUTE, 'budgeted')
    expect(budgetWarnings()).toHaveLength(1)
  })

  it('persists quota placement and appearance through the live profile without remounting the provider', async () => {
    const gateway = await mockGateway()
    gateway.setListings(['deepseek-v4.1-flash'])
    const { ctx, entry, fiber, view } = await profile(gateway.baseURL)
    expect(view().value).toMatchObject({ showSidebarQuota: false, usagePillStyle: 'badge', usagePillBorder: true })
    await ctx.settings.update('openkodo', { showSidebarQuota: true, usagePillStyle: 'concentric', usagePillBorder: false }, view().revision)
    expect(view().value).toMatchObject({ showSidebarQuota: true, usagePillStyle: 'concentric', usagePillBorder: false })
    expect(entry.options.config).toMatchObject({ showSidebarQuota: true, usagePillStyle: 'concentric', usagePillBorder: false })
    expect(entry.fiber).toBe(fiber)
    for (const style of ['fill', 'bars', 'rings'] as const) {
      await ctx.settings.update('openkodo', { usagePillStyle: style })
      expect(view().value).toMatchObject({ usagePillStyle: style, usagePillBorder: false })
    }
    await expect(ctx.settings.update('openkodo', { usagePillStyle: 'neon' })).rejects.toThrow()
    await expect(ctx.settings.update('openkodo', { usagePillBorder: 'false' })).rejects.toThrow()
    await expect(ctx.settings.update('openkodo', { showSidebarQuota: 'true' })).rejects.toThrow()
    expect(view().value).toMatchObject({ showSidebarQuota: true, usagePillStyle: 'rings', usagePillBorder: false })
    await ctx.settings.update('openkodo', { showSidebarQuota: false, usagePillStyle: 'badge', usagePillBorder: true })
    expect(view().value).toMatchObject({ showSidebarQuota: false, usagePillStyle: 'badge', usagePillBorder: true })
    expect(entry.fiber).toBe(fiber)
  })

  it('runs account commands through current RPC and forms, keeping secrets outside the configuration document', async () => {
    const gateway = await mockGateway()
    gateway.setListings(['deepseek-v4.1-flash'])
    const { ctx, entry, fiber, view, secrets } = await profile(gateway.baseURL)
    const command = (command: unknown) => invokeRemote(ctx, { namespace: 'openkodoAccounts', method: 'execute', args: { command } })
    expect(await command({ kind: 'add', id: 'a'.repeat(32), name: 'Backup', key: 'backup-fixture-key' })).toBe('applied')
    const ref = 'DSH_OPENKODO_ACCOUNT_' + 'A'.repeat(32)
    expect(secrets.get(ref)).toBe('backup-fixture-key')
    expect(await command({ kind: 'select', ref })).toBe('applied')
    expect(view().value).toMatchObject({ apiKeyEnv: ref, accounts: [expect.objectContaining({ name: 'Backup' }), expect.objectContaining({ apiKeyEnv: 'OPENKODO_API_KEY' })] })
    expect(JSON.stringify([view(), entry.options.config])).not.toContain('backup-fixture-key')
    expect(await command({ kind: 'replace-key', ref, key: 'rotated-fixture-key' })).toBe('applied')
    expect(await command({ kind: 'remove', ref })).toBe('applied')
    expect(secrets.has(ref)).toBe(false)
    expect(view().value).toMatchObject({ apiKeyEnv: 'OPENKODO_API_KEY' })
    expect(entry.fiber).toBe(fiber)
    await expect(command({ kind: 'select', ref: 'invalid reference' })).rejects.toMatchObject({ code: 'gateway/input-invalid' })
  })

  it('reads and switches a session account through the real owner RPC without rewriting the profile', async () => {
    const gateway = await mockGateway()
    gateway.setListings(['deepseek-v4.1-flash'])
    const { ctx, view } = await profile(gateway.baseURL)
    const call = (method: string, args: Record<string, unknown>) =>
      invokeRemote(ctx, { namespace: 'openkodoAccounts', method, args })
    await expect(call('execute', { command: { kind: 'add', id: 'a'.repeat(32), name: 'Backup', key: 'backup-fixture-key' } }))
      .resolves.toBe('applied')
    const ref = 'DSH_OPENKODO_ACCOUNT_' + 'A'.repeat(32)
    const initial = view()
    await expect(call('readSession', { sessionId: 'first' })).resolves.toEqual({ ref: 'OPENKODO_API_KEY' })
    await expect(call('selectSession', { sessionId: 'first', ref })).resolves.toEqual({ ref })
    await expect(call('readSession', { sessionId: 'first' })).resolves.toEqual({ ref })
    await expect(call('readSession', { sessionId: 'new-chat' })).resolves.toEqual({ ref: 'OPENKODO_API_KEY' })
    expect(view()).toMatchObject({ value: initial.value, revision: initial.revision })
  })

  it('keeps a prepared call on its captured gateway and capacities while later calls use the new profile', async () => {
    const first = await mockGateway()
    const second = await mockGateway()
    first.setListings(['deepseek-v4.1-flash']); second.setListings(['deepseek-v4.1-flash'])
    const { ctx, entry, fiber } = await profile(first.baseURL)
    const adapter = new OpenKodo.OpenKodoAdapter({ config: () => OpenKodo.PlainConfig(ctx.settings.describe()[0]!.value), resolveApiKey: async config => config.apiKeyEnv })
    try {
      await ctx.settings.update('openkodo', { modelLimits: { 'deepseek-v4.1-flash': { maxTokens: 1024, defaultReasoningEffort: 'high' } } })
      const prepared = await adapter.prepareCall(ROUTE, 'deepseek-v4.1-flash')
      await ctx.settings.update('openkodo', { baseURL: second.baseURL, apiKeyEnv: 'SECOND_KEY', modelLimits: { 'deepseek-v4.1-flash': { maxTokens: 2048, defaultReasoningEffort: 'low' } } })
      first.pushCompletions({ events: textEvents }); second.pushCompletions({ events: textEvents })
      const options = { provider: ROUTE, model: 'deepseek-v4.1-flash', messages: [createUserMessage({ content: [{ type: 'text', text: 'profile snapshot' }], source: { kind: 'plugin', plugin: 'test' } })] }
      for await (const _ of prepared.stream(options)) { /* drain */ }
      for await (const _ of adapter.stream(options)) { /* drain */ }
      const allowance = (body: unknown) => (body as { max_tokens?: number }).max_tokens
      expect(first.bodies[0]).toHaveProperty('reasoning_effort', 'high')
      expect(second.bodies[0]).toHaveProperty('reasoning_effort', 'low')
      expect(allowance(first.bodies[0])).toBe(1024)
      expect(allowance(second.bodies[0])).toBe(2048)
      expect(first.headers.at(-1)?.authorization).toBe('Bearer OPENKODO_API_KEY')
      expect(second.headers.at(-1)?.authorization).toBe('Bearer SECOND_KEY')
      expect(entry.fiber).toBe(fiber)
    } finally { await adapter.dispose() }
  })

  it('declares the current host baseline and retains both published entry exports', async () => {
    const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
    for (const version of ['0.3.0-rc.3', '0.3.0-0', '0.2.3', '0.2.1-rc.5']) expect(satisfies(version, pkg.engines.dsh, { includePrerelease: true })).toBe(false)
    for (const version of ['0.3.0-rc.4', '0.3.0-rc.5', '0.3.0', '0.3.1']) expect(satisfies(version, pkg.engines.dsh, { includePrerelease: true })).toBe(true)
    expect(satisfies('4.2.1', pkg.peerDependencies['@deepseek-ai/cordis'])).toBe(true)
    expect(satisfies('4.2.9', pkg.peerDependencies['@deepseek-ai/cordis'])).toBe(true)
    expect(satisfies('4.1.0', pkg.peerDependencies['@deepseek-ai/cordis'])).toBe(false)
    expect(satisfies('4.3.0', pkg.peerDependencies['@deepseek-ai/cordis'])).toBe(false)
    expect(pkg.name).toBe('dsh-openkodo')
    expect(pkg.devDependencies['openkodo-pi-ai']).toBe('npm:@earendil-works/pi-ai@1.10.0')
  })

  // node-semver only lets a prerelease satisfy a range when some comparator on
  // the same major.minor.patch tuple carries a prerelease tag. The Host peers
  // must cover each prerelease tuple they claim.
  it('lets every host prerelease the peers accept reach the range', async () => {
    const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
    const peers = Object.entries(pkg.peerDependencies).filter(([name]) => name.startsWith('@deepseek-ai/dsh'))
    expect(peers.length).toBeGreaterThan(0)
    for (const [name, range] of peers) {
      for (const version of ['0.3.0-rc.4', '0.3.0-rc.5', '0.3.0', '0.3.1']) {
        expect([name, version, satisfies(version, range)]).toEqual([name, version, true])
      }
      for (const version of ['0.3.0-rc.3', '0.2.3', '0.2.1-rc.5']) {
        expect([name, version, satisfies(version, range)]).toEqual([name, version, false])
      }
    }
  })
})

describe('independent provider identity and durable continuation', () => {
  const route = ROUTE

  class HostAdapter extends LlmAdapter {
    override providerInfo(provider: string) { return { id: provider, name: 'Host pi-ai' } }
    override async listModels(provider: string) { return [{ provider, id: 'host-model', name: 'Host model' }] }
    override async resolveModel(provider: string, id: string) { return { provider, id, name: 'Host model' } }
    override async *stream(_options: GenerateOptions): AsyncIterable<StreamChunk> {
      yield { type: 'text-delta', index: 0, text: 'host answer' }
      yield { type: 'finish', reason: { kind: 'stop' } }
    }
  }

  const user = () => createUserMessage({ content: [{ type: 'text', text: 'hello' }], source: { kind: 'plugin', plugin: 'test' } })

  async function drain(ctx: Context, options: GenerateOptions): Promise<StreamChunk[]> {
    const chunks: StreamChunk[] = []
    for await (const chunk of ctx.llm.stream(options)) chunks.push(chunk)
    return chunks
  }

  afterEach(async () => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it.each(['before', 'after'])('coexists with a host route when mounted %s it', async order => {
    vi.stubEnv('OPENKODO_API_KEY', 'test-key')
    const gateway = await mockGateway()
    gateway.setListings(['deepseek-v4.1-flash'])
    gateway.pushCompletions({ events: textEvents })
    const ctx = new Context()
    await ctx.plugin(LlmRuntime)
    try {
      if (order === 'after') ctx.llm.registerAdapter(['host-route'], new HostAdapter())
      apply(ctx, configOf(gateway.baseURL))
      if (order === 'before') ctx.llm.registerAdapter(['host-route'], new HostAdapter())
      expect(ctx.llm.listProviders()).toEqual(expect.arrayContaining([
        { id: 'host-route', name: 'Host pi-ai' }, { id: route, name: DISPLAY },
      ]))
      expect(await ctx.llm.listModels('host-route')).toEqual([{ provider: 'host-route', id: 'host-model', name: 'Host model' }])
      expect(await ctx.llm.resolveModelInfo(route, 'deepseek-v4.1-flash')).toMatchObject({ provider: route })
      const host = await drain(ctx, { provider: 'host-route', model: 'host-model', messages: [user()] })
      expect(host).toContainEqual({ type: 'text-delta', index: 0, text: 'host answer' })
      const plugin = await drain(ctx, { provider: route, model: 'deepseek-v4.1-flash', messages: [user()], sessionId: 'isolated-route' as never })
      expect(plugin).toContainEqual({ type: 'text-delta', index: 0, text: 'hello' })
      expect(gateway.headers.at(-1)?.['x-opencode-session']).toBeUndefined()
    } finally {
      await ctx.fiber.dispose()
    }
  })

  it('preserves reasoning replay across the DSH route and SDK provider identities', async () => {
    vi.stubEnv('OPENKODO_API_KEY', 'test-key')
    const gateway = await mockGateway()
    gateway.setListings(['glm-4.6'])
    gateway.pushCompletions({ events: [
      '{"choices":[{"delta":{"role":"assistant","reasoning_content":"think"},"index":0,"finish_reason":null}]}',
      '{"choices":[{"delta":{"content":"answer"},"index":0,"finish_reason":null}]}',
      '{"choices":[{"delta":{},"index":0,"finish_reason":"stop"}],"usage":{"prompt_tokens":3,"completion_tokens":1}}', '[DONE]',
    ] })
    gateway.pushCompletions({ events: textEvents })
    gateway.pushCompletions({ events: textEvents })
    const ctx = new Context()
    await ctx.plugin(LlmRuntime)
    try {
      apply(ctx, configOf(gateway.baseURL))
      const request = { provider: route, model: 'glm-4.6', messages: [user()] }
      const chunks = await drain(ctx, request)
      const finish = chunks.find(chunk => chunk.type === 'finish')
      expect(finish?.replayState).toMatchObject({
        response: { provider: route, sdkProvider: 'openkodo' },
        blocks: expect.arrayContaining([{ type: 'reasoning', thinkingSignature: 'reasoning_content' }]),
      })
      const assistant = createMessage({ role: 'assistant',
        content: chunks.filter(chunk => chunk.type === 'block-end').map(chunk => chunk.block),
        source: { kind: 'model', provider: route, model: request.model, replayState: finish?.replayState },
      })
      const restored = JSON.parse(JSON.stringify(assistant))
      await drain(ctx, { ...request, messages: [...request.messages, restored, user()] })
      const body = gateway.bodies[1] as { messages: { role: string; reasoning_content?: string; content?: string }[] }
      expect(body.messages.find(message => message.role === 'assistant')).toMatchObject({ reasoning_content: 'think', content: 'answer' })

      // Switching an old session to another route still carries its durable text.
      restored.source.provider = 'foreign-route'
      restored.source.replayState.response.provider = 'foreign-route'
      delete restored.source.replayState.response.sdkProvider
      await drain(ctx, { ...request, messages: [...request.messages, restored, user()] })
      const migrated = gateway.bodies[2] as { messages: { role: string; content?: string }[] }
      expect(migrated.messages.find(message => message.role === 'assistant')?.content).toContain('answer')
    } finally {
      await ctx.fiber.dispose()
    }
  })

  it('preserves signed Anthropic thinking across a returned model alias and JSON-restored continuation', async () => {
    vi.stubEnv('OPENKODO_API_KEY', 'test-key')
    const modelId = 'claude-sonnet-5-5'
    const gateway = await mockGateway()
    gateway.setListings([modelId, 'claude-opus-5-5'])
    const events = [
      { type: 'message_start', message: { id: 'msg_alias', type: 'message', role: 'assistant', model: `${modelId}-reported-alias`,
        content: [], stop_reason: null, usage: { input_tokens: 3, output_tokens: 0 } } },
      { type: 'content_block_start', index: 0, content_block: { type: 'thinking', thinking: '' } },
      { type: 'content_block_delta', index: 0, delta: { type: 'thinking_delta', thinking: 'signed thought' } },
      { type: 'content_block_delta', index: 0, delta: { type: 'signature_delta', signature: 'fixture-signature' } },
      { type: 'content_block_stop', index: 0 },
      { type: 'content_block_start', index: 1, content_block: { type: 'text', text: '' } },
      { type: 'content_block_delta', index: 1, delta: { type: 'text_delta', text: 'answer' } },
      { type: 'content_block_stop', index: 1 },
      { type: 'message_delta', delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 2 } },
      { type: 'message_stop' },
    ].map(event => JSON.stringify(event))
    for (let i = 0; i < 3; i++) gateway.pushCompletions({ events, namedEvents: true })
    const ctx = new Context()
    await ctx.plugin(LlmRuntime)
    try {
      apply(ctx, configOf(gateway.baseURL))
      const request = { provider: route, model: modelId, messages: [user()], reasoningEffort: ReasoningEffortId('high') }
      const chunks = await drain(ctx, request)
      const finish = chunks.find(chunk => chunk.type === 'finish')
      expect(finish).toMatchObject({ reason: { kind: 'stop' }, replayState: { response: {
        model: request.model, responseModel: `${modelId}-reported-alias`, provider: route, sdkProvider: 'openkodo',
      } } })
      const restored = JSON.parse(JSON.stringify(createMessage({ role: 'assistant',
        content: chunks.filter(chunk => chunk.type === 'block-end').map(chunk => chunk.block),
        source: { kind: 'model', provider: route, model: request.model, replayState: finish?.replayState },
      })))
      const messages = [...request.messages, restored, user()]
      await drain(ctx, { ...request, messages })
      const assistant = (gateway.bodies[1] as { messages: { role: string; content: unknown[] }[] }).messages.find(m => m.role === 'assistant')
      expect(assistant?.content).toContainEqual({ type: 'thinking', thinking: 'signed thought', signature: 'fixture-signature' })

      // A real model switch must still strip signatures that belong to the previous model.
      await drain(ctx, { provider: route, model: 'claude-opus-5-5', messages })
      expect(JSON.stringify(gateway.bodies[2])).not.toContain('fixture-signature')
    } finally {
      await ctx.fiber.dispose()
    }
  })

  it('re-captures the retry policy when live settings update without a restart', async () => {
    vi.stubEnv('OPENKODO_API_KEY', 'test-key')
    let livePolicy: OpenKodo.OpenKodoConfig['retryPolicy'] = {
      mode: 'normal',
      maxRetries: 5,
      retryableCodes: ['EMPTY_RESPONSE', 'RATE_LIMIT', 'SERVER', 'TIMEOUT', 'TRANSPORT'],
      backoff: { initialDelayMs: 500, maxDelayMs: 30_000, jitterRatio: 0.1 },
    }
    const base = configOf('https://gateway.example/v1')
    const live = Config(base) as LiveConfig
    live.retryPolicy = { get: () => livePolicy }
    const ctx = new Context()
    await ctx.plugin(LlmRuntime)
    try {
      apply(ctx, live)
      expect(ctx.llm.providerRetryPolicy(route)).toMatchObject({ mode: 'normal', maxRetries: 5, maxDelayMs: 30_000 })
      const updates: number[] = []
      ctx.on('llm/adapters-updated', () => { updates.push(ctx.llm.providerRetryPolicy(route).maxDelayMs) })

      livePolicy = { mode: 'always', backoff: { initialDelayMs: 500, maxDelayMs: 60_000, jitterRatio: 0.1 } }
      ctx.emit('loader/volatile-update', [['retryPolicy']])

      expect(ctx.llm.providerRetryPolicy(route)).toEqual({
        mode: 'always',
        initialDelayMs: 500,
        maxDelayMs: 60_000,
        jitterRatio: 0.1,
      })
      expect(updates).toEqual([60_000])
    } finally {
      await ctx.fiber.dispose()
    }
  })

  it('asks open pickers to reread the catalog when the badge switch or the active plan changes', async () => {
    vi.stubEnv('OPENKODO_API_KEY', 'test-key')
    const original = globalThis.fetch
    vi.stubGlobal('fetch', (input: string | URL | Request, init?: RequestInit) => String(input).endsWith('/api/public/models')
      ? Promise.resolve(Response.json(publicDocument({ priced: publicRow({ id: 'priced', code: 'priced' }) })))
      : String(input) === 'https://gateway.example/v1/models'
        ? Promise.resolve(Response.json(descriptorDocument({ priced: descriptorRow({ id: 'priced' }) })))
        : original(input, init))
    const base = configOf('https://gateway.example/v1')
    const live = Config(base) as LiveConfig
    let showModelBadge = true
    let kodoPlan: OpenKodo.OpenKodoConfig['kodoPlan'] = 'go'
    live.showModelBadge = { get: () => showModelBadge }
    live.kodoPlan = { get: () => kodoPlan }
    const ctx = new Context()
    await ctx.plugin(LlmRuntime)
    const refreshed = vi.fn()
    ctx.on('llm/adapters-updated', refreshed)
    try {
      apply(ctx, live)
      expect((await ctx.llm.listModels(route)).map(model => model.id)).toEqual(['priced'])

      // A setting that changes the published badge is a picker refresh; an unrelated one is not.
      const before = refreshed.mock.calls.length
      ctx.emit('loader/volatile-update', [['streamIdleTimeoutMs']])
      expect(refreshed).toHaveBeenCalledTimes(before)
      showModelBadge = false
      ctx.emit('loader/volatile-update', [['showModelBadge']])
      expect(refreshed).toHaveBeenCalledTimes(before + 1)
      showModelBadge = true
      kodoPlan = 'max'
      ctx.emit('loader/volatile-update', [['kodoPlan']])
      expect(refreshed).toHaveBeenCalledTimes(before + 2)
    } finally {
      await ctx.fiber.dispose()
    }
  })
})

describe('usage and catalog remotes through the mounted plugin', () => {
  afterEach(async () => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('serves usage and model remotes with the mounted credential', async () => {
    vi.stubEnv('OPENKODO_API_KEY', 'test-key')
    const gateway = await mockGateway()
    gateway.setListings(['deepseek-v4.1-flash'])
    const ctx = context()
    await ctx.plugin(LlmRuntime)
    await mountRemotes(ctx, false)
    apply(ctx, configOf(gateway.baseURL))
    // The typert services mount on the next microtask turn of the composition.
    await vi.waitFor(() => { expect(ctx.get('openkodoUsage')).toBeDefined() })
    const usage = await invokeRemote(ctx, { namespace: 'openkodoUsage', method: 'read', args: {} }) as { source: string; plan?: string }
    expect(usage).toMatchObject({ source: expect.any(String), plan: 'Pro' })
    const catalog = await invokeRemote(ctx, { namespace: 'openkodoModels', method: 'read', args: {} }) as { models: { id: string }[] }
    expect(catalog.models.map(model => model.id)).toEqual(['deepseek-v4.1-flash'])
  })
})
