/** Browser-safe configuration, account metadata and RPC wire contracts. */
import type { RemoteResult, TypertRemoteContribution } from '@deepseek-ai/dsh-typert-protocol'

/** Public DSH route and the private SDK transport have separate identities. */
export const PROVIDER_ID = 'dsh-openkodo'

export const DISPLAY_NAME = 'DSH OpenKodo'

export const SDK_PROVIDER_ID = 'openkodo'

/**
 * OpenKodo's OpenAI-compatible base. The Anthropic-compatible sibling lives on
 * the same origin without the trailing `/v1`, and the plugin usage endpoint on
 * the origin itself.
 */
export const DEFAULT_BASE_URL = 'https://api.openkodo.ai/v1'

/** Settings namespace this plugin installs and the Web page edits. */
export const SETTINGS_NAMESPACE = 'llm-openkodo'

/**
 * Loader profile entry id this plugin ships in `cordis.patch.yml`.
 *
 * DSH settings addresses rows by Loader profile entry id: `SettingsDescriptor.ns`
 * is `entry.options.id` in `@deepseek-ai/dsh-settings`, so this must match the
 * `insert[].id` of the shipped profile patch. Renaming that patch id requires
 * renaming this constant.
 */
export const PROFILE_ENTRY_ID = 'openkodo'

/** Per-model settings and picker switches are keyed by the plain model id. */
export function modelSettingsKey(model: { id: string }): string {
  return model.id
}

/** Shared by Host validation and the browser form; never echo proxy credentials. */
export function assertProxyURL(raw: string | undefined): string {
  const value = raw?.trim() ?? ''
  if (!value) return ''
  let url: URL
  try { url = new URL(value) }
  catch { throw new Error('OpenKodo: proxy address must be a valid URL') }
  if (!['http:', 'https:', 'socks5:'].includes(url.protocol)) {
    throw new Error('OpenKodo: proxy address must use http://, https:// or socks5://')
  }
  if (!url.hostname || url.port === '0' || (url.pathname !== '' && url.pathname !== '/') || url.search || url.hash) {
    throw new Error('OpenKodo: proxy address must contain a host and optional port, without a path, query or fragment')
  }
  try { decodeURIComponent(url.username); decodeURIComponent(url.password) }
  catch { throw new Error('OpenKodo: proxy credentials contain invalid URL encoding') }
  return url.href
}

/** Usage visibility shared by the Host schema and the browser settings. */
export const USAGE_DISPLAY_MODES = ['auto', 'always', 'off'] as const

export type UsageDisplayMode = typeof USAGE_DISPLAY_MODES[number]

export const DEFAULT_USAGE_DISPLAY: UsageDisplayMode = 'auto'

export const USAGE_PILL_STYLES = ['badge', 'concentric', 'fill', 'bars', 'rings'] as const

export type UsagePillStyle = typeof USAGE_PILL_STYLES[number]

export const DEFAULT_USAGE_PILL_STYLE: UsagePillStyle = 'badge'

export const DEFAULT_USAGE_PILL_BORDER = true

/** Default visibility of per-model request estimates in the conversation model selector. */
export const DEFAULT_SHOW_MODEL_BADGE = true

/** OpenKodo subscription tiers this plugin knows the published caps of. */
export const KODO_PLANS = ['lite', 'go', 'pro', 'max'] as const

export type KodoPlan = typeof KODO_PLANS[number]

export const DEFAULT_KODO_PLAN: KodoPlan = 'go'

/**
 * A tier code as OpenKodo reports it.
 *
 * The known tiers are listed so an editor still completes them, and any other
 * well-formed code is accepted. A plan the gateway adds later must never make
 * this plugin reject a stored account or refuse to load the profile — which is
 * exactly what a closed list did when `lite` appeared: `assertAccounts` threw
 * and every account became unusable.
 */
export type KodoPlanCode = KodoPlan | (string & {})

/** A tier code: lower-case, short, and free of anything that could reach a URL. */
export const KODO_PLAN_CODE_PATTERN = /^[a-z0-9][a-z0-9_-]{0,31}$/

/** Whether a value is shaped like a tier code, known or not. */
export function isKodoPlanCode(value: unknown): value is KodoPlanCode {
  return typeof value === 'string' && KODO_PLAN_CODE_PATTERN.test(value)
}

/** Published list prices and credit caps of one tier, in US dollars. */
export interface KodoPlanInfo {
  /** Monthly subscription price. */
  readonly priceUsd: number
  /** Shared credit pool granted each billing period. */
  readonly monthlyUsd: number
  /** Rolling 5-hour spend cap. */
  readonly fiveHourUsd: number
  /** Rolling 7-day spend cap. */
  readonly weeklyUsd: number
}

/**
 * The pricing page's published caps, read from `GET /api/public/plans`.
 *
 * The usage endpoint reports the caps that actually apply, so these values only
 * back estimates made without live usage and the plan labels shown in the UI.
 * `scripts/check-plans.mjs` diffs this table against that endpoint, because a
 * silent drift here is invisible until a reader's estimate is wrong.
 */
export const KODO_PLAN_INFO: Readonly<Record<KodoPlan, KodoPlanInfo>> = {
  lite: { priceUsd: 4.99, monthlyUsd: 60, fiveHourUsd: 9, weeklyUsd: 18 },
  go: { priceUsd: 9.9, monthlyUsd: 120, fiveHourUsd: 18, weeklyUsd: 36 },
  pro: { priceUsd: 19.9, monthlyUsd: 250, fiveHourUsd: 37.5, weeklyUsd: 75 },
  // Legacy tier: the gateway no longer sells it, kept so a saved selection still resolves.
  max: { priceUsd: 99, monthlyUsd: 1250, fiveHourUsd: 400, weeklyUsd: 625 },
}

/** Whether a value names a tier whose published caps this plugin knows. */
export function isKodoPlan(value: unknown): value is KodoPlan {
  return typeof value === 'string' && (KODO_PLANS as readonly string[]).includes(value)
}

/** A plan currently offered by the gateway, with its display name and monthly price. */
export interface KodoPlanOffer {
  code: KodoPlanCode
  name: string
  priceUsd: number
}

/** Plans shown when the gateway cannot be read: the current public tiers, never the legacy Max. */
export const FALLBACK_KODO_PLAN_OFFERS: readonly KodoPlanOffer[] = (['lite', 'go', 'pro'] as const).map(code => ({
  code,
  name: `${code[0]!.toUpperCase()}${code.slice(1)}`,
  priceUsd: KODO_PLAN_INFO[code].priceUsd,
}))

/** Client-safe account metadata. Secrets stay in the host credential service. */
export type KodoAccount = {
  id: string
  name: string
  apiKeyEnv: string
  /**
   * Optional display-only subscription tier used for per-model request estimates.
   * Stored as a code rather than a known tier so a plan added upstream survives
   * a round trip; an unknown code falls back for estimates via {@link accountPlanOf}.
   */
  plan?: KodoPlanCode
}

/** Resolve one account's display-only tier, falling back to the profile default. */
export function accountPlanOf(account: Pick<KodoAccount, 'plan'> | undefined, fallback: KodoPlan = DEFAULT_KODO_PLAN): KodoPlan {
  return account?.plan && isKodoPlan(account.plan) ? account.plan : fallback
}

/** The selected account's plan code, including tiers newer than the built-in estimate table. */
export function accountPlanCodeOf(account: Pick<KodoAccount, 'plan'> | undefined, fallback: KodoPlanCode = DEFAULT_KODO_PLAN): KodoPlanCode {
  return account?.plan && isKodoPlanCode(account.plan) ? account.plan : fallback
}

export const MAX_ACCOUNTS = 20

/**
 * Upper bound for one configured thinking budget, in tokens. Shared with the
 * browser form so a stored value always fits a model's advertised ceiling while
 * staying far below any tokenizer/timer limit.
 */
export const MAX_THINKING_BUDGET_TOKENS = 1_000_000

/** Data-only schema shared with the settings client. Budget IDs span 1..1,000,000. */
export const REASONING_CHOICE_PATTERN = /^(?:off|minimal|low|medium|high|xhigh|max|budget:(?:[1-9]\d{0,5}|1000000))$/

export interface KodoReasoningChoice {
  id: string
  name: string
}

/** Format numeric presets identically in the Host picker and the live settings draft. */
export function budgetChoice(tokens: number): KodoReasoningChoice {
  return { id: `budget:${tokens}`, name: `${tokens.toLocaleString('en-US')} tokens` }
}

export const ACCOUNT_REF_PREFIX = 'DSH_OPENKODO_ACCOUNT_'

export const DEFAULT_ACCOUNT_REF = 'OPENKODO_API_KEY'

/** A credential reference is a bare environment variable name, never empty or decorated. */
export const ACCOUNT_REF_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/

export interface AccountSettings {
  apiKeyEnv?: string
  /** Omission/null preserves the legacy credential; an explicit empty list removes all accounts. */
  accounts?: readonly KodoAccount[] | null
  autoSwitch?: boolean
  kodoPlan?: KodoPlanCode
}

