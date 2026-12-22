/** Live profile configuration, validation and settings presentation. */
import z from '@deepseek-ai/schemastery'
import type {} from '@deepseek-ai/dsh-settings'
import { RetryPolicySchema, resolveRetryPolicy } from '@deepseek-ai/dsh-llm'
import { MAX_TIMER_DELAY_MS } from '@deepseek-ai/dsh-timeout'
import {
  DEFAULT_MAX_REQUEST_IMAGE_BYTES,
  DEFAULT_REQUEST_IMAGE_MAX_BYTES,
  DEFAULT_REQUEST_IMAGE_PIXEL_BUDGET,
  DEFAULT_BASE_URL,
  DEFAULT_USAGE_DISPLAY,
  USAGE_DISPLAY_MODES,
  DEFAULT_USAGE_PILL_STYLE,
  USAGE_PILL_STYLES,
  DEFAULT_USAGE_PILL_BORDER,
  DEFAULT_SHOW_MODEL_BADGE,
  DEFAULT_KODO_PLAN,
  KODO_PLAN_CODE_PATTERN,
  KODO_PROTOCOLS,
  REASONING_CHOICE_PATTERN,
  ACCOUNT_REF_PATTERN,
  DEFAULT_ACCOUNT_REF,
  MAX_ACCOUNTS,
  MAX_THINKING_BUDGET_TOKENS,
  defaultKodoRetryPolicy,
  type OpenKodoConfig,
  assertProxyURL,
  assertAccounts,
} from './contracts.ts'
import type { Context } from '@deepseek-ai/cordis'

export type { OpenKodoConfig, OpenKodoModelLimit, OpenKodoModelLimits } from './contracts.ts'

/** Environment variable resolving the OpenKodo API key. */
export const DEFAULT_API_KEY_ENV = DEFAULT_ACCOUNT_REF

/** Successful refresh lifetime; failed refreshes retry sooner and explicit discovery revalidates immediately. */
export const DEFAULT_REFRESH_MINUTES = 60

/** Default maximum idle interval while a stream read is outstanding. */
export const DEFAULT_STREAM_IDLE_TIMEOUT_MS = 300_000

export const DEFAULT_REQUEST_PREPARATION_TIMEOUT_MS = 60_000

export const DEFAULT_REQUEST_TIMEOUT_MS = 30 * 60_000

