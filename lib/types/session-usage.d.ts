/** Per-session totals of the replies this plugin has completed. */
import type { SessionEvent } from '@deepseek-ai/dsh-session';
import { type KodoSessionUsage } from './contracts.ts';
export declare function summarizeSessionUsage(sessionId: string, events: readonly SessionEvent[]): KodoSessionUsage;
