/** Browser registration for settings, the sidebar page, conversation usage and quota. */
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-model-selection/client'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type { Context as ClientContext, Context } from '@deepseek-ai/cordis'
import type { ConfigForm } from '@deepseek-ai/dsh-client-ui-settings/client'
import { createElement, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  DEFAULT_SHOW_MODEL_BADGE,
  PROFILE_ENTRY_ID,
  type ConnectionProbeInput,
  type ConnectionProbeResult,
  type KodoModelCatalog,
  type KodoSessionUsage,
  type KodoUsage,
  type KodoSessionAccount,
  kodoRemote,
  accountsOf,
} from '../contracts.ts'
import type { SessionId } from '@deepseek-ai/dsh-api-remotes/client'
import { OpenKodoSection, type OpenKodoSectionInjected } from './Section.tsx'
import { KodoRowIcon } from './KodoMark.tsx'
import { KodoPage } from './pages/Page.tsx'
import { setPageTab } from './pages/nav.ts'
import type { PageInjected, PageReaders, PageTab } from './pages/types.ts'
import { PAGE_PANEL_ID, PAGE_SIDEBAR_ORDER, SETTINGS_SECTION_ID, type KodoLayoutService } from './host-slots.ts'
import { installSettingsNavIcon } from './settings-nav-icon.tsx'
import { ModelLabel } from './ModelLabel.tsx'
import { createSharedModelCatalog, type SharedModelCatalog } from './model-catalog-store.ts'
import { createSharedUsageStore, type SharedUsageStore } from './usage-store.ts'
import {
  OpenKodoSectionController,
  type OpenKodoSettings,
  type ExecuteAccountCommand,
} from './controller.ts'
import { de, en, es, fr, ja, zh, type OpenKodoKey } from './presentation.ts'
import { UsagePill, SidebarQuota, type UsagePillProps } from './UsagePill.tsx'
import { createSnapshotStore } from '@deepseek-ai/dsh-client-store'

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface SlotMap {
    'sidebar.footer.action': { kind: 'list'; scope: 'root'; owner: { wide: boolean } }
  }

  interface LocaleNamespaceMap {
    /** The OpenKodo settings page and console page copy. */
    'settings.openkodo': keyof typeof en
  }
}

/** Dictionary namespace owned by this plugin. */
const NS = 'settings.openkodo'

export type { OpenKodoSectionProps } from './Section.tsx'

export type { OpenKodoSectionState, OpenKodoSettings } from './controller.ts'

export { OPENKODO_NS } from './controller.ts'

export type { OpenKodoKey } from './presentation.ts'

export { PAGE_PANEL_ID, PAGE_SIDEBAR_ORDER } from './host-slots.ts'

export type { PageTab } from './pages/types.ts'

/** Re-exported so the host page id and the navigation helper stay discoverable. */
export { setPageTab } from './pages/nav.ts'

/**
 * Required top-level services (cordis fiber inject): the slot ledger, the locale
 * registry, the remote transport and the credential describe namespace. The
 * settings/model namespaces, `layout` and `configForms` are mounted later with
 * their own `ctx.inject` waits, and every target slot is reached through
 * `slots.inject()`, whose declaration order relative to this one is not
 * constrained.
 */
export const inject = ['slots', 'locale', 'remote', 'remote.credentials']

/**
 * Register the settings section and the console page once their slots are on
 * the ledger, and keep the credential badge fresh on Host-reported key changes
 * written from any surface.
 * @param ctx - client root context.
 */
export function apply(ctx: ClientContext): void {
  // The batch form is typed to the declared namespace's own language set
  // (`en` | `zh`), which the merge table sizes for two languages. Chinese and
  // English go through it; every additional language registers one tag at a
  // time, the form the locale service documents for language packs.
  ctx.effect(() => {
    const disposers = [
      ctx.locale.register(NS, { zh, en }),
      ctx.locale.register(NS, 'ja', ja),
      ctx.locale.register(NS, 'de', de),
      ctx.locale.register(NS, 'fr', fr),
      ctx.locale.register(NS, 'es', es),
    ]
    return () => { for (const dispose of disposers) dispose() }
  }, 'llm-openkodo: copy dictionaries')
  const modelsReady = ctx.remote.$mount(kodoRemote)
  ctx.effect(async () => await modelsReady)
  ctx.inject(['configForms', 'remote.openkodoModels'], child => {
    mountSettings(child, child.configForms.get<OpenKodoSettings>(PROFILE_ENTRY_ID), modelsReady)
  })
}