export function accountRefOf(settings: AccountSettings): string {
  return settings.apiKeyEnv || DEFAULT_ACCOUNT_REF
}

/** Promote one account while preserving every other account's relative order. */
export function moveAccountFirst(accounts: readonly KodoAccount[], ref: string): readonly KodoAccount[] {
  const index = accounts.findIndex(account => account.apiKeyEnv === ref)
  return index <= 0 ? accounts : [accounts[index]!, ...accounts.slice(0, index), ...accounts.slice(index + 1)]
}

/** Read a legacy selection as the first account until the host persists the order. */
export function accountsOf(settings: AccountSettings): readonly KodoAccount[] {
  const ref = accountRefOf(settings)
  if (settings.accounts?.length === 0) return []
  const accounts = settings.accounts ?? []
  return accounts.some(account => account.apiKeyEnv === ref) ? moveAccountFirst(accounts, ref) : [
    { id: `legacy:${ref}`, name: '', apiKeyEnv: ref }, ...accounts,
  ]
}

export function assertAccounts(accounts: readonly KodoAccount[] | null | undefined, selectedRef?: string): void {
  if (accounts == null) return
  if (!Array.isArray(accounts) || accounts.length > MAX_ACCOUNTS
    || accounts.length === MAX_ACCOUNTS && selectedRef && !accounts.some(account => account.apiKeyEnv === selectedRef)) {
    throw new Error(`OpenKodo supports at most ${MAX_ACCOUNTS} accounts, including the selected reference`)
  }
  const ids = new Set<string>()
  const refs = new Set<string>()
  for (const account of accounts) {
    if (!account || typeof account.id !== 'string' || !account.id || account.id.length > 128
      || account.id.startsWith('legacy:') && account.id !== `legacy:${account.apiKeyEnv}`
      || typeof account.name !== 'string' || (!account.name.trim() && account.id !== `legacy:${account.apiKeyEnv}`) || account.name.length > 80
      || typeof account.apiKeyEnv !== 'string' || !ACCOUNT_REF_PATTERN.test(account.apiKeyEnv)
      || (account.plan !== undefined && !isKodoPlanCode(account.plan))
      || ids.has(account.id) || refs.has(account.apiKeyEnv)) throw new Error('Invalid or duplicate OpenKodo account')
    ids.add(account.id)
    refs.add(account.apiKeyEnv)
  }
}

/** Safe UI notice for a successful request using a fallback account. */
export interface KodoAccountSwitch {
  fromRef: string
  toRef: string
  reason: 'quota' | 'rate-limit' | 'credential'
  at: number
}

/**
 * One model's configured capacities. Every field is optional so a deployment
 * can override only the value it needs. Null explicitly selects the catalog
 * value even when a lower profile/settings layer supplies an override.
 */
export interface OpenKodoModelLimit {
  /** Context window in tokens, overriding what the catalog advertised. */
  contextWindow?: number | null
  /** Output cap per request, overriding what the catalog advertised. */
  maxTokens?: number | null
  /** Additional selectable thinking budgets, in tokens; null keeps the standard presets. */
  thinkingBudgets?: number[] | null
  /** Applied only when the session has no selection. Null leaves the gateway in control. */
  defaultReasoningEffort?: string | null
}

/** Per-model overrides. A null entry resets all fields for that model. */
export type OpenKodoModelLimits = Record<string, OpenKodoModelLimit | null>

/** Wire protocols OpenKodo serves for chat models. */
export const KODO_PROTOCOLS = ['openai-completions', 'openai-responses', 'anthropic-messages'] as const

export type KodoProtocol = typeof KODO_PROTOCOLS[number]

export function isKodoProtocol(value: unknown): value is KodoProtocol {
  return typeof value === 'string' && (KODO_PROTOCOLS as readonly string[]).includes(value)
}

/** Browser-safe retry-policy vocabulary mirroring `@deepseek-ai/dsh-llm`. */
export const RETRY_MODES = ['normal', 'always'] as const

export type RetryMode = typeof RETRY_MODES[number]

export const DEFAULT_RETRY_MODE: RetryMode = 'normal'

export const DEFAULT_RETRY_MAX_RETRIES = 5

export const DEFAULT_RETRY_INITIAL_DELAY_MS = 500

/**
 * Match the 1–300s upstream retry delay range. DSH's normal retry mode skips
 * the retry entirely when a provider hint exceeds this cap, so a smaller value
 * turns Cloudflare's 60s 502 retry_after into a failed turn.
 */
export const DEFAULT_RETRY_MAX_DELAY_MS = 300_000

export const DEFAULT_RETRY_JITTER_RATIO = 0.1

export const DEFAULT_RETRYABLE_CODES = ['EMPTY_RESPONSE', 'RATE_LIMIT', 'SERVER', 'TIMEOUT', 'TRANSPORT'] as const

export interface KodoRetryBackoffConfig {
  initialDelayMs?: number
  maxDelayMs?: number
  jitterRatio?: number
}

export type KodoRetryPolicyConfig =
  | {
    mode: 'normal'
    maxRetries?: number
    retryableCodes?: string[]
    backoff?: KodoRetryBackoffConfig
  }
  | {
    mode: 'always'
    backoff?: KodoRetryBackoffConfig
  }

/** Fresh default route retry policy safe for configuration defaults and mutations. */
export function defaultKodoRetryPolicy(): KodoRetryPolicyConfig {
  return {
    mode: DEFAULT_RETRY_MODE,
    maxRetries: DEFAULT_RETRY_MAX_RETRIES,
    retryableCodes: [...DEFAULT_RETRYABLE_CODES],
    backoff: {
      initialDelayMs: DEFAULT_RETRY_INITIAL_DELAY_MS,
      maxDelayMs: DEFAULT_RETRY_MAX_DELAY_MS,
      jitterRatio: DEFAULT_RETRY_JITTER_RATIO,
    },
  }
}

export interface ResolvedKodoRetryFields {
  mode: RetryMode
  maxRetries: number
  initialDelayMs: number
  maxDelayMs: number
  jitterRatio: number
  retryableCodes: string[]
}

/** Resolve UI-friendly scalar fields from a stored or omitted retry policy. */
export function resolveKodoRetryFields(policy?: KodoRetryPolicyConfig): ResolvedKodoRetryFields {
  const mode: RetryMode = policy?.mode === 'always' ? 'always' : DEFAULT_RETRY_MODE
  const maxRetries = policy?.mode === 'normal' && typeof policy.maxRetries === 'number'
    ? policy.maxRetries
    : DEFAULT_RETRY_MAX_RETRIES
  const retryableCodes = policy?.mode === 'normal' && Array.isArray(policy.retryableCodes)
    ? [...policy.retryableCodes]
    : [...DEFAULT_RETRYABLE_CODES]
  return {
    mode,
    maxRetries,
    initialDelayMs: policy?.backoff?.initialDelayMs ?? DEFAULT_RETRY_INITIAL_DELAY_MS,
    maxDelayMs: policy?.backoff?.maxDelayMs ?? DEFAULT_RETRY_MAX_DELAY_MS,
    jitterRatio: policy?.backoff?.jitterRatio ?? DEFAULT_RETRY_JITTER_RATIO,
    retryableCodes,
  }
}

/** Build a valid `KodoRetryPolicyConfig` by patching mode, maxRetries, retryableCodes and/or maxDelayMs onto an existing policy. */
export function mergeKodoRetryPolicy(
  base: KodoRetryPolicyConfig | undefined,
  patch: { mode?: RetryMode; maxRetries?: number; maxDelayMs?: number; retryableCodes?: readonly string[] },
): KodoRetryPolicyConfig {
  const resolved = resolveKodoRetryFields(base)
  const mode = patch.mode ?? resolved.mode
  const backoff: KodoRetryBackoffConfig = {
    initialDelayMs: resolved.initialDelayMs,
    maxDelayMs: patch.maxDelayMs ?? resolved.maxDelayMs,
    jitterRatio: resolved.jitterRatio,
  }
  if (mode === 'always') return { mode: 'always', backoff }
  return {
    mode: 'normal',
    maxRetries: patch.maxRetries ?? resolved.maxRetries,
    retryableCodes: patch.retryableCodes ? [...patch.retryableCodes] : resolved.retryableCodes,
    backoff,
  }
}

