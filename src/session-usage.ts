/** Per-session totals of the replies this plugin has completed. */
import type { SessionEvent } from '@deepseek-ai/dsh-session'
import { PROVIDER_ID, type KodoSessionTurnUsage, type KodoSessionUsage } from './contracts.ts'

function count(value: number | undefined): number {
  return Number.isSafeInteger(value) && (value as number) > 0 ? value as number : 0
}

export function summarizeSessionUsage(sessionId: string, events: readonly SessionEvent[]): KodoSessionUsage {
  const totals = { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 }
  const turns: KodoSessionTurnUsage[] = []
  for (const event of events) {
    if (event.type !== 'assistant/message') continue
    const { message, usage } = event.data
    if (message?.source?.provider !== PROVIDER_ID || !usage) continue
    const turn: KodoSessionTurnUsage = {
      model: message.source.model,
      inputTokens: count(usage.inputTokens),
      outputTokens: count(usage.outputTokens),
      cacheReadTokens: count(usage.cacheReadTokens),
      cacheWriteTokens: count(usage.cacheWriteTokens),
    }
    totals.inputTokens += turn.inputTokens
    totals.outputTokens += turn.outputTokens
    totals.cacheReadTokens += turn.cacheReadTokens
    totals.cacheWriteTokens += turn.cacheWriteTokens
    turns.push(turn)
  }
  return { sessionId, requests: turns.length, ...totals, turns }
}