function mountSettings(ctx: ClientContext, scope: ConfigForm<OpenKodoSettings>, modelsReady: Promise<unknown>): void {
  const executeAccountCommand = accountCommands(ctx)
  const endpointKey = (): string => {
    const value = scope.getSnapshot().value
    return JSON.stringify([value?.baseURL ?? '', value?.proxyURL ?? ''])
  }
  // One reader set feeds every surface: the composer pill, the sidebar quota
  // card and the console page must agree on definitions and error shapes.
  const { readers, usageStore } = createPageReaders(ctx, endpointKey)
  // The layout service arrives with the shell plugin; the page's navigation is
  // a no-op until it does (and on hosts that never compose a sidebar).
  let layout: KodoLayoutService | undefined
  ctx.inject(['layout'], child => { layout = (child as unknown as { layout: KodoLayoutService }).layout })
  ctx.effect(() => () => { layout = undefined }, 'llm-openkodo: layout release')
  const openPage = (tab: PageTab = 'overview'): void => {
    setPageTab(tab)
    try {
      layout?.selectPanel(PAGE_PANEL_ID)
    } catch {
      // The host rejects ids that are not registered yet (for example while the
      // page's slot is still declaring). The tab choice is kept for the next open.
    }
  }
  let readAccount: ((ref: string) => Promise<KodoUsage>) | undefined
  ctx.inject(['remote.openkodoUsage'], ready => {
    readAccount = async ref => {
      const shared = usageStore()
      if (shared) return shared.readAccount(ref, true)
      const result = await (ready as ClientContext).remote.openkodoUsage.readAccount(ref)
      if (!result.ok) throw result.error
      return result.value
    }
  })
  const readModelsCatalog = async (): Promise<KodoModelCatalog> => {
    await modelsReady
    const result = await ctx.remote.openkodoModels.read()
    if (!result.ok) throw result.error
    sharedCatalog.publish(result.value, endpointKey())
    return result.value
  }
  const probeConnection = async (input: ConnectionProbeInput): Promise<ConnectionProbeResult> => {
    await modelsReady
    const probe = (ctx.remote.openkodoModels as {
      probe?: (arg: ConnectionProbeInput) => Promise<import('@deepseek-ai/dsh-typert-protocol').RemoteResult<ConnectionProbeResult>>
    }).probe
    if (typeof probe !== 'function') throw new Error('Connection probe is unavailable in this session')
    const result = await probe(input)
    if (!result.ok) throw result.error
    return result.value
  }
  const sharedCatalog = createSharedModelCatalog(readModelsCatalog)
  const controller = new OpenKodoSectionController(scope, ctx, async () => {
    await modelsReady
    const result = await ctx.remote.openkodoModels.read()
    if (result.ok) sharedCatalog.publish(result.value, endpointKey())
    return result
  }, async ref => {
    await modelsReady
    // A session without the usage namespace cannot read a quota; say so instead
    // of reaching for a context that never injected it.
    if (readAccount === undefined) throw new Error('OpenKodo account usage is unavailable in this session')
    return readAccount(ref)
  }, executeAccountCommand)
  ctx.effect(() => () => controller.dispose())
  const t = ctx.locale.bind(NS) as OpenKodoSectionInjected['t']
  const localeOf = (): string => ctx.locale.getLocale().active
  // The settings dialog's nav row: the host icon seat when this host has one
  // (DSH 0.2.2+), the DOM stand-in for older shells. Both read the same label.
  installSettingsNavIcon(ctx, () => t('nav'))
  registerModelLabel(ctx, scope, sharedCatalog, localeOf, t)
  // The page's own slot face always offers navigation: it only mounts while the
  // host already shows the page.
  const pageInjected = (): PageInjected => ({ ...controller.inject(), t, getLocale: localeOf, readers, openPage, probeConnection })
  // The settings dialog keeps its full section; the extra openPage seat lets it
  // hand the user to the console page without coupling Section to the layout.
  // It is only offered while the opt-in sidebar entry is registered, so the
  // button and every other shortcut disappear together with the entry.
  let pageRegistered: () => boolean = () => false
  const injected = (): OpenKodoSectionInjected => ({
    ...controller.inject(), t, getLocale: localeOf, probeConnection,
    ...(pageRegistered() ? { openPage } : {}),
    ...(readers.readAllowances ? { readAllowances: readers.readAllowances } : {}),
  })
  pageRegistered = registerSidebarPage(ctx, pageInjected, () => layout, scope)
  // The composer pill has no client API that opens the shell-owned settings
  // dialog, so a cold-start popover hands the reader to the account surface this
  // plugin owns: the console page's Accounts tab.
  const openAccountSettings = (): boolean => {
    if (!pageRegistered()) return false
    openPage('accounts')
    return true
  }
  registerUsagePill(ctx, scope, undefined, readers, readModelsCatalog, sharedCatalog, openAccountSettings)

  ctx.effect(() => {
    const refresh = (ref: string): void => {
      usageStore()?.invalidate(ref)
      controller.refreshCredential(ref)
    }
    const dispose = ctx.remote.$on('credentials/reference-updated', refresh)
    /* v8 ignore next -- fiber teardown never runs in unit tests */
    return () => { dispose() }
  }, 'llm-openkodo: pushed credential invalidations')

  ctx.slots.inject('settings.section', () => ctx.slots.register({
    name: 'settings.section',
    id: SETTINGS_SECTION_ID,
    // Distinct from other model-provider plugins so the visible order never
    // depends on which plugin loaded first.
    order: 21,
    label: () => t('nav'),
    inject: injected,
  }, OpenKodoSection))
}