/** Runtime configuration for one plugin mount. */
export interface OpenKodoConfig {
  /**
   * Master switch. False withdraws the route and its models without unloading
   * the settings page. The route additionally requires a usable configured key.
   */
  enabled: boolean
  /**
   * Draw the OpenKodo row in the sidebar and expose its console page. Off by
   * default: installing the plugin must not add a permanent sidebar row, so a
   * reader opts in from the settings Overview tab. While off, the page is not
   * registered at all and every "open the console" entry point is hidden.
   */
  sidebarEntry: boolean
  /** Usage pill visibility; auto follows only the selected OpenKodo route. */
  usageDisplay: UsageDisplayMode
  /** Show quota in the sidebar independently of the selected conversation model. */
  showSidebarQuota: boolean
  /** Show per-model request estimates in the conversation model picker. */
  showModelBadge: boolean
  /** Appearance of the conversation input's quota trigger. */
  usagePillStyle: UsagePillStyle
  /** Draw an outer border and background frame around the conversation input's quota trigger. */
  usagePillBorder: boolean
  /** Active OpenKodo subscription tier for per-model request estimates. */
  kodoPlan: KodoPlanCode
  /** Per-model picker switches; absent entries default to enabled unless deprecated. */
  modelVisibility?: Record<string, boolean>
  /** Legacy credential reference, kept in sync with the first/current account. */
  apiKeyEnv: string
  /** The first account is current; subsequent accounts are tried in order. */
  accounts?: KodoAccount[] | null
  /** Try other saved accounts on quota/credential rejection before any content is emitted. */
  autoSwitch?: boolean
  /** OpenAI-compatible base URL; usage lives on the same origin. */
  baseURL: string
  /** Optional HTTP(S) or SOCKS5 proxy; blank uses the default network transport. */
  proxyURL: string
  /** Request/picker cache lifetime in minutes; explicit discovery bypasses it. */
  refreshMinutes: number
  /** Largest idle gap between stream events before the request fails. */
  streamIdleTimeoutMs: number
  /** Bound discovery and each attempt's credential/image preparation. */
  requestPreparationTimeoutMs?: number
  /** Whole dispatch deadline, including discovery and account fallback. */
  requestTimeoutMs?: number
  /** Host-executed request retry policy for the route. */
  retryPolicy?: KodoRetryPolicyConfig
  /** Optional retained image occurrence cap per request; omission or null leaves the count unlimited. */
  maxImages?: number | null
  /** Request-level bound on base64-encoded image payload, in bytes. */
  maxRequestImageBytes: number
  /** Total-pixel budget for one request image. */
  requestImagePixelBudget: number
  /** Raw encoded-byte target for one request image before base64 expansion. */
  requestImageMaxBytes: number
  /** Per-model capacity overrides; an absent field inherits the catalog value. */
  modelLimits: OpenKodoModelLimits
  /** Per-model wire protocol overrides; absent entries follow the catalog's protocol choice. */
  modelProtocols: Record<string, KodoProtocol>
  /**
   * Read `X-OpenKodo-Credits-*` response headers and HTTP trailers so the UI can
   * show what the last request cost. Turning it off sends every request through
   * the standard fetch transport.
   */
  requestCredits: boolean
 }

/** Settings snapshots may omit fields inherited from their base layer. */
export type OpenKodoSettings = Partial<OpenKodoConfig>

export interface KodoModel {
  id: string
  name?: string
  contextWindow?: number
  maxTokens?: number
  /** Token budget controls available to this model, including their catalog bounds. */
  reasoningBudget?: ThinkingBudgetRange
  /** Reasoning effort ids the gateway accepts, in the gateway's own vocabulary (e.g. `none`, `low`, `high`, `max`). */
  reasoningEfforts?: readonly string[]
  /** Validated Host choices for the selected protocol, including usable presets. */
  reasoningChoices?: readonly KodoReasoningChoice[]
  deprecated?: boolean
  releaseDate?: string
  /** Input modalities the gateway declares, in {@link INPUT_MODALITIES} order. */
  inputModalities?: readonly InputModality[]
  /** Wire protocol the adapter uses for this model. */
  protocol?: KodoProtocol
  /** The text tariff the public catalog publishes; absent when it declares none. */
  price?: KodoModelPrice
  /** Vendor family as published by the public catalog, e.g. `DeepSeek`. */
  family?: string
  /** The public catalog bills this model only from the credit wallet, never from a plan. */
  walletOnly?: boolean
  /**
   * Subscription tiers the public catalog says include this model, e.g.
   * `['lite', 'go', 'pro', 'max']`. Empty or absent means the catalog named none:
   * membership then falls back to whether the tier publishes a cap for it.
   *
   * The two disagree for a model the gateway serves at no charge: it belongs to
   * every tier but has no cap, because there is no credit to divide.
   */
  planCodes?: readonly string[]
  /** Capability tokens the public catalog publishes, e.g. `reasoning`, `vision`, `cache`. */
  capabilities?: readonly string[]
  /** Advertised by the gateway but lacking a usable protocol and capability configuration. */
  configurationMissing?: boolean
  /**
   * The gateway advertises this model but refused to serve it last time it was
   * tried. Absent when nothing has failed; cleared on the next successful reply.
   */
  unavailable?: KodoUnavailableModel
}

/** A published text tariff in US dollars per million tokens. */
export interface KodoModelPrice {
  input: number
  output: number
  cacheRead: number
  cacheWrite: number
  /** Rates that replace the base ones above a context threshold, in ascending order. */
  tiers?: readonly KodoModelPriceTier[]
  /** Peak-window multiplier relative to the standard rates (DeepSeek peak hours), when published. */
  peakFactor?: number
  /** List rates before a promotional discount, when the catalog publishes one. */
  list?: KodoModelListPrice
  /** Promotional discount percentage applied to the list rates, when positive. */
  discountPercent?: number
  /** ISO-8601 instant until which the gateway serves this model at no charge. */
  freeUntil?: string
}

/** Pre-discount standard rates; the gateway publishes no cache-write list rate. */
export interface KodoModelListPrice {
  input: number
  output: number
  cacheRead?: number
}

/** One context-tier tariff; `inputTokensAbove` is the last context still on the previous tier. */
export interface KodoModelPriceTier {
  inputTokensAbove: number
  input: number
  output: number
  cacheRead: number
  cacheWrite: number
}

export interface ThinkingBudgetRange {
  min: number
  max: number
}

const PRICE_RATES = ['input', 'output', 'cacheRead', 'cacheWrite'] as const

function priceRate(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined
}

/**
 * A price is display-only: a malformed declaration drops the price, never the
 * model, so one drifted field cannot make the whole listing unusable.
 * @param value - the `price` field of a Host model row.
 * @returns the validated tariff, or undefined when the field is unusable.
 */
export function parseKodoModelPrice(value: unknown): KodoModelPrice | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
  const row = value as Record<string, unknown>
  const rates = PRICE_RATES.map(key => priceRate(row[key]))
  if (rates.some(rate => rate === undefined)) return undefined
  const price: KodoModelPrice = { input: rates[0]!, output: rates[1]!, cacheRead: rates[2]!, cacheWrite: rates[3]! }
  const peak = priceRate(row.peakFactor)
  if (peak !== undefined && peak > 1) price.peakFactor = peak
  if (Array.isArray(row.tiers) && row.tiers.length > 0) {
    const tiers: KodoModelPriceTier[] = []
    for (const entry of row.tiers) {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return price
      const tier = entry as Record<string, unknown>
      const tierRates = PRICE_RATES.map(key => priceRate(tier[key]))
      const threshold = tier.inputTokensAbove
      if (tierRates.some(rate => rate === undefined)
        || typeof threshold !== 'number' || !Number.isSafeInteger(threshold) || threshold <= 0) return price
      tiers.push({ inputTokensAbove: threshold, input: tierRates[0]!, output: tierRates[1]!,
        cacheRead: tierRates[2]!, cacheWrite: tierRates[3]! })
    }
    price.tiers = tiers
  }
  if (row.list !== undefined) {
    const list = row.list
    if (list && typeof list === 'object' && !Array.isArray(list)) {
      const raw = list as Record<string, unknown>
      const input = priceRate(raw.input), output = priceRate(raw.output), cacheRead = priceRate(raw.cacheRead)
      if (input !== undefined && output !== undefined) {
        price.list = { input, output, ...(cacheRead === undefined || cacheRead === 0 ? {} : { cacheRead }) }
      }
    }
  }
  const discount = priceRate(row.discountPercent)
  if (discount !== undefined && discount > 0 && discount <= 100) price.discountPercent = discount
  if (typeof row.freeUntil === 'string' && row.freeUntil.length <= 64 && Number.isFinite(Date.parse(row.freeUntil))) {
    price.freeUntil = row.freeUntil
  }
  return price
}

/**
 * Input modalities this page can name; MIME types are normalized to these tokens.
 */
export const INPUT_MODALITIES = ['text', 'image', 'audio', 'video', 'pdf'] as const

export type InputModality = typeof INPUT_MODALITIES[number]

/**
 * Normalize one input-modality array into display order.
 * @param value - the raw gateway declaration or Host response.
 * @returns the declared modalities in {@link INPUT_MODALITIES} order, or
 *   `undefined` when nothing recognizable was declared.
 */
export function normalizeInputModalities(value: unknown): readonly InputModality[] | undefined {
  if (!Array.isArray(value)) return undefined
  const declared = new Set(value
    .filter((item): item is string => typeof item === 'string')
    .map(item => item.trim().toLowerCase().split(';')[0]!)
    .map(item => item.startsWith('image/') ? 'image' : item.startsWith('audio/') ? 'audio'
      : item.startsWith('video/') ? 'video' : item === 'application/pdf' ? 'pdf'
        : item.startsWith('text/') ? 'text' : item))
  const ordered = INPUT_MODALITIES.filter(modality => declared.has(modality))
  return ordered.length === 0 ? undefined : ordered
}

