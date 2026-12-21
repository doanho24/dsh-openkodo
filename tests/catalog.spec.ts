import { expect, it, vi, beforeEach, describe } from 'vitest'
import { readFile, readdir, writeFile, mkdir, stat } from 'node:fs/promises'
import { dirname } from 'node:path'
import { brotliCompressSync, deflateSync, gzipSync } from 'node:zlib'
import { getSupportedThinkingLevels } from 'openkodo-pi-ai'
import LlmRuntime from '@deepseek-ai/dsh-llm'
import {
  KodoModelsService, KodoCatalogManager, discoverSettingsModels, OpenKodoCatalog,
  discoverCatalogModels, readLiveModelIds, readKodoDirectory, reasoningChoices, modelBaseURL,
  reasoningBudgetRange, reasoningIntent, probeKodoModelsEndpoint, probeKodoUsageEndpoint,
  catalogCachePath, catalogETag, readCatalogCache, writeCatalogCache, MODEL_LISTING_MAX_BYTES,
} from '../src/catalog.ts'
import { OpenKodoAdapter } from '../src/adapter.ts'
import { ProxyTransport } from '../src/transport.ts'
import { PlainConfig } from '../src/config.ts'
import { DEFAULT_BASE_URL, isModelEnabled, isNewModel, sortModels, parseKodoModelCatalog, parseConnectionProbeInput, parseConnectionProbeResult, modelSettingsKey, type KodoProtocol } from '../src/contracts.ts'
import { mockGateway, textEvents } from './support/gateway.ts'
import {
  descriptorDocument, descriptorListing, descriptorRow, fixtureDescriptors, fixturePublicRows,
  publicDocument, publicListing, publicRow, usageBody,
} from './support/data.ts'
import { configOf, context, mountRemotes, invokeRemote } from './support/host.ts'

const catalog = (url: string, options: Partial<ConstructorParameters<typeof OpenKodoCatalog>[1]> = {}) =>
  new OpenKodoCatalog(url, { refreshMs: 60_000, accountRef: 'OPENKODO_API_KEY', resolveApiKey: async () => 'fixture-key', ...options })
const url = 'https://gateway.example/v1'
const directory = (account: unknown, publicBody: unknown, protocols?: Record<string, KodoProtocol>) =>
  readKodoDirectory(account, publicBody, url, protocols)
const fixtureAccount = () => descriptorDocument(fixtureDescriptors())
const fixturePublic = () => publicDocument(fixturePublicRows())

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(Date.UTC(2026, 10, 2)) })

it('passes actual picker IDs and usable presets through the settings catalog', async () => {
  const gateway = await mockGateway()
  const chat = 'deepseek-v4.1-flash', budget = 'claude-opus-5-5'
  gateway.setListings([chat, budget])
  const instance = catalog(gateway.baseURL)
  const result = await discoverSettingsModels(instance, undefined, { [budget]: { maxTokens: 5120, thinkingBudgets: [4096, 5000] } })
  const { models } = parseKodoModelCatalog(JSON.parse(JSON.stringify(result)))
  expect(models.find(row => row.id === chat)?.reasoningChoices?.map(choice => choice.id)).toEqual(['off', 'low', 'high', 'max'])
  expect(models.find(row => row.id === budget)?.reasoningChoices).toEqual([
    { id: 'off', name: 'Off' }, { id: 'high', name: 'On' }, { id: 'budget:4096', name: '4,096 tokens' },
  ])
  expect((await instance.snapshot()).models.get(budget)).not.toHaveProperty('reasoningBudgetPresets')
})