/**
 * Bind the usage readers once for every surface. A missing namespace leaves the
 * matching reader undefined, so the page and the pill degrade to their own
 * unavailable notices instead of failing registration.
 * @param ctx - client root context.
 * @returns the mutable reader set (filled when the namespace mounts).
 */
function createPageReaders(
  ctx: ClientContext,
  endpointKey?: () => string,
): { readers: PageReaders; usageStore: () => SharedUsageStore | undefined } {
  const readers: PageReaders = {}
  let sharedUsage: SharedUsageStore | undefined
  ctx.inject(['remote.openkodoUsage'], usageScope => {
    const remote = (usageScope as ClientContext).remote
    const store = createSharedUsageStore({
      readActive: async () => {
        const result = await remote.openkodoUsage.read()
        if (!result.ok) throw result.error
        return result.value
      },
      readAccount: async (ref: string) => {
        const result = await remote.openkodoUsage.readAccount(ref)
        if (!result.ok) throw result.error
        return result.value
      },
      ...(endpointKey ? { endpointKey } : {}),
    })
    sharedUsage = store
    readers.readUsage = (force?: boolean) => store.readActive(force)
    readers.readAccountUsage = (ref: string, force?: boolean) => store.readAccount(ref, force)
    readers.readAllowances = async () => {
      const result = await remote.openkodoUsage.readAllowances()
      if (!result.ok) throw result.error
      return result.value
    }
    readers.readSessionUsage = async (sessionId: string) => {
      const result = await remote.openkodoUsage.readSessionUsage(sessionId)
      if (!result.ok) throw result.error
      return result.value
    }
  })
  return { readers, usageStore: () => sharedUsage }
}

/**
 * Keep the sidebar row and its main panel registered as one pair, and only
 * while the opt-in `sidebarEntry` setting asks for them and the host declares
 * the list slot. The host owns the click, the label, the active state and the
 * column geometry; this function publishes the two halves under one id and
 * removes them together.
 * @param ctx - client root context.
 * @param pageInjected - injected face for the page slot (rebuilt per entry render).
 * @param readLayout - current layout service, or undefined before it mounts.
 * @param readSettings - the profile form that owns the opt-in setting.
 * @returns whether the pair is registered right now (read at click time).
 */
