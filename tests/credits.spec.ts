import { afterEach, describe, expect, it, vi } from 'vitest'
import { createServer } from 'node:http'
import type { ServerResponse } from 'node:http'
import { creditObservingFetch, type RequestCreditMicros } from '../src/credits.ts'
import { OpenKodoAdapter } from '../src/adapter.ts'
import { KodoUsageService } from '../src/accounts.ts'
import { mockGateway, textEvents } from './support/gateway.ts'
import { trackMockServer } from './support/servers.ts'
import { configOf, context, drain, mountRemotes, requestOf } from './support/host.ts'

const adapterDisposals: Array<() => Promise<void>> = []
afterEach(async () => {
  for (const dispose of adapterDisposals.splice(0)) await dispose()
  vi.unstubAllGlobals()
})

/** A loopback server answering one scripted response. */
async function serve(handler: (response: ServerResponse) => void): Promise<string> {
  const server = createServer((_request, response) => { handler(response) })
  trackMockServer(server)
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (address === null || typeof address === 'string') throw new Error('no port')
  return `http://127.0.0.1:${address.port}`
}

describe('credit observation', () => {
  it('reads the credit headers of a buffered response', async () => {
    const origin = await serve(response => {
      response.writeHead(200, {
        'content-type': 'application/json',
        'x-openkodo-request-id': 'req_buffered',
        'x-openkodo-model': 'deepseek-v4.1-flash',
        'x-openkodo-credits-used-micros': '1840',
        'x-openkodo-credits-remaining-micros': '998160',
      })
      response.end('{"ok":true}')
    })
    const observed: RequestCreditMicros[] = []
    const fetch = creditObservingFetch(globalThis.fetch, () => undefined, credits => observed.push(credits))
    const response = await fetch(`${origin}/v1/chat/completions`, { method: 'POST', body: '{}' })
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true })
    expect(observed).toHaveLength(1)
    expect(observed[0]).toMatchObject({
      usedMicros: 1840, remainingMicros: 998160, model: 'deepseek-v4.1-flash', requestId: 'req_buffered',
    })
    expect(observed[0]!.at).toEqual(expect.any(Number))
  })

  it('reads the credit trailers of a streamed response once its body ends', async () => {
    const origin = await serve(response => {
      response.writeHead(200, {
        'content-type': 'text/event-stream',
        trailer: 'x-openkodo-request-id, x-openkodo-model, x-openkodo-credits-used-micros, x-openkodo-credits-remaining-micros',
      })
      response.write('data: {"a":1}\n\n')
      // A real stream keeps running after its headers: the trailers only exist
      // once the body has ended, so the report waits for it.
      setTimeout(() => {
        response.write('data: {"b":2}\n\n')
        response.addTrailers({
          'x-openkodo-request-id': 'req_stream',
          'x-openkodo-model': 'glm-5.3',
          'x-openkodo-credits-used-micros': '250000',
          'x-openkodo-credits-remaining-micros': '748160',
        })
        response.end()
      }, 60)
    })
    const observed: RequestCreditMicros[] = []
    const fetch = creditObservingFetch(globalThis.fetch, () => undefined, credits => observed.push(credits))
    const response = await fetch(`${origin}/v1/chat/completions`, { method: 'POST', body: '{"stream":true}' })
    // Nothing is known until the body has been consumed.
    expect(observed).toHaveLength(0)
    const text = await response.text()
    expect(text).toContain('{"a":1}')
    expect(observed).toHaveLength(1)
    expect(observed[0]).toMatchObject({ usedMicros: 250000, remainingMicros: 748160, model: 'glm-5.3', requestId: 'req_stream' })
  })

  it('reports nothing when either amount is missing or malformed', async () => {
    const origin = await serve(response => {
      response.writeHead(200, { 'content-type': 'application/json', 'x-openkodo-credits-used-micros': '1840' })
      response.end('{}')
    })
    const observed: RequestCreditMicros[] = []
    const fetch = creditObservingFetch(globalThis.fetch, () => undefined, credits => observed.push(credits))
    await (await fetch(`${origin}/v1/chat/completions`, { method: 'POST', body: '{}' })).text()
    expect(observed).toEqual([])
  })

  it('keeps a streaming body consumable and propagates a failing observer', async () => {
    const origin = await serve(response => {
      response.writeHead(200, {
        'content-type': 'text/event-stream',
        'x-openkodo-credits-used-micros': '1840',
        'x-openkodo-credits-remaining-micros': '998160',
      })
      response.end('data: one\n\n')
    })
    const fetch = creditObservingFetch(globalThis.fetch, () => undefined, () => { throw new Error('observer fault') })
    const response = await fetch(`${origin}/v1/chat/completions`, { method: 'POST', body: '{}' })
    expect(await response.text()).toBe('data: one\n\n')
  })

  it('delegates a Request object and an unsupported body to the base fetch', async () => {
    const base = vi.fn(async () => new Response('{}', { status: 200 }))
    const observed: RequestCreditMicros[] = []
    const fetch = creditObservingFetch(base, () => undefined, credits => observed.push(credits))
    await fetch(new Request('http://127.0.0.1:1/v1/chat/completions', { method: 'POST', body: 'x' }))
    const form = new FormData()
    form.set('a', 'b')
    await fetch('http://127.0.0.1:1/v1/chat/completions', { method: 'POST', body: form })
    expect(base).toHaveBeenCalledTimes(2)
    expect(observed).toEqual([])
  })

  it('surfaces a transport rejection as a fetch TypeError', async () => {
    const fetch = creditObservingFetch(globalThis.fetch, () => undefined, () => {})
    await expect(fetch('http://127.0.0.1:1/v1/chat/completions', { method: 'POST', body: '{}' }))
      .rejects.toBeInstanceOf(TypeError)
  })

  it('honours the caller signal while the body streams', async () => {
    const origin = await serve(response => {
      response.writeHead(200, {
        'content-type': 'text/event-stream',
        'x-openkodo-credits-used-micros': '1',
        'x-openkodo-credits-remaining-micros': '2',
      })
      response.write('data: one\n\n')
      // Leave the response open: only the caller's abort ends it.
    })
    const controller = new AbortController()
    const fetch = creditObservingFetch(globalThis.fetch, () => undefined, () => {})
    const response = await fetch(`${origin}/v1/chat/completions`, { method: 'POST', body: '{}', signal: controller.signal })
    controller.abort(new Error('caller gone'))
    await expect(response.text()).rejects.toThrow()
  })
})

