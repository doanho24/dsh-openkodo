import { describe, expect, it } from 'vitest'
import type { SessionEvent } from '@deepseek-ai/dsh-session'
import { PROVIDER_ID, parseKodoSessionUsage } from '../src/contracts.ts'
import { summarizeSessionUsage } from '../src/session-usage.ts'

const answer = (provider: string, model: string, inputTokens: number, outputTokens: number, cacheReadTokens: number, cacheWriteTokens = 0) => ({
  type: 'assistant/message',
  data: {
    turn: 1, step: 1,
    message: { role: 'assistant', source: { kind: 'model', provider, model } },
    usage: { inputTokens, outputTokens, cacheReadTokens, cacheWriteTokens },
  },
})

describe('summarizeSessionUsage', () => {
  it('adds up only this provider\'s committed assistant answers, keeping one row per request', () => {
    const events = [
      answer(PROVIDER_ID, 'deepseek-v4', 1000, 200, 4000, 100),
      { type: 'assistant/attempt', data: { usage: { inputTokens: 999, outputTokens: 999 } } },
      answer('other-provider', 'deepseek-v4', 999, 999, 999, 999),
      { type: 'assistant/message', data: { message: { role: 'assistant' }, usage: { inputTokens: 7, outputTokens: 7 } } },
      answer(PROVIDER_ID, 'subq-savant-1.4', 500, 50, 2000, -3),
    ] as unknown as SessionEvent[]
    expect(summarizeSessionUsage('session-test', events)).toEqual({
      sessionId: 'session-test', requests: 2,
      inputTokens: 1500, outputTokens: 250, cacheReadTokens: 6000, cacheWriteTokens: 100,
      turns: [
        { model: 'deepseek-v4', inputTokens: 1000, outputTokens: 200, cacheReadTokens: 4000, cacheWriteTokens: 100 },
        { model: 'subq-savant-1.4', inputTokens: 500, outputTokens: 50, cacheReadTokens: 2000, cacheWriteTokens: 0 },
      ],
    })
  })

  it('returns an empty summary for a fresh session', () => {
    expect(summarizeSessionUsage('session-empty', [])).toMatchObject({ requests: 0, inputTokens: 0, turns: [] })
  })
})

describe('parseKodoSessionUsage', () => {
  const valid = summarizeSessionUsage('session-test', [answer(PROVIDER_ID, 'deepseek-v4', 10, 2, 3, 1)] as unknown as SessionEvent[])

  it('round-trips a summary and rejects inconsistent totals or negative counts', () => {
    expect(parseKodoSessionUsage(JSON.parse(JSON.stringify(valid)))).toEqual(valid)
    expect(() => parseKodoSessionUsage({ ...valid, inputTokens: 11 })).toThrow(/session usage/i)
    expect(() => parseKodoSessionUsage({ ...valid, requests: 2 })).toThrow(/session usage/i)
    expect(() => parseKodoSessionUsage({ ...valid, turns: [{ ...valid.turns[0], outputTokens: -1 }], outputTokens: -1 })).toThrow(/session usage/i)
  })
})