/** Calendar dates are supplied without a timezone; compare UTC dates consistently. */
export function validReleaseDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

/** Last successful check of one catalog source, plus any current refresh failure. */
export interface KodoCatalogSourceStatus {
  readonly updatedAt?: number
  readonly error?: string
  readonly warning?: string
}

/** A failed refresh retains the Host's usable data with an explicit diagnostic. */
export interface KodoModelCatalog {
  readonly models: readonly KodoModel[]
  readonly stale: boolean
  readonly error?: string
  /** Optional for clients reading an older Host response. Timestamps are Unix milliseconds. */
  readonly sources?: { readonly account: KodoCatalogSourceStatus; readonly public: KodoCatalogSourceStatus }
}

/** Missing configuration cannot be enabled; configured models follow explicit switches or lifecycle defaults. */
export function isModelEnabled(
  model: Pick<KodoModel, 'id' | 'deprecated' | 'configurationMissing'>,
  modelVisibility?: Readonly<Record<string, boolean>>,
): boolean {
  if (model.configurationMissing) return false
  const key = modelSettingsKey(model)
  const enabled = modelVisibility && Object.hasOwn(modelVisibility, key) ? modelVisibility[key] : undefined
  return typeof enabled === 'boolean' ? enabled : !model.deprecated
}

/**
 * Whether the account's plan may call a model.
 *
 * A model listed in any tier's allowance map is plan-gated: only the tiers
 * naming it include it. Models in no tier (free or promo) are not gated here;
 * wallet-only models are excluded by the caller. Unknown plans or unavailable
 * allowance data leave the list untouched.
 */
export function isModelInPlan(
  modelId: string,
  plan: string | undefined,
  allowances: KodoAllowances | undefined,
): boolean {
  if (!allowances?.enforced || plan === undefined) return true
  const included = allowances.caps[plan.toLowerCase()]
  if (included === undefined) return true
  const gated = Object.values(allowances.caps).some(row => Object.hasOwn(row, modelId))
  return !gated || Object.hasOwn(included, modelId)
}

export function isNewModel(model: KodoModel, now = Date.now()): boolean {
  if (model.deprecated || !validReleaseDate(model.releaseDate)) return false
  const days = Math.floor(now / 86_400_000) - Date.parse(model.releaseDate) / 86_400_000
  return days >= 0 && days < 7
}

export function sortModels(models: readonly KodoModel[], now = Date.now()): KodoModel[] {
  const rank = (model: KodoModel): number => model.deprecated ? 2 : isNewModel(model, now) ? 0 : 1
  return [...models].sort((a, b) => rank(a) - rank(b)
    || (isNewModel(a, now) && isNewModel(b, now) ? b.releaseDate!.localeCompare(a.releaseDate!) : 0))
}

function textField(value: unknown, max = 128): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= max && !/[\u0000-\u001f\u007f]/.test(value)
}

function stringList(value: unknown, max: number, itemMax = 64): string[] | undefined {
  if (!Array.isArray(value) || value.length > max) return undefined
  if (!value.every(item => textField(item, itemMax))) return undefined
  return value as string[]
}

export function parseKodoModels(value: unknown): KodoModel[] {
  if (!Array.isArray(value)) throw new Error('Invalid OpenKodo model list')
  return value.map((entry: unknown) => {
    if (!entry || typeof entry !== 'object') throw new Error('Invalid OpenKodo model')
    const row = entry as Record<string, unknown>
    if (typeof row.id !== 'string' || !row.id) throw new Error('Missing OpenKodo model id')
    const model: KodoModel = { id: row.id }
    if (typeof row.name === 'string') model.name = row.name
    for (const key of ['contextWindow', 'maxTokens'] as const) {
      if (typeof row[key] === 'number' && Number.isSafeInteger(row[key]) && row[key] > 0) model[key] = row[key]
    }
    if (row.reasoningBudget !== null && typeof row.reasoningBudget === 'object') {
      const { min, max } = row.reasoningBudget as Record<string, unknown>
      if (typeof min === 'number' && Number.isSafeInteger(min) && min > 0
        && typeof max === 'number' && Number.isSafeInteger(max) && max >= min) model.reasoningBudget = { min, max }
    }
    if (Array.isArray(row.reasoningChoices) && row.reasoningChoices.length <= 32) {
      const choices = new Map<string, KodoReasoningChoice>()
      for (const choice of row.reasoningChoices) {
        if (textField(choice?.id, 32) && REASONING_CHOICE_PATTERN.test(choice.id) && textField(choice.name, 64)) {
          choices.set(choice.id, { id: choice.id, name: choice.name })
        }
      }
      model.reasoningChoices = [...choices.values()]
    }
    const efforts = stringList(row.reasoningEfforts, 16, 32)
    if (efforts !== undefined && efforts.length > 0) model.reasoningEfforts = efforts
    if (typeof row.deprecated === 'boolean') model.deprecated = row.deprecated
    if (typeof row.configurationMissing === 'boolean') model.configurationMissing = row.configurationMissing
    if (validReleaseDate(row.releaseDate)) model.releaseDate = row.releaseDate
    const modalities = normalizeInputModalities(row.inputModalities)
    if (modalities !== undefined) model.inputModalities = modalities
    if (row.protocol !== undefined) {
      if (!isKodoProtocol(row.protocol)) throw new Error('Invalid OpenKodo model protocol')
      model.protocol = row.protocol
    }
    const price = parseKodoModelPrice(row.price)
    if (price !== undefined) model.price = price
    if (textField(row.family, 64)) model.family = row.family
    const capabilities = stringList(row.capabilities, 32)
    if (capabilities !== undefined && capabilities.length > 0) model.capabilities = capabilities
    return model
  })
}

export function parseKodoModelCatalog(value: unknown): KodoModelCatalog {
  if (!value || typeof value !== 'object') throw new Error('Invalid OpenKodo model catalog')
  const catalog = value as Record<string, unknown>
  if (typeof catalog.stale !== 'boolean' || (catalog.error !== undefined && typeof catalog.error !== 'string')) {
    throw new Error('Invalid OpenKodo model catalog status')
  }
  return {
    models: parseKodoModels(catalog.models), stale: catalog.stale,
    ...(catalog.error === undefined ? {} : { error: catalog.error as string }),
    ...(catalog.sources === undefined ? {} : { sources: parseSources(catalog.sources) }),
  }
}

function parseSources(value: unknown): NonNullable<KodoModelCatalog['sources']> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid OpenKodo catalog sources')
  const sources = value as Record<string, unknown>
  const parse = (value: unknown): KodoCatalogSourceStatus => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid OpenKodo catalog source status')
    const source = value as Record<string, unknown>
    if (source.updatedAt !== undefined && (typeof source.updatedAt !== 'number'
      || !Number.isSafeInteger(source.updatedAt) || source.updatedAt < 0 || source.updatedAt > 8_640_000_000_000_000)) {
      throw new Error('Invalid OpenKodo catalog source timestamp')
    }
    if (source.error !== undefined && typeof source.error !== 'string') throw new Error('Invalid OpenKodo catalog source error')
    if (source.warning !== undefined && typeof source.warning !== 'string') throw new Error('Invalid OpenKodo catalog source warning')
    return {
      ...(source.updatedAt === undefined ? {} : { updatedAt: source.updatedAt as number }),
      ...(source.error === undefined ? {} : { error: source.error as string }),
      ...(source.warning === undefined ? {} : { warning: source.warning as string }),
    }
  }
  return { account: parse(sources.account), public: parse(sources.public) }
}

/** Input to the connectivity probe; the active account's key authenticates it. */
export interface ConnectionProbeInput {
  baseURL?: string
  proxyURL?: string
}

/** Sanitized connectivity probe outcome for one endpoint (never carries credentials). */
export interface ProbeEndpointResult {
  readonly ok: boolean
  readonly url?: string
  readonly status?: number
  readonly latencyMs: number
  readonly modelCount?: number
  readonly error?: string
}

/** Connectivity probe outcomes for the model listing and the usage endpoint. */
export interface ConnectionProbeResult {
  readonly models: ProbeEndpointResult
  readonly usage: ProbeEndpointResult
}