describe('two-source directory parsing', () => {
  it('serves the authenticated listing and takes price, family and capabilities from the public catalog', () => {
    const result = directory(descriptorDocument(fixtureDescriptors()), publicDocument(fixturePublicRows()))
    expect([...result.models.keys()]).toEqual(Object.keys(fixtureDescriptors()))
    expect(result.models.get('deepseek-v4.1-flash')).toMatchObject({
      id: 'deepseek-v4.1-flash', name: 'DeepSeek V4.1 Flash', api: 'openai-completions', provider: 'openkodo',
      contextWindow: 1_000_000, maxTokens: 384_000, input: ['text', 'image'], baseUrl: url,
      cost: { input: 0.3, output: 1.2, cacheRead: 0.06, cacheWrite: 0 },
    })
    expect(result.details.get('deepseek-v4.1-flash')).toEqual({
      releaseDate: '2026-09-01',
      inputModalities: ['text', 'image'],
      reasoningEfforts: ['none', 'low', 'high', 'max'],
      price: { input: 0.3, output: 1.2, cacheRead: 0.06, cacheWrite: 0, peakFactor: 2.2 },
      family: 'DeepSeek',
      capabilities: ['text', 'reasoning', 'vision', 'tools', 'json', 'streaming', 'cache'],
      protocol: 'openai-completions',
      // The planner reads this to tell "this tier includes it" from "no cap".
      planCodes: ['go', 'pro', 'max'],
    })
  })

  it('never serves a public row that is not an active, shipped chat model', () => {
    const result = directory(descriptorDocument([...fixtureAccount().data,
      descriptorRow({ id: 'kodo-video-1', name: 'Kodo Video 1' }),
      descriptorRow({ id: 'retired-chat', name: 'Retired chat' }),
      descriptorRow({ id: 'upcoming-chat', name: 'Upcoming chat' })]), fixturePublic())
    expect(result.models.has('kodo-video-1')).toBe(false)
    expect(result.models.has('retired-chat')).toBe(false)
    expect(result.models.has('upcoming-chat')).toBe(false)
    // A public row the account listing never advertised stays out as well.
    expect(result.models.has('future-model')).toBe(false)
  })

  it('falls back to the public catalog when no authenticated listing is available', () => {
    const result = readKodoDirectory(undefined, publicDocument(fixturePublicRows()), url, undefined, false)
    expect([...result.models.keys()]).toEqual(['deepseek-v4.1-flash', 'deepseek-v4-pro', 'claude-sonnet-5-5',
      'claude-opus-5-5', 'kimi-k3', 'glm-4.6'])
  })

  it('chooses the protocol from the public provider and lets the profile override it', () => {
    const account = descriptorDocument(fixtureDescriptors()), publicBody = publicDocument(fixturePublicRows())
    expect(directory(account, publicBody).models.get('claude-sonnet-5-5')).toMatchObject({ api: 'anthropic-messages' })
    // The Anthropic SDK appends `/v1/messages` itself, so its base drops `/v1`.
    expect(directory(account, publicBody).models.get('claude-sonnet-5-5')?.baseUrl).toBe('https://gateway.example')
    expect(directory(account, publicBody).models.get('kimi-k3')?.baseUrl).toBe(url)
    const overridden = directory(account, publicBody, { 'claude-sonnet-5-5': 'openai-responses', 'kimi-k3': 'anthropic-messages' })
    expect(overridden.models.get('claude-sonnet-5-5')).toMatchObject({ api: 'openai-responses', baseUrl: url })
    expect(overridden.models.get('kimi-k3')).toMatchObject({ api: 'anthropic-messages', baseUrl: 'https://gateway.example' })
    expect(overridden.details.get('kimi-k3')?.protocol).toBe('anthropic-messages')
  })

  it('reads capacities from the descriptor first and from the public row second', () => {
    const result = directory(
      descriptorDocument({
        both: descriptorRow({ id: 'both', context_length: 1000, max_output_tokens: 200 }),
        publicOnly: descriptorRow({ id: 'publicOnly', context_length: undefined, max_output_tokens: undefined, max_completion_tokens: undefined }),
        completion: descriptorRow({ id: 'completion', max_output_tokens: undefined, max_completion_tokens: 700 }),
        publicOutput: descriptorRow({ id: 'publicOutput', max_output_tokens: undefined, max_completion_tokens: undefined }),
      }),
      publicDocument({
        both: publicRow({ id: 'both', code: 'both', context_window: 9999, max_output: 9999 }),
        publicOnly: publicRow({ id: 'publicOnly', code: 'publicOnly', context_window: 4096, max_output: 2048 }),
        completion: publicRow({ id: 'completion', code: 'completion', max_output: 512 }),
        publicOutput: publicRow({ id: 'publicOutput', code: 'publicOutput', max_output: 512 }),
      }))
    expect(result.models.get('both')).toMatchObject({ contextWindow: 1000, maxTokens: 200 })
    expect(result.models.get('publicOnly')).toMatchObject({ contextWindow: 4096, maxTokens: 2048 })
    // `max_completion_tokens` outranks the public catalog's output cap.
    expect(result.models.get('completion')).toMatchObject({ maxTokens: 700 })
    expect(result.models.get('publicOutput')).toMatchObject({ maxTokens: 512 })
  })

  it('retains a model without a usable capacity as a diagnostic instead of serving it', () => {
    const result = directory(
      descriptorDocument({
        noContext: descriptorRow({ id: 'noContext', context_length: undefined }),
        noOutput: descriptorRow({ id: 'noOutput', max_output_tokens: undefined, max_completion_tokens: undefined }),
        textless: descriptorRow({ id: 'textless', architecture: { input_modalities: ['image'] } }),
        valid: descriptorRow({ id: 'valid' }),
      }),
      publicDocument({
        noContext: publicRow({ id: 'noContext', code: 'noContext', context_window: undefined }),
        noOutput: publicRow({ id: 'noOutput', code: 'noOutput', max_output: undefined }),
        textless: publicRow({ id: 'textless', code: 'textless' }),
        valid: publicRow({ id: 'valid', code: 'valid' }),
      }))
    expect([...result.models.keys()]).toEqual(['valid'])
    expect(result.errors.get('noContext')).toMatch(/context window/)
    expect(result.errors.get('noOutput')).toMatch(/output limit/)
    expect(result.errors.get('textless')).toMatch(/text input modality/)
  })

  it('reads input modalities from the descriptor, else from the vision capability', () => {
    const result = directory(
      descriptorDocument({
        declared: descriptorRow({ id: 'declared', architecture: { input_modalities: ['text'] } }),
        mime: descriptorRow({ id: 'mime', architecture: { input_modalities: ['video/mp4', 'image/png', 'application/pdf', 'text/plain'] } }),
        absent: descriptorRow({ id: 'absent', architecture: undefined }),
      }),
      publicDocument({
        declared: publicRow({ id: 'declared', code: 'declared', capabilities: ['text', 'vision'] }),
        mime: publicRow({ id: 'mime', code: 'mime' }),
        absent: publicRow({ id: 'absent', code: 'absent', capabilities: ['text', 'vision'] }),
      }))
    expect(result.models.get('declared')?.input).toEqual(['text'])
    expect(result.details.get('mime')?.inputModalities).toEqual(['text', 'image', 'video', 'pdf'])
    expect(result.models.get('mime')?.input).toEqual(['text', 'image'])
    expect(result.models.get('absent')?.input).toEqual(['text', 'image'])
  })

  it('maps declared reasoning efforts onto the thinking levels and keeps the wire spelling', () => {
    const flash = directory(descriptorDocument(fixtureDescriptors()), publicDocument(fixturePublicRows())).models.get('deepseek-v4.1-flash')!
    expect(flash.reasoning).toBe(true)
    expect(flash.thinkingLevelMap).toMatchObject({ off: 'none', low: 'low', high: 'high', max: 'max', medium: null, minimal: null, xhigh: null })
    expect(getSupportedThinkingLevels(flash)).toEqual(['off', 'low', 'high', 'max'])
    expect(flash.compat).toMatchObject({ thinkingFormat: 'deepseek', supportsReasoningEffort: true, maxTokensField: 'max_tokens' })
    expect(reasoningChoices(flash)).toEqual([{ id: 'off', name: 'Off' }, { id: 'low', name: 'Low' }, { id: 'high', name: 'High' }, { id: 'max', name: 'Max' }])
    // The public `reasoning` capability alone offers a native On/Off switch.
    const opus = directory(descriptorDocument(fixtureDescriptors()), publicDocument(fixturePublicRows())).models.get('claude-opus-5-5')!
    expect(opus.reasoningControl).toBe('toggle')
    expect(reasoningChoices(opus)).toEqual([{ id: 'off', name: 'Off' }, { id: 'high', name: 'On' }])
    expect(reasoningBudgetRange(opus)).toEqual({ min: 1024, max: 32_000 - 1024 })
    // A model without reasoning declares no controls at all.
    const kimi = directory(descriptorDocument(fixtureDescriptors()), publicDocument(fixturePublicRows())).models.get('kimi-k3')!
    expect(kimi.reasoning).toBe(false)
    expect(reasoningChoices(kimi)).toEqual([])
  })

  it('keeps a wire effort the SDK cannot spell out of the level map', () => {
    const result = directory(
      descriptorDocument({ future: descriptorRow({ id: 'future', reasoning_efforts: ['future', 'none', 7, 'low'] }) }),
      publicDocument({ future: publicRow({ id: 'future', code: 'future' }) }))
    expect(getSupportedThinkingLevels(result.models.get('future')!)).toEqual(['off', 'low'])
    // The listing publishes the gateway's own vocabulary; the SDK only maps what it knows.
    expect(result.details.get('future')?.reasoningEfforts).toEqual(['future', 'none', 'low'])
  })

  it('uses adaptive Anthropic thinking for effort models and budget thinking otherwise', () => {
    const models = directory(descriptorDocument(fixtureDescriptors()), publicDocument(fixturePublicRows())).models
    expect(models.get('claude-sonnet-5-5')?.compat).toMatchObject({ forceAdaptiveThinking: true })
    expect(models.get('claude-sonnet-5-5')?.reasoningBudget).toBeUndefined()
    expect(models.get('claude-opus-5-5')?.compat).toMatchObject({ forceAdaptiveThinking: false })
    expect(models.get('claude-opus-5-5')?.reasoningBudget).toEqual({ min: 1024, max: Number.MAX_SAFE_INTEGER })
    expect(reasoningIntent(models.get('claude-opus-5-5')!, 'budget:4096')).toEqual({ kind: 'budget', min: 1024, tokens: 4096 })
    expect(reasoningIntent(models.get('claude-sonnet-5-5')!, 'high')).toEqual({ kind: 'effort', level: 'high' })
  })

  it('reads the family from the public row to pick the native thinking format', () => {
    const models = directory(descriptorDocument(fixtureDescriptors()), publicDocument(fixturePublicRows())).models
    expect(models.get('glm-4.6')?.compat).toMatchObject({ thinkingFormat: 'zai', supportsReasoningEffort: true })
    expect(models.get('kimi-k3')?.compat).toMatchObject({ thinkingFormat: 'deepseek', requiresReasoningContentOnAssistantMessages: true })
  })

  it('reports bounded invalid row positions without copying row content', () => {
    const warning = vi.fn()
    expect(readLiveModelIds({ data: [{ id: 'a' }, ...Array(12).fill({ secret: 'private-row' })] }, warning)).toEqual(['a'])
    expect(warning.mock.calls[0]?.[0]).toContain('12 of 13')
    expect(warning.mock.calls[0]?.[0]).toContain('rows 2, 3, 4, 5, 6, 7, 8, 9, …')
    expect(warning.mock.calls[0]?.[0]).not.toContain('private-row')
  })

  it.each([{}, { data: {} }, { data: [null, { id: '' }] }])('rejects a malformed authenticated listing %j', body => {
    expect(() => readKodoDirectory(body, publicDocument(fixturePublicRows()), url)).toThrow()
  })

  it('rejects a malformed public catalog', () => {
    expect(() => directory(descriptorDocument(fixtureDescriptors()), {})).toThrow(/public model catalog/)
    expect(() => directory(descriptorDocument(fixtureDescriptors()), { models: 'nope' })).toThrow()
  })

  it('accepts a confirmed empty listing from either source', () => {
    expect(directory({ object: 'list', data: [] }, fixturePublic()).models.size).toBe(0)
    // Without a public row the authenticated listing still decides membership;
    // the models simply carry no tariff, family or capability metadata.
    const accountOnly = directory(fixtureAccount(), { models: [] })
    expect([...accountOnly.models.keys()]).toEqual(Object.keys(fixtureDescriptors()))
    expect(accountOnly.details.get('kimi-k3')).toEqual({ inputModalities: ['text', 'image'], protocol: 'openai-completions' })
  })

  it('deduplicates repeated ids and ignores an unusable public row', () => {
    const result = directory(
      { object: 'list', data: [descriptorRow({ id: 'twice', name: 'First' }), descriptorRow({ id: 'twice', name: 'Second' })] },
      publicDocument([publicRow({ id: 'twice', code: 'twice', name: 'Public' }), null as never, { code: 7 }]))
    expect([...result.models.keys()]).toEqual(['twice'])
    expect(result.models.get('twice')?.name).toBe('First')
  })

  it('does not use listing headers or credentials for inference', () => {
    const result = directory(
      descriptorDocument({ future: descriptorRow({ id: 'future', headers: { authorization: 'secret' } }) }),
      publicDocument({ future: publicRow({ id: 'future', code: 'future' }) }))
    expect(result.models.get('future')).not.toHaveProperty('headers')
    expect(result.models.get('future')?.baseUrl).toBe(url)
  })

  it('keeps the inference base of every protocol', () => {
    expect(modelBaseURL('openai-completions', 'https://gateway.example/v1/')).toBe('https://gateway.example/v1')
    expect(modelBaseURL('openai-responses', 'https://gateway.example/v1')).toBe('https://gateway.example/v1')
    expect(modelBaseURL('anthropic-messages', 'https://gateway.example/v1')).toBe('https://gateway.example')
    expect(modelBaseURL('anthropic-messages', 'https://gateway.example/prefix')).toBe('https://gateway.example/prefix')
    expect(modelBaseURL('openai-completions', DEFAULT_BASE_URL)).toBe(DEFAULT_BASE_URL)
  })
})

