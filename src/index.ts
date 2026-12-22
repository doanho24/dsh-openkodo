/** Host plugin composition, route lifecycle and remote registration. */
import type {} from '@deepseek-ai/dsh-fs'
import type {} from '@deepseek-ai/dsh-settings'
import type {} from '@deepseek-ai/dsh-typert-registry'
import type { Context } from '@deepseek-ai/cordis'
import { launchEnvironmentOf } from '@deepseek-ai/dsh-launch-environment'
import { credentialRef } from '@deepseek-ai/dsh-credentials'
import {
  LlmError,
  resolveImageAttachmentAccess,
  type AdapterRegistrationHandle,
  type LlmModelDiscoveryRequest,
} from '@deepseek-ai/dsh-llm'
import { OpenKodoAdapter } from './adapter.ts'
import {
  DISPLAY_NAME,
  PROVIDER_ID,
  discoverCatalogModels,
  KodoModelsService,
  KodoCatalogManager,
} from './catalog.ts'
import {
  Config,
  readConfig,
  type LiveConfig,
  type OpenKodoConfig,
  installHostSettings,
  validateKodoConfig,
} from './config.ts'
import { KodoUsageService, KodoAccountManager, KodoAccountsService } from './accounts.ts'
import { resolveActiveKodoPlanCode } from './model-badge.ts'
import { accountsOf, accountRefOf, PROFILE_ENTRY_ID, SETTINGS_NAMESPACE, kodoRemote, type KodoFailureFacts, type KodoLastFailure, type KodoUnavailableModel } from './contracts.ts'
import { ProxyTransport } from './transport.ts'
import type { SessionId } from '@deepseek-ai/dsh-api-remotes/client'

declare module '@deepseek-ai/cordis' {
  interface Events {
    'api-session/removed'(sessionId: SessionId): void
    'loader/volatile-update'(paths: readonly (readonly string[])[]): void
  }
}

export { OpenKodoAdapter } from './adapter.ts'

export type { OpenKodoAdapterOptions, OpenKodoImageAccess, KodoAccountSettlement } from './adapter.ts'

export {
  DEFAULT_BASE_URL,
  DISPLAY_NAME,
  PROVIDER_ID,
  OpenKodoCatalog,
  discoverCatalogModels,
  readLiveModelIds,
} from './catalog.ts'

export { Config, PlainConfig, assertBaseURL } from './config.ts'

export { assertProxyURL } from './contracts.ts'

export type { OpenKodoConfig } from './config.ts'

export const name = 'llm-openkodo'

export const inject = ['llm']

/** Settings namespace this plugin installs and the Web page edits. */
export const NS = SETTINGS_NAMESPACE

/** Printable ASCII excluding space: the characters HTTP headers carry verbatim. */
const LEGAL_API_KEY = /^[\x21-\x7E]+$/

/**
 * Trim and validate a supplied API key locally instead of importing
 * `assertUsableApiKey` from `@deepseek-ai/dsh-llm`, which newer DSH builds remove.
 */
function assertUsableApiKey(raw: string, pkg: string, ref: string): string {
  const value = raw.trim()
  if (value.length === 0) {
    throw new LlmError(
      `${pkg}: the API key resolved from ${ref} is blank; set ${ref} to the raw key (the web Models page writes it) or export it in the launching environment`,
      'INVALID_CREDENTIAL',
    )
  }
  if (!LEGAL_API_KEY.test(value)) {
    throw new LlmError(
      `${pkg}: the API key resolved from ${ref} contains characters no HTTP header can carry; set ${ref} to the raw key alone (the web Models page writes it)`,
      'INVALID_CREDENTIAL',
    )
  }
  return value
}

/**
 * Register the route, model discovery and settings presentation for one mount.
 * The adapter re-reads live profile fields at every operation.
 */