export function parseConnectionProbeInput(value: unknown): ConnectionProbeInput {
  if (value === undefined || value === null) return {}
  if (typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid connection probe input')
  const row = value as Record<string, unknown>
  const allowed = ['baseURL', 'proxyURL']
  if (Object.keys(row).some(key => !allowed.includes(key))) throw new Error('Invalid connection probe input')
  const result: ConnectionProbeInput = {}
  for (const key of ['baseURL', 'proxyURL'] as const) {
    if (row[key] !== undefined) {
      if (typeof row[key] !== 'string' || row[key].length > 2048) throw new Error(`Invalid probe ${key}`)
      result[key] = row[key]
    }
  }
  return result
}

function parseProbeEndpointResult(value: unknown): ProbeEndpointResult {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid probe endpoint result')
  const row = value as Record<string, unknown>
  if (typeof row.ok !== 'boolean' || typeof row.latencyMs !== 'number'
    || !Number.isSafeInteger(row.latencyMs) || row.latencyMs < 0) {
    throw new Error('Invalid probe endpoint result')
  }
  if (row.url !== undefined && (typeof row.url !== 'string' || row.url.length > 2048)) throw new Error('Invalid probe url')
  if (row.status !== undefined && (typeof row.status !== 'number' || !Number.isSafeInteger(row.status) || row.status <= 0)) {
    throw new Error('Invalid probe status')
  }
  if (row.modelCount !== undefined && (typeof row.modelCount !== 'number' || !Number.isSafeInteger(row.modelCount) || row.modelCount < 0)) {
    throw new Error('Invalid probe modelCount')
  }
  if (row.error !== undefined && (typeof row.error !== 'string' || row.error.length > 1024)) throw new Error('Invalid probe error')
  return {
    ok: row.ok,
    latencyMs: row.latencyMs,
    ...(row.url === undefined ? {} : { url: row.url }),
    ...(row.status === undefined ? {} : { status: row.status }),
    ...(row.modelCount === undefined ? {} : { modelCount: row.modelCount }),
    ...(row.error === undefined ? {} : { error: row.error }),
  }
}

export function parseConnectionProbeResult(value: unknown): ConnectionProbeResult {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid connection probe result')
  const row = value as Record<string, unknown>
  return { models: parseProbeEndpointResult(row.models), usage: parseProbeEndpointResult(row.usage) }
}

declare module '@deepseek-ai/dsh-typert-protocol' {
  interface TypertRemoteNamespaceMap {
    openkodoModels: {
      read(): Promise<RemoteResult<KodoModelCatalog>>
      probe(input: ConnectionProbeInput): Promise<RemoteResult<ConnectionProbeResult>>
    }
  }
}

const codec = { mode: 'strict' as const, typeSymbol: 'dsh-openkodo#KodoModelCatalog',
  schema: { parse: parseKodoModelCatalog }, create: () => ({ parse: parseKodoModelCatalog }) }

const probeInputCodec = { mode: 'strict' as const, typeSymbol: 'dsh-openkodo#ConnectionProbeInput',
  schema: { parse: parseConnectionProbeInput }, create: () => ({ parse: parseConnectionProbeInput }) }

const probeResultCodec = { mode: 'strict' as const, typeSymbol: 'dsh-openkodo#ConnectionProbeResult',
  schema: { parse: parseConnectionProbeResult }, create: () => ({ parse: parseConnectionProbeResult }) }

export const modelsRemote: TypertRemoteContribution = {
  package: 'dsh-openkodo',
  descriptors: [{ id: 'dsh-openkodo#openkodoModels/read', service: 'openkodoModels',
    namespace: 'openkodoModels', method: 'read', invocation: { kind: 'direct' }, parameters: [], result: codec },
  { id: 'dsh-openkodo#openkodoModels/probe', service: 'openkodoModels',
    namespace: 'openkodoModels', method: 'probe', invocation: { kind: 'direct' },
    parameters: [{ name: 'input', wire: 'input', source: 'json', codec: probeInputCodec }], result: probeResultCodec }],
}

/** One spend window of the shared credit pool. */
export interface UsageWindow {
  status: 'ok' | 'rate-limited'
  /** Share of the window's cap already spent, 0..100. */
  percent: number
  /** When the oldest spend in this rolling window ages out; absent while nothing has been spent. */
  resetsAt?: string
  /** Credits spent in the window, when absolute amounts are known. */
  used?: number
  /** The window's credit cap, when absolute amounts are known. */
  limit?: number
}

/** A 5-hour request guardrail, scoped to one model when the gateway says so. */
export interface RequestWindow {
  model?: string
  used: number
  limit: number
  percent: number
  resetsAt?: string
}

/** Credits the gateway reported for one finished request of an account. */
export interface KodoRequestCredits {
  /** Credits this request deducted, in US dollars. */
  used: number
  /** Shared-pool balance after the request, in US dollars. */
  remaining: number
  /** Model the gateway billed, when it names one. */
  model?: string
  /** Gateway request id, for support diagnostics. */
  requestId?: string
  /** Unix milliseconds when the response finished. */
  at: number
}

export interface KodoUsage {
  /** Opaque Host identity for this endpoint/account; never a credential or its hash. */
  source?: string
  lastSwitch?: KodoAccountSwitch
  /** Plan display name reported by OpenKodo, e.g. `Pro`. */
  plan?: string
  /** Plan code reported by OpenKodo, e.g. `pro`. */
  planCode?: string
  /** Rolling 5-hour spend window. */
  rolling: UsageWindow
  /** Rolling 7-day spend window. */
  weekly: UsageWindow
  /** The current billing period's shared pool. */
  monthly: UsageWindow
  /** Credits left in the shared pool, including wallet balance beyond the plan grant. */
  balance?: number
  /** The 5-hour request guardrail with the largest share, when one is active. */
  requests?: RequestWindow
  /** Every model-scoped 5-hour request guardrail the gateway reports. */
  modelWindows?: readonly RequestWindow[]
  /** Account-wide 5-hour request counters, when reported. */
  requests5h?: { used: number; limit: number }
  /** When the monthly pool resets. */
  periodEnd?: string
  /**
   * What the current billing period has used, as the gateway counts it.
   *
   * The windows above answer "how much is left in each rolling window"; this
   * answers "how much has this period consumed in total", which is the figure
   * the console's summary row shows. Absent when the gateway omits `usage`.
   */
  period?: KodoPeriodTotals
  /** Credits of the most recent finished request, when the gateway reported them. */
  lastRequest?: KodoRequestCredits
  /**
   * The most recent request failure as structured facts, so the console can say
   * what happened — and whether retrying helps — without parsing a sentence.
   */
  lastFailure?: KodoLastFailure
}

/** Token usage of one committed assistant reply, attributed to its provider model. */
export interface KodoSessionTurnUsage {
  model: string
  inputTokens: number
  outputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
}

/** Tokens and requests this plugin has completed in one DSH session. */
export interface KodoSessionUsage {
  sessionId: string
  requests: number
  inputTokens: number
  outputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
  /** Per-request rows, so context tiers and peak rates are priced per request. */
  turns: readonly KodoSessionTurnUsage[]
}

/**
 * One billing period's totals, as the gateway counts them.
 *
 * Every field is a whole non-negative count that the gateway reported; nothing
 * here is derived, so the console can present these as the account's own
 * figures rather than the plugin's estimate.
 */
export interface KodoPeriodTotals {
  /** Requests the period has made. */
  requests: number
  /** Input tokens billed this period, cache reads included as the gateway counts them. */
  inputTokens: number
  /** Output tokens billed this period. */
  outputTokens: number
}

/** One recorded request failure, with the model that produced it. */
export interface KodoLastFailure extends KodoFailureFacts {  /** Gateway model id of the refused request. */
  model: string
  /** The provider-neutral failure code for that attempt. */
  code: string
  /** Unix milliseconds when the failure was observed. */
  at: number
}

function parseRequestCredits(value: unknown): KodoRequestCredits {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid OpenKodo request credits')
  const row = value as Record<string, unknown>
  if (!finiteNumber(row.used) || row.used < 0 || !finiteNumber(row.remaining) || row.remaining < 0
    || typeof row.at !== 'number' || !Number.isSafeInteger(row.at) || row.at < 0 || row.at > 8_640_000_000_000_000) {
    throw new Error('Invalid OpenKodo request credits')
  }
  const credits: KodoRequestCredits = { used: row.used, remaining: row.remaining, at: row.at }
  if (row.model !== undefined) {
    if (!textField(row.model, 128)) throw new Error('Invalid OpenKodo request credits model')
    credits.model = row.model
  }
  if (row.requestId !== undefined) {
    if (!textField(row.requestId, 128)) throw new Error('Invalid OpenKodo request credits request id')
    credits.requestId = row.requestId
  }
  return credits
}

export function parseAccountSwitch(value: unknown): KodoAccountSwitch {
  const notice = value as Partial<KodoAccountSwitch> | null
  if (!notice || typeof notice.fromRef !== 'string' || typeof notice.toRef !== 'string'
    || !ACCOUNT_REF_PATTERN.test(notice.fromRef) || !ACCOUNT_REF_PATTERN.test(notice.toRef)
    || (notice.reason !== 'quota' && notice.reason !== 'rate-limit' && notice.reason !== 'credential')
    || typeof notice.at !== 'number' || !Number.isSafeInteger(notice.at) || notice.at < 0
    || notice.at > 8_640_000_000_000_000) throw new Error('Invalid account switch notice')
  return { fromRef: notice.fromRef, toRef: notice.toRef, reason: notice.reason, at: notice.at }
}

/**
 * One request's failure, as structured facts rather than a formatted sentence.
 *
 * A reader diagnosing a failure needs the parts: what the gateway said, whether
 * retrying can help, when, and whether another account would. A single string
 * forces them to parse prose, so every surface that lists a failure reads the
 * fields and formats only what it shows.
 */
export interface KodoFailureFacts {
  /** Upstream HTTP status, when the gateway answered at all. */
  status?: number
  /** The gateway's own error code, e.g. `provider_not_configured`. */
  upstreamCode?: string
  /** The gateway's own message, redacted and truncated. */
  upstreamMessage?: string
  /** Opaque request id, when the gateway reported one; the key to ask support with. */
  requestId?: string
  /** Retrying the same request may succeed later. */
  retryable: boolean
  /** When a retry may succeed, in Unix milliseconds; absent when unknown or not retryable. */
  retryAtMs?: number
  /** The failure concerns the whole account, so another account may serve it. */
  accountScoped: boolean
  /** The failure concerns this model only, so another model may serve it. */
  modelScoped: boolean
  /** The provider behind the model is not configured upstream; retrying cannot help. */
  providerUnavailable: boolean
}

/**
 * Validate one failure fact set off the wire.
 * @param value - the wire value.
 * @returns the validated facts.
 */
export function parseFailureFacts(value: unknown): KodoFailureFacts {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid OpenKodo failure facts')
  const row = value as Record<string, unknown>
  if (typeof row.retryable !== 'boolean' || typeof row.accountScoped !== 'boolean'
    || typeof row.modelScoped !== 'boolean' || typeof row.providerUnavailable !== 'boolean') {
    throw new Error('Invalid OpenKodo failure facts')
  }
  const facts: KodoFailureFacts = {
    retryable: row.retryable,
    accountScoped: row.accountScoped,
    modelScoped: row.modelScoped,
    providerUnavailable: row.providerUnavailable,
  }
  if (row.status !== undefined) {
    if (!finiteNumber(row.status) || row.status < 100 || row.status > 599) throw new Error('Invalid OpenKodo failure status')
    facts.status = row.status
  }
  for (const key of ['upstreamCode', 'upstreamMessage', 'requestId'] as const) {
    const text = row[key]
    if (text === undefined) continue
    if (!textField(text, 512)) throw new Error('Invalid OpenKodo failure ' + key)
    facts[key] = text
  }
  if (row.retryAtMs !== undefined) {
    if (!finiteNumber(row.retryAtMs) || row.retryAtMs < 0) throw new Error('Invalid OpenKodo failure retry time')
    facts.retryAtMs = row.retryAtMs
  }
  return facts
}

/**
 * Validate one recorded failure off the wire.
 * @param value - the wire value.
 * @returns the validated record.
 */
export function parseLastFailure(value: unknown): KodoLastFailure {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid OpenKodo last failure')
  const row = value as Record<string, unknown>
  if (!textField(row.model, 128)) throw new Error('Invalid OpenKodo last failure model')
  if (!textField(row.code, 64)) throw new Error('Invalid OpenKodo last failure code')
  if (!finiteNumber(row.at) || row.at < 0) throw new Error('Invalid OpenKodo last failure time')
  return { ...parseFailureFacts(row), model: row.model, code: row.code, at: row.at }
}

/**
 * What the gateway said about one model it advertises but cannot serve.
 *
 * OpenKodo lists models in `/v1/models` before the upstream provider behind them
 * is wired up; the route then answers 503 for every request. The plugin records
 * that refusal per model so the console can explain it and the failure is not
 * retried as if it were transient.
 */
export interface KodoUnavailableModel {
  /** Gateway model id. */
  model: string
  /** Upstream HTTP status of the refusal (503 while a provider is not configured). */
  status: number
  /** The gateway's own reason, redacted and truncated. */
  reason: string
  /** Unix milliseconds of the refusal the record came from. */
  at: number
}

function finiteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function parseUsageWindow(value: unknown, label: string): UsageWindow {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`Invalid OpenKodo ${label} window`)
  const row = value as Record<string, unknown>
  if ((row.status !== 'ok' && row.status !== 'rate-limited')
    || !finiteNumber(row.percent) || row.percent < 0 || row.percent > 100) {
    throw new Error(`Invalid OpenKodo ${label} window`)
  }
  const window: UsageWindow = { status: row.status, percent: row.percent }
  if (row.resetsAt !== undefined) {
    if (typeof row.resetsAt !== 'string' || !Number.isFinite(Date.parse(row.resetsAt))) {
      throw new Error(`Invalid OpenKodo ${label} reset time`)
    }
    window.resetsAt = row.resetsAt
  }
  if (row.used !== undefined) {
    if (!finiteNumber(row.used) || row.used < 0) throw new Error(`Invalid OpenKodo ${label} usage`)
    window.used = row.used
  }
  if (row.limit !== undefined) {
    if (!finiteNumber(row.limit) || row.limit <= 0) throw new Error(`Invalid OpenKodo ${label} cap`)
    window.limit = row.limit
  }
  return window
}