describe('adapter credit reporting', () => {
  it('reports the credits of a buffered attempt with the serving account', async () => {
    const gateway = await mockGateway()
    gateway.setListings([requestOf().model])
    gateway.pushCompletions({ body: '{"choices":[{"index":0,"message":{"role":"assistant","content":"hi"},"finish_reason":"stop"}],"usage":{"prompt_tokens":3,"completion_tokens":1}}',
      credits: { usedMicros: 1840, remainingMicros: 998160 } })
    const observed: Array<{ ref: string; credits: RequestCreditMicros }> = []
    const adapter = new OpenKodoAdapter({
      config: () => configOf(gateway.baseURL, { accounts: [{ id: 'a', name: 'A', apiKeyEnv: 'ACCOUNT_A' }], apiKeyEnv: 'ACCOUNT_A', requestCredits: true }),
      resolveApiKey: async () => 'fixture-key',
      onRequestCredits: detail => observed.push(detail),
    })
    adapterDisposals.push(() => adapter.dispose())
    await drain(adapter.stream(requestOf()))
    expect(observed).toHaveLength(1)
    expect(observed[0]).toMatchObject({ ref: 'ACCOUNT_A', credits: { usedMicros: 1840, remainingMicros: 998160 } })
  })

  it('reads streamed credits from the trailers of a failed-over attempt', async () => {
    const gateway = await mockGateway()
    gateway.setListings([requestOf().model])
    gateway.pushCompletions({ status: 401, body: JSON.stringify({ error: { message: 'Invalid API key' } }) })
    gateway.pushCompletions({ events: textEvents, credits: { usedMicros: 2200, remainingMicros: 995960, model: 'deepseek-v4.1-flash' } })
    const observed: Array<{ ref: string; credits: RequestCreditMicros }> = []
    const adapter = new OpenKodoAdapter({
      config: () => configOf(gateway.baseURL, {
        accounts: [{ id: 'a', name: 'A', apiKeyEnv: 'ACCOUNT_A' }, { id: 'b', name: 'B', apiKeyEnv: 'ACCOUNT_B' }],
        apiKeyEnv: 'ACCOUNT_A', autoSwitch: true, requestCredits: true,
      }),
      resolveApiKey: async config => config.apiKeyEnv === 'ACCOUNT_A' ? 'old-key' : 'backup-key',
      onRequestCredits: detail => observed.push(detail),
    })
    adapterDisposals.push(() => adapter.dispose())
    expect((await drain(adapter.stream(requestOf()))).at(-1)).toMatchObject({ reason: { kind: 'stop' } })
    expect(observed).toHaveLength(1)
    expect(observed[0]).toMatchObject({ ref: 'ACCOUNT_B', credits: { usedMicros: 2200, remainingMicros: 995960 } })
  })

  it('sends every request through the standard fetch when the reader turns it off', async () => {
    const gateway = await mockGateway()
    gateway.setListings([requestOf().model])
    gateway.pushCompletions({ events: textEvents, credits: { usedMicros: 5, remainingMicros: 5 } })
    const observed: RequestCreditMicros[] = []
    const adapter = new OpenKodoAdapter({
      config: () => configOf(gateway.baseURL, {
        accounts: [{ id: 'a', name: 'A', apiKeyEnv: 'ACCOUNT_A' }], apiKeyEnv: 'ACCOUNT_A', requestCredits: false,
      }),
      resolveApiKey: async () => 'fixture-key',
      onRequestCredits: detail => observed.push(detail.credits),
    })
    adapterDisposals.push(() => adapter.dispose())
    expect((await drain(adapter.stream(requestOf()))).at(-1)).toMatchObject({ reason: { kind: 'stop' } })
    expect(observed).toEqual([])
  })
})