describe('cache freshness and degradation', () => {
  it('reuses snapshots during the TTL and coalesces concurrent forced refreshes', async () => {
    const gateway = await mockGateway()
    const instance = catalog(gateway.baseURL)
    const first = await instance.snapshot()
    expect(await instance.snapshot()).toBe(first)
    expect(gateway.modelListings).toBe(1)
    expect(gateway.publicListings).toBe(1)
    const snapshots = await Promise.all(Array.from({ length: 8 }, () => instance.snapshot(true)))
    expect(snapshots.every(snapshot => snapshot === snapshots[0])).toBe(true)
    expect(gateway.modelListings).toBe(2)
    gateway.setListings(['kimi-k3'])
    vi.setSystemTime(Date.now() + 60_000)
    expect([...(await instance.snapshot()).models.keys()]).toEqual(['kimi-k3'])
    expect(gateway.modelListings).toBe(3)
  })

  it('serves known models during a background refresh, while manual and unknown calls wait', async () => {
    const gateway = await mockGateway()
    gateway.setListings(['old'])
    const release = Promise.withResolvers<Response>()
    let delayed = false
    const fetcher = vi.fn((input, init) => delayed ? release.promise : fetch(input, init)) as typeof fetch
    const instance = catalog(gateway.baseURL, { fetcher })
    const first = await instance.snapshot()
    vi.setSystemTime(Date.now() + 60_000)
    delayed = true
    const known = instance.forModel('old')
    const manual = instance.snapshot(true)
    const unknown = instance.forModel('new')
    const completed = vi.fn()
    void manual.then(completed); void unknown.then(completed)
    expect(await known).toBe(first)
    expect(completed).not.toHaveBeenCalled()
    release.resolve(Response.json(descriptorListing(['new'])))
    expect((await unknown).models.has('new')).toBe(true)
    await manual
    // One refresh reads both sources.
    expect(fetcher).toHaveBeenCalledTimes(4)
    delayed = false; gateway.setListings(['new'])
    expect((await instance.forModel('old')).models.has('old')).toBe(false)
  })

  it('revalidates an unknown id inside a fresh TTL', async () => {
    const gateway = await mockGateway()
    gateway.setListings(['known'])
    const adapter = new OpenKodoAdapter({ config: () => configOf(gateway.baseURL), resolveApiKey: async () => 'key' })
    await expect(adapter.resolveModel('dsh-openkodo', 'unknown')).rejects.toMatchObject({ code: 'UNKNOWN_MODEL' })
    expect(gateway.modelListings).toBe(1)
    gateway.setListings(['known', 'unknown'])
    expect((await adapter.resolveModel('dsh-openkodo', 'unknown')).id).toBe('unknown')
    expect(gateway.modelListings).toBe(2)
    await adapter.dispose()
  })

  it('retains the last verified snapshot on malformed data and refuses discovery', async () => {
    const gateway = await mockGateway()
    gateway.setListings(['kept'])
    const instance = catalog(gateway.baseURL)
    await instance.snapshot()
    gateway.setModelListing(200, { data: [null, { id: 1 }] })
    const failed = await instance.snapshot(true)
    expect(failed.live).toBe(true)
    expect([...failed.models.keys()]).toEqual(['kept'])
    expect(failed.sources.account.error).toMatch(/no valid model ids/)
    gateway.setPublicListing(200, '{broken')
    gateway.setModelListing(200, descriptorListing(['kept']))
    const broken = await instance.snapshot(true)
    expect([...broken.models.keys()]).toEqual(['kept'])
    expect(broken.sources.public.error).toMatch(/public model catalog/)
    gateway.setModelListing(200, { data: [null, { id: 1 }] })
    gateway.setPublicListing(200, { models: 'nope' })
    await expect(discoverCatalogModels(instance)).rejects.toMatchObject({ code: 'DISCOVERY_FAILED' })
  })

  it('falls back to the public catalog when the authenticated listing fails', async () => {
    const gateway = await mockGateway()
    gateway.setModelListing(401, { error: { message: 'Invalid API key', type: 'authentication_error' } })
    const instance = catalog(gateway.baseURL)
    const snapshot = await instance.snapshot(true)
    expect(snapshot.live).toBe(true)
    expect([...snapshot.models.keys()]).toEqual(['deepseek-v4.1-flash', 'deepseek-v4-pro', 'claude-sonnet-5-5',
      'claude-opus-5-5', 'kimi-k3', 'glm-4.6'])
    expect(snapshot.sources.account.error).toContain('HTTP 401')
    expect(snapshot.sources.public.error).toBeUndefined()
    // Never an empty catalog presented as healthy.
    expect(snapshot.models.size).toBeGreaterThan(0)
  })

  it('never serves an empty catalog as healthy when both sources fail', async () => {
    const gateway = await mockGateway()
    gateway.setModelListing(503, {})
    gateway.setPublicListing(503, {})
    const instance = catalog(gateway.baseURL)
    const snapshot = await instance.snapshot(true)
    expect(snapshot.live).toBe(false)
    expect(snapshot.models.size).toBe(0)
    expect(snapshot.sources.account.error).toContain('HTTP 503')
    expect(snapshot.sources.public.error).toContain('HTTP 503')
    await expect(discoverCatalogModels(instance)).rejects.toMatchObject({ code: 'DISCOVERY_FAILED' })
  })

  it('uses a verified empty listing across memory, disk and subsequent outages', async () => {
    const gateway = await mockGateway()
    gateway.setListings(['retired'])
    const instance = catalog(gateway.baseURL)
    await instance.snapshot()
    gateway.setModelListing(200, { object: 'list', data: [] })
    gateway.setPublicListing(200, { models: [] })
    expect((await instance.snapshot(true)).models.size).toBe(0)
    gateway.setModelListing(503, {})
    gateway.setPublicListing(503, {})
    expect((await instance.snapshot(true)).models.size).toBe(0)
    expect((await catalog(gateway.baseURL).snapshot(true)).models.size).toBe(0)
  })

  it('distinguishes a cold unreachable listing from a confirmed unknown model', async () => {
    const gateway = await mockGateway()
    gateway.setModelListing(503, {}); gateway.setPublicListing(503, {})
    const adapter = new OpenKodoAdapter({ config: () => configOf(gateway.baseURL), resolveApiKey: async () => 'key' })
    await expect(adapter.resolveModel('dsh-openkodo', 'missing')).rejects.toMatchObject({ code: 'DISCOVERY_FAILED' })
    gateway.setListings([])
    await adapter.catalogOf(configOf(gateway.baseURL)).snapshot(true)
    await expect(adapter.resolveModel('dsh-openkodo', 'missing')).rejects.toMatchObject({ code: 'UNKNOWN_MODEL' })
    await adapter.dispose()
  })

  it('keeps endpoint and HTTP diagnostics in settings and clears them after recovery', async () => {
    const gateway = await mockGateway()
    gateway.setModelListing(503, {})
    const instance = catalog(gateway.baseURL)
    const failed = await discoverSettingsModels(instance)
    expect(failed).toMatchObject({ stale: true, sources: { account: { error: expect.stringContaining('HTTP 503') }, public: { updatedAt: expect.any(Number) } } })
    expect(failed.error).toContain(`${gateway.baseURL}/models`)
    gateway.setModelListing(200, descriptorListing(['recovered']))
    const recovered = await discoverSettingsModels(instance)
    expect(recovered.stale).toBe(false)
    expect(recovered.sources?.account.error).toBeUndefined()
    expect(recovered.sources?.account.updatedAt).toEqual(expect.any(Number))
  })

  it('backs off failed sources and caps retries at one minute', async () => {
    const gateway = await mockGateway()
    gateway.setModelListing(503, {}); gateway.setPublicListing(503, {})
    const instance = catalog(gateway.baseURL)
    await instance.snapshot()
    for (const delay of [5000, 10000, 20000, 40000, 60000, 60000]) {
      const calls = gateway.modelListings
      vi.setSystemTime(Date.now() + delay - 1)
      await instance.snapshot()
      expect(gateway.modelListings).toBe(calls)
      vi.setSystemTime(Date.now() + 1)
      await instance.snapshot()
      expect(gateway.modelListings).toBe(calls + 1)
    }
    gateway.setListings(['ready'])
    expect((await instance.snapshot(true)).live).toBe(true)
    vi.setSystemTime(Date.now() + 59_999)
    await instance.snapshot()
    expect(gateway.modelListings).toBe(8)
  })

  it('preserves mixed-row warnings and clears them on a clean refresh', async () => {
    const body = descriptorDocument(fixtureDescriptors())
    body.data.push(null as never)
    const gateway = await mockGateway({ models: { status: 200, body } })
    const onWarning = vi.fn(), instance = catalog(gateway.baseURL, { onWarning })
    expect((await discoverSettingsModels(instance)).sources?.account.warning).toContain('1 of 7')
    expect(onWarning).toHaveBeenCalledOnce()
    gateway.setModelListing(200, descriptorListing(Object.keys(fixtureDescriptors())))
    expect((await discoverSettingsModels(instance)).sources?.account.warning).toBeUndefined()
  })

  it('cancels one waiter without aborting the shared transport or other waiter', async () => {
    const release = Promise.withResolvers<Response>(), started = Promise.withResolvers<void>()
    let signal: AbortSignal | null | undefined
    const instance = catalog(url, { fetcher: async (_input, init) => { signal = init?.signal; started.resolve(); return release.promise } })
    const controller = new AbortController()
    const cancelled = instance.snapshot(true, controller.signal).catch(error => error)
    const other = instance.snapshot(true)
    await started.promise
    controller.abort()
    expect(await cancelled).toMatchObject({ code: 'ABORTED' })
    expect(signal?.aborted).toBe(false)
    release.resolve(Response.json(descriptorListing(['ready'])))
    expect((await other).models.has('ready')).toBe(true)
  })

  it('cancels one discovery caller while the shared refresh keeps serving others', async () => {
    const release = Promise.withResolvers<Response>(), started = Promise.withResolvers<void>()
    let signal: AbortSignal | null | undefined
    const instance = catalog(url, { fetcher: async (_input, init) => { signal = init?.signal; started.resolve(); return release.promise } })
    const controller = new AbortController()
    const cancelled = discoverCatalogModels(instance, controller.signal).catch(error => error)
    const other = discoverCatalogModels(instance)
    await started.promise
    controller.abort(new Error('caller stopped discovery'))
    expect(await cancelled).toMatchObject({ code: 'ABORTED' })
    // Only this waiter is cancelled: the shared listing request keeps running.
    expect(signal?.aborted).toBe(false)
    release.resolve(Response.json(descriptorListing(['ready'])))
    expect((await other).map(model => model.id)).toEqual(['ready'])
    // A pre-aborted caller settles without starting another listing request.
    const preAborted = new AbortController()
    preAborted.abort(new Error('already stopped'))
    expect(await discoverCatalogModels(instance, preAborted.signal).catch(error => error))
      .toMatchObject({ code: 'ABORTED' })
  })
})

