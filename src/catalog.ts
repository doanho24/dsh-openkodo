/** Shared model discovery, metadata, model capabilities and protocol policy. */
import * as anthropicMessagesApi from 'openkodo-pi-ai/api/anthropic-messages'
import * as openAICompletionsApi from 'openkodo-pi-ai/api/openai-completions'
import * as openAIResponsesApi from 'openkodo-pi-ai/api/openai-responses'
import { getSupportedThinkingLevels, createProvider, type ProviderStreams } from 'openkodo-pi-ai'
import { LlmError, attributionHeaders, type LlmDiscoveredModel } from '@deepseek-ai/dsh-llm'
import type {
  Api,
  Model,
  ModelThinkingLevel,
  ThinkingBudgets,
  ThinkingLevelMap,
  Provider,
} from './sdk-types.ts'
import {
  type ThinkingBudgetRange,
  type OpenKodoModelLimits,
  modelSettingsKey,
  budgetChoice,
  normalizeInputModalities,
  validReleaseDate,
  type KodoModel,
  type InputModality,
  DEFAULT_BASE_URL,
  type OpenKodoConfig,
  type KodoCatalogSourceStatus,
  sortModels,
  type KodoModelCatalog,
  DISPLAY_NAME,
  SDK_PROVIDER_ID,
  MAX_THINKING_BUDGET_TOKENS,
  assertProxyURL,
  isKodoProtocol,
  isKodoPlanCode,
  type KodoProtocol,
  type ConnectionProbeInput,
  type ConnectionProbeResult,
  type ProbeEndpointResult,
  type KodoUnavailableModel,
} from './contracts.ts'
import { createHash, randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdir, rename, rm, stat, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { diagnosticURL, fetchJsonResponse, transportFailure, waitWithSignal, type ProxyTransport } from './transport.ts'
import { assertBaseURL } from './config.ts'
import { readModelCost } from './pricing.ts'
import { readOpenKodoUsage } from './usage.ts'
import type { Context } from '@deepseek-ai/cordis'
import { TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'

export const THINKING_LEVELS: readonly ModelThinkingLevel[] = ['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max']

/** Protocol formats whose switch/budget is understood by pi-ai. */
export const NATIVE_THINKING_FLAGS: ReadonlySet<string> = new Set(['deepseek', 'zai', 'qwen', 'qwen-chat-template'])

const BUDGET_PRESETS = { minimal: 1024, low: 2048, medium: 8192, high: 16384 } as const

/** Expose budgets only when the SDK knows where to serialize a numeric limit. */
export function supportsThinkingBudget(api: Api, compat: Model<Api>['compat']): boolean {
  const options = compat as { forceAdaptiveThinking?: boolean; thinkingTokenBudgetField?: string; supportsThinkingTokenBudget?: boolean } | undefined
  return api === 'anthropic-messages' ? options?.forceAdaptiveThinking !== true
    : api === 'openai-completions' && Boolean(options?.thinkingTokenBudgetField || options?.supportsThinkingTokenBudget)
}

/** Apply one request's capacities without changing the shared catalog or its fallbacks. */
export function withModelLimit(model: Model<Api>, limits: OpenKodoModelLimits): Model<Api> {
  const limit = limits[modelSettingsKey(model)]
  if (limit == null) return model
  return {
    ...model,
    contextWindow: limit.contextWindow ?? model.contextWindow,
    maxTokens: limit.maxTokens ?? model.maxTokens,
    reasoningBudgetPresets: limit.thinkingBudgets ?? undefined,
  }
}

export function reasoningBudgetRange(model: Model<Api>): ThinkingBudgetRange | undefined {
  if (!model.reasoning || !model.reasoningBudget) return undefined
  const max = Math.min(model.reasoningBudget.max, model.maxTokens - 1024)
  // A gateway declaring a ceiling below the floor (or a model too small for the
  // floor) has no usable numeric budget; omit the control instead of throwing
  // later, which would make the whole model unresolvable.
  return max >= model.reasoningBudget.min ? { min: model.reasoningBudget.min, max } : undefined
}

export function unsupportedThinkingLevels(): ThinkingLevelMap {
  return Object.fromEntries(THINKING_LEVELS.map(level => [level, null]))
}

/** Explain one configured thinking budget that was dropped instead of applied. */
function ignoredBudgetReason(model: Model<Api>, tokens: number, range: ThinkingBudgetRange | undefined): string {
  const value = Number.isFinite(tokens) ? String(tokens) : 'non-numeric'
  if (tokens > MAX_THINKING_BUDGET_TOKENS) {
    return `configured thinking budget ${value} is ignored: it exceeds the ${MAX_THINKING_BUDGET_TOKENS}-token cap`
  }
  if (range === undefined) {
    return `configured thinking budget ${value} is ignored: model "${model.id}" exposes no usable numeric thinking budget`
  }
  return `configured thinking budget ${value} is ignored: model "${model.id}" accepts ${range.min}-${range.max} tokens`
}

/**
 * Selectable reasoning choices, configured budgets included. Configured budgets
 * are user data: unusable entries (outside the model's range, non-integers or
 * above {@link MAX_THINKING_BUDGET_TOKENS}) are dropped rather than throwing,
 * so a stale setting can never make its model unresolvable. `onWarning`
 * receives one explanation per dropped entry so the Host can surface it.
 * @param model - model whose selectable reasoning controls are resolved.
 * @param onWarning - optional observer for each ignored configured budget.
 * @returns the selectable thinking choices in display order.
 */
export function reasoningChoices(model: Model<Api>, onWarning?: (reason: string) => void): readonly { id: string; name: string }[] {
  if (!model.reasoning) {
    // A configured budget on a model without reasoning controls cannot apply;
    // report it once so a stale profile is visible instead of silently inert.
    for (const tokens of new Set(model.reasoningBudgetPresets ?? [])) {
      onWarning?.(`configured thinking budget ${Number.isFinite(tokens) ? String(tokens) : 'non-numeric'} is ignored: model "${model.id}" exposes no reasoning controls`)
    }
    return []
  }
  const range = reasoningBudgetRange(model)
  const valid = (tokens: number): boolean => range !== undefined && Number.isSafeInteger(tokens)
    && tokens >= range.min && tokens <= range.max && tokens <= MAX_THINKING_BUDGET_TOKENS
  const presets: number[] = []
  for (const tokens of new Set(model.reasoningBudgetPresets ?? [])) {
    if (valid(tokens)) presets.push(tokens)
    else onWarning?.(ignoredBudgetReason(model, tokens, range))
  }
  presets.sort((a, b) => a - b)
  if (range && model.reasoningControl === 'budget') {
    const choices: { id: string; tokens: number }[] = Object.entries(BUDGET_PRESETS).filter(([, tokens]) => valid(tokens))
      .map(([id, tokens]) => ({ id, tokens }))
    const existing = new Set(choices.map(choice => choice.tokens))
    for (const tokens of new Set(presets.length > 0 || choices.length > 0 ? presets : [range.min])) {
      if (valid(tokens) && !existing.has(tokens)) { choices.push({ id: `budget:${tokens}`, tokens }); existing.add(tokens) }
    }
    const enabled = choices.sort((a, b) => a.tokens - b.tokens)
      .map(({ id, tokens }) => ({ id, name: `${tokens.toLocaleString('en-US')} tokens` }))
    return model.thinkingLevelMap?.off === null ? enabled : [{ id: 'off', name: 'Off' }, ...enabled]
  }
  return [...getSupportedThinkingLevels(model).map(id => ({
    id,
    // Keep the durable high ID of the old switch, but describe its actual meaning.
    name: model.reasoningControl === 'toggle' && id === 'high' ? 'On'
      : `${id.charAt(0).toUpperCase()}${id.slice(1)}`,
  })), ...range === undefined ? [] : presets
    .map(budgetChoice)]
}

export type ReasoningIntent =
  | { kind: 'default' }
  | { kind: 'off' }
  | { kind: 'on' }
  | { kind: 'effort'; level: Exclude<ModelThinkingLevel, 'off'> }
  | { kind: 'budget'; tokens: number; min: number }

/** Clamp a stale or malformed budget selection into the model's usable range. */
function clampThinkingBudget(range: ThinkingBudgetRange, requested: number | undefined): number {
  if (requested === undefined || !Number.isFinite(requested)) return range.min
  return Math.min(Math.max(Math.round(requested), range.min), range.max)
}

/**
 * Called after validation against the model's choices.
 * @param model - model that owns the selection.
 * @param level - selected effort id (effort, toggle, off or `budget:N`).
 * @param onWarning - optional observer for one clamped stale budget selection.
 * @returns the serialization intent for the selection.
 */
export function reasoningIntent(model: Model<Api>, level: string | undefined, onWarning?: (reason: string) => void): ReasoningIntent {
  if (level === undefined) return { kind: 'default' }
  if (level === 'off') return { kind: 'off' }
  const range = reasoningBudgetRange(model)
  if (range && (model.reasoningControl === 'budget' || level.startsWith('budget:'))) {
    const requested = level.startsWith('budget:') ? Number(level.slice(7))
      : BUDGET_PRESETS[level as keyof typeof BUDGET_PRESETS] as number | undefined
    // A persisted selection can outlive the catalog or its configured presets;
    // degrade to the nearest usable budget instead of failing the request, and
    // report the clamp so a stale setting is visible instead of silent.
    const usable = requested !== undefined && Number.isSafeInteger(requested)
      && requested >= range.min && requested <= range.max
    const tokens = usable ? requested : clampThinkingBudget(range, requested)
    if (!usable) {
      onWarning?.(`selected thinking budget ${requested === undefined ? 'unavailable' : String(requested)} was clamped to ${tokens} tokens for model "${model.id}"`)
    }
    return { kind: 'budget', min: range.min, tokens }
  }
  return model.reasoningControl === 'toggle' ? { kind: 'on' }
    : { kind: 'effort', level: level as Exclude<ModelThinkingLevel, 'off'> }
}

function object(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown> : undefined
}

/** Remove only policy fields, keeping SDK rendering/history options and other configuration. */
function withoutKeys(value: unknown, keys: readonly string[]): unknown {
  const source = object(value)
  if (!source) return value
  const result = { ...source }
  for (const key of keys) delete result[key]
  return Object.keys(result).length > 0 ? result : undefined
}

/**
 * The SDK serializes explicit choices. Default must leave all thinking controls
 * to the service; a switch's On must not acquire an invented effort spelling.
 */
export function reasoningRequest(intent: ReasoningIntent): {
  reasoning?: Exclude<ModelThinkingLevel, 'off'>
  thinkingBudgets?: ThinkingBudgets
  onPayload: (payload: unknown) => unknown
} {
  return {
    ...intent.kind === 'effort' ? { reasoning: intent.level }
      : intent.kind === 'budget' ? { reasoning: 'high' as const, thinkingBudgets: { high: intent.tokens } }
        : intent.kind === 'on' ? { reasoning: 'high' as const } : {},
    onPayload(payload) {
      if (intent.kind === 'off' || intent.kind === 'effort') return payload
      const source = object(payload)
      if (!source) return payload
      const body = { ...source }
      if (intent.kind === 'budget') {
        const thinking = object(body.thinking)
        const actual = thinking?.budget_tokens ?? body.thinking_token_budget ?? body.thinking_budget ?? body.thinking_budget_tokens
        const ceiling = body.max_tokens ?? body.max_completion_tokens
        if (typeof actual !== 'number' || actual < intent.min
          || typeof ceiling === 'number' && actual > ceiling - 1024) {
          throw new LlmError(`openkodo thinking budget requires at least ${intent.min} tokens of available thinking space`, 'INVALID_REQUEST')
        }
      }
      delete body.reasoning_effort
      body.reasoning = withoutKeys(body.reasoning, ['effort'])
      body.output_config = withoutKeys(body.output_config, ['effort'])
      if (intent.kind === 'default') {
        delete body.thinking
        delete body.enable_thinking
        body.chat_template_kwargs = withoutKeys(body.chat_template_kwargs, ['enable_thinking'])
      }
      for (const key of ['reasoning', 'output_config', 'chat_template_kwargs']) {
        if (body[key] === undefined) delete body[key]
      }
      return body
    },
  }
}

/** Non-capacity metadata one directory entry publishes to the settings listing. */
export type ModelDetails = Pick<KodoModel, 'releaseDate' | 'inputModalities' | 'reasoningEfforts' | 'family' | 'walletOnly' | 'capabilities' | 'price' | 'protocol' | 'planCodes'>

export interface ModelDirectory {
  readonly models: ReadonlyMap<string, Model<Api>>
  readonly details: ReadonlyMap<string, ModelDetails>
  readonly errors: ReadonlyMap<string, string>
  readonly warning?: string
}

function record(value: unknown): Record<string, unknown> { return object(value) ?? {} }

function positiveInteger(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0) throw new Error(`missing or invalid ${field}`)
  return value
}

/**
 * The endpoint a protocol sends inference to. OpenAI-compatible protocols use
 * the configured base as it stands; the Anthropic SDK appends `/v1/messages`
 * itself, so its base drops the trailing `/v1`.
 * @param api - the wire protocol of one model.
 * @param baseURL - the configured OpenAI-compatible base URL.
 * @returns the model base URL for pi-ai.
 */
export function modelBaseURL(api: Api, baseURL: string): string {
  const base = assertBaseURL(baseURL)
  return api === 'anthropic-messages' ? base.replace(/\/v1$/, '') : base
}

function textToken(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 32 && !/[\u0000-\u001f\u007f]/.test(value)
}

/** Compatibility flags for one protocol, derived from the vendor family alone. */
function compatibility(api: Api, family: string, efforts: readonly string[]): Model<Api>['compat'] {
  if (api === 'openai-completions') {
    const format = /deepseek|moonshot|kimi|longcat|meituan/.test(family) ? 'deepseek'
      : /zhipu|\bglm/.test(family) ? 'zai' : /qwen|alibaba/.test(family) ? 'qwen' : 'openai'
    return {
      supportsStore: false, supportsDeveloperRole: false, maxTokensField: 'max_tokens',
      supportsReasoningEffort: efforts.length > 0,
      supportsStrictMode: false,
      supportsMidConvoSystemMessages: false, supportsMidConvoToolAdditions: false,
      requiresReasoningContentOnAssistantMessages: format === 'deepseek',
      thinkingFormat: format,
    }
  }
  if (api === 'openai-responses') return {
    sessionAffinityFormat: 'openai-nosession', supportsStrictMode: false,
    supportsMidConvoSystemMessages: false, supportsAdditionalTools: false,
  }
  if (api === 'anthropic-messages') return {
    // OpenKodo serves current Claude models, whose thinking is adaptive: an
    // effort level selects it, and only a model without declared efforts falls
    // back to the numeric budget.
    forceAdaptiveThinking: efforts.length > 0,
    // Claude 5 rejects a sampling temperature; other vendors on this protocol keep it.
    supportsTemperature: !/claude/.test(family),
    supportsStrictTools: false,
    supportsMidConvoSystemMessages: false, supportsMidConvoToolChanges: false,
    .../qwen|alibaba/.test(family) ? { allowEmptySignature: true } : {},
  }
  return undefined
}

/** Every selectable control must be declared by the gateway and serializable by the SDK. */
function reasoningControls(api: Api, efforts: readonly string[], capable: boolean, compat: Model<Api>['compat']):
  Pick<Model<Api>, 'reasoning' | 'thinkingLevelMap' | 'reasoningControl' | 'reasoningBudget'> {
  const map = unsupportedThinkingLevels()
  if (!capable) return { reasoning: false, thinkingLevelMap: map }
  for (const value of efforts) {
    // The wire value stays literal: pi-ai sends `thinkingLevelMap[level]` back.
    const level = value === 'none' ? 'off' : value
    if (THINKING_LEVELS.includes(level as ModelThinkingLevel)) map[level as ModelThinkingLevel] = String(value)
  }
  const format = (compat as { thinkingFormat?: string } | undefined)?.thinkingFormat
  const native = api === 'anthropic-messages' || NATIVE_THINKING_FLAGS.has(format ?? '')
  // Anthropic's budget-based thinking accepts a numeric limit and OpenKodo
  // publishes no range, so the model's own output cap bounds it.
  const tokenBudget = efforts.length === 0 && supportsThinkingBudget(api, compat)
  if (efforts.length === 0 && native) map.high = 'high'
  if (efforts.length === 0 && native && map.off === null) delete map.off
  return {
    reasoning: true, thinkingLevelMap: map,
    reasoningControl: efforts.length > 0 ? 'effort' : native ? 'toggle' : 'effort',
    ...tokenBudget ? { reasoningBudget: { min: 1024, max: Number.MAX_SAFE_INTEGER } } : {},
  }
}

/** Valid empty arrays retire models; malformed nonempty documents retain the last snapshot. */
function listingRows(body: unknown, onInvalidRows?: (warning: string) => void): Record<string, unknown>[] {
  const data = record(body).data
  if (!Array.isArray(data)) throw new Error('the model listing has no "data" array')
  const rows: Record<string, unknown>[] = [], invalid: number[] = []
  for (const [index, entry] of data.entries()) {
    const row = record(entry)
    if (typeof row.id === 'string' && row.id.trim().length > 0) rows.push(row)
    else invalid.push(index + 1)
  }
  if (data.length > 0 && rows.length === 0) throw new Error('the nonempty model listing has no valid model ids')
  if (invalid.length > 0) onInvalidRows?.(`Model listing ignored ${invalid.length} of ${data.length} rows with invalid model ids (rows ${invalid.slice(0, 8).join(', ')}${invalid.length > 8 ? ', …' : ''}); the listing may be incomplete`)
  return rows
}

/**
 * The model ids one authenticated `GET {baseURL}/models` body advertises.
 * @param body - the parsed listing body.
 * @param onInvalidRows - optional observer for a bounded warning about ignored rows.
 * @returns the distinct advertised ids in listing order.
 */
export function readLiveModelIds(body: unknown, onInvalidRows?: (warning: string) => void): readonly string[] {
  return [...new Set(listingRows(body, onInvalidRows).map(row => row.id as string))]
}

/** One `GET {origin}/api/public/models` row, keyed by its `code` (falling back to `id`). */
function readPublicRows(body: unknown): Map<string, Record<string, unknown>> {
  const models = record(body).models
  if (!Array.isArray(models)) throw new Error('the public model catalog has no "models" array')
  const rows = new Map<string, Record<string, unknown>>()
  for (const entry of models) {
    const row = record(entry)
    if (!row) continue
    const id = typeof row.code === 'string' && row.code ? row.code : typeof row.id === 'string' && row.id ? row.id : undefined
    if (id === undefined || rows.has(id)) continue
    rows.set(id, row)
  }
  return rows
}

/** A public row is servable while it is an active chat model that has shipped. */
function isServablePublicRow(row: Record<string, unknown>): boolean {
  return row.kind === 'chat' && row.is_active !== false && row.coming_soon !== true
}

/**
 * The wire protocol one model speaks.
 *
 * OpenKodo now recommends `openai-completions` as the preferred wire protocol
 * for all OpenAI-compatible models (per api.openkodo.ai guidance). The public
 * catalog still advertises `responses` in capabilities, but the adapter must
 * prefer completions to match the direct provider experience and avoid the
 * Responses-before-Completions fallback that caused extra 502/400 rejections
 * on models like `subq-savant-1.4`. Anthropic vendor stays Anthropic Messages,
 * and a profile override always wins.
 * @param id - model id.
 * @param publicRow - the model's public catalog row, when it has one.
 * @param overrides - per-model protocol overrides from the profile.
 * @returns the protocol the adapter dispatches for this model.
 */
function protocolOf(id: string, publicRow: Record<string, unknown> | undefined,
  overrides: Readonly<Record<string, KodoProtocol>> | undefined): KodoProtocol {
  const override = overrides?.[id]
  if (override !== undefined && isKodoProtocol(override)) return override
  if (publicRow?.provider === 'anthropic') return 'anthropic-messages'
  // Prefer completions per OpenKodo guidance; only use responses when forced by override.
  return 'openai-completions'
}

function capabilityList(row: Record<string, unknown> | undefined): string[] {
  const capabilities = row?.capabilities
  return Array.isArray(capabilities) ? capabilities.filter((item): item is string => typeof item === 'string' && item.length <= 64) : []
}

/**
 * Merge the authenticated listing with the public catalog into one directory.
 *
 * The authenticated listing decides *which* models exist; the public catalog
 * supplies price, vendor family, capabilities and the release date, and decides
 * which wire protocol the model speaks. A model without a usable context window
 * or output cap is retained as a diagnostic instead of being served.
 * @param accountBody - the parsed `GET {baseURL}/models` body, when it was read.
 * @param publicBody - the parsed `GET {origin}/api/public/models` body, when it was read.
 * @param baseURL - the configured OpenAI-compatible base URL.
 * @param modelProtocols - per-model protocol overrides from the profile.
 * @param accountAvailable - false when the authenticated listing must not decide membership.
 * @returns the models, their published details and the diagnostics of unusable rows.
 */
export function readKodoDirectory(
  accountBody: unknown, publicBody: unknown, baseURL: string,
  modelProtocols?: Readonly<Record<string, KodoProtocol>>, accountAvailable = true,
): ModelDirectory {
  const models = new Map<string, Model<Api>>(), details = new Map<string, ModelDetails>(), errors = new Map<string, string>()
  let warning: string | undefined
  const publicRows = publicBody === undefined ? new Map<string, Record<string, unknown>>() : readPublicRows(publicBody)
  const descriptors = new Map<string, Record<string, unknown>>()
  if (accountAvailable && accountBody !== undefined) {
    for (const row of listingRows(accountBody, value => { warning = value })) {
      if (!descriptors.has(row.id as string)) descriptors.set(row.id as string, row)
    }
  }
  const ids = accountAvailable && accountBody !== undefined
    ? [...descriptors.keys()]
    : [...publicRows.keys()].filter(id => isServablePublicRow(publicRows.get(id)!))
  for (const id of ids) {
    const descriptor = descriptors.get(id)
    const publicRow = publicRows.get(id)
    if (publicRow !== undefined && !isServablePublicRow(publicRow)) continue
    try {
      const capabilities = capabilityList(publicRow)
      // A tier list that names no known tier is treated as "the catalog did not
      // say", not as "no tier includes it": most rows publish an empty array even
      // though the pricing page lists them on every plan.
      const planCodes = Array.isArray(publicRow?.plan_codes)
        ? (publicRow!.plan_codes as unknown[]).filter(isKodoPlanCode)
        : []
      const family = [publicRow?.family, publicRow?.upstream_model].filter((value): value is string => typeof value === 'string').join(' ').toLowerCase()
      const protocol = protocolOf(id, publicRow, modelProtocols)
      const api: Api = protocol
      const contextWindow = positiveInteger(descriptor?.context_length ?? publicRow?.context_window, 'context window')
      const maxTokens = positiveInteger(descriptor?.max_output_tokens ?? descriptor?.max_completion_tokens ?? publicRow?.max_output, 'output limit')
      const declared = normalizeInputModalities(record(descriptor?.architecture).input_modalities)
      const modalities: readonly InputModality[] = declared ?? (capabilities.includes('vision') ? ['text', 'image'] : ['text'])
      if (!modalities.includes('text')) throw new Error('missing text input modality')
      const descriptorEfforts = Array.isArray(descriptor?.reasoning_efforts) ? descriptor!.reasoning_efforts
        : Array.isArray(record(descriptor?.reasoning).efforts) ? record(descriptor?.reasoning).efforts : undefined
      const efforts = descriptorEfforts === undefined ? [] : (descriptorEfforts as unknown[]).filter(textToken)
      const capable = descriptorEfforts === undefined ? capabilities.includes('reasoning') : efforts.length > 0
      const compat = compatibility(api, family, efforts)
      const controls = reasoningControls(api, efforts, capable, compat)
      const chatCompat = api === 'openai-responses' ? compatibility('openai-completions', family, efforts) : undefined
      if (controls.reasoningBudget && controls.reasoningBudget.max < controls.reasoningBudget.min) throw new Error('invalid reasoning budget range')
      const price = publicRow === undefined ? undefined : readModelCost(publicRow)
      const created = typeof publicRow?.created_at === 'string' ? publicRow.created_at.slice(0, 10) : undefined
      models.set(id, {
        id, name: typeof descriptor?.name === 'string' && descriptor.name.length > 0 ? descriptor.name
          : typeof publicRow?.name === 'string' && publicRow.name.length > 0 ? publicRow.name : id,
        provider: SDK_PROVIDER_ID, api,
        baseUrl: modelBaseURL(api, baseURL), compat,
        ...controls,
        ...chatCompat ? { chatFallback: { compat: chatCompat, ...reasoningControls('openai-completions', efforts, capable, chatCompat) } } : {},
        input: modalities.filter((modality): modality is 'text' | 'image' => modality === 'text' || modality === 'image'),
        contextWindow, maxTokens,
        cost: price === undefined ? { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } : {
          input: price.input, output: price.output, cacheRead: price.cacheRead, cacheWrite: price.cacheWrite,
          ...price.tiers === undefined ? {} : { tiers: price.tiers.map(tier => ({ ...tier })) },
        },
      })
      details.set(id, {
        ...validReleaseDate(created) ? { releaseDate: created } : {},
        ...modalities === undefined ? {} : { inputModalities: modalities },
        ...efforts.length > 0 ? { reasoningEfforts: efforts } : {},
        ...price === undefined ? {} : { price },
        ...typeof publicRow?.family === 'string' && publicRow.family.length > 0 && publicRow.family.length <= 64 ? { family: publicRow.family } : {},
        ...publicRow?.wallet_only === true ? { walletOnly: true } : {},
        ...planCodes.length > 0 ? { planCodes } : {},
        ...capabilities.length > 0 ? { capabilities } : {},
        protocol,
      })
    } catch (error) { errors.set(id, error instanceof Error ? error.message : String(error)) }
  }
  return { models, details, errors, ...warning === undefined ? {} : { warning } }
}

export const MODEL_LISTING_MAX_BYTES = 16 * 1024 * 1024
const CACHE_MAX_BYTES = MODEL_LISTING_MAX_BYTES + 4096
const FETCH_TIMEOUT_MS = 30_000
const STALE_WHILE_REVALIDATE_MS = 5 * 60_000
const USAGE_PROBE_MAX_BYTES = 1024 * 1024

export interface CachedDirectory { readonly body: unknown; readonly etag?: string; readonly savedAtMs: number }

/** The two documents one catalog reads. */
export type CatalogSource = 'account' | 'public'

/**
 * The on-disk cache file of one catalog source. The authenticated listing is
 * scoped to one account reference, so switching accounts never reuses another
 * account's saved document.
 * @param source - which document the path belongs to.
 * @param accountRef - the active account reference, for the account source.
 * @returns an absolute path under `${DSH_HOME}/cache/dsh-openkodo/`.
 */
export function catalogCachePath(source: CatalogSource, accountRef = ''): string {
  const home = process.env.DSH_HOME?.trim() || join(homedir(), '.dsh')
  const suffix = source === 'account' ? `.${createHash('sha256').update(accountRef || 'default').digest('hex').slice(0, 16)}` : ''
  return resolve(home, 'cache', 'dsh-openkodo', `${source}${suffix}.models.json`)
}

export function catalogETag(value: unknown): string | undefined {
  return typeof value === 'string' && value.length <= 1024 && /^(W\/)?"[\x21\x23-\x7e\x80-\xff]*"$/.test(value) ? value : undefined
}

export async function readCatalogCache(path: string, sourceURL: string): Promise<CachedDirectory | undefined> {
  try {
    const info = await stat(path)
    if (!info.isFile() || info.size > CACHE_MAX_BYTES) return undefined
    const chunks: Buffer[] = []; let size = 0
    for await (const chunk of createReadStream(path)) {
      size += (chunk as Buffer).length
      if (size > CACHE_MAX_BYTES) return undefined
      chunks.push(chunk as Buffer)
    }
    const value = record(JSON.parse(Buffer.concat(chunks, size).toString('utf8')))
    if (value.version !== 1 || value.sourceURL !== sourceURL
      || typeof value.savedAtMs !== 'number' || !Number.isSafeInteger(value.savedAtMs) || value.savedAtMs < 0 || value.savedAtMs > Date.now()
      || value.etag !== undefined && catalogETag(value.etag) === undefined) return undefined
    return { body: value.body, savedAtMs: value.savedAtMs, etag: catalogETag(value.etag) }
  } catch { return undefined }
}

export async function writeCatalogCache(path: string, sourceURL: string, value: CachedDirectory): Promise<boolean> {
  const temporary = `${path}.tmp-${process.pid}-${randomUUID()}`
  try {
    const content = JSON.stringify({ version: 1, sourceURL, ...value })
    if (Buffer.byteLength(content) > CACHE_MAX_BYTES) return false
    await mkdir(dirname(path), { recursive: true })
    await writeFile(temporary, content, { flag: 'wx', mode: 0o600 })
    await rename(temporary, path)
    return true
  } catch { return false }
  finally { await rm(temporary, { force: true }).catch(() => {}) }
}

export { PROVIDER_ID, DISPLAY_NAME, SDK_PROVIDER_ID, DEFAULT_BASE_URL } from './contracts.ts'

export interface CatalogSnapshot {
  readonly details: ModelDirectory['details']
  readonly models: ReadonlyMap<string, Model<Api>>
  readonly unavailable: ReadonlyMap<string, string>
  readonly provider: Provider
  readonly live: boolean
  readonly failure?: unknown
  readonly warning?: string
  readonly updatedAtMs?: number
  readonly fetchedAtMs: number
  readonly sources: { readonly account: KodoCatalogSourceStatus; readonly public: KodoCatalogSourceStatus }
}

function waitForSnapshot(pending: Promise<CatalogSnapshot>, signal?: AbortSignal): Promise<CatalogSnapshot> {
  if (!signal) return pending
  return new Promise((resolve, reject) => {
    const abort = (): void => { signal.removeEventListener('abort', abort); reject(new LlmError('openkodo catalog request aborted by caller', 'ABORTED', { cause: signal.reason })) }
    pending.then(value => { signal.removeEventListener('abort', abort); resolve(value) }, error => { signal.removeEventListener('abort', abort); reject(error) })
    if (signal.aborted) abort()
    else signal.addEventListener('abort', abort, { once: true })
  })
}

/**
 * Hand pi-ai exactly the protocols the served models use, plus Chat Completions.
 *
 * Chat Completions is always registered because it is the fallback a refused
 * Responses request retries on; registering it unconditionally costs nothing and
 * keeps that recovery available even when every served model prefers Responses.
 * @param baseURL - the OpenAI-compatible base URL.
 * @param models - the served models.
 * @returns the provider the adapter dispatches through.
 */
function buildProvider(baseURL: string, models: readonly Model<Api>[]): Provider {
  const apis = new Set(models.map(model => model.api))
  const api: Partial<Record<Api, ProviderStreams>> = { 'openai-completions': openAICompletionsApi }
  if (apis.has('anthropic-messages')) api['anthropic-messages'] = anthropicMessagesApi
  if (apis.has('openai-responses')) api['openai-responses'] = openAIResponsesApi
  return createProvider({
    id: SDK_PROVIDER_ID, name: DISPLAY_NAME, baseUrl: baseURL,
    auth: { apiKey: { name: 'OpenKodo API key', resolve: () => Promise.resolve({ auth: {}, source: 'OpenKodo API key' }) } },
    models: [...models], api,
  })
}

/** One source's last verified document and the credential that validated it. */
interface SourceState { cached?: CachedDirectory; validatorKey?: string }

export interface OpenKodoCatalogOptions {
  /** Successful refresh lifetime in milliseconds. */
  refreshMs: number
  /** Per-model protocol overrides from the profile. */
  modelProtocols?: Readonly<Record<string, KodoProtocol>>
  /** Resolve the active account's key for the authenticated listing. */
  resolveApiKey?: () => Promise<string | undefined>
  /** Active account reference; keys the account disk cache. */
  accountRef?: string
  /** Observe a refresh retaining its last successful directory. */
  onFallback?: (detail: { url: string; error: unknown; kept: number }) => void
  /** Observe rows with invalid or unsupported declarations. */
  onOmitted?: (ids: readonly string[]) => void
  /** Re-read picker models after a background refresh commits. */
  onRefresh?: () => void
  /** Observe a bounded warning about an incomplete listing. */
  onWarning?: (warning: string) => void
  /** Injected fetch, used by the proxy transport and by tests. */
  fetcher?: typeof globalThis.fetch
}

/** One source's document is usable only while it still parses as that source. */
function unusableReason(source: CatalogSource, body: unknown): string | undefined {
  try {
    if (source === 'account') readLiveModelIds(body)
    else readPublicRows(body)
    return undefined
  } catch (error) { return error instanceof Error ? error.message : 'invalid data' }
}

/** One gateway owns its membership, disk caches, validators, refresh and failure backoff. */
export class OpenKodoCatalog {
  private served: CatalogSnapshot | undefined
  private pending: Promise<CatalogSnapshot> | undefined
  private initialized: Promise<void> | undefined
  private startupCache: CatalogSnapshot | undefined
  private refreshAtMs = 0
  private failures = 0
  private readonly baseURL: string
  private readonly urls: Record<CatalogSource, string>
  private readonly paths: Record<CatalogSource, string>
  private readonly sources: Record<CatalogSource, SourceState> = { account: {}, public: {} }

  constructor(baseURL: string, private readonly options: OpenKodoCatalogOptions) {
    this.baseURL = assertBaseURL(baseURL)
    this.urls = { account: `${this.baseURL}/models`, public: `${this.baseURL.replace(/\/v1$/, '')}/api/public/models` }
    this.paths = { account: catalogCachePath('account', options.accountRef), public: catalogCachePath('public') }
  }

  /**
   * The last snapshot already discovered, without touching the network.
   *
   * A request path that needs one model's tariff must not start a catalog
   * refresh to get it, so this answers from the snapshot in hand and from the
   * startup cache the restore path loaded.
   * @returns the snapshot, or undefined before the first discovery settles.
   */
  current(): CatalogSnapshot | undefined {
    return this.served ?? this.startupCache
  }

  async snapshot(force = false, signal?: AbortSignal): Promise<CatalogSnapshot> {
    if (signal?.aborted) throw new LlmError('openkodo catalog request aborted by caller', 'ABORTED', { cause: signal.reason })
    await waitForSnapshot((this.initialized ??= this.restore()).then(() => this.served ?? this.empty()), signal)
    if (!force && this.served && Date.now() < this.refreshAtMs) return this.served
    const background = !force && this.startupCache !== undefined && this.served === this.startupCache
    const pending = this.pending ??= this.refresh(!force && this.served !== undefined).finally(() => { this.pending = undefined; this.startupCache = undefined })
    void pending.catch(() => {})
    return background ? this.served! : waitForSnapshot(pending, signal)
  }

  private empty(): CatalogSnapshot {
    return { details: new Map(), models: new Map(), unavailable: new Map(),
      provider: buildProvider(this.baseURL, []), live: false, fetchedAtMs: Date.now(),
      sources: { account: {}, public: {} } }
  }

  private build(directory: ModelDirectory, live: boolean, updatedAtMs: number | undefined,
    sources: CatalogSnapshot['sources'], failure?: unknown): CatalogSnapshot {
    return { details: directory.details, models: directory.models, unavailable: directory.errors,
      provider: buildProvider(this.baseURL, [...directory.models.values()]), live,
      fetchedAtMs: Date.now(), sources,
      ...updatedAtMs === undefined ? {} : { updatedAtMs },
      ...failure === undefined ? {} : { failure },
      ...directory.warning === undefined ? {} : { warning: directory.warning } }
  }

  private async restore(): Promise<void> {
    const [account, publicSource] = await Promise.all([
      readCatalogCache(this.paths.account, this.urls.account),
      readCatalogCache(this.paths.public, this.urls.public),
    ])
    // A saved document that no longer parses is dropped: it must not fail the
    // whole restore, and it must never be sent back as a validator.
    const usableAccount = account !== undefined && unusableReason('account', account.body) === undefined ? account : undefined
    const usablePublic = publicSource !== undefined && unusableReason('public', publicSource.body) === undefined ? publicSource : undefined
    if (usableAccount) this.sources.account.cached = usableAccount
    if (usablePublic) this.sources.public.cached = usablePublic
    if (!usableAccount && !usablePublic) return
    try {
      const directory = readKodoDirectory(usableAccount?.body, usablePublic?.body, this.baseURL, this.options.modelProtocols, usableAccount !== undefined)
      const updatedAtMs = Math.min(...[usableAccount?.savedAtMs, usablePublic?.savedAtMs].filter((value): value is number => value !== undefined))
      const sources = {
        account: { ...usableAccount === undefined ? {} : { updatedAt: usableAccount.savedAtMs } },
        public: { ...usablePublic === undefined ? {} : { updatedAt: usablePublic.savedAtMs } },
      }
      this.served = this.build(directory, false, updatedAtMs, sources)
      this.startupCache = this.served
    } catch { /* Corrupt or incompatible documents must not send validators. */ }
  }

  /** Refresh one source, retaining its last verified document on failure. */
  private async refreshSource(source: CatalogSource, apiKey?: string): Promise<{ ok: boolean; error?: LlmError }> {
    const url = this.urls[source]
    const state = this.sources[source]
    // A validator belongs to the credential that produced it: another key's
    // listing must be fetched in full rather than answered from this ETag.
    const revalidate = state.cached?.etag !== undefined && (source !== 'account' || state.validatorKey === apiKey)
    try {
      const { response, body } = await fetchJsonResponse(url, {
        method: 'GET', cache: 'no-cache', headers: {
          ...attributionHeaders(), accept: 'application/json',
          ...source === 'account' && apiKey ? { authorization: `Bearer ${apiKey}` } : {},
          ...revalidate ? { 'if-none-match': state.cached!.etag! } : {},
        },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        // Discovery must not be steered elsewhere: a redirect to loopback or a
        // metadata address is a failure, not a source.
        redirect: 'error',
      }, MODEL_LISTING_MAX_BYTES, 'gzip', this.options.fetcher)
      const notModified = response.status === 304 && state.cached !== undefined
      if (!notModified && !response.ok) throw new LlmError(`HTTP ${response.status}`, 'DISCOVERY_FAILED')
      const document = notModified ? state.cached!.body : body
      // A malformed document is a source failure, not a reason to discard the
      // other source: the last verified document stays in place.
      const unusable = unusableReason(source, document)
      if (unusable !== undefined) {
        throw new LlmError(`invalid model listing: ${unusable}`, 'DISCOVERY_FAILED')
      }
      // A 304 revalidates the retained document, so its freshness moves with the check.
      state.cached = {
        body: document, savedAtMs: Date.now(),
        etag: catalogETag(response.headers.get('etag')) ?? (notModified ? state.cached?.etag : undefined),
      }
      await writeCatalogCache(this.paths[source], url, state.cached)
      if (source === 'account') state.validatorKey = apiKey
      return { ok: true }
    } catch (error) {
      const detail = error instanceof LlmError ? error.message : error instanceof SyntaxError ? 'invalid JSON response'
        : error instanceof RangeError ? `response exceeds the ${MODEL_LISTING_MAX_BYTES} byte limit` : transportFailure(error)
      return { ok: false, error: new LlmError(`could not refresh ${diagnosticURL(url)}: ${detail}`, 'DISCOVERY_FAILED', { cause: error }) }
    }
  }

  /** Resolve the active account's key under the same deadline as the listing read. */
  private async accountKey(): Promise<string | undefined> {
    const resolve = this.options.resolveApiKey
    if (resolve === undefined) return undefined
    return await waitWithSignal(() => resolve(), AbortSignal.timeout(FETCH_TIMEOUT_MS))
  }

  private async refresh(notify: boolean): Promise<CatalogSnapshot> {
    let snapshot: CatalogSnapshot
    try {
      let apiKey: string | undefined
      let accountFailure: LlmError | undefined
      if (this.options.resolveApiKey === undefined) {
        accountFailure = new LlmError(`could not refresh ${diagnosticURL(this.urls.account)}: no credential is available for the authenticated model listing`, 'DISCOVERY_FAILED')
      } else {
        try { apiKey = await this.accountKey() } catch (error) {
          accountFailure = new LlmError(`could not refresh ${diagnosticURL(this.urls.account)}: ${transportFailure(error)}`, 'DISCOVERY_FAILED', { cause: error })
        }
      }
      // The account listing is read first: it decides membership, and a
      // sequential pair keeps the recorded request order deterministic for
      // diagnostics and tests.
      const account = accountFailure === undefined ? await this.refreshSource('account', apiKey) : { ok: false, error: accountFailure }
      const publicSource = await this.refreshSource('public')
      const accountBody = this.sources.account.cached?.body
      const publicBody = this.sources.public.cached?.body
      let directory: ModelDirectory
      try {
        // The authenticated listing decides membership while it is known at all;
        // without it the public catalog's chat models stand in.
        directory = readKodoDirectory(accountBody, publicBody, this.baseURL, this.options.modelProtocols, accountBody !== undefined)
      } catch (error) {
        throw new LlmError(`invalid model listing: ${error instanceof Error ? error.message : 'invalid data'}`, 'DISCOVERY_FAILED', { cause: error })
      }
      const live = account.ok || publicSource.ok
      const failures = [
        ...account.ok ? [] : [{ url: this.urls.account, error: account.error! }],
        ...publicSource.ok ? [] : [{ url: this.urls.public, error: publicSource.error! }],
      ]
      const sources: CatalogSnapshot['sources'] = {
        account: {
          ...this.sources.account.cached === undefined ? {} : { updatedAt: this.sources.account.cached.savedAtMs },
          ...account.ok ? {} : { error: account.error!.message },
          ...directory.warning === undefined ? {} : { warning: directory.warning },
        },
        public: {
          ...this.sources.public.cached === undefined ? {} : { updatedAt: this.sources.public.cached.savedAtMs },
          ...publicSource.ok ? {} : { error: publicSource.error!.message },
        },
      }
      const updatedAtMs = [accountBody === undefined ? undefined : this.sources.account.cached?.savedAtMs,
        publicBody === undefined ? undefined : this.sources.public.cached?.savedAtMs]
        .filter((value): value is number => value !== undefined)
      snapshot = this.build(directory, live, updatedAtMs.length > 0 ? Math.min(...updatedAtMs) : undefined, sources,
        failures.length > 0 ? failures[0]!.error : undefined)
      this.failures = live ? 0 : Math.min(this.failures + 1, 5)
      for (const failure of failures) {
        try { this.options.onFallback?.({ url: diagnosticURL(failure.url), error: failure.error, kept: snapshot.models.size }) } catch { /* Diagnostics cannot reject discovery. */ }
      }
    } catch (error) {
      const failure = error instanceof LlmError ? error : new LlmError(`could not refresh ${diagnosticURL(this.urls.account)}: ${transportFailure(error)}`, 'DISCOVERY_FAILED', { cause: error })
      snapshot = { ...(this.served ?? this.empty()), live: false, failure, fetchedAtMs: Date.now() }
      this.failures = Math.min(this.failures + 1, 5)
      try { this.options.onFallback?.({ url: diagnosticURL(this.urls.account), error: failure, kept: snapshot.models.size }) } catch { /* Diagnostics cannot reject discovery. */ }
    }
    this.served = snapshot
    this.refreshAtMs = snapshot.fetchedAtMs + (this.failures === 0 ? this.options.refreshMs : Math.min(this.options.refreshMs, 5000 * 2 ** (this.failures - 1), 60_000))
    try {
      if (snapshot.warning && snapshot.live) this.options.onWarning?.(snapshot.warning)
      if (snapshot.unavailable.size) this.options.onOmitted?.([...snapshot.unavailable.keys()])
      if (notify) this.options.onRefresh?.()
    } catch { /* Diagnostics cannot reject discovery. */ }
    return snapshot
  }

  async forModel(id: string, signal?: AbortSignal): Promise<CatalogSnapshot> {
    if (signal?.aborted) throw new LlmError('openkodo catalog request aborted by caller', 'ABORTED', { cause: signal.reason })
    const cached = this.served
    if (cached?.models.has(id) && cached.updatedAtMs !== undefined && Date.now() < cached.updatedAtMs + this.options.refreshMs + STALE_WHILE_REVALIDATE_MS) {
      void this.snapshot().catch(() => {})
      return cached
    }
    let snapshot = await this.snapshot(false, signal)
    if ((!snapshot.models.has(id) && (snapshot === cached || this.pending !== undefined))
      || this.pending !== undefined && snapshot.updatedAtMs !== undefined && Date.now() >= snapshot.updatedAtMs + this.options.refreshMs + STALE_WHILE_REVALIDATE_MS) {
      snapshot = await this.snapshot(true, signal)
    }
    if (snapshot.unavailable.has(id)) {
      // The harness's own failure vocabulary is closed; `MODEL_METADATA_UNAVAILABLE`
      // is this plugin's message, so it rides the closest built-in code that is
      // still accurate: the model is advertised but unusable as configured.
      throw new LlmError(
        `openkodo model "${id}" is advertised but cannot be configured: ${snapshot.unavailable.get(id)}; refresh the model list to retry`,
        'INVALID_CATALOG',
      )
    }
    if (!snapshot.models.has(id) && !snapshot.live) throw listingError(snapshot)
    return snapshot
  }
}

function listingError(snapshot: CatalogSnapshot): LlmError {
  return new LlmError(`llm-openkodo: ${snapshot.failure instanceof Error ? snapshot.failure.message : 'the live model listing is unreachable'}; refresh the model list to retry`, 'DISCOVERY_FAILED', { cause: snapshot.failure })
}

/**
 * One directory entry in the shape the settings listing and the quota math read.
 * @param snapshot - the catalog snapshot the entry was parsed from.
 * @param model - the parsed directory entry.
 * @returns the model id, name, capacities and declared quota details.
 */
export function catalogKodoModel(snapshot: CatalogSnapshot, model: Model<Api>): KodoModel {
  return { id: model.id, name: model.name, contextWindow: model.contextWindow, maxTokens: model.maxTokens,
    ...snapshot.details.get(model.id) }
}

/**
 * One catalog's models for the settings listing, plus what the gateway recently
 * refused to serve.
 * @param snapshot - the discovered snapshot.
 * @param refusals - per-model refusals recorded by the request path, keyed by model id.
 * @returns the listing rows; a refused model keeps its switch but carries the reason.
 */
function describeCatalog(
  snapshot: CatalogSnapshot,
  refusals: ReadonlyMap<string, KodoUnavailableModel> = new Map(),
  limits?: OpenKodoModelLimits,
): KodoModel[] {
  return sortModels([
    ...[...snapshot.models.values()].map(model => {
      const budget = reasoningBudgetRange(model)
      const choices = limits && reasoningChoices(withModelLimit(model, limits))
      const refusal = refusals.get(model.id)
      return {
        ...catalogKodoModel(snapshot, model),
        ...budget === undefined ? {} : { reasoningBudget: budget },
        ...choices?.length ? { reasoningChoices: choices } : {},
        // A model the gateway advertises but answers 503 for stays listed: the
        // reader can see why it fails instead of guessing from a raw error.
        ...refusal === undefined ? {} : { unavailable: refusal },
      }
    }),
    ...[...snapshot.unavailable.keys()].map(id => ({ id, name: id, configurationMissing: true })),
  ])
}

/**
 * Discover one catalog's models, forced through the shared refresh.
 * @param catalog - the catalog to interrogate.
 * @param signal - optional caller cancellation. Only this waiter is cancelled;
 *   the shared refresh keeps running for other readers and the next discovery.
 * @returns the discovered models.
 */
export async function discoverCatalogModels(catalog: OpenKodoCatalog, signal?: AbortSignal): Promise<readonly LlmDiscoveredModel[]> {
  const snapshot = await catalog.snapshot(true, signal)
  if (!snapshot.live) throw listingError(snapshot)
  return describeCatalog(snapshot).map(({ id, name, contextWindow, maxTokens, inputModalities }) => ({
    id,
    name: snapshot.unavailable.has(id) ? `${id} (configuration unavailable: ${snapshot.unavailable.get(id)})` : name,
    contextWindow, maxTokens,
    ...inputModalities === undefined ? {} : { inputModalities: inputModalities.filter((modality): modality is 'text' | 'image' => modality === 'text' || modality === 'image') },
  }))
}

/**
 * The settings listing of one catalog: every served model plus the status of
 * each source, so a degraded source is visible instead of silently empty.
 * @param catalog - the catalog to interrogate.
 * @returns the wire shape the browser validates.
 */
export async function discoverSettingsModels(
  catalog: OpenKodoCatalog,
  refusals?: ReadonlyMap<string, KodoUnavailableModel>,
  limits: OpenKodoModelLimits = {},
): Promise<KodoModelCatalog> {
  const snapshot = await catalog.snapshot(true)
  const errors = [snapshot.sources.account.error, snapshot.sources.public.error].filter((error): error is string => error !== undefined)
  return { models: describeCatalog(snapshot, refusals, limits), stale: errors.length > 0, sources: snapshot.sources,
    ...errors.length > 0 ? { error: errors.join('; ') } : {} }
}

export interface KodoCatalogManagerOptions {
  transport: ProxyTransport
  /** Resolve the active account's key for the authenticated listing. */
  resolveApiKey?: (config: OpenKodoConfig) => Promise<string | undefined>
  onFallback?: (detail: { url: string; error: unknown; kept: number }) => void
  onOmitted?: (ids: readonly string[]) => void
  onRefresh?: () => void
  onWarning?: (warning: string) => void
}

export class KodoCatalogManager {
  private current: { key: string; catalog: OpenKodoCatalog } | undefined
  constructor(private readonly options: KodoCatalogManagerOptions) {}

  forConfig(config: OpenKodoConfig): OpenKodoCatalog {
    const baseURL = assertBaseURL(config.baseURL)
    const accountRef = config.apiKeyEnv || ''
    const key = JSON.stringify([baseURL, config.refreshMinutes, assertProxyURL(config.proxyURL), config.modelProtocols ?? {}, accountRef])
    if (this.current?.key !== key) {
      const catalog = new OpenKodoCatalog(baseURL, {
        refreshMs: config.refreshMinutes * 60_000,
        modelProtocols: config.modelProtocols,
        accountRef,
        ...this.options.resolveApiKey === undefined ? {} : { resolveApiKey: () => this.options.resolveApiKey!(config) },
        onFallback: this.options.onFallback, onOmitted: this.options.onOmitted,
        onRefresh: () => { if (this.current?.catalog === catalog) this.options.onRefresh?.() },
        onWarning: this.options.onWarning,
        fetcher: this.options.transport.forProxy(config.proxyURL),
      })
      this.current = { key, catalog }
    }
    return this.current.catalog
  }
}

const PROBE_TIMEOUT_MS = 10_000

/**
 * Safely test reachability of one endpoint using the same URL validation,
 * redirect policy and failure redaction as discovery.
 * @param rawBaseURL - the configured OpenAI-compatible base URL.
 * @param path - builds the endpoint URL from the validated base URL.
 * @param apiKey - the credential to authenticate with, when the endpoint needs one.
 * @param fetcher - optional injected fetch.
 * @param maxBytes - bound on the response body.
 * @param read - parses a successful body into a counted result.
 * @returns the sanitized probe outcome; never carries a credential.
 */
async function probeEndpoint(rawBaseURL: string, path: (base: string) => string, apiKey: string | undefined,
  fetcher: typeof globalThis.fetch | undefined, maxBytes: number,
  read: (body: unknown) => { modelCount?: number } | { error: string },
): Promise<ProbeEndpointResult> {
  const started = Date.now()
  let baseURL: string
  try {
    baseURL = assertBaseURL(rawBaseURL)
  } catch (error) {
    return { ok: false, latencyMs: 0, error: error instanceof Error ? error.message : String(error) }
  }
  const url = path(baseURL)
  const safeUrl = diagnosticURL(url)
  try {
    const { response, body } = await fetchJsonResponse(url, {
      method: 'GET',
      cache: 'no-cache',
      headers: { ...attributionHeaders(), accept: 'application/json', ...apiKey ? { authorization: `Bearer ${apiKey}` } : {} },
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
      redirect: 'error',
    }, maxBytes, 'gzip', fetcher)
    const latencyMs = Math.max(0, Date.now() - started)
    if (!response.ok) {
      return { ok: false, url: safeUrl, status: response.status, latencyMs, error: `HTTP ${response.status}` }
    }
    const parsed = read(body)
    if ('error' in parsed) return { ok: false, url: safeUrl, status: response.status, latencyMs, error: parsed.error }
    return { ok: true, url: safeUrl, status: response.status, latencyMs, ...parsed.modelCount === undefined ? {} : { modelCount: parsed.modelCount } }
  } catch (error) {
    const latencyMs = Math.max(0, Date.now() - started)
    const detail = error instanceof LlmError ? error.message
      : error instanceof SyntaxError ? 'invalid JSON response'
      : error instanceof RangeError ? `response exceeds the ${maxBytes} byte limit`
      : transportFailure(error)
    return { ok: false, url: safeUrl, latencyMs, error: detail }
  }
}

/** Probe the authenticated model listing of one base URL. */
export function probeKodoModelsEndpoint(rawBaseURL: string, apiKey?: string, fetcher?: typeof globalThis.fetch): Promise<ProbeEndpointResult> {
  return probeEndpoint(rawBaseURL, base => `${base}/models`, apiKey, fetcher, MODEL_LISTING_MAX_BYTES, body => {
    try { return { modelCount: readLiveModelIds(body).length } }
    catch (error) { return { error: `invalid model listing: ${error instanceof Error ? error.message : 'invalid data'}` } }
  })
}

/** Probe the plugin usage endpoint of one base URL. */
export function probeKodoUsageEndpoint(rawBaseURL: string, apiKey?: string, fetcher?: typeof globalThis.fetch): Promise<ProbeEndpointResult> {
  return probeEndpoint(rawBaseURL, base => `${base.replace(/\/v1$/, '')}/api/plugin/usage`, apiKey, fetcher, USAGE_PROBE_MAX_BYTES,
    (body): { modelCount?: number } | { error: string } => {
      try { readOpenKodoUsage(body); return {} }
      catch (error) { return { error: `invalid usage response: ${error instanceof Error ? error.message : 'invalid data'}` } }
    })
}

export class KodoModelsService extends TypertRemoteService {
  constructor(ctx: Context, private readonly options: {
    catalog: () => OpenKodoCatalog
    config?: () => OpenKodoConfig
    transport?: ProxyTransport
    resolveApiKey?: (config: OpenKodoConfig) => Promise<string | undefined>
    onRefresh?: () => void
    /** Per-model refusals the request path recorded, keyed by model id. */
    unavailable?: () => ReadonlyMap<string, KodoUnavailableModel>
  }) { super(ctx, 'openkodoModels') }

  async read(): Promise<KodoModelCatalog> {
    try { return await discoverSettingsModels(this.options.catalog(), this.options.unavailable?.(), this.options.config?.().modelLimits) }
    finally { this.options.onRefresh?.() }
  }

  async probe(input: ConnectionProbeInput = {}): Promise<ConnectionProbeResult> {
    const live = this.options.config?.()
    const rawProxy = input.proxyURL !== undefined ? input.proxyURL.trim() : (live?.proxyURL ?? '')
    let fetcher: typeof globalThis.fetch | undefined
    try {
      const proxy = assertProxyURL(rawProxy)
      fetcher = this.options.transport?.forProxy(proxy)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      return { models: { ok: false, latencyMs: 0, error: message }, usage: { ok: false, latencyMs: 0, error: message } }
    }
    const baseURL = input.baseURL?.trim() || live?.baseURL || DEFAULT_BASE_URL
    let apiKey: string | undefined
    try { apiKey = await this.options.resolveApiKey?.({ ...(live ?? {}), baseURL } as OpenKodoConfig) }
    catch { apiKey = undefined }
    const [models, usage] = await Promise.all([
      probeKodoModelsEndpoint(baseURL, apiKey, fetcher),
      probeKodoUsageEndpoint(baseURL, apiKey, fetcher),
    ])
    return { models, usage }
  }
}