describe('recordRequestCredits', () => {
  function usageService(usageBody: unknown, refs = ['ACCOUNT_A']) {
    let body = usageBody
    const ctx = context()
    // A loopback usage endpoint: the service reads it once and patches the cached result.
    const origin = { value: '' }
    return {
      ready: (async () => {
        const server = createServer((request, response) => {
          if (request.url === '/api/plugin/usage') {
            const payload = Buffer.from(JSON.stringify(body))
            response.writeHead(200, { 'content-type': 'application/json', 'content-length': String(payload.byteLength) })
            response.end(payload)
            return
          }
          response.writeHead(404).end()
        })
        trackMockServer(server)
        await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
        const address = server.address()
        if (address === null || typeof address === 'string') throw new Error('no port')
        origin.value = `http://127.0.0.1:${address.port}`
        await mountRemotes(ctx)
        await ctx.plugin(KodoUsageService, {
          baseURL: () => `${origin.value}/v1`, resolveApiKey: async () => 'fixture-key',
          activeRef: () => refs[0]!, accountRefs: () => refs,
        })
        return { ctx, service: ctx.get('openkodoUsage') as KodoUsageService, setBody: (next: unknown) => { body = next } }
      })(),
    }
  }

  const baseUsage = () => ({
    api_version: 1, plan: 'Pro', plan_code: 'pro',
    credits_remaining_micros: 201_731_189, credits_included_micros: 250_000_000,
    credits_per_5h_micros: 50_000_000, cost_5h_micros: 47_200_420,
    credits_per_week_micros: 100_000_000, cost_7d_micros: 48_268_811,
    requests_5h: 9056, requests_limit_5h: 112_800,
    model_window: { model: 'deepseek-v4.1-flash', used: 9056, limit: 112_800 },
    model_windows: [{ model: 'deepseek-v4.1-flash', used: 9056, limit: 112_800 }],
    oldest_5h: new Date(Date.now() - 3_600_000).toISOString(),
    oldest_7d: new Date(Date.now() - 3 * 86_400_000).toISOString(),
    period_end: new Date(Date.now() + 20 * 86_400_000).toISOString(),
    usage: { requests: 0, input_tokens: 0, output_tokens: 0, cost_micros: 0 },
  })

  it('patches the cached pool balance and publishes the last request', async () => {
    const harness = usageService(baseUsage())
    const { service } = await harness.ready
    const first = await service.read()
    expect(first.monthly.used).toBe(48.27)
    service.recordRequestCredits('ACCOUNT_A', {
      usedMicros: 1_840, remainingMicros: 200_731_189, model: 'deepseek-v4.1-flash', requestId: 'req_1', at: Date.now(),
    })
    const patched = await service.read()
    expect(patched.balance).toBe(200.73)
    expect(patched.monthly.used).toBe(49.27)
    expect(patched.monthly.percent).toBeCloseTo(19.71, 1)
    expect(patched.lastRequest).toMatchObject({
      used: 0.00184, remaining: 200.731189, model: 'deepseek-v4.1-flash', requestId: 'req_1',
    })
    // The rolling windows still come from the read, not from the patch.
    expect(patched.rolling).toEqual(first.rolling)
  })

  it('ignores an unknown account and an account with no cached reading', async () => {
    const harness = usageService(baseUsage())
    const { service } = await harness.ready
    service.recordRequestCredits('ACCOUNT_A', { usedMicros: 1, remainingMicros: 1, at: Date.now() })
    const cold = await service.read()
    expect(cold.lastRequest).toBeUndefined()
    service.recordRequestCredits('ACCOUNT_UNKNOWN', { usedMicros: 1, remainingMicros: 1, at: Date.now() })
    expect((await service.read()).lastRequest).toBeUndefined()
  })

  it('keeps a wallet-only account balance-shaped', async () => {
    const wallet = { ...baseUsage() }
    delete (wallet as { credits_included_micros?: number }).credits_included_micros
    const harness = usageService(wallet)
    const { service } = await harness.ready
    const first = await service.read()
    expect(first.monthly.limit).toBeUndefined()
    service.recordRequestCredits('ACCOUNT_A', { usedMicros: 5_000_000, remainingMicros: 12_000_000, at: Date.now() })
    const patched = await service.read()
    expect(patched.monthly.limit).toBeUndefined()
    expect(patched.balance).toBe(12)
    expect(patched.lastRequest).toMatchObject({ used: 5, remaining: 12 })
  })
})