describe('persistent source caches', () => {
  const accountPath = () => catalogCachePath('account', 'OPENKODO_API_KEY')
  const publicPath = () => catalogCachePath('public')

  it('persists both documents with safe ETags and revalidates a 304', async () => {
    const requests: Array<{ url: string; headers: Headers }> = []
    let accountReads = 0
    const instance = catalog(url, { fetcher: async (input, init) => {
      const requestUrl = String(input)
      requests.push({ url: requestUrl, headers: new Headers(init?.headers) })
      if (!requestUrl.endsWith('/api/public/models')) {
        accountReads += 1
        return accountReads === 1
          ? Response.json(descriptorListing(['saved']), { headers: { etag: '"v1"' } })
          : new Response(null, { status: 304, headers: { etag: 'W/"v2"' } })
      }
      return Response.json(publicListing(['saved']), { headers: { etag: '"p1"' } })
    } })
    await instance.snapshot(true)
    vi.setSystemTime(Date.now() + 1000)
    const verified = await instance.snapshot(true)
    const saved = await readCatalogCache(accountPath(), `${url}/models`)
    expect(saved).toMatchObject({ etag: 'W/"v2"', savedAtMs: verified.updatedAtMs, body: descriptorListing(['saved']) })
    const accountRequests = requests.filter(request => request.url === `${url}/models`)
    const publicRequests = requests.filter(request => request.url.endsWith('/api/public/models'))
    expect(accountRequests[0].headers.get('authorization')).toBe('Bearer fixture-key')
    expect(accountRequests[1].headers.get('if-none-match')).toBe('"v1"')
    expect(accountRequests[0].headers.get('user-agent')).toMatch(/^deepseek-harness\//)
    // The public catalog is keyless.
    expect(publicRequests[0].headers.has('authorization')).toBe(false)
    // Windows reports compatibility mode bits, not POSIX file permissions.
    if (process.platform !== 'win32') {
      expect((await stat(accountPath())).mode & 0o777).toBe(0o600)
      expect((await stat(publicPath())).mode & 0o777).toBe(0o600)
    }
  })

  it('never revalidates the authenticated listing with another credential\'s validator', async () => {
    const accountHeaders: Headers[] = []
    let key = 'first-key'
    const instance = catalog(url, { fetcher: async (input, init) => {
      const headers = new Headers(init?.headers)
      if (String(input).endsWith('/api/public/models')) return Response.json(publicListing(['saved']))
      accountHeaders.push(headers)
      return Response.json(descriptorListing(['saved']), { headers: { etag: '"v1"' } })
    }, resolveApiKey: async () => key })
    await instance.snapshot(true)
    await instance.snapshot(true)
    expect(accountHeaders[1].get('if-none-match')).toBe('"v1"')
    key = 'second-key'
    await instance.snapshot(true)
    expect(accountHeaders[2].has('if-none-match')).toBe(false)
    await instance.snapshot(true)
    expect(accountHeaders[3].get('if-none-match')).toBe('"v1"')
  })

  it('restores offline models immediately, shares refreshes, and publishes the committed catalog', async () => {
    await catalog(url, { fetcher: async () => Response.json(descriptorListing(['saved']), { headers: { etag: '"saved"' } }) }).snapshot(true)
    const release = Promise.withResolvers<Response>(), onRefresh = vi.fn(), fetcher = vi.fn(() => release.promise)
    const instance = catalog(url, { fetcher, onRefresh })
    const early = await instance.snapshot()
    expect(early).toMatchObject({ live: false, updatedAtMs: expect.any(Number) })
    expect([...early.models.keys()]).toEqual(['saved'])
    const manual = instance.snapshot(true), unknown = instance.forModel('new')
    release.resolve(Response.json(descriptorListing(['new'])))
    expect([...(await manual).models.keys()]).toEqual(['new'])
    expect((await unknown).models.has('new')).toBe(true)
    expect(onRefresh).toHaveBeenCalledOnce()
    expect(fetcher).toHaveBeenCalledTimes(2)
  })

  it('retains disk data through offline refreshes without advertising a cold static table', async () => {
    await catalog(url, { fetcher: async () => Response.json(descriptorListing(['saved'])) }).snapshot(true)
    const offline = catalog(url, { fetcher: async () => { throw new Error('offline') } })
    const snapshot = await offline.snapshot(true)
    expect(snapshot.live).toBe(false)
    expect([...snapshot.models.keys()]).toEqual(['saved'])
    await expect(discoverCatalogModels(offline)).rejects.toMatchObject({ code: 'DISCOVERY_FAILED' })
    expect((await catalog('https://other.example/v1', { fetcher: async () => { throw new Error('offline') } }).snapshot(true)).models.size).toBe(0)
  })

  it('keeps independent account and public files, validators and outages', async () => {
    const gateway = await mockGateway({
      models: { status: 200, body: descriptorListing(['beam', 'account-only']), responseHeaders: { etag: '"account"' } },
      public: { status: 200, body: publicListing(['beam', 'public-only']), responseHeaders: { etag: '"public"' } },
    })
    const instance = catalog(gateway.baseURL, { accountRef: 'OPENKODO_API_KEY' })
    const fresh = await discoverSettingsModels(instance)
    expect(fresh.models.map(model => model.id)).toEqual(['beam', 'account-only'])
    expect(accountPath()).not.toBe(publicPath())
    const disk = await Promise.all([
      readCatalogCache(accountPath(), `${gateway.baseURL}/models`),
      readCatalogCache(publicPath(), `${gateway.url}/api/public/models`),
    ])
    expect(disk.map(value => value?.etag)).toEqual(['"account"', '"public"'])
    gateway.setModelListing(503, {}); gateway.setPublicListing(200, publicListing(['beam', 'new-public']))
    const degraded = await discoverSettingsModels(instance)
    expect(degraded.sources?.account.error).toContain('HTTP 503')
    expect(degraded.sources?.public.error).toBeUndefined()
    expect(degraded.models.map(model => model.id)).toEqual(['beam', 'account-only'])
    expect(gateway.headers.filter(header => header['if-none-match']).map(header => header['if-none-match'])).toContain('"account"')
    gateway.setPublicListing(503, {})
    expect((await catalog(gateway.baseURL, { accountRef: 'OPENKODO_API_KEY' }).snapshot(true)).models.has('account-only')).toBe(true)
  })

  it.each(['broken JSON', 'wrong version', 'wrong source', 'future timestamp', 'bad etag', 'invalid body', 'oversized'])('ignores corrupt caches: %s', async mode => {
    const path = publicPath()
    await mkdir(dirname(path), { recursive: true })
    const saved = { version: 1, sourceURL: `${url.replace(/\/v1$/, '')}/api/public/models`, savedAtMs: Date.now(), body: publicListing(['poison']) }
    const content = mode === 'broken JSON' ? '{broken' : mode === 'oversized' ? ' '.repeat(MODEL_LISTING_MAX_BYTES + 5000)
      : JSON.stringify({ ...saved, ...mode === 'wrong version' ? { version: 0 } : mode === 'wrong source' ? { sourceURL: 'elsewhere' }
        : mode === 'future timestamp' ? { savedAtMs: Date.now() + 1000 } : mode === 'bad etag' ? { etag: 'x\r\nsecret' } : { body: {} } })
    await writeFile(path, content)
    const requests: Headers[] = []
    const instance = catalog(url, { fetcher: async (_input, init) => { requests.push(new Headers(init?.headers)); return Response.json(publicListing(['clean'])) } })
    expect([...(await instance.snapshot()).models.keys()]).toEqual(['clean'])
    expect(requests[0].has('if-none-match')).toBe(false)
  })

  it('keeps the last valid file when an online response is malformed', async () => {
    await catalog(url, { fetcher: async () => Response.json(descriptorListing(['saved'])) }).snapshot(true)
    const before = await readFile(accountPath(), 'utf8')
    const result = await catalog(url, { fetcher: async () => Response.json({}) }).snapshot(true)
    expect(result.models.has('saved')).toBe(true)
    expect(await readFile(accountPath(), 'utf8')).toBe(before)
  })

  it('keeps successful online discovery when persistence is unavailable', async () => {
    await mkdir(dirname(accountPath()), { recursive: true })
    await mkdir(accountPath())
    expect((await catalog(url, { fetcher: async () => Response.json(descriptorListing(['online'])) }).snapshot(true)).live).toBe(true)
  })

  it('writes complete files atomically under concurrent writers and removes temporary files', async () => {
    const snapshots = await Promise.all(Array.from({ length: 8 }, () =>
      catalog(url, { fetcher: async input => String(input).endsWith('/api/public/models')
        ? Response.json(publicListing(['complete']))
        : Response.json(descriptorListing(['complete'])) }).snapshot(true)))
    expect(snapshots.every(snapshot => snapshot.live)).toBe(true)
    expect((await readCatalogCache(accountPath(), `${url}/models`))?.body).toEqual(descriptorListing(['complete']))
    expect((await readdir(dirname(accountPath()))).sort())
      .toEqual([accountPath(), publicPath()].map(path => path.slice(dirname(path).length + 1)).sort())
    expect(await writeCatalogCache(accountPath(), `${url}/models`, { savedAtMs: Date.now(), body: 'x'.repeat(MODEL_LISTING_MAX_BYTES + 5000) })).toBe(false)
  })

  it.each(['"safe"', 'W/"safe"', 'bad', '"bad\r\n"', 'x'.repeat(1025)])('validates HTTP ETags %j', value => {
    expect(catalogETag(value)).toBe(['"safe"', 'W/"safe"'].includes(value) ? value : undefined)
  })
})

describe('directory transport and manager', () => {
  it.each([
    { name: 'identity', compress: (body: Buffer) => body, headers: {} },
    { name: 'gzip', compress: gzipSync, headers: { 'content-encoding': 'gzip' } },
    { name: 'deflate', compress: deflateSync, headers: { 'content-encoding': 'deflate' } },
    { name: 'brotli', compress: brotliCompressSync, headers: { 'content-encoding': 'br' } },
    { name: 'lost gzip header', compress: gzipSync, headers: {} },
  ])('reads full declarations over real HTTP with $name', async ({ compress, headers }) => {
    const gateway = await mockGateway({ models: { status: 200, body: descriptorListing(['dynamic']), responseBodyTransform: body => compress(body), responseHeaders: headers } })
    const snapshot = await catalog(gateway.baseURL).snapshot(true)
    expect(snapshot.live).toBe(true)
    expect(snapshot.models.get('dynamic')).toMatchObject({ id: 'dynamic', contextWindow: 262_144, maxTokens: 131_072 })
    expect(gateway.headers[0]['accept-encoding']).toBe('gzip')
  })

  it.each(['json', 'size', 'timeout', 'connection'])('retains data on a transport %s failure with useful diagnostics', async mode => {
    let failing = false
    const instance = catalog(url, { fetcher: async () => {
      if (!failing) return Response.json(descriptorListing(['saved']))
      if (mode === 'json') return new Response('{broken')
      if (mode === 'size') return new Response('x'.repeat(MODEL_LISTING_MAX_BYTES + 1))
      if (mode === 'timeout') throw new DOMException('timed out', 'TimeoutError')
      throw Object.assign(new Error('connection failed'), { code: 'ECONNRESET' })
    } })
    await instance.snapshot(true); failing = true
    const result = await discoverSettingsModels(instance)
    expect(result.stale).toBe(true)
    expect(result.models.map(model => model.id)).toEqual(['saved'])
    expect(result.error).toContain(mode === 'json' ? 'invalid JSON' : mode === 'size' ? 'byte limit' : mode === 'timeout' ? 'timed out' : 'ECONNRESET')
  })

  it('uses a bounded 30-second discovery deadline', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout')
    await catalog(url, { fetcher: async () => Response.json({ object: 'list', data: [] }) }).snapshot(true)
    expect(timeout).toHaveBeenCalledWith(30_000)
  })

  it('refuses directory redirects, reports the diagnostic URL and does not follow them', async () => {
    const requests: (RequestInit | undefined)[] = []
    const fetcher = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      requests.push(init)
      return new Response(null, { status: 302, headers: { location: 'http://127.0.0.1:1/models' } })
    }) as typeof fetch
    const onFallback = vi.fn()
    const snapshot = await catalog(url, { fetcher, onFallback }).snapshot(true)
    expect(snapshot.live).toBe(false)
    expect(snapshot.failure).toMatchObject({ code: 'DISCOVERY_FAILED', message: expect.stringContaining('HTTP 302') })
    expect(fetcher).toHaveBeenCalledTimes(2)
    expect(requests[0]?.redirect).toBe('error')
    expect(onFallback).toHaveBeenCalledTimes(2)
    expect(onFallback.mock.calls[0]?.[0]?.url).toBe(`${url}/models`)
    expect(onFallback.mock.calls[1]?.[0]?.url).toBe(`${url.replace(/\/v1$/, '')}/api/public/models`)
  })

  it('never reports a credential-bearing directory URL through the fallback channel', async () => {
    const onFallback = vi.fn()
    // Base URL validation rejects embedded credentials before any request.
    expect(() => catalog('https://user:directory-secret@gateway.example/v1')).toThrow(/must not embed credentials/)
    try { catalog('https://user:directory-secret@gateway.example/v1') } catch (error) {
      expect(String(error)).not.toContain('directory-secret')
    }
    await catalog(url, { fetcher: async () => { throw Object.assign(new Error('offline'), { code: 'ECONNRESET' }) }, onFallback }).snapshot(true)
    expect(onFallback.mock.calls[0]?.[0]?.url).toBe(`${url}/models`)
    expect(onFallback.mock.calls[0]?.[0]?.url).not.toContain('@')
  })

  it('rebuilds only a changed configuration and ignores late refresh notifications from replaced catalogs', async () => {
    const release = Promise.withResolvers<void>(), onRefresh = vi.fn()
    let calls = 0
    const transport = { forProxy: () => async () => {
      calls += 1
      return calls === 1 ? Response.json(publicListing(['old'])) : release.promise.then(() => Response.json(publicListing(['late'])))
    } } as unknown as ProxyTransport
    const manager = new KodoCatalogManager({ transport, onRefresh })
    const config = configOf(url)
    const old = manager.forConfig(config)
    await old.snapshot()
    vi.setSystemTime(Date.now() + 60_000)
    // The known model answers from the last snapshot while a refresh runs.
    expect((await old.forModel('old')).models.has('old')).toBe(true)
    const next = manager.forConfig({ ...config, baseURL: 'https://new.example/v1' })
    expect(next).not.toBe(old)
    expect(manager.forConfig(config)).not.toBe(old)
    const protocols = manager.forConfig({ ...config, modelProtocols: { old: 'openai-responses' } })
    expect(protocols).not.toBe(old)
    release.resolve()
    await old.snapshot(true)
    expect(onRefresh).not.toHaveBeenCalled()
  })
})

