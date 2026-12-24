/**
 * Costing a stream the gateway did not price.
 *
 * The gateway advertises `trailer: X-Openkodo-Credits-*-Micros` on a streamed
 * answer but, measured on the wire, closes the chunked body with an empty
 * trailer block, so `creditsOf` never fires and the History tab stays empty
 * while requests keep succeeding. The adapter therefore costs the request from
 * the usage frame when no real report arrived.
 *
 * `textEvents` reports `prompt_tokens: 3, completion_tokens: 1` and no credits.
 */
import { describe, expect, it } from 'vitest'
import { OpenKodoAdapter } from '../src/adapter.ts'
import type { KodoModelPrice } from '../src/contracts.ts'
import type { RequestCreditMicros } from '../src/credits.ts'
import { mockGateway, textEvents } from './support/gateway.ts'
import { configOf, drain, requestOf } from './support/host.ts'

/** $1 per million input, $2 per million output: 3 in + 1 out = $0.000005. */
const price: KodoModelPrice = { input: 1, output: 2, cacheRead: 0.5, cacheWrite: 0 }

describe('estimated credits for a stream', () => {
  it('reports a cost from the usage frame when no trailers arrive', async () => {
    const gateway = await mockGateway()
    gateway.setListings(['deepseek-v4.1-flash'])
    gateway.pushCompletions({ events: textEvents })
    const observed: RequestCreditMicros[] = []
    const adapter = new OpenKodoAdapter({
      config: () => configOf(gateway.baseURL, { requestCredits: true }),
      resolveApiKey: async () => 'test-key',
      priceOf: () => price,
      onRequestCredits: detail => observed.push(detail.credits),
    })
    try {
      await drain(adapter.stream(requestOf()))
      expect(observed).toHaveLength(1)
      expect(observed[0].estimated).toBe(true)
      // 3 input tokens at $1/M plus 1 output token at $2/M = 5 micro-credits.
      expect(observed[0].usedMicros).toBe(5)
      expect(observed[0].model).toBe('deepseek-v4.1-flash')
    } finally {
      await adapter.dispose()
    }
  })

  it('prefers the gateway report when one does arrive', async () => {
    const gateway = await mockGateway()
    gateway.setListings(['deepseek-v4.1-flash'])
    gateway.pushCompletions({
      events: textEvents,
      credits: { usedMicros: 7, remainingMicros: 999 },
    })
    const observed: RequestCreditMicros[] = []
    const adapter = new OpenKodoAdapter({
      config: () => configOf(gateway.baseURL, { requestCredits: true }),
      resolveApiKey: async () => 'test-key',
      priceOf: () => price,
      onRequestCredits: detail => observed.push(detail.credits),
    })
    try {
      await drain(adapter.stream(requestOf()))
      expect(observed).toHaveLength(1)
      // The real figure, with no `estimated` marker: the estimate never fired.
      expect(observed[0]).toMatchObject({ usedMicros: 7, remainingMicros: 999 })
      expect(observed[0].estimated).toBeUndefined()
    } finally {
      await adapter.dispose()
    }
  })

  it('reports nothing when the model publishes no tariff', async () => {
    const gateway = await mockGateway()
    gateway.setListings(['deepseek-v4.1-flash'])
    gateway.pushCompletions({ events: textEvents })
    const observed: RequestCreditMicros[] = []
    const adapter = new OpenKodoAdapter({
      config: () => configOf(gateway.baseURL),
      resolveApiKey: async () => 'test-key',
      priceOf: () => undefined,
      onRequestCredits: detail => observed.push(detail.credits),
    })
    try {
      await drain(adapter.stream(requestOf()))
      // Without a price there is no honest number to show.
      expect(observed).toHaveLength(0)
    } finally {
      await adapter.dispose()
    }
  })
})
