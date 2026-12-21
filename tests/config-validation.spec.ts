import { describe, expect, it } from 'vitest'
import { readFile } from 'node:fs/promises'
import { DEFAULT_CONFIG, PlainConfig, assertApiKeyEnv, assertBaseURL, validateKodoConfig } from '../src/config.ts'
import {
  KODO_PLANS,
  KODO_PROTOCOLS,
  MAX_THINKING_BUDGET_TOKENS,
  PROFILE_ENTRY_ID,
  SETTINGS_NAMESPACE,
  USAGE_DISPLAY_MODES,
  USAGE_PILL_STYLES,
  assertProxyURL,
  type OpenKodoConfig,
} from '../src/contracts.ts'

function config(patch: Partial<OpenKodoConfig> = {}): OpenKodoConfig {
  return { ...DEFAULT_CONFIG, ...patch }
}

describe('gateway base URL validation', () => {
  it('normalizes acceptable addresses without rewriting a custom prefix', () => {
    expect(assertBaseURL('https://gateway.example/v1/')).toBe('https://gateway.example/v1')
    expect(assertBaseURL('http://127.0.0.1:8080')).toBe('http://127.0.0.1:8080')
    expect(assertBaseURL('https://api.openkodo.dev/v1')).toBe('https://api.openkodo.dev/v1')
    // No legacy gateway migration: a prefix is the deployment's own.
    expect(assertBaseURL('https://gateway.example/openkodo/v1')).toBe('https://gateway.example/openkodo/v1')
  })

  it('rejects embedded credentials without echoing them', () => {
    let message = ''
    try {
      assertBaseURL('https://gateway-user:gateway-super-secret@gateway.example/v1')
    } catch (error) {
      message = String(error)
    }
    expect(message).toContain('must not embed credentials')
    expect(message).toContain('baseURL')
    expect(message).not.toContain('gateway-super-secret')
    expect(message).not.toContain('gateway-user:')
  })

  it.each([
    ['not-a-url', /is not a valid URL/],
    ['ftp://gateway.example/v1', /must be http or https/],
    ['https://gateway.example/v1?tenant=1', /must not carry a query or fragment/],
    ['https://gateway.example/v1#frag', /must not carry a query or fragment/],
  ])('keeps rejecting malformed %s', (address, expected) => {
    expect(() => assertBaseURL(address)).toThrow(expected)
  })

  it('does not echo a credential-like fragment from an unparseable URL', () => {
    let message = ''
    try {
      assertBaseURL('not a url gateway-user:gateway-super-secret@host')
    } catch (error) {
      message = String(error)
    }
    expect(message).toContain('[redacted URL]')
    expect(message).not.toContain('gateway-super-secret')
  })

  it('validateKodoConfig rejects a bad base URL before any request is built', () => {
    expect(() => validateKodoConfig(config({ baseURL: 'https://user:secret@gateway.example/v1' })))
      .toThrow(/baseURL must not embed credentials/)
    expect(() => validateKodoConfig(config())).not.toThrow()
  })
})

describe('proxy URL credentials', () => {
  it('keeps userinfo in proxy addresses and passes configuration validation', () => {
    const proxy = 'socks5://proxy-user:proxy%40pass@proxy.example:1080'
    expect(assertProxyURL(proxy)).toContain('proxy-user')
    expect(() => validateKodoConfig(config({ proxyURL: proxy }))).not.toThrow()
    expect(() => validateKodoConfig(config({ proxyURL: 'https://plain.example:8443' }))).not.toThrow()
    for (const bad of ['ftp://proxy.example', 'https://proxy.example/path', 'https://proxy.example?x=1']) {
      expect(() => validateKodoConfig(config({ proxyURL: bad }))).toThrow(/proxy address/)
    }
  })
})

