import { createServer } from 'node:http'
import type { IncomingMessage, Server, ServerResponse } from 'node:http'
import { trackMockServer } from './servers.ts'
import { descriptorDocument, descriptorListing, fixtureDescriptors, fixturePublicRows, publicDocument, publicListing, usageBody } from './data.ts'

/** One scripted response of a catalog or usage endpoint. */
export interface ListingFixture {
  status: number
  body: unknown
  responseBodyTransform?: (body: Buffer, request: IncomingMessage) => Buffer
  responseHeaders?: Record<string, string>
}

/** Credit fields one response reports, matching OpenKodo's documented headers. */
export interface CreditFixture {
  usedMicros: number
  remainingMicros: number
  model?: string
  requestId?: string
}

/** The header names OpenKodo uses for the per-request credit report. */
export function creditHeaders(credits: CreditFixture, model?: string): Record<string, string> {
  return {
    'x-openkodo-request-id': credits.requestId ?? 'req_fixture',
    'x-openkodo-model': credits.model ?? model ?? 'unknown',
    'x-openkodo-credits-used-micros': String(credits.usedMicros),
    'x-openkodo-credits-remaining-micros': String(credits.remainingMicros),
  }
}

/** One scripted chat-completions/messages/responses behavior. */
export interface CompletionsScript {
  status?: number
  events?: string[]
  /** Anthropic requires named SSE events as well as each JSON event's type. */
  namedEvents?: boolean
  body?: string
  headers?: Record<string, string>
  /** Credits to report: headers on a buffered answer, HTTP trailers on a stream. */
  credits?: CreditFixture
  /** Milliseconds between SSE events; exceeding the idle timeout fails the stream. */
  delayMs?: number
  /** Write the events and leave the response open, until the caller aborts. */
  hangOpen?: boolean
  /** Observe whether the consumer releases a logically finished stream. */
  onClose?: () => void
}

export interface MockGateway {
  /** The origin every OpenKodo endpoint lives on. */
  url: string
  /** The OpenAI-compatible base URL a profile configures. */
  baseURL: string
  paths: string[]
  headers: IncomingMessage['headers'][]
  bodies: unknown[]
  /** How many times `GET /v1/models` was answered. */
  modelListings: number
  /** How many times `GET /api/public/models` was answered. */
  publicListings: number
  /** How many times `GET /api/plugin/usage` was answered. */
  usageReads: number
  setModelListing: (status: number, body: unknown, options?: Omit<ListingFixture, 'status' | 'body'>) => void
  setPublicListing: (status: number, body: unknown, options?: Omit<ListingFixture, 'status' | 'body'>) => void
  /** Serve exactly these ids from both catalog sources. */
  setListings: (ids: readonly string[]) => void
  setUsage: (status: number, body: unknown) => void
  /** Refuse every Bearer credential except this one; undefined accepts any key. */
  requireKey: (key: string | undefined) => void
  pushCompletions: (script: CompletionsScript) => void
  close: () => Promise<void>
}

/** A minimal complete text generation in pi-ai's chat-completions shape. */
export const textEvents = [
  '{"choices":[{"delta":{"role":"assistant","content":""},"index":0,"finish_reason":null}]}',
  '{"choices":[{"delta":{"content":"hello"},"index":0,"finish_reason":null}]}',
  '{"choices":[{"delta":{},"index":0,"finish_reason":"stop"}],"usage":{"prompt_tokens":3,"completion_tokens":1}}',
  '[DONE]',
]

/** A minimal complete text generation in pi-ai's Anthropic Messages shape. */
export function messagesEvents(id = 'model'): string[] {
  return [
    { type: 'message_start', message: { id: 'msg_fixture', type: 'message', role: 'assistant', model: id,
      content: [], stop_reason: null, usage: { input_tokens: 3, output_tokens: 0 } } },
    { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
    { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'hello' } },
    { type: 'content_block_stop', index: 0 },
    { type: 'message_delta', delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 1 } },
    { type: 'message_stop' },
  ].map(event => JSON.stringify(event))
}