function parseRequestWindow(value: unknown): RequestWindow {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid OpenKodo request window')
  const row = value as Record<string, unknown>
  if (!Number.isSafeInteger(row.used) || (row.used as number) < 0
    || !Number.isSafeInteger(row.limit) || (row.limit as number) <= 0
    || !finiteNumber(row.percent) || row.percent < 0 || row.percent > 100) {
    throw new Error('Invalid OpenKodo request window')
  }
  const window: RequestWindow = { used: row.used as number, limit: row.limit as number, percent: row.percent }
  if (row.model !== undefined) {
    if (!textField(row.model, 128)) throw new Error('Invalid OpenKodo request window model')
    window.model = row.model
  }
  if (row.resetsAt !== undefined) {
    if (typeof row.resetsAt !== 'string' || !Number.isFinite(Date.parse(row.resetsAt))) {
      throw new Error('Invalid OpenKodo request window reset time')
    }
    window.resetsAt = row.resetsAt
  }
  return window
}

/** Reject missing statistics rather than turning unavailable data into zero. */
/**
 * Validate one billing period's totals off the wire.
 * @param value - the wire value.
 * @returns the validated totals.
 */
export function parsePeriodTotals(value: unknown): KodoPeriodTotals {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid OpenKodo period totals')
  const row = value as Record<string, unknown>
  const read = (key: string): number => {
    const field = row[key]
    if (!finiteNumber(field) || field < 0) throw new Error('Invalid OpenKodo period ' + key)
    return field
  }
  return { requests: read('requests'), inputTokens: read('inputTokens'), outputTokens: read('outputTokens') }
}
/** Request counts one tier buys when the whole plan is spent on one model. */
export interface KodoAllowanceRequests {
  /** Requests the rolling 5-hour window allows. */
  fiveHour?: number
  /** Requests the billing period allows. */
  monthly?: number
}

/**
 * What one tier may spend on each model, as OpenKodo publishes it.
 *
 * The caps are not independent budgets: every model draws on the one shared
 * pool, and a cap is that model's share of it. Spending half of one model's cap
 * therefore halves what every other model may still spend, which is what the
 * gateway's own planner shows. `enforced` false means the gateway publishes no
 * caps at all, and a model absent from a tier is not included in it.
 */
export interface KodoAllowances {
  /** Whether the gateway enforces per-model allowances. */
  enforced: boolean
  /** Tier code -> model id -> the most that tier may spend on it, in US dollars. */
  caps: Record<string, Record<string, number>>
  /** Tier code -> model id -> the requests that cap buys. */
  requests: Record<string, Record<string, KodoAllowanceRequests>>
  /** Subscription plans currently on sale, in display order. */
  plans?: readonly KodoPlanOffer[]
}

function allowanceNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined
}

/** Plans to offer in the selector: live catalog when readable, otherwise the public fallback. */
export function kodoPlanOffers(allowances: Pick<KodoAllowances, 'plans'> | undefined): readonly KodoPlanOffer[] {
  return allowances?.plans && allowances.plans.length > 0 ? allowances.plans : FALLBACK_KODO_PLAN_OFFERS
}

/** Selector label for one plan offer. */
export function kodoPlanOfferLabel(offer: KodoPlanOffer): string {
  return `${offer.name} ($${offer.priceUsd})`
}

/**
 * Whether the account is a funded wallet without a subscription pool.
 *
 * A plan grants a monthly pool, so `monthly.limit` is present; a wallet-only
 * account has no pool limit but carries a positive credit balance. Wallet
 * accounts may pick every model the catalog serves, including wallet-only ones.
 */
export function isWalletAccount(usage: Pick<KodoUsage, 'monthly' | 'balance'> | undefined): boolean {
  return usage !== undefined && usage.monthly.limit === undefined && (usage.balance ?? 0) > 0
}

function planOfferName(value: unknown): string | undefined {
  const raw = typeof value === 'string'
    ? value
    : value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>).en ?? Object.values(value as Record<string, unknown>)[0]
      : undefined
  if (typeof raw !== 'string') return undefined
  const name = raw.trim()
  return name.length > 0 && name.length <= 64 ? name : undefined
}

/**
 * Read `GET {origin}/api/public/plans`.
 *
 * The endpoint is public and carries far more than the allowances, so this keeps
 * only the two maps the planner needs and drops anything malformed rather than
 * failing: a planner without caps is still useful, a planner that throws is not.
 * @param value - the parsed response body.
 * @returns the published allowances.
 */