function registerSidebarPage(
  ctx: ClientContext,
  pageInjected: () => PageInjected,
  readLayout: () => KodoLayoutService | undefined,
  readSettings: ConfigForm<OpenKodoSettings>,
): () => boolean {
  const t = ctx.locale.bind(NS) as OpenKodoSectionInjected['t']
  let slotReady = false
  let disposePair: (() => void) | undefined
  const teardown = (): void => {
    const dispose = disposePair
    disposePair = undefined
    if (dispose !== undefined) dispose()
  }
  // `slotReady` and the setting are two independent gates: the host may declare
  // the list slot at any time, and the reader may flip the switch at any time.
  // Either one going away withdraws the pair.
  const sync = (): void => {
    if (readSettings.getSnapshot().value?.sidebarEntry !== true) { teardown(); return }
    if (!slotReady || disposePair !== undefined) return
    const disposeMain = ctx.slots.register({
      name: 'main',
      key: PAGE_PANEL_ID,
      locale: NS,
      inject: pageInjected,
    }, KodoPage)
    const disposeRow = ctx.slots.register({
      name: 'sidebar.panellist',
      id: PAGE_PANEL_ID,
      order: PAGE_SIDEBAR_ORDER,
      label: () => t('navLabel'),
      locale: NS,
    }, KodoRowIcon)
    disposePair = () => {
      // Leave the page before its panel goes: a selection pointing at a key
      // that no longer exists would strand the central column on nothing.
      try {
        const current = readLayout()
        if (current?.panelInfo.getSnapshot().activePanelId === PAGE_PANEL_ID) current.selectPanel(null)
      } catch {
        // The panel may already be gone with the host column.
      }
      if (typeof disposeRow === 'function') disposeRow()
      if (typeof disposeMain === 'function') disposeMain()
    }
  }
  ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => {
    slotReady = true
    sync()
    return () => { slotReady = false; teardown() }
  }), 'llm-openkodo: sidebar page slot')
  ctx.effect(() => {
    const unsubscribe = readSettings.subscribe(sync)
    sync()
    return () => { unsubscribe(); teardown() }
  }, 'llm-openkodo: sidebar page opt-in')
  return () => disposePair !== undefined
}

const MODEL_LABEL_SLOT_PRIORITY = 137
const MODEL_LABEL_SLOT_MAX_ATTEMPTS = 8

function isSlotPriorityCollision(error: unknown): boolean {
  return error instanceof Error && /already has a registration/i.test(error.message)
}

function warnModelLabel(ctx: ClientContext, message: string, error?: unknown): void {
  const logger = (ctx as { logger?: { warn?: (...args: unknown[]) => void } }).logger
  const prefix = `[dsh-openkodo] ${message}`
  if (typeof logger?.warn === 'function') {
    if (error !== undefined) logger.warn(prefix, error)
    else logger.warn(prefix)
    return
  }
  if (error !== undefined) console.warn(prefix, error)
  else console.warn(prefix)
}

/**
 * Register the composer model-label slot at a yielding priority while the
 * feature is enabled, vacating the single-occupant slot immediately when turned off.
 */
function registerModelLabel(
  ctx: ClientContext,
  settings: ConfigForm<OpenKodoSettings>,
  catalog: SharedModelCatalog,
  getLocale: () => string,
  t: OpenKodoSectionInjected['t'],
): void {
  let slotReady = false
  let disposeLabel: (() => void) | undefined
  const teardown = (): void => {
    const dispose = disposeLabel
    disposeLabel = undefined
    if (dispose !== undefined) dispose()
  }
  const sync = (): void => {
    const value = settings.getSnapshot().value
    const active = value?.enabled !== false && (value?.showModelBadge ?? DEFAULT_SHOW_MODEL_BADGE)
    if (!active) { teardown(); return }
    if (!slotReady || disposeLabel !== undefined) return
    let lastError: unknown
    for (let attempt = 0; attempt < MODEL_LABEL_SLOT_MAX_ATTEMPTS; attempt += 1) {
      const priority = MODEL_LABEL_SLOT_PRIORITY + attempt
      try {
        const dispose = ctx.slots.register({
          name: 'conversation.input.model.label',
          priority,
          inject: () => ({ settings, catalog, getLocale, t }),
        }, ModelLabel)
        disposeLabel = typeof dispose === 'function' ? dispose : () => {}
        if (attempt > 0) {
          warnModelLabel(
            ctx,
            `conversation.input.model.label priority ${MODEL_LABEL_SLOT_PRIORITY} already taken; registered at yielding priority ${priority}`,
          )
        }
        return
      } catch (error) {
        lastError = error
        if (isSlotPriorityCollision(error) && attempt + 1 < MODEL_LABEL_SLOT_MAX_ATTEMPTS) continue
        break
      }
    }
    disposeLabel = undefined
    warnModelLabel(
      ctx,
      'failed to register conversation.input.model.label; model request badge disabled:',
      lastError,
    )
  }
  ctx.effect(() => ctx.slots.inject('conversation.input.model.label', () => {
    slotReady = true
    sync()
    return () => { slotReady = false; teardown() }
  }), 'llm-openkodo: model label slot')
  ctx.effect(() => {
    const unsubscribe = settings.subscribe(sync)
    sync()
    return () => { unsubscribe(); teardown() }
  }, 'llm-openkodo: model label opt-in')
}