/** A minimal complete text generation in pi-ai's OpenAI Responses shape. */
export function responsesEvents(callingTool = false): string[] {
  const tool = { name: 'probe', description: 'Probe', parameters: { type: 'object', properties: {} } }
  const reasoning = { id: 'rs_probe', type: 'reasoning', summary: [{ type: 'summary_text', text: 'visible thought' }], encrypted_content: 'OPAQUE_REASONING' }
  const item = callingTool
    ? { id: 'fc_probe', type: 'function_call', call_id: 'call_probe', name: tool.name, arguments: '{}', status: 'completed' }
    : { id: 'msg_probe', type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: 'hello', annotations: [] }] }
  return [
    { type: 'response.created', response: { id: 'resp_probe' } },
    { type: 'response.output_item.added', output_index: 0, item: { ...reasoning, summary: [], encrypted_content: null } },
    { type: 'response.reasoning_summary_text.delta', output_index: 0, summary_index: 0, delta: 'visible thought' },
    { type: 'response.output_item.done', output_index: 0, item: reasoning },
    { type: 'response.output_item.added', output_index: 1, item: callingTool ? { ...item, arguments: '' } : { ...item, content: [] } },
    callingTool ? { type: 'response.function_call_arguments.delta', output_index: 1, delta: '{}' }
      : { type: 'response.output_text.delta', output_index: 1, content_index: 0, delta: 'hello' },
    { type: 'response.output_item.done', output_index: 1, item },
    { type: 'response.completed', response: { id: 'resp_probe', status: 'completed', output: [reasoning, item],
      usage: { input_tokens: 10, output_tokens: 3, total_tokens: 13, input_tokens_details: { cached_tokens: 4 }, output_tokens_details: { reasoning_tokens: 2 } } } },
  ].map(event => JSON.stringify(event))
}

function bearer(request: IncomingMessage): string | undefined {
  const header = request.headers.authorization
  return typeof header === 'string' && header.startsWith('Bearer ') ? header.slice(7) : undefined
}

/** The model a scripted request named, for the credit trailer's model field. */
function modelOf(body: string): string | undefined {
  try {
    const parsed: unknown = JSON.parse(body)
    return parsed && typeof parsed === 'object' && typeof (parsed as { model?: unknown }).model === 'string'
      ? (parsed as { model: string }).model : undefined
  } catch { return undefined }
}

function unauthorized(response: ServerResponse, message: string): void {
  const body = JSON.stringify({ error: { message, type: 'authentication_error', code: 'invalid_api_key' } })
  response.writeHead(401, { 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(body)) })
  response.end(body)
}

function answerListing(response: ServerResponse, fixture: ListingFixture, request: IncomingMessage): void {
  const payload = Buffer.from(JSON.stringify(fixture.body))
  const transformed = fixture.responseBodyTransform?.(payload, request) ?? payload
  response.writeHead(fixture.status, {
    'content-type': 'application/json', 'content-length': String(transformed.byteLength), ...fixture.responseHeaders,
  })
  response.end(transformed)
}

/**
 * OpenKodo gateway stand-in:
 * - `GET /v1/models` answers the configured authenticated listing (Bearer required),
 * - `GET /api/public/models` answers the configured public catalog,
 * - `GET /api/plugin/usage` answers the configured usage body (Bearer required),
 * - `POST /v1/chat/completions`, `POST /v1/messages` and `POST /v1/responses`
 *   replay scripted SSE behaviors in order.
 */