export function parseKodoAllowances(value: unknown): KodoAllowances {
  const source = (value && typeof value === 'object' && !Array.isArray(value) ? value : {}) as Record<string, unknown>
  const caps: KodoAllowances['caps'] = {}
  const requests: KodoAllowances['requests'] = {}

  const capsSource = source.model_allowances
  if (capsSource && typeof capsSource === 'object' && !Array.isArray(capsSource)) {
    for (const [tier, models] of Object.entries(capsSource as Record<string, unknown>)) {
      if (!models || typeof models !== 'object' || Array.isArray(models)) continue
      const row: Record<string, number> = {}
      for (const [model, micros] of Object.entries(models as Record<string, unknown>)) {
        const amount = allowanceNumber(micros)
        // Micro-dollars are the wire unit; a tier that lists a model with no
        // usable amount is treated as not including it.
        if (amount !== undefined && amount > 0) row[model] = amount / 1_000_000
      }
      if (Object.keys(row).length > 0) caps[tier] = row
    }
  }

  const requestsSource = source.model_requests
  if (requestsSource && typeof requestsSource === 'object' && !Array.isArray(requestsSource)) {
    for (const [tier, models] of Object.entries(requestsSource as Record<string, unknown>)) {
      if (!models || typeof models !== 'object' || Array.isArray(models)) continue
      const row: Record<string, KodoAllowanceRequests> = {}
      for (const [model, counts] of Object.entries(models as Record<string, unknown>)) {
        if (!counts || typeof counts !== 'object' || Array.isArray(counts)) continue
        const fiveHour = allowanceNumber((counts as Record<string, unknown>).five_hour)
        const monthly = allowanceNumber((counts as Record<string, unknown>).monthly)
        if (fiveHour === undefined && monthly === undefined) continue
        row[model] = { ...fiveHour === undefined ? {} : { fiveHour }, ...monthly === undefined ? {} : { monthly } }
      }
      if (Object.keys(row).length > 0) requests[tier] = row
    }
  }

  // An enforced allowance map is the only reason to trust the caps; without one
  // the gateway is saying every model may draw on the whole pool.
  const enforced = source.allowances_enforced === true && Object.keys(caps).length > 0
  const offers: { offer: KodoPlanOffer; order: number; index: number }[] = []
  const seen = new Set<string>()
  if (Array.isArray(source.plans)) {
    source.plans.forEach((item, index) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return
      const row = item as Record<string, unknown>
      if (row.is_active === false || row.coming_soon === true) return
      if (typeof row.code !== 'string' || !isKodoPlanCode(row.code) || seen.has(row.code)) return
      const name = planOfferName(row.name)
      const cents = allowanceNumber(row.price_cents)
      if (name === undefined || cents === undefined) return
      const order = typeof row.sort_order === 'number' && Number.isFinite(row.sort_order) ? row.sort_order : Number.POSITIVE_INFINITY
      seen.add(row.code)
      offers.push({ offer: { code: row.code, name, priceUsd: cents / 100 }, order, index })
    })
  }
  offers.sort((a, b) => a.order - b.order || a.index - b.index)
  const plans = offers.map(row => row.offer)
  return { enforced, caps, requests, ...plans.length > 0 ? { plans } : {} }
}

export function parseKodoUsage(value: unknown): KodoUsage {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid OpenKodo usage response')
  const source = value as Record<string, unknown>
  const result = {} as KodoUsage
  if (source.source !== undefined) {
    if (typeof source.source !== 'string' || source.source.length === 0 || source.source.length > 128) {
      throw new Error('Invalid OpenKodo usage source')
    }
    result.source = source.source
  }
  if (source.lastSwitch !== undefined) {
    result.lastSwitch = parseAccountSwitch(source.lastSwitch)
  }
  if (source.plan !== undefined) {
    if (!textField(source.plan, 64)) throw new Error('Invalid OpenKodo usage plan')
    result.plan = source.plan
  }
  if (source.planCode !== undefined) {
    if (!textField(source.planCode, 64)) throw new Error('Invalid OpenKodo usage plan code')
    result.planCode = source.planCode
  }
  for (const key of ['rolling', 'weekly', 'monthly'] as const) {
    result[key] = parseUsageWindow(source[key], key)
  }
  if (source.balance !== undefined) {
    if (!finiteNumber(source.balance) || source.balance < 0) throw new Error('Invalid OpenKodo usage balance')
    result.balance = source.balance
  }
  if (source.requests !== undefined) result.requests = parseRequestWindow(source.requests)
  if (source.modelWindows !== undefined) {
    if (!Array.isArray(source.modelWindows) || source.modelWindows.length > 64) {
      throw new Error('Invalid OpenKodo model windows')
    }
    result.modelWindows = source.modelWindows.map(parseRequestWindow)
  }
  if (source.requests5h !== undefined) {
    const row = source.requests5h as Record<string, unknown> | null
    if (!row || typeof row !== 'object' || !Number.isSafeInteger(row.used) || (row.used as number) < 0
      || !Number.isSafeInteger(row.limit) || (row.limit as number) <= 0) {
      throw new Error('Invalid OpenKodo request counters')
    }
    result.requests5h = { used: row.used as number, limit: row.limit as number }
  }
  if (source.periodEnd !== undefined) {
    if (typeof source.periodEnd !== 'string' || !Number.isFinite(Date.parse(source.periodEnd))) {
      throw new Error('Invalid OpenKodo period end')
    }
    result.periodEnd = source.periodEnd
  }
  if (source.period !== undefined) result.period = parsePeriodTotals(source.period)
  if (source.lastRequest !== undefined) result.lastRequest = parseRequestCredits(source.lastRequest)
  if (source.lastFailure !== undefined) result.lastFailure = parseLastFailure(source.lastFailure)
  return result
}

function parseSessionTokens(row: Record<string, unknown>, label: string): Omit<KodoSessionTurnUsage, 'model'> {
  const tokens = {} as Omit<KodoSessionTurnUsage, 'model'>
  for (const key of ['inputTokens', 'outputTokens', 'cacheReadTokens', 'cacheWriteTokens'] as const) {
    const amount = row[key]
    if (!Number.isSafeInteger(amount) || (amount as number) < 0) throw new Error(`Invalid OpenKodo session usage ${label}`)
    tokens[key] = amount as number
  }
  return tokens
}

export function parseKodoSessionUsage(value: unknown): KodoSessionUsage {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid OpenKodo session usage')
  const row = value as Record<string, unknown>
  const sessionId = parseSessionId(row.sessionId)
  if (!Array.isArray(row.turns) || row.turns.length > 100_000 || row.requests !== row.turns.length) {
    throw new Error('Invalid OpenKodo session usage turns')
  }
  const declared = parseSessionTokens(row, 'totals')
  const totals = { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 }
  const turns: KodoSessionTurnUsage[] = []
  for (const raw of row.turns) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Invalid OpenKodo session usage turn')
    const turn = raw as Record<string, unknown>
    if (!textField(turn.model, 512)) throw new Error('Invalid OpenKodo session usage model')
    const tokens = parseSessionTokens(turn, 'turn')
    totals.inputTokens += tokens.inputTokens
    totals.outputTokens += tokens.outputTokens
    totals.cacheReadTokens += tokens.cacheReadTokens
    totals.cacheWriteTokens += tokens.cacheWriteTokens
    turns.push({ model: turn.model, ...tokens })
  }
  if (totals.inputTokens !== declared.inputTokens || totals.outputTokens !== declared.outputTokens
    || totals.cacheReadTokens !== declared.cacheReadTokens || totals.cacheWriteTokens !== declared.cacheWriteTokens) {
    throw new Error('Invalid OpenKodo session usage totals')
  }
  return { sessionId, requests: turns.length, ...totals, turns }
}

declare module '@deepseek-ai/dsh-typert-protocol' {
  interface RemoteErrorDetailsMap {
    'openkodo/usage-unavailable': {
      readonly retryable: boolean
      readonly retainPrevious: boolean
      readonly missingCredential?: true
      /** Upstream HTTP status of a refused usage read, when the gateway answered. */
      readonly status?: number
      readonly source?: string
      readonly lastSwitch?: KodoAccountSwitch
    }
    'openkodo/allowances-unavailable': {
      readonly retryable: boolean
      readonly retainPrevious: boolean
      /** Upstream HTTP status of a refused plans read, when the gateway answered. */
      readonly status?: number
    }
  }
  interface TypertRemoteNamespaceMap {
    openkodoUsage: {
      read(): Promise<RemoteResult<KodoUsage>>
      readAccount(ref: string): Promise<RemoteResult<KodoUsage>>
      readAllowances(): Promise<RemoteResult<KodoAllowances>>
      readSessionUsage(sessionId: string): Promise<RemoteResult<KodoSessionUsage>>
    }
  }
}

// Shared host/client descriptors use the host's typed RPC codecs.
const usageCodec = {
  mode: 'strict' as const, typeSymbol: 'dsh-openkodo#KodoUsage',
  schema: { parse: parseKodoUsage }, create: () => ({ parse: parseKodoUsage }),
}