export function accountCommands(ctx: Context): ExecuteAccountCommand {
  const unavailable: ExecuteAccountCommand = async () => 'unknown'
  let execute = unavailable
  ctx.inject(['remote.openkodoAccounts'], ready => {
    ready.effect(() => {
      const connected: ExecuteAccountCommand = async command => {
        const result = await ready.remote.openkodoAccounts.execute(command)
        return result.ok ? result.value : 'unknown'
      }
      execute = connected
      return () => { if (execute === connected) execute = unavailable }
    })
  })
  return command => execute(command)
}

/**
 * @param ctx - client root context.
 * @param settings - the profile ConfigForm backing every account surface.
 * @param selectAccount - optional selection handler for hosts embedding the indicator.
 * @param readers - shared usage readers (page and pill share one set).
 * @param readModels - catalog reader for the popover's remaining-call estimate.
 * @param catalog - shared catalog cache for the popover's remaining-call estimate.
 */
export function registerUsagePill(
  ctx: Context,
  settings: ConfigForm<OpenKodoSettings>,
  selectAccount?: (ref: string) => Promise<boolean>,
  readers?: PageReaders,
  readModels?: () => Promise<KodoModelCatalog>,
  catalog?: SharedModelCatalog,
  openSettings?: () => boolean,
): void {
  ctx.inject(['remote.openkodoUsage'], ready => {
    const activeConversation = createSnapshotStore<{ id: string; account?: KodoSessionAccount } | undefined>(undefined, { flush: 'sync' })
    const mountedComposers = new Map<object, { id: string; account?: KodoSessionAccount }>()
    const publishConversation = () => activeConversation.set([...mountedComposers.values()].at(-1))
    // Cordis resolves each Remote namespace as a separate service. Keep quota
    // rendering available even while the account namespace is still mounting.
    let sessionRemote: ClientContext['remote']['openkodoAccounts'] | undefined
    ready.inject(['remote.openkodoAccounts'], connected => {
      connected.effect(() => {
        const remote = connected.remote.openkodoAccounts
        sessionRemote = remote
        return () => { if (sessionRemote === remote) sessionRemote = undefined }
      })
    })

    function ConversationUsage({ sessionId, ...props }: UsagePillProps & { sessionId: string }) {
      const seat = useRef({})
      const version = useRef(0)
      const [snapshot, setSnapshot] = useState<{ id: string; account?: KodoSessionAccount }>()
      const account = snapshot?.id === sessionId ? snapshot?.account : undefined
      useLayoutEffect(() => {
        const token = seat.current
        mountedComposers.set(token, { id: sessionId })
        publishConversation()
        return () => {
          mountedComposers.delete(token)
          publishConversation()
        }
      }, [sessionId])
      useLayoutEffect(() => {
        mountedComposers.set(seat.current, { id: sessionId, account })
        if ([...mountedComposers.keys()].at(-1) === seat.current) publishConversation()
      }, [sessionId, account])
      useEffect(() => {
        let disposed = false
        let pending = false
        const refresh = async () => {
          const remote = sessionRemote
          // While the reader switched the input indicator off, nothing here may
          // poll: the copy promises that Off stops reading quota.
          if (pending || document.visibilityState === 'hidden' || !remote?.readSession
            || settings.getSnapshot().value?.usageDisplay === 'off') return
          pending = true
          const requestVersion = version.current
          try {
            const result = await remote.readSession(sessionId)
            if (result.ok && !disposed && version.current === requestVersion) {
              setSnapshot(previous => previous?.id === sessionId && previous.account?.ref === result.value.ref
                && JSON.stringify(previous.account?.notice) === JSON.stringify(result.value.notice)
                ? previous : { id: sessionId, account: result.value })
            }
          } catch { /* A later poll can rebind a reconnected host. */ }
          finally { pending = false }
        }
        void refresh()
        const timer = setInterval(() => { void refresh() }, 2500)
        const visible = () => { void refresh() }
        document.addEventListener('visibilitychange', visible)
        const unsubscribe = settings.subscribe(visible)
        return () => {
          disposed = true
          version.current++
          clearInterval(timer)
          unsubscribe()
          document.removeEventListener('visibilitychange', visible)
        }
      }, [sessionId])
      const select = async (ref: string): Promise<boolean> => {
        const config = settings.getSnapshot()
        if (!config.writable || !accountsOf(config.value ?? {}).some(account => account.apiKeyEnv === ref)) return false
        const remote = sessionRemote
        if (!remote?.selectSession) return props.selectAccount?.(ref) ?? false
        const requestVersion = ++version.current
        try {
          const result = await remote.selectSession(sessionId, ref)
          if (!result.ok || requestVersion !== version.current) return false
          version.current++
          setSnapshot({ id: sessionId, account: result.value })
          return true
        } catch { return false }
      }
      return createElement(UsagePill, { ...props, sessionId, sessionAccount: account, selectAccount: select })
    }
    const credentialChanges = createSnapshotStore(0)
    ready.effect(() => ready.remote.$on('credentials/reference-updated', ref => {
      if (accountsOf(settings.getSnapshot().value ?? {}).some(account => account.apiKeyEnv === ref)) {
        credentialChanges.set(credentialChanges.getSnapshot() + 1)
      }
    }))
    // Fallbacks keep the pill and the quota card working even if the shared
    // reader set has not bound yet (the two inject callbacks race on hosts that
    // declare the namespace late).
    const fallbackUsage = async (): Promise<KodoUsage> => {
      const result = await (ready as ClientContext).remote.openkodoUsage.read()
      if (!result.ok) throw result.error
      return result.value
    }
    const fallbackAccountUsage = async (ref: string): Promise<KodoUsage> => {
      const result = await (ready as ClientContext).remote.openkodoUsage.readAccount(ref)
      if (!result.ok) throw result.error
      return result.value
    }
    const fallbackSessionUsage = async (sessionId: string): Promise<KodoSessionUsage> => {
      const result = await (ready as ClientContext).remote.openkodoUsage.readSessionUsage(sessionId)
      if (!result.ok) throw result.error
      return result.value
    }
    const readAccountUsage = readers?.readAccountUsage ?? fallbackAccountUsage
    const translate = ready.locale.bind('settings.openkodo')
    const usageProps = (): Omit<UsagePillProps, 'directory'> => ({
      settings,
      credentialChanges,
      selectAccount: async ref => {
        const snapshot = settings.getSnapshot()
        if (!snapshot.writable || !accountsOf(snapshot.value ?? {}).some(account => account.apiKeyEnv === ref)) return false
        return selectAccount ? selectAccount(ref).catch(() => false) : false
      },
      readUsage: readers?.readUsage ?? fallbackUsage,
      readAccountUsage,
      readSessionUsage: readers?.readSessionUsage ?? fallbackSessionUsage,
      ...(readModels ? { readModels } : {}),
      ...(catalog ? { catalog } : {}),
      ...(openSettings ? { openSettings } : {}),
      getLocale: () => ready.locale.getLocale().active,
      t: (key: string, params?: Record<string, unknown>) => translate(key as OpenKodoKey, params),
    })
    ready.slots.inject('sidebar.footer.action', () => {
      const dispose = ready.slots.register({
        name: 'sidebar.footer.action', id: 'openkodo-sidebar-quota', order: 1001,
        inject: () => ({ ...usageProps(), readAccountUsage, activeConversation }),
      }, SidebarQuota)
      return () => { dispose() }
    })
    // The session id and the composer slot contract are already available at
    // registration; only the model-directory service is read from this scope.
    ready.inject(['modelDirectories'], scope => {
      scope.slots.inject('conversation.input.right', () => {
        const dispose = scope.slots.register({
          name: 'conversation.input.right', id: 'openkodo-usage', order: 1001,
          inject: sessionId => ({ ...usageProps(), sessionId: String(sessionId), directory: scope.modelDirectories.directoryFor(sessionId as SessionId).store }),
        }, ConversationUsage)
        return () => { dispose() }
      })
    })
  })
}