/** Runtime schema for {@link OpenKodoConfig}. */
const fields = {
  enabled: z.boolean().default(true),
  // The console page is opt-in: a plugin install must not grow the sidebar.
  sidebarEntry: z.boolean().default(false),
  usageDisplay: z.union(USAGE_DISPLAY_MODES.map(mode => z.const(mode))).default(DEFAULT_USAGE_DISPLAY),
  showSidebarQuota: z.boolean().default(false),
  showModelBadge: z.boolean().default(DEFAULT_SHOW_MODEL_BADGE),
  usagePillStyle: z.union(USAGE_PILL_STYLES.map(style => z.const(style))).default(DEFAULT_USAGE_PILL_STYLE),
  usagePillBorder: z.boolean().default(DEFAULT_USAGE_PILL_BORDER),
  // A tier code, not a closed list: a plan the gateway adds later has to survive
  // a settings round trip instead of failing the whole profile's validation.
  kodoPlan: z.string().pattern(KODO_PLAN_CODE_PATTERN).default(DEFAULT_KODO_PLAN),
  modelVisibility: z.dict(z.boolean().required()).default({}),
  // A bare environment variable name: an empty string would otherwise pass the
  // schema, then never match any account (accountRefOf normalizes it away) and
  // silently deregister the route while the default credential still resolves.
  apiKeyEnv: z.string().role('credential-ref').pattern(ACCOUNT_REF_PATTERN).default(DEFAULT_API_KEY_ENV),
  accounts: z.union([z.const(null), z.array(z.object({
    id: z.string().required(), name: z.string().required(),
    apiKeyEnv: z.string().role('credential-ref').pattern(ACCOUNT_REF_PATTERN).required(),
    plan: z.string().pattern(KODO_PLAN_CODE_PATTERN),
  })).max(MAX_ACCOUNTS)]).default(null),
  autoSwitch: z.boolean().default(false),
  // Settings rebuild and serialize this schema before sending it to clients.
  // Keep it data-only: a rehydrated transform loses its callback on forwarding.
  baseURL: z.string().default(DEFAULT_BASE_URL),
  proxyURL: z.string().default(''),
  refreshMinutes: z.number().step(1).min(1).max(7 * 24 * 60).default(DEFAULT_REFRESH_MINUTES),
  streamIdleTimeoutMs: z.number().min(Number.MIN_VALUE).max(MAX_TIMER_DELAY_MS).default(DEFAULT_STREAM_IDLE_TIMEOUT_MS),
  requestPreparationTimeoutMs: z.number().step(1).min(1).max(MAX_TIMER_DELAY_MS).default(DEFAULT_REQUEST_PREPARATION_TIMEOUT_MS),
  requestTimeoutMs: z.number().step(1).min(1).max(MAX_TIMER_DELAY_MS).default(DEFAULT_REQUEST_TIMEOUT_MS),
  retryPolicy: RetryPolicySchema.default(defaultKodoRetryPolicy()),
  maxImages: z.number().step(1).min(1).max(Number.MAX_SAFE_INTEGER),
  // The image defaults are the generic pi-ai adapter's: one normalized
  // request image fits the budget, and fifteen of them fit the payload cap.
  maxRequestImageBytes: z.number().step(1).min(1).default(DEFAULT_MAX_REQUEST_IMAGE_BYTES),
  requestImagePixelBudget: z.number().step(1).min(1).default(DEFAULT_REQUEST_IMAGE_PIXEL_BUDGET),
  requestImageMaxBytes: z.number().step(1).min(1).default(DEFAULT_REQUEST_IMAGE_MAX_BYTES),
  // null explicitly selects catalog values, overriding even inherited profile limits.
  modelLimits: z.dict(z.union([z.const(null), z.object({
    contextWindow: z.union([z.const(null), z.number().step(1).min(1).max(Number.MAX_SAFE_INTEGER)]),
    maxTokens: z.union([z.const(null), z.number().step(1).min(1).max(Number.MAX_SAFE_INTEGER)]),
    defaultReasoningEffort: z.union([z.const(null), z.string().pattern(REASONING_CHOICE_PATTERN)]),
    thinkingBudgets: z.union([z.const(null), z.array(z.number().step(1).min(1).max(MAX_THINKING_BUDGET_TOKENS).required()).max(16)]),
  })])).default({}),
  modelProtocols: z.dict(z.union(KODO_PROTOCOLS.map(protocol => z.const(protocol))).required()).default({}),
  // Trailers need undici's dispatcher API, so this switch also selects the transport.
  requestCredits: z.boolean().default(false),

}

/** Plain configuration values used by validation and direct adapter consumers. */
export const PlainConfig: z<OpenKodoConfig> = z.object(fields)

/** Derive defaults from the same schema used by persisted profile settings. */
export const DEFAULT_CONFIG: Readonly<OpenKodoConfig> = PlainConfig()

/** The Loader retains these references when profile fields change. */
export type LiveConfig = { [K in keyof OpenKodoConfig]-?: { get(): OpenKodoConfig[K] } }

/**
 * Every declared field is a live reference: the Loader hands the plugin
 * accessors and keeps updating them when profile fields change, so a settings
 * write reaches the next request without a restart. No field is hidden: the
 * custom Web settings section owns its own controls and the native form keeps
 * the whole schema.
 */
export const Config = z.object(Object.fromEntries(
  Object.entries(fields).map(([key, schema]) => [key, schema.volatile()]),
)) as z<Partial<OpenKodoConfig>, LiveConfig>

/** Keep the Loader's references: reparsing them would detach live updates. */
export function readConfig(config: LiveConfig): OpenKodoConfig {
  // Schemastery preserves unknown profile fields as plain values. Only the
  // fields declared above are volatile references owned by this plugin.
  const read = (key: keyof OpenKodoConfig): unknown => {
    const ref = config[key] as { get?: () => unknown } | unknown
    // A profile written before a field existed has no live reference for it, and
    // a plain value carries no `get`. Reading through the defaults keeps the
    // mounted plugin working instead of throwing on the first request — which a
    // swallowed observer would turn into "this feature silently does nothing".
    if (ref !== null && typeof ref === 'object' && typeof (ref as { get?: unknown }).get === 'function') {
      return (ref as { get: () => unknown }).get()
    }
    return ref === undefined ? DEFAULT_CONFIG[key] : ref
  }
  return Object.fromEntries((Object.keys(fields) as Array<keyof OpenKodoConfig>)
    .map(key => [key, read(key)])) as unknown as OpenKodoConfig
}