const allowancesCodec = {
  mode: 'strict' as const, typeSymbol: 'dsh-openkodo#KodoAllowances',
  schema: { parse: parseKodoAllowances }, create: () => ({ parse: parseKodoAllowances }),
}

const sessionUsageCodec = {
  mode: 'strict' as const, typeSymbol: 'dsh-openkodo#KodoSessionUsage',
  schema: { parse: parseKodoSessionUsage }, create: () => ({ parse: parseKodoSessionUsage }),
}

const usageSessionIdCodec = {
  mode: 'strict' as const, typeSymbol: 'dsh-openkodo#UsageSessionId',
  schema: { parse: parseSessionId }, create: () => ({ parse: parseSessionId }),
}

const parseRef = (value: unknown): string => {
  if (typeof value !== 'string' || !ACCOUNT_REF_PATTERN.test(value)) throw new Error('Invalid account reference')
  return value
}

const refCodec = { mode: 'strict' as const, typeSymbol: 'dsh-openkodo#AccountRef',
  schema: { parse: parseRef }, create: () => ({ parse: parseRef }) }

export const usageRemote: TypertRemoteContribution = {
  package: 'dsh-openkodo',
  descriptors: [{
    id: 'dsh-openkodo#openkodoUsage/read',
    service: 'openkodoUsage', namespace: 'openkodoUsage', method: 'read',
    invocation: { kind: 'direct' }, parameters: [],
    result: usageCodec,
  }, {
    id: 'dsh-openkodo#openkodoUsage/readAccount',
    service: 'openkodoUsage', namespace: 'openkodoUsage', method: 'readAccount',
    invocation: { kind: 'direct' }, parameters: [{ name: 'ref', wire: 'ref', source: 'json', codec: refCodec }],
    result: usageCodec,
  }, {
    id: 'dsh-openkodo#openkodoUsage/readAllowances',
    service: 'openkodoUsage', namespace: 'openkodoUsage', method: 'readAllowances',
    invocation: { kind: 'direct' }, parameters: [],
    result: allowancesCodec,
  }, {
    id: 'dsh-openkodo#openkodoUsage/readSessionUsage',
    service: 'openkodoUsage', namespace: 'openkodoUsage', method: 'readSessionUsage',
    invocation: { kind: 'direct' },
    parameters: [{ name: 'sessionId', wire: 'sessionId', source: 'json', codec: usageSessionIdCodec }],
    result: sessionUsageCodec,
  }],
}

export type AccountCommand =
  | { kind: 'add'; id: string; name: string; key: string; plan?: KodoPlanCode }
  | { kind: 'remove'; ref: string }
  | { kind: 'select'; ref: string }
  | { kind: 'rename'; ref: string; name: string }
  | { kind: 'replace-key'; ref: string; key: string }
  | { kind: 'move'; ref: string; toIndex: number }
  | { kind: 'auto-switch'; value: boolean }
  | { kind: 'set-plan'; ref: string; plan: KodoPlanCode }

export function parseAccountCommand(value: unknown): AccountCommand {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid account command')
  const row = value as Record<string, unknown>
  const fields: Record<string, string[]> = {
    add: ['kind', 'id', 'name', 'key'], remove: ['kind', 'ref'], select: ['kind', 'ref'],
    rename: ['kind', 'ref', 'name'], 'replace-key': ['kind', 'ref', 'key'],
    move: ['kind', 'ref', 'toIndex'], 'auto-switch': ['kind', 'value'],
    'set-plan': ['kind', 'ref', 'plan'],
  }
  const optionalFields: Partial<Record<string, string[]>> = {
    add: ['plan'],
  }
  if (typeof row.kind !== 'string' || !Object.hasOwn(fields, row.kind)
    || Object.keys(row).some(key => !fields[row.kind as string]!.includes(key) && !(optionalFields[row.kind as string]?.includes(key) ?? false))
    || fields[row.kind]!.some(key => !Object.hasOwn(row, key))) throw new Error('Invalid account command')
  if ('ref' in row && (typeof row.ref !== 'string' || !ACCOUNT_REF_PATTERN.test(row.ref))) throw new Error('Invalid account reference')
  if ('name' in row && (typeof row.name !== 'string' || !row.name.trim() || row.name.trim().length > 80)) throw new Error('Invalid account name')
  if ('key' in row && (typeof row.key !== 'string' || !row.key.trim())) throw new Error('Missing account credential')
  if (row.kind === 'add' && (typeof row.id !== 'string' || !/^[a-f0-9]{32}$/.test(row.id))) throw new Error('Invalid account operation ID')
  if (row.kind === 'add' && row.plan !== undefined && !isKodoPlanCode(row.plan)) throw new Error('Invalid account plan')
  if (row.kind === 'move' && (!Number.isInteger(row.toIndex) || (row.toIndex as number) < 0)) throw new Error('Invalid account position')
  if (row.kind === 'auto-switch' && typeof row.value !== 'boolean') throw new Error('Invalid account switch')
  if (row.kind === 'set-plan' && !isKodoPlanCode(row.plan)) throw new Error('Invalid account plan')
  return { ...row } as AccountCommand
}

function parseResult(value: unknown): SettingsWriteResult {
  if (value !== 'applied' && value !== 'rejected' && value !== 'unknown') throw new Error('Invalid account command result')
  return value
}

declare module '@deepseek-ai/dsh-typert-protocol' {
  interface TypertRemoteNamespaceMap {
    openkodoAccounts: {
      execute(command: AccountCommand): Promise<RemoteResult<SettingsWriteResult>>
      readSession(sessionId: string): Promise<RemoteResult<KodoSessionAccount>>
      selectSession(sessionId: string, ref: string): Promise<RemoteResult<KodoSessionAccount>>
    }
  }
}

export interface KodoSessionAccount {
  ref: string
  notice?: KodoAccountSwitch
}

function parseSessionId(value: unknown): string {
  if (typeof value !== 'string' || value.length === 0 || value.length > 512) throw new Error('Invalid session ID')
  return value
}

function parseSessionAccount(value: unknown): KodoSessionAccount {
  if (value === null || typeof value !== 'object') throw new Error('Invalid session account')
  const { ref, notice } = value as Record<string, unknown>
  return { ref: parseRef(ref), ...(notice === undefined ? {} : { notice: parseAccountSwitch(notice) }) }
}

const sessionIdCodec = { mode: 'strict' as const, typeSymbol: 'dsh-openkodo#SessionId',
  schema: { parse: parseSessionId }, create: () => ({ parse: parseSessionId }) }

const sessionAccountCodec = { mode: 'strict' as const, typeSymbol: 'dsh-openkodo#SessionAccount',
  schema: { parse: parseSessionAccount }, create: () => ({ parse: parseSessionAccount }) }

const sessionParameter = { name: 'sessionId', wire: 'sessionId', source: 'json' as const, codec: sessionIdCodec }

const commandCodec = { mode: 'strict' as const, typeSymbol: 'dsh-openkodo#AccountCommand',
  schema: { parse: parseAccountCommand }, create: () => ({ parse: parseAccountCommand }) }

const resultCodec = { mode: 'strict' as const, typeSymbol: 'dsh-openkodo#AccountCommandResult',
  schema: { parse: parseResult }, create: () => ({ parse: parseResult }) }

export const accountsRemote: TypertRemoteContribution = {
  package: 'dsh-openkodo', descriptors: [{ id: 'dsh-openkodo#openkodoAccounts/execute',
    service: 'openkodoAccounts', namespace: 'openkodoAccounts', method: 'execute', invocation: { kind: 'direct' },
    parameters: [{ name: 'command', wire: 'command', source: 'json', codec: commandCodec }], result: resultCodec }, {
    id: 'dsh-openkodo#openkodoAccounts/readSession',
    service: 'openkodoAccounts', namespace: 'openkodoAccounts', method: 'readSession', invocation: { kind: 'direct' },
    parameters: [sessionParameter], result: sessionAccountCodec,
  }, {
    id: 'dsh-openkodo#openkodoAccounts/selectSession',
    service: 'openkodoAccounts', namespace: 'openkodoAccounts', method: 'selectSession', invocation: { kind: 'direct' },
    parameters: [sessionParameter, { name: 'ref', wire: 'ref', source: 'json', codec: refCodec }], result: sessionAccountCodec,
  }],
}

export type SettingsWriteResult = 'applied' | 'rejected' | 'unknown'

/** A registry owns one contribution per package; mount all plugin endpoints together. */
export const kodoRemote: TypertRemoteContribution = {
  package: 'dsh-openkodo',
  descriptors: [...usageRemote.descriptors, ...modelsRemote.descriptors, ...accountsRemote.descriptors],
}

/** Default image budgets, overridable through the adapter configuration. */
export const DEFAULT_MAX_REQUEST_IMAGE_BYTES = 20 * 1024 * 1024

export const DEFAULT_REQUEST_IMAGE_PIXEL_BUDGET = 2048 * 2048

export const DEFAULT_REQUEST_IMAGE_MAX_BYTES = 1024 * 1024