describe('settings RPC and lifecycle', () => {
  it('returns both source statuses and isolated failures through the real Host RPC codec', async () => {
    const gateway = await mockGateway({
      models: { status: 200, body: descriptorDocument({ same: descriptorRow({ id: 'same' }), bad: descriptorRow({ id: 'bad', context_length: undefined }) }) },
      public: { status: 200, body: publicDocument({ same: publicRow({ id: 'same', code: 'same' }), bad: publicRow({ id: 'bad', code: 'bad', context_window: undefined }) }) },
    })
    const ctx = context(); await mountRemotes(ctx)
    const instance = catalog(gateway.baseURL)
    await ctx.plugin(KodoModelsService, { catalog: () => instance })
    const read = () => invokeRemote(ctx, { namespace: 'openkodoModels', method: 'read', args: {} })
    const result = parseKodoModelCatalog(await read())
    expect(result.models.map(model => [model.id, model.configurationMissing])).toEqual([['same', undefined], ['bad', true]])
    expect(result.sources).toEqual({ account: { updatedAt: expect.any(Number) }, public: { updatedAt: expect.any(Number) } })
    gateway.setPublicListing(503, {})
    const failed = parseKodoModelCatalog(await read())
    expect(failed.models).toEqual(result.models)
    expect(failed.sources?.public.error).toContain('HTTP 503')
    expect(failed.sources?.account.error).toBeUndefined()
  })

  it('validates source status timestamps and modality/reasoning fields in the wire contract', () => {
    const value = { models: [{ id: 'same', inputModalities: ['application/pdf', 'image/png', 'text'], reasoningBudget: { min: 1024, max: 8192 } }], stale: false,
      sources: { account: { updatedAt: Date.now(), warning: 'partial' }, public: { error: 'offline' } } }
    expect(parseKodoModelCatalog(value)).toMatchObject({ models: [{ inputModalities: ['text', 'image', 'pdf'], reasoningBudget: { min: 1024, max: 8192 } }], sources: value.sources })
    for (const updatedAt of [-1, NaN, Infinity, 1.5, '1', 8_640_000_000_000_001]) expect(() => parseKodoModelCatalog({ ...value, sources: { account: { updatedAt }, public: {} } })).toThrow(/timestamp/)
    expect(() => parseKodoModelCatalog({ ...value, sources: { account: { warning: 3 }, public: {} } })).toThrow(/warning/)
    const price = { input: 1, output: 4, cacheRead: 0.1, cacheWrite: 1.25, peakFactor: 2,
      tiers: [{ inputTokensAbove: 200000, input: 2, output: 8, cacheRead: 0.1, cacheWrite: 1.25 }] }
    expect(parseKodoModelCatalog({ ...value, models: [{ id: 'same', price }] }).models[0]?.price).toEqual(price)
    const promoted = { ...price, discountPercent: 20, list: { input: 1.25, output: 5, cacheRead: 0.125 }, freeUntil: '2027-12-31T00:00:00Z' }
    expect(parseKodoModelCatalog({ ...value, models: [{ id: 'same', price: promoted }] }).models[0]?.price).toEqual(promoted)
    // Optional promotion metadata is display-only too: malformed values are dropped, the tariff stays.
    for (const [broken, expected] of [
      [{ discountPercent: 0 }, { ...price }],
      [{ discountPercent: 101 }, { ...price }],
      [{ list: { input: -1, output: 5 } }, { ...price }],
      [{ list: { input: 1, output: '5' } }, { ...price }],
      [{ freeUntil: 'soon' }, { ...price }],
      [{ freeUntil: 20271231 }, { ...price }],
    ] as const) {
      expect(parseKodoModelCatalog({ ...value, models: [{ id: 'same', price: { ...price, ...broken } }] }).models[0]?.price).toEqual(expected)
    }
    // A malformed tariff is display-only: the model stays, its price does not.
    for (const broken of [{ ...price, input: -1 }, { ...price, output: '4' }, { ...price, cacheRead: Number.NaN }]) {
      expect(parseKodoModelCatalog({ ...value, models: [{ id: 'same', price: broken }] }).models[0]?.price).toBeUndefined()
    }
    for (const tiers of [[{ ...price.tiers[0], inputTokensAbove: 0 }], [{ ...price.tiers[0], cacheWrite: -1 }], 'free']) {
      expect(parseKodoModelCatalog({ ...value, models: [{ id: 'same', price: { ...price, tiers } }] }).models[0]?.price)
        .toEqual({ input: 1, output: 4, cacheRead: 0.1, cacheWrite: 1.25, peakFactor: 2 })
    }
    const parsed = parseKodoModelCatalog({ ...value, models: [{
      id: 'same', protocol: 'anthropic-messages', family: 'Claude', capabilities: ['text', 'vision'], reasoningEfforts: ['none', 'low'],
    }] }).models[0]!
    expect(parsed).toMatchObject({ protocol: 'anthropic-messages', family: 'Claude', capabilities: ['text', 'vision'], reasoningEfforts: ['none', 'low'] })
    expect(() => parseKodoModelCatalog({ ...value, models: [{ id: 'same', protocol: 'google-generative-ai' }] })).toThrow(/protocol/)
  })

  it('keeps unconfigured rows in settings/discovery and out of the Host picker until repaired', async () => {
    const gateway = await mockGateway({
      models: { status: 200, body: descriptorDocument({ bad: descriptorRow({ id: 'bad', context_length: undefined }), valid: descriptorRow({ id: 'valid' }) }) },
      public: { status: 200, body: publicDocument({ bad: publicRow({ id: 'bad', code: 'bad', context_window: undefined }), valid: publicRow({ id: 'valid', code: 'valid' }) }) },
    })
    const config = configOf(gateway.baseURL), adapter = new OpenKodoAdapter({ config: () => config, resolveApiKey: async () => 'key' })
    const ctx = context(); await ctx.plugin(LlmRuntime); ctx.llm.registerAdapter(['dsh-openkodo'], adapter)
    expect((await ctx.llm.listModels('dsh-openkodo')).map(model => model.id)).toEqual(['valid'])
    expect((await discoverSettingsModels(adapter.catalogOf(config))).models).toContainEqual(expect.objectContaining({ id: 'bad', configurationMissing: true }))
    expect(await discoverCatalogModels(adapter.catalogOf(config))).toContainEqual(expect.objectContaining({ id: 'bad' }))
    // `INVALID_CATALOG` is the harness's own code for "advertised but cannot be
    // configured"; it exists in both supported Host lines, unlike a local code.
    await expect(ctx.llm.resolveModelInfo('dsh-openkodo', 'bad')).rejects.toMatchObject({ code: 'INVALID_CATALOG' })
    gateway.setListings(['bad', 'valid'])
    expect((await adapter.resolveModel('dsh-openkodo', 'bad')).id).toBe('bad')
    await adapter.dispose()
  })

  it('publishes the request-estimate badge only while the reader keeps it on', async () => {
    const gateway = await mockGateway()
    const config = configOf(gateway.baseURL, { kodoPlan: 'go' })
    const adapter = new OpenKodoAdapter({ config: () => config, resolveApiKey: async () => 'key' })
    const listed = await adapter.listModels('dsh-openkodo')
    // The picker badge is the multiplier now, not an absolute request count.
    expect(listed.find(model => model.id === 'deepseek-v4.1-flash'))
      .toMatchObject({ badge: { text: expect.stringMatching(/×$/), tone: 'neutral' } })
    expect(listed.find(model => model.id === 'deepseek-v4-pro')).toMatchObject({ badge: { tone: 'neutral' } })
    const hidden = await new OpenKodoAdapter({ config: () => ({ ...config, showModelBadge: false }), resolveApiKey: async () => 'key' })
      .listModels('dsh-openkodo')
    expect(hidden.every(model => !('badge' in model))).toBe(true)
    // A model without a published tariff carries no estimate.
    gateway.setPublicListing(200, publicDocument({ 'deepseek-v4.1-flash': publicRow({ id: 'deepseek-v4.1-flash', code: 'deepseek-v4.1-flash', input_price_micros_per_mtok: undefined, output_price_micros_per_mtok: undefined }) }))
    const unpricedAdapter = new OpenKodoAdapter({ config: () => config, resolveApiKey: async () => 'key' })
    await unpricedAdapter.catalogOf(config).snapshot(true)
    const unpriced = await unpricedAdapter.listModels('dsh-openkodo')
    expect(unpriced.find(model => model.id === 'deepseek-v4.1-flash')).not.toHaveProperty('badge')
    await adapter.dispose()
  })

  it('uses own boolean overrides and lifecycle defaults', () => {
    expect(isModelEnabled({ id: 'a', deprecated: true })).toBe(false)
    expect(isModelEnabled({ id: 'a', deprecated: true }, { a: true })).toBe(true)
    expect(isModelEnabled({ id: 'a' }, Object.create({ a: false }))).toBe(true)
    expect(isModelEnabled({ id: 'a', configurationMissing: true }, { a: true })).toBe(false)
    expect(() => PlainConfig({ modelVisibility: { a: 'false' } })).toThrow()
    expect(modelSettingsKey({ id: 'beam' })).toBe('beam')
  })

  it('uses real UTC calendar dates for the seven-day badge and sorts deprecated models last', () => {
    const now = Date.parse('2026-11-02T23:59:59Z')
    expect(isNewModel({ id: 'a', releaseDate: '2026-10-27' }, now)).toBe(true)
    expect(isNewModel({ id: 'a', releaseDate: '2026-10-26' }, now)).toBe(false)
    expect(isNewModel({ id: 'a', releaseDate: '2026-11-03' }, now)).toBe(false)
    expect(isNewModel({ id: 'a', releaseDate: '2026-02-30' }, now)).toBe(false)
    expect(sortModels([{ id: 'old' }, { id: 'retired', deprecated: true }, { id: 'new', releaseDate: '2026-11-02' }], now).map(model => model.id)).toEqual(['new', 'old', 'retired'])
  })

  it('validates the connectivity probe wire contract', () => {
    expect(parseConnectionProbeInput(undefined)).toEqual({})
    expect(parseConnectionProbeInput(null)).toEqual({})
    expect(parseConnectionProbeInput({ baseURL: 'https://api.openkodo.dev/v1', proxyURL: '' }))
      .toEqual({ baseURL: 'https://api.openkodo.dev/v1', proxyURL: '' })
    for (const input of ['nope', [], { baseURL: 1 }, { baseURL: 'x'.repeat(2049) }, { baseURL: 'x', unknown: true }]) {
      expect(() => parseConnectionProbeInput(input)).toThrow(/probe/)
    }
    const result = { models: { ok: true, url: 'https://api.openkodo.dev/v1/models', status: 200, latencyMs: 12, modelCount: 6 },
      usage: { ok: false, latencyMs: 0, error: 'HTTP 401' } }
    expect(parseConnectionProbeResult(result)).toEqual(result)
    for (const broken of [
      { models: { ok: 'yes', latencyMs: 0 }, usage: { ok: true, latencyMs: 0 } },
      { models: { ok: true, latencyMs: -1 }, usage: { ok: true, latencyMs: 0 } },
      { models: { ok: true, latencyMs: 0, status: 0 }, usage: { ok: true, latencyMs: 0 } },
      { models: { ok: true, latencyMs: 0, modelCount: 1.5 }, usage: { ok: true, latencyMs: 0 } },
      { models: { ok: true, latencyMs: 0, error: 'x'.repeat(1025) }, usage: { ok: true, latencyMs: 0 } },
      { models: { ok: true, latencyMs: 0 } },
    ]) {
      expect(() => parseConnectionProbeResult(broken)).toThrow(/probe/)
    }
  })

  it('defaults the gateway URL to the published OpenKodo base', () => {
    expect(PlainConfig({})).toMatchObject({ baseURL: 'https://api.openkodo.ai/v1' })
  })

  it('probes both endpoints safely without leaking proxy credentials', async () => {
    const gateway = await mockGateway()
    const ok = await probeKodoModelsEndpoint(gateway.baseURL, 'fixture-key')
    expect(ok).toMatchObject({ ok: true, status: 200, modelCount: 6 })
    expect(ok.latencyMs).toBeGreaterThanOrEqual(0)
    const usage = await probeKodoUsageEndpoint(gateway.baseURL, 'fixture-key')
    expect(usage).toMatchObject({ ok: true, status: 200, url: `${gateway.url}/api/plugin/usage` })

    const badStatus = await mockGateway({ models: { status: 502, body: { error: 'bad gateway' } } })
    const failed = await probeKodoModelsEndpoint(badStatus.baseURL, 'fixture-key')
    expect(failed).toMatchObject({ ok: false, status: 502, error: 'HTTP 502' })
    const unauthorized = await probeKodoModelsEndpoint(gateway.baseURL)
    expect(unauthorized).toMatchObject({ ok: false, status: 401, error: 'HTTP 401' })
    const brokenUsage = await mockGateway({ usage: { status: 200, body: { api_version: 1 } } })
    expect(await probeKodoUsageEndpoint(brokenUsage.baseURL, 'fixture-key')).toMatchObject({ ok: false, error: expect.stringContaining('invalid usage response') })

    const ctx = context()
    await mountRemotes(ctx)
    const transport = new ProxyTransport()
    const config = configOf(gateway.baseURL)
    await ctx.plugin(KodoModelsService, {
      catalog: () => catalog(gateway.baseURL),
      config: () => config,
      transport,
      resolveApiKey: async () => 'fixture-key',
    })
    const both = await invokeRemote(ctx, {
      namespace: 'openkodoModels',
      method: 'probe',
      args: { input: { baseURL: gateway.baseURL } },
    }) as { models: { ok: boolean; modelCount?: number }; usage: { ok: boolean } }
    expect(both.models.ok).toBe(true)
    expect(both.models.modelCount).toBe(6)
    expect(both.usage.ok).toBe(true)

    const badProxy = await invokeRemote(ctx, {
      namespace: 'openkodoModels',
      method: 'probe',
      args: { input: { baseURL: gateway.baseURL, proxyURL: 'ftp://secretUser:secretPass@proxy.test:8080' } },
    }) as { models: { ok: boolean; error?: string }; usage: { ok: boolean; error?: string } }
    expect(badProxy.models.ok).toBe(false)
    expect(badProxy.usage.ok).toBe(false)
    expect(badProxy.models.error).not.toContain('secretUser')
    expect(badProxy.models.error).not.toContain('secretPass')
    await transport.dispose()
  })

  it('streams a listed model through the route the catalog chose', async () => {
    const gateway = await mockGateway()
    const adapter = new OpenKodoAdapter({ config: () => configOf(gateway.baseURL), resolveApiKey: async () => 'fixture-key' })
    gateway.pushCompletions({ events: textEvents })
    const chunks: unknown[] = []
    for await (const chunk of adapter.stream({ provider: 'dsh-openkodo', model: 'deepseek-v4.1-flash', messages: [] })) chunks.push(chunk)
    expect(chunks.at(-1)).toMatchObject({ type: 'finish', reason: { kind: 'stop' } })
    expect(gateway.paths.filter(path => path.startsWith('/v1/chat') || path.startsWith('/v1/messages') || path.startsWith('/v1/responses')))
      .toEqual(['/v1/chat/completions'])
    await adapter.dispose()
  })
})