describe('credential reference validation', () => {
  it('accepts a bare environment variable name and names the field otherwise', () => {
    expect(() => assertApiKeyEnv('OPENKODO_API_KEY')).not.toThrow()
    expect(() => assertApiKeyEnv('_A1')).not.toThrow()
    expect(() => assertApiKeyEnv('not a reference')).toThrow(/apiKeyEnv "not a reference" must be an environment variable name/)
    expect(() => assertApiKeyEnv('')).toThrow(/apiKeyEnv/)
    expect(() => PlainConfig({ apiKeyEnv: '' })).toThrow()
  })
})

describe('OpenKodo appearance and plan configuration', () => {
  it('defaults to the published tier and accepts any tier code', () => {
    expect(KODO_PLANS).toEqual(['lite', 'go', 'pro', 'max'])
    expect(DEFAULT_CONFIG.kodoPlan).toBe('go')
    expect(PlainConfig({}).kodoPlan).toBe('go')
    for (const plan of KODO_PLANS) expect(PlainConfig({ kodoPlan: plan }).kodoPlan).toBe(plan)
    // A tier the gateway adds later must survive validation; a closed list here
    // would fail the whole profile. The cost is that a well-formed typo is also
    // accepted — it only means estimates use the default pool, whereas rejecting
    // a real new tier made every account unusable.
    for (const code of ['enterprise', 'system', 'team-2027']) {
      expect(PlainConfig({ kodoPlan: code as never }).kodoPlan).toBe(code)
    }
    // Anything that is not a tier code is still refused.
    for (const kodoPlan of ['Go', '', 'a b', 'a'.repeat(33), '../etc', true, 1]) {
      expect(() => PlainConfig({ kodoPlan: kodoPlan as never }), JSON.stringify(kodoPlan)).toThrow()
    }
  })

  it('accepts only the published usage display modes and pill styles', () => {
    expect(DEFAULT_CONFIG).toMatchObject({
      usageDisplay: 'auto', usagePillStyle: 'badge', usagePillBorder: true,
      showModelBadge: true, showSidebarQuota: false, sidebarEntry: false, enabled: true,
    })
    for (const mode of USAGE_DISPLAY_MODES) expect(PlainConfig({ usageDisplay: mode }).usageDisplay).toBe(mode)
    for (const style of USAGE_PILL_STYLES) expect(PlainConfig({ usagePillStyle: style }).usagePillStyle).toBe(style)
    for (const bad of ['classic', 'system', 'Native', '', true]) {
      expect(() => PlainConfig({ usagePillStyle: bad as never }), JSON.stringify(bad)).toThrow()
    }
  })

  it('accepts the three wire protocols per model and nothing else', () => {
    expect(KODO_PROTOCOLS).toEqual(['openai-completions', 'openai-responses', 'anthropic-messages'])
    expect(PlainConfig({}).modelProtocols).toEqual({})
    expect(PlainConfig({ modelProtocols: { 'deepseek-v4.1-flash': 'anthropic-messages' } }).modelProtocols)
      .toEqual({ 'deepseek-v4.1-flash': 'anthropic-messages' })
    for (const protocol of ['google-generative-ai', 'messages', '', 1]) {
      expect(() => PlainConfig({ modelProtocols: { model: protocol as never } }), JSON.stringify(protocol)).toThrow()
    }
  })
})

describe('per-model default reasoning', () => {
  it('preserves inherited, cleared and explicitly selected levels across a profile round trip', () => {
    expect(PlainConfig({ modelLimits: { old: { maxTokens: 1024 } } }).modelLimits.old)
      .not.toHaveProperty('defaultReasoningEffort')
    for (const defaultReasoningEffort of [null, 'off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max', 'budget:1', `budget:${MAX_THINKING_BUDGET_TOKENS}`]) {
      const modelLimits = { model: { defaultReasoningEffort } }
      expect(PlainConfig(JSON.parse(JSON.stringify(PlainConfig({ modelLimits })))).modelLimits).toEqual(modelLimits)
    }
  })

  it('rejects raw wire IDs, malformed choices and out-of-range budgets', () => {
    for (const value of ['none', 'on', 'HIGH', '', 'future', 'budget:0', 'budget:01', 'budget:-1', 'budget:1.5',
      `budget:${MAX_THINKING_BUDGET_TOKENS + 1}`, 'budget:99999999999999999999', true, 42]) {
      expect(() => PlainConfig({ modelLimits: { model: { defaultReasoningEffort: value as never } } }), String(value)).toThrow()
    }
  })
})