/**
 * Render a base URL for an error message without URL credentials, query or
 * fragment. A string URL cannot carry header secrets, but `user:password@` is
 * exactly the input these diagnostics must never echo; an unparseable string
 * that mentions `@` is therefore replaced with a placeholder.
 * @param raw - the user-supplied base URL.
 * @returns the safe display form.
 */
function diagnosticBaseURL(raw: string): string {
  try {
    const url = new URL(raw)
    url.username = ''
    url.password = ''
    url.search = ''
    url.hash = ''
    return url.href
  } catch {
    return raw.includes('@') ? '[redacted URL]' : raw
  }
}

/**
 * Accept only an http(s) base without embedded credentials, query or fragment.
 * Runs at load for the composition layer and as the settings section's write
 * validator, so a bad URL fails where it is written, never at first request.
 * Credentials never belong in this URL: `fetch` rejects such URLs outright and
 * any failure diagnostic could otherwise carry them, so the value is refused
 * before it can reach a request or a log line.
 * @param raw - the configured base URL.
 * @returns the configured base URL without trailing slashes.
 */
export function assertBaseURL(raw: string): string {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new Error(`llm-openkodo: baseURL "${diagnosticBaseURL(raw)}" is not a valid URL`)
  }
  if (url.username || url.password) {
    throw new Error('llm-openkodo: baseURL must not embed credentials; remove the user:password@ part')
  }
  const display = diagnosticBaseURL(raw)
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error(`llm-openkodo: baseURL "${display}" must be http or https`)
  }
  if (url.search.length > 0 || url.hash.length > 0) {
    throw new Error(`llm-openkodo: baseURL "${display}" must not carry a query or fragment`)
  }
  return url.toString().replace(/\/+$/, '')
}

/**
 * Reject a selected credential reference that is not a bare environment
 * variable name. The schema pattern above fails the composition layer and the
 * settings write; this assert gives the load and validate paths a message that
 * names the field, instead of schemastery's generic regexp complaint.
 * @param raw - the configured credential reference.
 */
export function assertApiKeyEnv(raw: string): void {
  if (!ACCOUNT_REF_PATTERN.test(raw)) {
    throw new Error(`llm-openkodo: apiKeyEnv "${raw}" must be an environment variable name ([A-Za-z_][A-Za-z0-9_]*)`)
  }
}

export function validateKodoConfig(value: OpenKodoConfig): void {
  assertBaseURL(value.baseURL)
  assertProxyURL(value.proxyURL)
  assertApiKeyEnv(value.apiKeyEnv)
  assertAccounts(value.accounts, value.apiKeyEnv)
  if (value.retryPolicy !== undefined) {
    resolveRetryPolicy(value.retryPolicy, 'llm-openkodo.retryPolicy')
  }
}

/**
 * Install the plugin's settings presentation and write validator.
 *
 * The Web settings section owns its own controls, so the namespace opts out of
 * the generated form (`auto: false`) while DSH profile forms still edit the
 * live Config fields directly. `internal/config` validates a write before it is
 * persisted, so a bad URL or reference fails where it is written.
 * @param ctx - the plugin mount context.
 */
export function installHostSettings(ctx: Context): void {
  ctx.inject(['settings'], settingsCtx => {
    settingsCtx.effect(() => settingsCtx.settings.configure({ auto: false }, ctx.fiber))
  })
  ctx.on('internal/config', (fiber, next) => {
    const value = next()
    if (fiber !== ctx.fiber) return value
    const raw = value as { apiKeyEnv?: unknown }
    if (typeof raw.apiKeyEnv === 'string') assertApiKeyEnv(raw.apiKeyEnv)
    validateKodoConfig(PlainConfig(value))
    return value
  })
}