export function apply(ctx: Context, raw?: OpenKodoConfig | LiveConfig): void {
  const config = raw && typeof raw.enabled === 'object' ? raw as LiveConfig : Config(raw)
  const entry = readConfig(config)
  // Self-contained misconfiguration fails at load; a bad stored value instead
  // refuses the write through the section's validate hook.
  validateKodoConfig(entry)
  const current = (): OpenKodoConfig => readConfig(config)

  const resolveApiKey = async (config: OpenKodoConfig = current()): Promise<string | undefined> => {
    // Compare through accountRefOf so a stray empty string keeps the default
    // reference's semantics instead of matching nothing.
    const ref = accountRefOf(config)
    if (!accountsOf(config).some(account => account.apiKeyEnv === ref)) {
      throw new LlmError('OpenKodo has no selected account', 'MISSING_CREDENTIAL')
    }
    const credentials = ctx.get('credentials')
    const hit = credentials !== undefined
      ? (await credentials.resolve(credentialRef(ref)))?.value
      // Without the seam the environment is the whole credential plane.
      : launchEnvironmentOf(ctx).get(ref)?.value
    if (hit !== undefined && hit.length > 0) return assertUsableApiKey(hit, name, ref)
    throw new LlmError(
      `llm-openkodo: no credential; the profile resolves ${ref}, which is not set — store ${ref} through the`
      + ' credentials service or export it',
      'MISSING_CREDENTIAL',
    )
  }
  registerKodoRemotes(ctx)
  const accountManager = new KodoAccountManager(current, ctx.logger)
  ctx.on('api-session/removed', sessionId => accountManager.removeSession(String(sessionId)))
  ctx.plugin(KodoAccountsService, { manager: accountManager })
  ctx.inject(['settings', 'credentials'], ready => {
    ready.effect(() => accountManager.connect(ready.settings, ready.credentials))
    // Fence edits made outside the manager so a stale fallback cannot settle after A -> C -> A.
    ready.on('settings/document-updated', ns => { if (ns === PROFILE_ENTRY_ID) accountManager.settingsChanged() })
  })
  const transport = new ProxyTransport()
  ctx.effect(() => () => transport.dispose())
  ctx.plugin(KodoUsageService, {
    baseURL: () => current().baseURL,
    proxyURL: () => current().proxyURL,
    transport,
    resolveApiKey: (ref?: string) => resolveApiKey({ ...current(), apiKeyEnv: ref ?? current().apiKeyEnv }),
    activeRef: () => accountRefOf(current()),
    accountRefs: () => accountsOf(current()).map(account => account.apiKeyEnv),
    lastSwitch: () => accountManager.lastSwitch(),
    lastFailure: () => lastFailure,
    sessions: () => ctx.get('sessions'),
  })
  const logger = {
    fallback: ({ url, error }: { url: string; error: unknown; kept: number }): void => {
      ctx.logger.warn(`llm-openkodo: could not refresh ${url}; using last-known model data (${String(error)})`)
    },
    omitted: (ids: readonly string[]): void => {
      ctx.logger.warn(`llm-openkodo: gateway models with unusable declarations: ${ids.join(', ')}`)
    },
  }
  let registration: AdapterRegistrationHandle | undefined
  /** Bounded, per-(model, reason) de-duplication for dropped-setting warnings. */
  const warnedModelSettings = new Set<string>()
  const refreshPickers = (): void => {
    registration?.replace([PROVIDER_ID])
  }
  let callSequence = 0
  const catalogs = new KodoCatalogManager({
    transport, onFallback: logger.fallback, onOmitted: logger.omitted,
    onWarning: warning => { ctx.logger.warn(`llm-openkodo: ${warning}`) },
    onRefresh: refreshPickers,
    resolveApiKey: config => resolveApiKey(config),
  })
  // Models the gateway advertises but refused to serve, keyed by model id. The
  // listing reads this so a refused model explains itself instead of failing
  // every time the reader picks it.
  const unavailableModels = new Map<string, KodoUnavailableModel>()
  let lastFailure: KodoLastFailure | undefined
  const adapterOptions = {
    transport,
    allowances: async () => {
      const usage = ctx.get('openkodoUsage') as { readAllowances?: () => Promise<import('./contracts.ts').KodoAllowances> } | undefined
      return usage?.readAllowances?.()
    },
    accountUsage: async () => {
      const usage = ctx.get('openkodoUsage') as { read?: () => Promise<import('./contracts.ts').KodoUsage> } | undefined
      try {
        return await usage?.read?.()
      } catch {
        return undefined
      }
    },
    // Cost a stream the gateway did not price: the catalog is the only source of
    // tariffs, and a request must never trigger a refresh to read one.
    priceOf: (modelId: string) => catalogs.forConfig(current()).current()?.details.get(modelId)?.price,
    config: () => current(),
    resolveApiKey,
    accountGeneration: () => accountManager.capture(),
    sessionAccount: (sessionId: string, config: OpenKodoConfig) => accountManager.captureSession(sessionId, config),
    nextCallSequence: () => ++callSequence,
    onAccountSettled: (event: import('./adapter.ts').KodoAccountSettlement) => { accountManager.settle(event) },
    imageAccess: {
      resolveAttachments: () => ctx.get('attachments'),
      resolveImageAccess: (attachments: import('@deepseek-ai/dsh-attachment').AttachmentStore, ref: import('@deepseek-ai/dsh-attachment').ImageAttachmentRef) => resolveImageAttachmentAccess(
        attachments,
        hostPath => ctx.get('fs')?.processPathFromHostPath(hostPath),
        ref,
      ),
    },
    onReplayDegrade: (reason: string) => {
      ctx.logger.warn(`llm-openkodo: unusable replay state on assistant history; sending provider-neutral content (${reason})`)
    },
    // Configured thinking budgets are filtered/clamped instead of failing the
    // model; surface each distinct dropped setting once so a stale profile can
    // be fixed without per-request log spam.
    onModelWarning: (detail: { model: string; reason: string }) => {
      const key = detail.model + '\u0000' + detail.reason
      if (warnedModelSettings.has(key)) return
      if (warnedModelSettings.size >= 64) warnedModelSettings.clear()
      warnedModelSettings.add(key)
      ctx.logger.warn(`llm-openkodo: model "${detail.model}": ${detail.reason}`)
    },
    // The credits of one finished response patch the account's cached reading, so
    // the pool balance moves between quota polls instead of waiting for one.
    onRequestCredits: (detail: { ref: string; credits: import('./credits.ts').RequestCreditMicros }) => {
      const usage = ctx.get('openkodoUsage') as { recordRequestCredits?: (ref: string, credits: typeof detail.credits) => void } | undefined
      usage?.recordRequestCredits?.(detail.ref, detail.credits)
    },
    // A model the gateway advertises but refuses to serve (503
    // `provider_not_configured`) is a standing fact, not a transient outage:
    // record it so the Settings listing explains it and the next request is not
    // retried as if the provider had simply hiccuped.
    onModelUnavailable: (detail: KodoUnavailableModel) => {
      unavailableModels.set(detail.model, detail)
      ctx.logger.warn(`llm-openkodo: gateway cannot serve "${detail.model}": ${detail.reason}`)
    },
    // The same failure as structured facts: the console's provider status reads
    // them, and the log line keeps the parts a support ticket needs.
    onFailureFacts: (detail: { model: string; code: string; facts: KodoFailureFacts }) => {
      lastFailure = { ...detail.facts, model: detail.model, code: detail.code, at: Date.now() }
      const parts = [
        `${detail.model}: ${detail.code}`,
        detail.facts.status === undefined ? undefined : `HTTP ${detail.facts.status}`,
        detail.facts.upstreamCode === undefined ? undefined : `code ${detail.facts.upstreamCode}`,
        detail.facts.requestId === undefined ? undefined : `request ${detail.facts.requestId}`,
        detail.facts.retryable ? 'retryable' : 'not retryable',
        detail.facts.accountScoped ? 'account-scoped' : undefined,
        detail.facts.modelScoped ? 'model-scoped' : undefined,
        detail.facts.providerUnavailable ? 'provider unavailable' : undefined,
      ].filter((part): part is string => part !== undefined)
      ctx.logger.warn(`llm-openkodo: request failed (${parts.join('; ')})`)
    },
  }
  const adapter = new OpenKodoAdapter({ ...adapterOptions, catalog: config => catalogs.forConfig(config) })
  ctx.plugin(KodoModelsService, {
    catalog: () => catalogs.forConfig(current()),
    config: current,
    transport,
    resolveApiKey: config => resolveApiKey(config),
    onRefresh: refreshPickers,
    unavailable: () => unavailableModels,
  })
  // Besides the models a picker may show, the catalog badge is computed here:
  // the reader's badge switch and the active plan the badge is stated for
  // belong to what open pickers must reread as well.
  const pickerVisibilityOf = (): string => JSON.stringify([current().modelVisibility ?? {}, current().modelLimits ?? {},
    current().modelProtocols ?? {}, current().baseURL, current().proxyURL, current().showModelBadge !== false, resolveActiveKodoPlanCode(current())])
  let pickerVisibility = pickerVisibilityOf()
  const retryPolicyOf = (): string => JSON.stringify(current().retryPolicy ?? null)
  let retryPolicyKey = retryPolicyOf()
  /**
   * Serve the OpenKodo route only while it is enabled and a usable key exists.
   * `enabled` remains the master switch; a missing credential withdraws the
   * route without unloading the settings page.
   */
  const applyRoute = (configured: boolean): void => {
    const active = current().enabled && configured
    if (active && !registration) {
      try {
        registration = ctx.llm.registerAdapter([PROVIDER_ID], adapter)
        ctx.logger.info(`llm-openkodo: route "${PROVIDER_ID}" registered as ${DISPLAY_NAME}`)
      } catch (error) { ctx.logger.error(`llm-openkodo: not registering the "${PROVIDER_ID}" route (${String(error)})`) }
    } else if (!active && registration) {
      // Withdrawing the route only removes the provider; a request already
      // streaming through it keeps its iterator and is allowed to finish.
      registration()
      registration = undefined
      ctx.logger.info(`llm-openkodo: route "${PROVIDER_ID}" withdrawn`)
    }
  }
  let routeCheck = 0
  let selectedRef = accountRefOf(current())
  const syncRoute = (): void => {
    const check = ++routeCheck
    const config = current()
    accountManager.capture()
    const visibility = pickerVisibilityOf()
    const nextRetryPolicy = retryPolicyOf()
    const visibilityChanged = pickerVisibility !== visibility
    const retryPolicyChanged = retryPolicyKey !== nextRetryPolicy
    if (visibilityChanged) {
      pickerVisibility = visibility
      // Replacing the owned route notifies every session picker without a restart.
      refreshPickers()
    } else if (retryPolicyChanged) {
      // Re-capture providerRetryPolicy on the live route after settings updates.
      registration?.replace([PROVIDER_ID])
    }
    retryPolicyKey = nextRetryPolicy
    const credentials = ctx.get('credentials')
    const selected = accountRefOf(config)
    // A stored selection outranks the gateway's last rejection of it: choosing an
    // account back must try it again rather than skip it for the whole window.
    if (selected !== selectedRef) {
      selectedRef = selected
      adapter.forgetRejectedKey(selected)
    }
    const refs = accountsOf(config).map(account => account.apiKeyEnv)
    if (!config.enabled) { applyRoute(false); return }
    if (credentials === undefined) {
      applyRoute(refs.some(ref => {
        const value = launchEnvironmentOf(ctx).get(ref)?.value
        if (!value) return false
        try { return Boolean(assertUsableApiKey(value, name, ref)) } catch { return false }
      }))
      return
    }
    const checkCredential = async (ref: string): Promise<boolean> => {
      const info = await credentials.describe(credentialRef(ref))
      if (!info.configured) return false
      try { return Boolean(await resolveApiKey({ ...config, apiKeyEnv: ref })) }
      catch (error) {
        if (error instanceof LlmError && ['MISSING_CREDENTIAL', 'INVALID_CREDENTIAL'].includes(error.code)) return false
        throw error
      }
    }
    // One pending/unreadable account must not prevent another usable key from
    // activating the route. Only a completed, successful check of every account
    // can establish that no key is configured.
    let remaining = refs.length, usable = false, failed = false
    if (remaining === 0) applyRoute(false)
    for (const ref of refs) void checkCredential(ref).then(configured => {
      if (check !== routeCheck) return
      usable ||= configured
      if (usable) applyRoute(true)
    }).catch((error: unknown) => {
      failed = true
      if (check === routeCheck) ctx.logger.error(`llm-openkodo: credential check failed; keeping the previous route state (${String(error)})`)
    }).finally(() => {
      remaining--
      if (remaining === 0 && check === routeCheck && !usable && !failed) applyRoute(false)
    })
  }
  syncRoute()
  let undiscover: () => void = () => {}
  try {
    undiscover = ctx.llm.registerModelDiscovery(name, async (request: LlmModelDiscoveryRequest, signal?: AbortSignal) => {
      if (request.provider !== PROVIDER_ID && !isOfficialEndpoint(request.baseURL)) {
        throw new LlmError(
          'llm-openkodo discovers only OpenKodo endpoints; enter this provider\'s models by hand',
          'DISCOVERY_UNSUPPORTED',
        )
      }
      // `LlmModelDiscoveryRequest` carries no signal; the registration callback's
      // second argument is the caller's cancellation and is forwarded into the
      // shared snapshot waiter. Aborting cancels only this discovery caller —
      // the refresh itself continues for other readers and the next discovery.
      return discoverCatalogModels(catalogs.forConfig(current()), signal)
    })
  } catch (error: unknown) {
    // A duplicate mount may already own our discovery registration — the same
    // refusal the route registration above absorbs. The surviving mount keeps
    // serving discovery, and everything else this mount does keeps working.
    ctx.logger.error(`llm-openkodo: not registering model discovery for "${name}" (${String(error)})`)
  }
  ctx.effect(() => () => {
    registration?.()
    registration = undefined
    undiscover()
    // The shared ProxyTransport belongs to the Host effect registered above, and
    // the adapter knows not to dispose an injected transport.
    return adapter.dispose().then(() => {})
  })
  installHostSettings(ctx)
  ctx.on('loader/volatile-update', syncRoute)
  // A key stored or removed anywhere — the settings page's write-only control
  // included — flips the route's presence; the event names the reference.
  ctx.inject(['credentials'], (credentialsCtx) => {
    credentialsCtx.on('credentials/reference-updated', (ref) => {
      // A stored change to a reference outranks the gateway's last rejection
      // of it, so the very next request re-checks the new key.
      adapter.forgetRejectedKey(ref)
      if (accountsOf(current()).some(account => account.apiKeyEnv === ref)) { accountManager.credentialChanged(); syncRoute() }
    })
    // The seam becomes visible only once its provider is active, which can be
    // after this plugin applied: the boot-time call above then found no seam
    // and fell back to the environment. Sync again here so a credential
    // already stored in the seam registers the route at boot instead of
    // waiting for its next write.
    syncRoute()
  })
}

/** Register once per plugin mount, after either registry activation order. */
export function registerKodoRemotes(ctx: Context): void {
  ctx.inject(['typert'], scope => {
    scope.effect(() => {
      try {
        return scope.typert.register({ package: kodoRemote.package, face: 'host', schemas: [],
          model: { services: [], events: [], objects: [] }, invocations: kodoRemote.descriptors })
      } catch (error: unknown) {
        // A duplicate mount must not break the inject callback: the surviving
        // mount keeps serving the endpoints and this mount keeps working.
        scope.logger.error(`llm-openkodo: not registering the typert remotes (${String(error)})`)
        return () => {}
      }
    })
  })
}

function isOfficialEndpoint(raw: string | undefined): boolean {
  try {
    if (raw === undefined) return false
    return ['api.openkodo.ai', 'api.openkodo.dev'].includes(new URL(raw).hostname)
  } catch { return false }
}