describe('thinking budget bounds', () => {
  it('accepts the schema ceiling and rejects values outside it', () => {
    expect(PlainConfig({ modelLimits: { model: { thinkingBudgets: [MAX_THINKING_BUDGET_TOKENS] } } })
      .modelLimits.model?.thinkingBudgets).toEqual([MAX_THINKING_BUDGET_TOKENS])
    expect(() => PlainConfig({ modelLimits: { model: { thinkingBudgets: [MAX_THINKING_BUDGET_TOKENS + 1] } } }))
      .toThrow()
    for (const tokens of [0, -1, 1.5, NaN]) {
      expect(() => PlainConfig({ modelLimits: { model: { thinkingBudgets: [tokens] } } })).toThrow()
    }
  })

  it('keeps an explicit null limit as the catalog selection', () => {
    expect(PlainConfig({ modelLimits: { model: null } }).modelLimits).toEqual({ model: null })
    expect(PlainConfig({ modelLimits: { model: { contextWindow: null, maxTokens: 4096 } } }).modelLimits)
      .toEqual({ model: { contextWindow: null, maxTokens: 4096 } })
  })
})

describe('profile entry identity', () => {
  it('keeps the settings row id in sync with the shipped profile patch entry', async () => {
    const patch = await readFile(new URL('../cordis.patch.yml', import.meta.url), 'utf8')
    const ids = [...patch.matchAll(/^\s*-\s*id:\s*(\S+)\s*$/gm)].map(match => match[1])
    // DSH settings addresses rows by Loader profile entry id (entry.options.id),
    // so the constant must track the shipped patch entry, not the service name.
    expect(ids).toContain(PROFILE_ENTRY_ID)
    expect(PROFILE_ENTRY_ID).toBe('openkodo')
    expect(PROFILE_ENTRY_ID).not.toBe(SETTINGS_NAMESPACE)
    expect(SETTINGS_NAMESPACE).toBe('llm-openkodo')
  })
})

describe('retry policy configuration', () => {
  it('defaults to normal mode with a 300s maxDelayMs cap so DSH retries within the whole upstream retry range', () => {
    expect(DEFAULT_CONFIG.retryPolicy).toEqual({
      mode: 'normal',
      maxRetries: 5,
      retryableCodes: ['EMPTY_RESPONSE', 'RATE_LIMIT', 'SERVER', 'TIMEOUT', 'TRANSPORT'],
      backoff: {
        initialDelayMs: 500,
        maxDelayMs: 300_000,
        jitterRatio: 0.1,
      },
    })
    expect(PlainConfig({}).retryPolicy).toEqual(DEFAULT_CONFIG.retryPolicy)
  })

  it('accepts valid normal and always retry policies and rejects invalid bounds', () => {
    expect(() => validateKodoConfig(config({
      retryPolicy: { mode: 'normal', maxRetries: 3, backoff: { initialDelayMs: 1000, maxDelayMs: 45_000, jitterRatio: 0.2 } },
    }))).not.toThrow()
    expect(() => validateKodoConfig(config({
      retryPolicy: { mode: 'always', backoff: { initialDelayMs: 500, maxDelayMs: 60_000, jitterRatio: 0 } },
    }))).not.toThrow()
    for (const bad of [
      { mode: 'normal', maxRetries: -1 },
      { mode: 'normal', retryableCodes: [] },
      { mode: 'normal', backoff: { initialDelayMs: 0, maxDelayMs: 30_000 } },
      { mode: 'normal', backoff: { initialDelayMs: 1000, maxDelayMs: 500 } },
      { mode: 'always', backoff: { maxDelayMs: 0 } },
      { mode: 'always', backoff: { jitterRatio: 1.5 } },
    ] as const) {
      expect(() => validateKodoConfig(config({ retryPolicy: bad as never }))).toThrow()
    }
  })
})