export async function mockGateway(options: {
  models?: ListingFixture
  public?: ListingFixture
  usage?: { status: number; body: unknown }
} = {}): Promise<MockGateway> {
  const paths: string[] = []
  const headers: IncomingMessage['headers'][] = []
  const bodies: unknown[] = []
  let models = options.models ?? { status: 200, body: descriptorDocument(fixtureDescriptors()) }
  let publicFixture = options.public ?? { status: 200, body: publicDocument(fixturePublicRows()) }
  let usage = options.usage ?? { status: 200, body: usageBody() }
  let modelListings = 0
  let publicListings = 0
  let usageReads = 0
  let requiredKey: string | undefined
  const completions: CompletionsScript[] = []
  const openResponses = new Set<ServerResponse>()
  const server: Server = createServer((request: IncomingMessage, response: ServerResponse) => {
    openResponses.add(response)
    response.on('close', () => {
      openResponses.delete(response)
    })
    let body = ''
    request.on('data', (chunk: Buffer) => { body += chunk.toString('utf8') })
    request.on('end', () => {
      paths.push(request.url ?? '')
      headers.push(request.headers)
      const path = (request.url ?? '').split('?')[0]
      if (request.method === 'GET' && (path === '/v1/models' || path === '/models')) {
        modelListings += 1
        const key = bearer(request)
        if (key === undefined) { unauthorized(response, 'Missing bearer credential'); return }
        if (requiredKey !== undefined && key !== requiredKey) { unauthorized(response, 'Invalid API key'); return }
        answerListing(response, models, request)
        return
      }
      if (request.method === 'GET' && path === '/api/public/models') {
        publicListings += 1
        answerListing(response, publicFixture, request)
        return
      }
      if (request.method === 'GET' && path === '/api/public/plans') {
        const payload = JSON.stringify({
          allowances_enforced: true,
          model_allowances: { go: { 'deepseek-v4.1-flash': 18_000_000 } },
        })
        response.writeHead(200, { 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(payload)) })
        response.end(payload)
        return
      }
      if (request.method === 'GET' && path === '/api/plugin/usage') {
        usageReads += 1
        const key = bearer(request)
        if (key === undefined) { unauthorized(response, 'Missing bearer credential'); return }
        if (requiredKey !== undefined && key !== requiredKey) { unauthorized(response, 'Invalid API key'); return }
        const payload = Buffer.from(JSON.stringify(usage.body))
        response.writeHead(usage.status, { 'content-type': 'application/json', 'content-length': String(payload.byteLength) })
        response.end(payload)
        return
      }
      bodies.push(body.length === 0 ? undefined : JSON.parse(body))
      const behavior = completions.shift()
      if (behavior === undefined) {
        response.writeHead(500, { 'content-type': 'application/json' })
        response.end('{"error":"script exhausted"}')
        return
      }
      if (behavior.onClose) response.once('close', behavior.onClose)
      if (behavior.status !== undefined && behavior.status !== 200) {
        response.writeHead(behavior.status, { 'content-type': 'application/json', ...behavior.headers })
        response.end(behavior.body ?? '{}')
        return
      }
      if (behavior.body !== undefined) {
        response.writeHead(200, {
          'content-type': 'application/json',
          ...behavior.credits === undefined ? {} : creditHeaders(behavior.credits, modelOf(body)),
          ...behavior.headers,
        })
        response.end(behavior.body)
        return
      }
      response.writeHead(200, {
        'content-type': 'text/event-stream',
        ...behavior.credits === undefined ? {} : {
          // A stream reports the credits after the body, as HTTP trailers.
          trailer: 'x-openkodo-request-id, x-openkodo-model, x-openkodo-credits-used-micros, x-openkodo-credits-remaining-micros',
        },
        ...behavior.headers,
      })
      if (behavior.hangOpen === true) {
        for (const event of behavior.events ?? []) response.write(`data: ${event}\n\n`)
        return
      }
      let index = 0
      const writeNext = (): void => {
        const event = behavior.events?.[index++]
        if (event === undefined) {
          if (behavior.credits !== undefined) response.addTrailers(creditHeaders(behavior.credits, modelOf(body)))
          response.end()
          return
        }
        response.write(`${behavior.namedEvents ? `event: ${JSON.parse(event).type}\n` : ''}data: ${event}\n\n`)
        if (behavior.delayMs === undefined) writeNext()
        else setTimeout(writeNext, behavior.delayMs)
      }
      writeNext()
    })
  })
  trackMockServer(server)
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (address === null || typeof address === 'string') throw new Error('no port')
  const url = `http://127.0.0.1:${address.port}`
  return {
    url,
    baseURL: `${url}/v1`,
    paths,
    headers,
    bodies,
    get modelListings() { return modelListings },
    get publicListings() { return publicListings },
    get usageReads() { return usageReads },
    setModelListing: (status, bodyListing, extra = {}) => {
      models = { status, body: bodyListing, ...extra }
    },
    setPublicListing: (status, bodyListing, extra = {}) => {
      publicFixture = { status, body: bodyListing, ...extra }
    },
    setListings: ids => {
      models = { status: 200, body: descriptorListing(ids) }
      publicFixture = { status: 200, body: publicListing(ids) }
    },
    setUsage: (status, body) => {
      usage = { status, body }
    },
    requireKey: key => { requiredKey = key },
    pushCompletions: script => {
      completions.push(script)
    },
    close: () => new Promise<void>((resolve) => {
      // Hanging abort-test responses keep the server alive unless destroyed.
      for (const response of openResponses) response.destroy()
      server.close(() => {
        resolve()
      })
    }),
  }
}

/** The small shared chat fixture used by request tests. */
export function fullLiveListing(): string[] {
  return Object.keys(fixtureDescriptors())
}
