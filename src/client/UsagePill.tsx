/** Conversation and sidebar quota indicators, account selection and request estimates. */
import css from './UsagePill.module.css'
import { Fragment, useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import type { SnapshotStore } from '@deepseek-ai/dsh-client-store'
import type { ModelDirectoryState } from '@deepseek-ai/dsh-client-ui-model-selection/client'
import {
  parseAccountSwitch,
  accountPlanOf,
  DEFAULT_KODO_PLAN,
  KODO_PLANS,
  KODO_PLAN_INFO,
  DEFAULT_USAGE_PILL_BORDER,
  DEFAULT_USAGE_PILL_STYLE,
  USAGE_PILL_STYLES,
  type KodoModel,
  type KodoModelCatalog,
  type KodoPlan,
  type KodoSessionUsage,
  type KodoUsage,
  type RequestWindow,
  type UsageWindow,
  PROVIDER_ID,
  DEFAULT_USAGE_DISPLAY,
  type UsagePillStyle,
  accountsOf,
  accountRefOf,
  type KodoAccount,
  type KodoSessionAccount,
  type KodoAccountSwitch,
} from '../contracts.ts'
import type { ConfigForm } from '@deepseek-ai/dsh-client-ui-settings/client'
import type { OpenKodoSettings } from './controller.ts'
import { classifyUsageFailure, type UsageFailure } from './usage-failure.ts'
import type { SharedModelCatalog } from './model-catalog-store.ts'
import {
  displayPercent,
  failoverNoticeText,
  formatCompactTokens,
  formatDateTime,
  formatCredits,
  formatTokenCount,
  formatTokenPrice,
  isWindowLimited,
  lastRequestText,
  monthlyLines,
  spendAmount,
  themeStyle,
  truncateDiagnostic,
  usageFailureCopy,
  useKodoThemeTokens,
} from './presentation.ts'
import { estimateSessionCostUsd } from '../quota-estimate.ts'
import { KODO_ROW_GEOMETRY, KodoMark } from './KodoMark.tsx'
import { sidebarCardBox, type CardBox } from './sidebar-card-box.ts'

export interface UsagePillProps {
  directory: SnapshotStore<ModelDirectoryState>
  settings: ConfigForm<OpenKodoSettings>
  readUsage: (force?: boolean) => Promise<KodoUsage>
  readAccountUsage?: (ref: string, force?: boolean) => Promise<KodoUsage>
  /** Token usage of this plugin's replies in the active DSH session. */
  readSessionUsage?: (sessionId: string) => Promise<KodoSessionUsage>
  readModels?: () => Promise<KodoModelCatalog>
  /** Shared client-side model catalog cache; falls back to `readModels` when omitted. */
  catalog?: SharedModelCatalog
  t: (key: string, params?: Record<string, unknown>) => string
  getLocale?: () => string
  credentialChanges?: SnapshotStore<number>
  selectAccount?: (ref: string) => Promise<boolean>
  sessionId?: string
  sessionAccount?: KodoSessionAccount
  /**
   * Open the account settings from a cold-start popover. Returns whether a
   * surface could be opened, so a host without one shows the guidance instead.
   */
  openSettings?: () => boolean
}

/** A root sidebar entry receives its width mode from the host slot owner. */
export type SidebarQuotaProps = Omit<UsagePillProps, 'directory'> & {
  wide: boolean
  activeConversation?: SnapshotStore<{ id: string; account?: KodoSessionAccount } | undefined>
}

type UsageVariant = 'pill' | 'sidebar' | 'sidebar-icon'

const unchanged = () => 0
const noConversation = () => undefined
const noModels = (): readonly KodoModel[] | null => null

const noSubscription = () => () => {}

const usageFailure = classifyUsageFailure

/** A hung readUsage must not hold the refresh latch forever: after this long the
 *  cycle gives up, keeping the last reading but flagging it stale, so the minute
 *  timer and visibility refreshes regain their turn. */
const usageRefreshTimeoutMs = 30_000

const refreshTimedOut = Symbol('usage-refresh-timed-out')

/** Descendants a non-modal popover may hand focus to when it opens. */
const focusableSelector = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function withRefreshTimeout(read: () => Promise<KodoUsage>): Promise<KodoUsage> {
  return new Promise<KodoUsage>((resolve, reject) => {
    const timeout = setTimeout(() => reject(refreshTimedOut), usageRefreshTimeoutMs)
    read().then(
      value => { clearTimeout(timeout); resolve(value) },
      error => { clearTimeout(timeout); reject(error) },
    )
  })
}

/** Panel timestamps keep the date and minutes: seconds only add noise at this size. */
function panelDateTime(value: string | number, locale?: string): string {
  return formatDateTime(value, locale, {
    year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

/** Clamp quota percentage into [0, 100] for SVG arcs and progress elements. */
function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, value))
}

/** Semantic severity tone for rings, fills and bars. */
function windowTone(window: UsageWindow): 'normal' | 'high' | 'limited' {
  if (window.status === 'rate-limited' || window.percent >= 100) return 'limited'
  return window.percent >= 80 ? 'high' : 'normal'
}

/** The same scale for a request guardrail, which reports no status of its own. */
function requestTone(window: RequestWindow): 'normal' | 'high' | 'limited' {
  if (window.percent >= 100) return 'limited'
  return window.percent >= 80 ? 'high' : 'normal'
}

/** Bars turn amber near the limit and red once the window is exhausted. */
function usageLevel(window: UsageWindow): string | undefined {
  const tone = windowTone(window)
  return tone === 'limited' ? css.limited : tone === 'high' ? css.high : undefined
}

function requestLevel(window: RequestWindow): string | undefined {
  const tone = requestTone(window)
  return tone === 'limited' ? css.limited : tone === 'high' ? css.high : undefined
}

/** Compute SVG stroke dash parameters; nonzero values keep a 12-o'clock starter cap. */
function ringArc(radius: number, percent: number): { c: string; offset: string } {
  const circumference = 2 * Math.PI * radius
  const clamped = clampPercent(percent)
  const dash = clamped === 0 ? 0 : Math.max(circumference * 0.045, (clamped / 100) * circumference)
  return { c: circumference.toFixed(2), offset: (circumference - dash).toFixed(2) }
}

function MiniRing({ window, role, size = 14, stroke = 2 }: {
  window: UsageWindow; role: 'rolling' | 'weekly'; size?: number; stroke?: number
}) {
  const radius = (size - stroke) / 2
  const center = size / 2
  const tone = windowTone(window)
  const { c, offset } = ringArc(radius, window.percent)
  return <svg className={css.ring} width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
    <circle cx={center} cy={center} r={radius} className={css.ringTrack} strokeWidth={stroke} />
    {window.percent > 0 || window.status === 'rate-limited'
      ? <circle cx={center} cy={center} r={radius} className={css.ringArc} data-role={role}
        data-level={tone} strokeWidth={stroke} strokeDasharray={c} strokeDashoffset={offset} />
      : null}
  </svg>
}

function ConcentricRings({ rolling, weekly, size = 18 }: {
  rolling: UsageWindow; weekly: UsageWindow; size?: number
}) {
  const center = size / 2
  const outerR = center - 2
  const innerR = outerR - 3.1
  const outer = ringArc(outerR, rolling.percent)
  const inner = ringArc(innerR, weekly.percent)
  return <svg className={css.ring} width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
    <circle cx={center} cy={center} r={outerR} className={css.ringTrack} strokeWidth={2} />
    {rolling.percent > 0 || rolling.status === 'rate-limited'
      ? <circle cx={center} cy={center} r={outerR} className={css.ringArc} data-role="rolling"
        data-level={windowTone(rolling)} strokeWidth={2} strokeDasharray={outer.c} strokeDashoffset={outer.offset} />
      : null}
    <circle cx={center} cy={center} r={innerR} className={css.ringTrack} strokeWidth={2} />
    {weekly.percent > 0 || weekly.status === 'rate-limited'
      ? <circle cx={center} cy={center} r={innerR} className={css.ringArc} data-role="weekly"
        data-level={windowTone(weekly)} strokeWidth={2} strokeDasharray={inner.c} strokeDashoffset={inner.offset} />
      : null}
  </svg>
}

interface UsageTriggerContentProps {
  style: UsagePillStyle
  rolling: UsageWindow
  weekly: UsageWindow
  monthly?: UsageWindow
  rollingShort: string
  weekShort: string
  monthShort?: string
  accountName?: string
  stale?: boolean
  staleLabel?: string
  fallback?: boolean
  fallbackLabel?: string
}

function UsageTriggerSuffix({ monthly, monthShort, stale, staleLabel, fallback, fallbackLabel, accountName }: Pick<
  UsageTriggerContentProps, 'monthly' | 'monthShort' | 'stale' | 'staleLabel' | 'fallback' | 'fallbackLabel' | 'accountName'
>) {
  const monthlyTone = monthly ? windowTone(monthly) : 'normal'
  return <>
    {monthly && monthlyTone !== 'normal' && monthShort
      ? <span className={css.monthAlert} data-level={monthlyTone}>
        {' · '}{monthShort} {displayPercent(monthly)}%<LimitMark window={monthly} />
      </span>
      : null}
    {stale && staleLabel ? <span className={css.stale}> · {staleLabel}</span> : null}
    {fallback && fallbackLabel ? <span className={css.fallback}> · {fallbackLabel}</span> : null}
    {accountName ? <>{' · '}<span className={css.account}>{accountName}</span></> : null}
  </>
}

function LimitMark({ window }: { window: UsageWindow }) {
  return window.status === 'rate-limited' ? <span className={css.limitMark} aria-hidden="true">!</span> : null
}

function UsageTriggerContent(props: UsageTriggerContentProps) {
  const { style, rolling, weekly, monthly, rollingShort, weekShort, stale, fallback } = props
  const monthlyAlert = monthly ? windowTone(monthly) !== 'normal' : false
  const warning = Boolean(stale || fallback || monthlyAlert)
  const suffix = <UsageTriggerSuffix {...props} />
  if (style === 'concentric') {
    return <>
      <ConcentricRings rolling={rolling} weekly={weekly} />
      <span className={css.reading} data-stale={stale ? '' : undefined}>
        <span className={css.valTone} data-level={windowTone(rolling)}>{displayPercent(rolling)}%<LimitMark window={rolling} /></span>
        <span className={css.sep}> / </span>
        <span className={css.valTone} data-level={windowTone(weekly)}>{displayPercent(weekly)}%<LimitMark window={weekly} /></span>
      </span>
      {suffix}
    </>
  }
  if (style === 'rings') {
    return <>
      <span className={css.ringsGroup} data-stale={stale ? '' : undefined}>
        <span className={css.ringItem}>
          <MiniRing window={rolling} role="rolling" />
          <span className={`${css.reading} ${css.valTone}`} data-level={windowTone(rolling)}>
            {displayPercent(rolling)}%<LimitMark window={rolling} />
          </span>
        </span>
        <span className={css.sep}>·</span>
        <span className={css.ringItem}>
          <MiniRing window={weekly} role="weekly" />
          <span className={`${css.reading} ${css.valTone}`} data-level={windowTone(weekly)}>
            {displayPercent(weekly)}%<LimitMark window={weekly} />
          </span>
        </span>
      </span>
      {suffix}
    </>
  }
  if (style === 'bars') {
    return <>
      <span className={css.barsGroup} data-stale={stale ? '' : undefined}>
        <span className={css.barItem}>
          <span className={css.barMeta}>
            <span className={css.unit}>{rollingShort}</span>
            <span className={`${css.barVal} ${css.valTone}`} data-level={windowTone(rolling)}>
              {displayPercent(rolling)}%<LimitMark window={rolling} />
            </span>
          </span>
          <progress className={[css.miniProgress, css.progressRolling, usageLevel(rolling)].filter(Boolean).join(' ')}
            max={100} value={clampPercent(rolling.percent)} aria-hidden="true" />
        </span>
        <span className={css.barItem} data-kind="weekly">
          <span className={css.barMeta}>
            <span className={css.unit}>{weekShort}</span>
            <span className={`${css.barVal} ${css.valTone}`} data-level={windowTone(weekly)}>
              {displayPercent(weekly)}%<LimitMark window={weekly} />
            </span>
          </span>
          <progress className={[css.miniProgress, css.progressWeekly, usageLevel(weekly)].filter(Boolean).join(' ')}
            max={100} value={clampPercent(weekly.percent)} aria-hidden="true" />
        </span>
      </span>
      {suffix}
    </>
  }
  const reading = <>
    <span className={css.pillStatus} data-warning={warning ? '' : undefined} aria-hidden="true" />
    <span className={css.reading} data-stale={stale ? '' : undefined}>
      <span className={css.unit}>{rollingShort} </span>{displayPercent(rolling)}%
      {' · '}
      <span className={css.unit}>{weekShort} </span>{displayPercent(weekly)}%
    </span>
    {suffix}
  </>
  if (style === 'fill') {
    return <>
      <span className={css.fillTrack} aria-hidden="true">
        <span className={css.fillBar} data-level={windowTone(rolling)} style={{ width: `${clampPercent(rolling.percent)}%` }} />
      </span>
      <span className={css.fillBottom} data-level={windowTone(weekly)} style={{ width: `${clampPercent(weekly.percent)}%` }} aria-hidden="true" />
      <span className={css.fillContent}>{reading}</span>
    </>
  }
  return reading
}

const PREVIEW_WINDOWS = {
  rolling: { status: 'ok' as const, percent: 24, resetsAt: '2026-11-17T00:00:00Z' },
  weekly: { status: 'ok' as const, percent: 48, resetsAt: '2026-11-24T00:00:00Z' },
}

/** Render a live, non-interactive quota trigger sample for Settings and Console appearance cards. */
export function UsageTriggerPreview({
  style, border, rollingShort, weekShort, monthShort, rolling, weekly, monthly, accountName, className,
}: {
  style: UsagePillStyle
  border: boolean
  rollingShort: string
  weekShort: string
  monthShort?: string
  rolling?: UsageWindow
  weekly?: UsageWindow
  monthly?: UsageWindow
  accountName?: string
  className?: string
}) {
  return <span className={[css.trigger, !border ? css.plain : undefined, className].filter(Boolean).join(' ')}
    data-pill-style={style} data-pill-border={String(border)}>
    <UsageTriggerContent
      style={style}
      rolling={rolling ?? PREVIEW_WINDOWS.rolling}
      weekly={weekly ?? PREVIEW_WINDOWS.weekly}
      monthly={monthly}
      rollingShort={rollingShort}
      weekShort={weekShort}
      monthShort={monthShort}
      accountName={accountName}
    />
  </span>
}

/** The panel's own glyphs: no host icon set is required, and each one carries its meaning in text. */
function ChevronLeft() {
  return <svg className={css.icon} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M10 4 6 8l4 4" /></svg>
}

/** Hooked left arrow: leave a viewed backup account and follow the session main again. */
function ReturnIcon() {
  return <svg className={css.icon} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 4.5v3A2.5 2.5 0 0 1 10.5 10H4.5" /><path d="m7 6.5-3 3.5 3 3.5" /></svg>
}

function ChevronDown() {
  return <svg className={css.icon} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg>
}

function Tick() {
  return <svg className={css.tick} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" /></svg>
}

function RefreshIcon() {
  return <svg className={css.icon} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 7.5A5 5 0 1 1 11.2 4" /><path d="M13 3v3.5H9.5" /></svg>
}

/** Only a visible, enabled input indicator mounts the usage poller. */
export function UsagePill({ directory, ...props }: UsagePillProps) {
  const state = useSyncExternalStore(directory.subscribe, directory.getSnapshot, directory.getSnapshot)
  return <UsageSurface {...props} variant="pill" provider={state.current?.provider} selectedModel={state.current?.model} />
}

export function SidebarQuota({ wide, activeConversation, ...props }: SidebarQuotaProps) {
  const active = useSyncExternalStore(activeConversation?.subscribe ?? noSubscription,
    activeConversation?.getSnapshot ?? noConversation, activeConversation?.getSnapshot ?? noConversation)
  return <UsageSurface {...props} sessionId={active?.id} sessionAccount={active?.account} variant={wide ? 'sidebar' : 'sidebar-icon'} />
}

/** The sidebar's viewed account is independent of the profile's request order. */
function UsageSurface({ settings, credentialChanges, variant, provider, selectedModel, readAccountUsage, sessionId, sessionAccount, ...props }:
  Omit<UsagePillProps, 'directory'> & {
    variant: UsageVariant; provider?: string; selectedModel?: string
  }) {
  // The Host scope is a class instance whose methods read their own state, so
  // React has to reach them through this receiver: a reference handed over as a
  // plain value loses it and throws on the pill's first render.
  const readSettings = useCallback(() => settings.getSnapshot(), [settings])
  const subscribeSettings = useCallback((listener: () => void) => settings.subscribe(listener), [settings])
  const config = useSyncExternalStore(subscribeSettings, readSettings, readSettings)
  const readChanges = useCallback(() => credentialChanges?.getSnapshot() ?? unchanged(), [credentialChanges])
  const subscribeChanges = useCallback((listener: () => void) => credentialChanges?.subscribe(listener) ?? noSubscription(), [credentialChanges])
  const credentialRevision = useSyncExternalStore(subscribeChanges, readChanges, readChanges)
  const [view, setView] = useState<{ id: string; context: string }>()
  const mode = config.value?.usageDisplay ?? DEFAULT_USAGE_DISPLAY
  const visible = config.status === 'ready' && config.value?.enabled !== false
    && (variant === 'pill'
      ? mode === 'always' || mode === 'auto' && provider === PROVIDER_ID
      : config.value?.showSidebarQuota === true)
  const accounts = accountsOf(config.value ?? {})
  const defaultRef = accountRefOf(config.value ?? {})
  const callingRef = sessionAccount && accounts.some(account => account.apiKeyEnv === sessionAccount.ref)
    ? sessionAccount.ref : defaultRef
  const viewContext = JSON.stringify([sessionId, callingRef, config.value?.baseURL, config.value?.proxyURL])
  const viewedAccount = variant === 'sidebar' && readAccountUsage && view?.context === viewContext
    ? accounts.find(account => account.id === view.id) : undefined
  const activeRef = viewedAccount?.apiKeyEnv ?? callingRef
  useEffect(() => {
    setView(previous => previous?.context === viewContext ? previous : undefined)
  }, [viewContext])
  const explicitRef = (variant !== 'pill' || sessionId !== undefined) && accounts.length ? activeRef : undefined
  const readSurfaceUsage = useCallback((force?: boolean) => explicitRef && readAccountUsage
    ? (force ? readAccountUsage(explicitRef, true) : readAccountUsage(explicitRef))
    : (force ? props.readUsage(true) : props.readUsage()), [explicitRef, readAccountUsage, props.readUsage])
  const hasExplicitBorder = config.user
    ? Object.hasOwn(config.user, 'usagePillBorder')
    : config.value?.usagePillBorder !== undefined
  const pillStyle = (USAGE_PILL_STYLES as readonly string[]).includes(config.value?.usagePillStyle ?? '')
    ? config.value!.usagePillStyle as UsagePillStyle
    : DEFAULT_USAGE_PILL_STYLE
  const pillBorder = hasExplicitBorder
    ? config.value?.usagePillBorder !== false
    : DEFAULT_USAGE_PILL_BORDER
  const configPlan: KodoPlan = (KODO_PLANS as readonly string[]).includes(config.value?.kodoPlan ?? '')
    ? (config.value!.kodoPlan as KodoPlan) : DEFAULT_KODO_PLAN
  const plan = accountPlanOf(accounts.find(account => account.apiKeyEnv === activeRef), activeRef === defaultRef ? configPlan : DEFAULT_KODO_PLAN)
  const endpointKey = JSON.stringify([config.value?.baseURL ?? '', config.value?.proxyURL ?? ''])
  return visible ? <ActiveUsage key={JSON.stringify([variant === 'pill' ? activeRef : sessionId, config.value?.baseURL, config.value?.proxyURL, credentialRevision, accounts.map(a => [a.id, a.apiKeyEnv])])}
    {...props} readUsage={readSurfaceUsage}
    readAccountUsage={readAccountUsage}
    sessionId={sessionId}
    accounts={accounts} activeRef={activeRef} callingRef={callingRef} writable={config.writable}
    sessionNotice={variant === 'pill' ? sessionAccount?.notice : undefined}
    onViewAccount={variant === 'sidebar' && readAccountUsage && accounts.length > 1
      ? account => { setView(account && account.apiKeyEnv !== callingRef ? { id: account.id, context: viewContext } : undefined) }
      : undefined}
    variant={variant} pillStyle={pillStyle} pillBorder={pillBorder}
    plan={plan} endpointKey={endpointKey} activeModelId={provider === PROVIDER_ID ? selectedModel : undefined} /> : null
}


/** A rolling window's release, or the note that says nothing has been spent yet. */
function releaseText(resetsAt: string | undefined, t: UsagePillProps['t'], locale?: string): string {
  return resetsAt === undefined ? t('usageNothingSpent') : `${t('usageFreesLabel')} ${panelDateTime(resetsAt, locale)}`
}

/** The monthly pool resets with the billing period, not by ageing out. */
function monthlyResetText(resetsAt: string | undefined, t: UsagePillProps['t'], locale?: string): string {
  return resetsAt === undefined ? '' : `${t('usageResetsLabel')} ${panelDateTime(resetsAt, locale)}`
}

function SidebarAccountPicker({ accounts, activeRef, callingRef, accountName, t, onSelect, onReturnToMain }: {
  accounts: readonly KodoAccount[]
  activeRef: string
  callingRef: string
  accountName: string
  t: UsagePillProps['t']
  onSelect: (account: KodoAccount) => void
  /** Reset the panel to the session's main account; omitted in read-only hosts. */
  onReturnToMain?: () => void
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const trigger = useRef<HTMLButtonElement>(null)
  const picker = useRef<HTMLSpanElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const id = useId()
  const close = (restore: boolean) => {
    setOpen(false)
    if (restore) trigger.current?.focus()
  }
  useEffect(() => {
    if (!open) return
    search.current?.focus()
    const outside = (event: Event) => {
      if (!picker.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [open])
  useEffect(() => { setOpen(false) }, [callingRef])
  const options = accounts.map((account, index) => ({
    account, index, name: account.name || t('accountDefault'),
  })).filter(({ name }) => name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
  // The card follows the session main until a backup is viewed; only then does
  // the chip split into account picker + return segment.
  const following = activeRef === callingRef
  return <span className={css.sidebarPicker} ref={picker} onKeyDown={event => {
    if (!open) return
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close(true)
      return
    }
    const buttons = Array.from(picker.current?.querySelectorAll<HTMLButtonElement>('[aria-pressed]') ?? [])
    if (event.key === 'Enter' && event.target === search.current && buttons[0]) {
      event.preventDefault()
      buttons[0].click()
    }
    if (!buttons.length || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return
    event.preventDefault()
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const next = event.key === 'ArrowDown' ? (index + 1) % buttons.length : index <= 0 ? buttons.length - 1 : index - 1
    buttons[next]?.focus()
  }}>
    <span className={css.sidebarAccountGroup} data-split={following ? undefined : ''}>
      <button type="button" className={`${css.sidebarBadge} ${css.sidebarAccountButton}`} ref={trigger}
        aria-label={`${t('sidebarChooseAccount')}: ${accountName}`} aria-expanded={open} aria-haspopup="listbox"
        aria-controls={open ? id : undefined}
        title={accountName} onClick={() => { setQuery(''); setOpen(!open) }}>
        <span className={css.sidebarBadgeText}>{accountName}</span>
        {following ? <span className={css.sidebarBadgeTag}>{t('accountSessionMain')}</span> : null}
        <ChevronDown />
      </button>
      {!following && onReturnToMain ? <button type="button" className={css.sidebarReturn}
        aria-label={t('sidebarReturnToMain')} title={t('sidebarReturnToMain')}
        onClick={() => { setOpen(false); onReturnToMain(); trigger.current?.focus() }}>
        <ReturnIcon />
      </button> : null}
    </span>
    {open ? <span role="group" className={css.sidebarPickerMenu} id={id} aria-label={t('sidebarChooseAccount')}>
      <input ref={search} type="search" aria-label={t('sidebarSearchAccounts')} placeholder={t('sidebarSearchAccounts')}
        value={query} onChange={event => { setQuery(event.target.value) }} />
      <span className={css.sidebarPickerOptions}>
        {options.map(({ account, index, name }) => <button key={account.id} type="button"
          aria-pressed={account.apiKeyEnv === activeRef} onClick={() => { onSelect(account); close(true) }}>
          <span className={css.sidebarPickerRank} aria-hidden="true">#{index + 1}</span>
          <span className={css.sidebarBadgeText} title={name}>{name}</span>
          {account.apiKeyEnv === callingRef ? <span className={css.sidebarPickerMain}>{t('accountSessionMain')}</span> : <span />}
          {account.apiKeyEnv === activeRef ? <Tick /> : <span />}
        </button>)}
        {!options.length ? <span className={css.sidebarNoAccounts}>{t('sidebarNoMatchingAccounts')}</span> : null}
      </span>
    </span> : null}
  </span>
}

/** What one window still allows, as a whole percentage. */
function remainingShare(window: UsageWindow): number {
  if (isWindowLimited(window)) return 0
  return Math.max(0, Math.min(100, Math.floor(100 - window.percent)))
}

/** A window that allows nothing still keeps this much of its bar visible. */
const MIN_BAR_SWEEP = 8

/** The progress bar the collapsed glyph draws under the mark, in glyph units. */
const QUOTA_BAR = 'M8.4 32.7H27.6'

/** Rendered popover width, matching `.panel` in the stylesheet. */
const PANEL_WIDTH = 352

/** Gap between the trigger and the popover. */
const PANEL_GAP = 9

/** The window a glance should follow: whichever spend window allows least. */
function tightestWindow(usage: KodoUsage): UsageWindow {
  return remainingShare(usage.rolling) <= remainingShare(usage.weekly) ? usage.rolling : usage.weekly
}

/**
 * The collapsed sidebar glyph: the brand mark, with one progress bar under it
 * whose sweep follows the tighter of the 5-hour and 7-day windows; a window that
 * refuses requests draws in the danger tone.
 *
 * The accessible label on the surrounding row still names both windows, and the
 * expanded card carries the exact numbers, so the bar only has to answer "is
 * there room".
 */
function QuotaMark({ usage, size }: { usage: KodoUsage; size: number }) {
  const glyph = KODO_ROW_GEOMETRY
  const window = tightestWindow(usage)
  return <svg
    viewBox={`0 0 ${glyph.viewBox} ${glyph.viewBox}`}
    width={size}
    height={size}
    fill="none"
    aria-hidden="true"
    style={{ display: 'block' }}
  >
    {[glyph.stem, glyph.upper, glyph.lower].map(d => <path
      key={d}
      d={d}
      stroke="currentColor"
      strokeWidth={glyph.strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />)}
    <circle cx={glyph.dot.cx} cy={glyph.dot.cy} r={glyph.dot.r} fill="currentColor" />
    <path
      d={QUOTA_BAR}
      pathLength={100}
      strokeDasharray={`${Math.max(MIN_BAR_SWEEP, remainingShare(window))} 100`}
      className={css.iconBar}
      data-role="quota"
      data-level={windowTone(window)}
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
    />
  </svg>
}

/** Local token totals for the open conversation; absent until this plugin completes a reply. */
function SessionUsageBlock({ sessionId, readSessionUsage, catalog, endpointKey, t, getLocale }: {
  sessionId: string
  readSessionUsage: (sessionId: string) => Promise<KodoSessionUsage>
  catalog?: SharedModelCatalog
  endpointKey: string
  t: UsagePillProps['t']
  getLocale?: () => string
}) {
  const models = useSyncExternalStore(catalog?.store.subscribe ?? noSubscription,
    catalog?.store.getSnapshot ?? noModels, catalog?.store.getSnapshot ?? noModels)
  const [state, setState] = useState<{ sessionId: string; usage?: KodoSessionUsage }>()
  const reader = useRef(readSessionUsage)
  reader.current = readSessionUsage
  useEffect(() => {
    if (catalog) void catalog.ensureLoaded(endpointKey)
  }, [catalog, endpointKey])
  useEffect(() => {
    let alive = true
    let busy = false
    setState(previous => previous?.sessionId === sessionId ? previous : undefined)
    const refresh = async () => {
      if (busy || document.visibilityState === 'hidden') return
      busy = true
      try {
        const usage = await reader.current(sessionId)
        if (alive) setState({ sessionId, usage })
      } catch { /* Keep the last reading; the quota card owns connection failures. */ }
      finally { busy = false }
    }
    void refresh()
    const timer = setInterval(() => { void refresh() }, 4000)
    const visible = () => { void refresh() }
    document.addEventListener('visibilitychange', visible)
    return () => {
      alive = false
      clearInterval(timer)
      document.removeEventListener('visibilitychange', visible)
    }
  }, [sessionId])
  const usage = state?.sessionId === sessionId ? state.usage : undefined
  if (!usage || usage.requests === 0) return null
  const locale = getLocale?.()
  const cost = estimateSessionCostUsd(usage.turns, models ?? [])
  const inputTotal = usage.inputTokens + usage.cacheReadTokens + usage.cacheWriteTokens
  const cacheHit = inputTotal > 0 ? usage.cacheReadTokens / inputTotal : 0
  const hitText = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(cacheHit)
  return <section className={css.session} aria-label={t('sessionUsageTitle')}>
    <div className={css.sessionHead}>{t('sessionUsageTitle')}</div>
    <dl className={css.sessionStats}>
      <div><dt>{t('sessionUsageRequests')}</dt><dd>{formatTokenCount(usage.requests, locale)}</dd></div>
      <div><dt>{t('sessionUsageInput')}</dt><dd title={formatTokenCount(usage.inputTokens, locale)}>{formatCompactTokens(usage.inputTokens, locale)}</dd></div>
      <div><dt>{t('sessionUsageOutput')}</dt><dd title={formatTokenCount(usage.outputTokens, locale)}>{formatCompactTokens(usage.outputTokens, locale)}</dd></div>
      <div><dt>{t('sessionUsageCacheHit')}</dt><dd>{hitText}</dd></div>
    </dl>
    <div className={css.sessionCost} title={t('sessionUsageHint')}>
      <span>{t('sessionUsageCost')}</span>
      <strong>{cost === undefined ? '—' : formatTokenPrice(cost, locale)}</strong>
    </div>
  </section>
}

/** The per-model 5-hour request guardrails the gateway reports for this account. */
function ActiveUsage({ readUsage, readAccountUsage, readSessionUsage, sessionId, readModels, catalog, t, getLocale, accounts, activeRef, callingRef, sessionNotice, writable, selectAccount, onViewAccount, variant, pillStyle, pillBorder, plan, endpointKey, activeModelId, openSettings }:
  Omit<UsagePillProps, 'directory' | 'settings'> & {
    accounts: readonly KodoAccount[]; activeRef: string; callingRef: string; sessionNotice?: KodoAccountSwitch; writable: boolean
    onViewAccount?: (account?: KodoAccount) => void
    variant: UsageVariant; pillStyle: UsagePillStyle; pillBorder: boolean
    plan: KodoPlan; endpointKey: string; activeModelId?: string
  }) {
  const sidebar = variant !== 'pill'
  const [snapshot, setSnapshot] = useState<{ reader: typeof readUsage; usage: KodoUsage; updatedAt: number } | null>(null)
  const [failed, setFailed] = useState<{ reader: typeof readUsage; failure: UsageFailure } | null>(null)
  const [stale, setStale] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [open, setOpen] = useState(false)
  const [settingsMiss, setSettingsMiss] = useState(false)
  const [switching, setSwitching] = useState(false)
  const [switchFailed, setSwitchFailed] = useState(false)
  // The sidebar card floats above the footer lane rather than sitting in it, so
  // it needs an explicit opener for touch and keyboard, where hover cannot reach.
  // The sidebar card is opened by default: the reader switched the sidebar quota
  // on, so hiding the reading behind a hover would undo that choice. The seat
  // toggles it and the card carries its own close button, so there is a way back
  // to the icon-only seat.
  const [seatOpen, setSeatOpen] = useState(true)
  // Collapsing moves focus to the seat, which sits outside the card, so the click
  // that closed it does not keep it focused open.
  const collapseSeat = (): void => {
    setSeatOpen(false)
    seatRef.current?.focus()
  }
  const [view, setView] = useState<'usage' | 'accounts'>('usage')
  const [rovingIndex, setRovingIndex] = useState(0)
  const [accountQuotas, setAccountQuotas] = useState<Readonly<Record<string, KodoUsage | 'failed'>>>({})
  const [panelShiftX, setPanelShiftX] = useState(0)
  /** Viewport coordinates of the popover, measured from the trigger. */
  const [panelAnchor, setPanelAnchor] = useState<{ left: number; bottom: number } | undefined>(undefined)
  /** Measured width of the wide sidebar card, so it spans the pane it opens in. */
  const [cardBox, setCardBox] = useState<CardBox | undefined>(undefined)

  const tokens = useKodoThemeTokens()
  const root = useRef<HTMLSpanElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const seatRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const retry = useRef<() => void>(() => {})
  const focusTrigger = useCallback(() => { triggerRef.current?.focus() }, [])
  const current = snapshot?.reader === readUsage ? snapshot : null
  const usage = current?.usage
  const failure = failed?.reader === readUsage ? failed.failure : null
  const notice = sessionNotice ?? usage?.lastSwitch ?? failure?.lastSwitch
  const accountName = accounts.find(account => account.apiKeyEnv === activeRef)?.name || t('accountDefault')
  // The account list is the user's own choice of which account to spend, not the
  // fallback order the Settings page owns: it stays a drill-down inside the panel.
  const accountsView = view === 'accounts' && accounts.length > 1
  const selectedIndex = Math.max(0, accounts.findIndex(account => account.apiKeyEnv === activeRef))
  const roving = Math.min(rovingIndex, Math.max(0, accounts.length - 1))
  useEffect(() => {
    let alive = true
    let busy = false
    setSnapshot(null)
    setFailed(null)
    setStale(false)
    setRefreshing(false)
    const refresh = async (manual = false) => {
      if (busy || !manual && document.visibilityState === 'hidden') return
      busy = true
      setRefreshing(true)
      try {
        const value = await withRefreshTimeout(() => (manual ? readUsage(true) : readUsage()))
        if (alive) {
          setSnapshot({ reader: readUsage, usage: value, updatedAt: Date.now() })
          setFailed(null)
          setStale(false)
        }
      } catch (error: unknown) {
        if (alive) {
          if (error === refreshTimedOut) {
            // A timed-out read is not a failure: keep the last successful reading
            // (when there is one) and mark it stale until a later read succeeds.
            setStale(true)
          } else {
            const failure = usageFailure(error)
            setFailed({ reader: readUsage, failure })
            setSnapshot(previous => !sidebar && previous?.reader === readUsage && failure.retainPrevious
              && typeof previous.usage.source === 'string' && previous.usage.source.length > 0
              && previous.usage.source === failure.source ? previous : null)
            setStale(false)
          }
        }
      } finally {
        busy = false
        if (alive) setRefreshing(false)
      }
    }
    retry.current = () => { void refresh(true) }
    void refresh()
    const timer = setInterval(() => { void refresh() }, 60_000)
    const visible = () => { void refresh() }
    document.addEventListener('visibilitychange', visible)
    return () => {
      alive = false
      retry.current = () => {}
      clearInterval(timer)
      document.removeEventListener('visibilitychange', visible)
    }
  }, [readUsage, sidebar])
  useEffect(() => {
    if (!open) return
    const click = (event: MouseEvent) => {
      if (root.current?.contains(event.target as Node)) return
      const target = event.target as HTMLElement | null
      const clickedFocusable = target?.closest?.(
        'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [contenteditable="true"], [contenteditable=""], [tabindex]:not([tabindex="-1"])',
      ) != null
      setOpen(false)
      // Clicking inert backdrop returns focus so focus is not stranded on body;
      // clicking another interactive target (e.g. composer textarea) must keep focus there.
      if (!clickedFocusable) focusTrigger()
    }
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      focusTrigger()
    }
    document.addEventListener('mousedown', click)
    document.addEventListener('keydown', key)
    // Tabbing away leaves the non-modal popover behind: it must not stay open
    // with focus somewhere else.
    const focusIn = (event: FocusEvent) => {
      if (root.current?.contains(event.target as Node)) return
      setOpen(false)
    }
    document.addEventListener('focusin', focusIn)
    return () => {
      document.removeEventListener('mousedown', click)
      document.removeEventListener('keydown', key)
      document.removeEventListener('focusin', focusIn)
    }
  }, [open, focusTrigger])

  // The popover is non-modal, but opening it must land focus inside: on the first
  // action of the reading view, or on the current account of the drill-down list.
  useEffect(() => {
    if (!open) return
    const panel = panelRef.current
    if (!panel) return
    const first = panel.querySelector<HTMLElement>(focusableSelector)
    ;(first ?? panel).focus()
  }, [open])
  useEffect(() => {
    if (!open || !accountsView) return
    const panel = panelRef.current
    if (!panel) return
    const options = Array.from(panel.querySelectorAll<HTMLElement>('[role="option"]'))
    const index = Math.max(0, Math.min(selectedIndex, options.length - 1))
    setRovingIndex(index)
    ;(options[index] ?? panel).focus()
  }, [open, accountsView, selectedIndex])
  // The popover is a fixed layer pinned to the trigger, the way the Host's own
  // composer popovers behave. An absolutely positioned panel is trapped by the
  // composer's stacking context: on a fresh session the home hero paints over
  // it, and the docked composer clips it at narrow widths.
  useEffect(() => {
    if (sidebar || !open) { setPanelAnchor(undefined); return }
    const place = (): void => {
      const trigger = triggerRef.current
      if (!trigger || typeof window === 'undefined') return
      const rect = trigger.getBoundingClientRect()
      const width = Math.min(PANEL_WIDTH, window.innerWidth - 24)
      const left = Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12))
      const bottom = Math.max(12, Math.round(window.innerHeight - rect.top + PANEL_GAP))
      setPanelAnchor(previous => previous !== undefined && previous.left === Math.round(left) && previous.bottom === bottom
        ? previous : { left: Math.round(left), bottom })
    }
    place()
    window.addEventListener('resize', place)
    // Capture scroll so a scrolling conversation keeps the panel on its trigger.
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [sidebar, open])
  // The wide sidebar card matches the pane it opens in. Its containing block is
  // the 36px seat the footer lane hands it, so the lane is measured instead and
  // the card is docked to the lane's left edge at the lane's width.
  useEffect(() => {
    if (variant !== 'sidebar') { setCardBox(undefined); return }
    if (typeof window === 'undefined') return
    const place = (): void => {
      const seat = root.current
      const lane = seat?.parentElement
      if (!seat || !lane) return
      const next = sidebarCardBox(seat.getBoundingClientRect(), lane.getBoundingClientRect(), window.innerWidth)
      setCardBox(previous => previous?.left === next?.left && previous?.width === next?.width ? previous : next)
    }
    place()
    window.addEventListener('resize', place)
    // The sidebar is resizable and its lane follows it: observe instead of poll.
    const laneElement = root.current?.parentElement
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(place)
    if (observer && laneElement) observer.observe(laneElement)
    return () => {
      window.removeEventListener('resize', place)
      observer?.disconnect()
    }
  }, [variant])
  // Keep the non-modal popover inside viewport bounds on narrow windows so it
  // never clips past the left/right viewport edges.
  useEffect(() => {
    if (sidebar || !open) { setPanelShiftX(0); return }
    const clamp = (): void => {
      const panel = panelRef.current
      if (!panel || typeof window === 'undefined') return
      const rect = panel.getBoundingClientRect()
      if (rect.width === 0) return
      const margin = 12
      let shift = 0
      if (rect.left < margin) shift = margin - rect.left
      else if (rect.right > window.innerWidth - margin) shift = (window.innerWidth - margin) - rect.right
      setPanelShiftX(previous => (Math.abs(previous - shift) < 1 ? previous : Math.round(shift)))
    }
    clamp()
    window.addEventListener('resize', clamp)
    return () => { window.removeEventListener('resize', clamp) }
  }, [sidebar, open, accountsView])
  // Lazily load per-account quota previews when opening the switcher drill-down
  // so the user can compare backup headroom before switching accounts.
  useEffect(() => {
    if (sidebar || !open || !accountsView || !readAccountUsage) return
    let alive = true
    for (const account of accounts) {
      const ref = account.apiKeyEnv
      if (ref === activeRef && usage) {
        setAccountQuotas(previous => (previous[ref] === usage ? previous : { ...previous, [ref]: usage }))
        continue
      }
      void readAccountUsage(ref).then(
        result => { if (alive) setAccountQuotas(previous => ({ ...previous, [ref]: result })) },
        () => { if (alive) setAccountQuotas(previous => ({ ...previous, [ref]: 'failed' })) },
      )
    }
    return () => { alive = false }
  }, [sidebar, open, accountsView, readAccountUsage, accounts, activeRef, usage])
  const switchable = accounts.length > 1 && writable && selectAccount !== undefined
  const switchTo = (ref: string): void => {
    if (ref === callingRef) { setView('usage'); focusTrigger(); return }
    setSwitching(true)
    setSwitchFailed(false)
    void selectAccount?.(ref).then(accepted => {
      setSwitchFailed(!accepted)
      if (accepted) setView('usage')
      // The activated option is unmounted (success) or busy (failure); a keyboard
      // user goes back to the trigger instead of losing focus to the document.
      focusTrigger()
    }).catch(() => { setSwitchFailed(true); focusTrigger() }).finally(() => { setSwitching(false) })
  }
  /** A timed-out refresh keeps the last reading but must say when it was taken.
   *  Existing copy only: the panel's own `usageLastUpdated` label plus a clock time. */
  const staleUpdated = stale && !failure && current
    ? ` · ${t('usageLastUpdated')} ${formatDateTime(current.updatedAt, getLocale?.(), { hour: '2-digit', minute: '2-digit' })}`
    : ''
  const monthlyAlert = Boolean(usage && windowTone(usage.monthly) !== 'normal')
  const limited = Boolean(usage && (isWindowLimited(usage.rolling) || isWindowLimited(usage.weekly) || isWindowLimited(usage.monthly)))
  const lastRequest = usage ? lastRequestText(usage, t, getLocale?.()) : undefined
  // The gateway names the tier it is billing ("Go"); its published price backs
  // the estimate table, so an unknown name simply shows no price.
  const planTier = usage?.plan === undefined
    ? undefined : KODO_PLANS.find(entry => entry.toLowerCase() === usage.plan!.trim().toLowerCase())
  const planPrice = planTier === undefined ? undefined : KODO_PLAN_INFO[planTier].priceUsd
  const iconLabel = usage
    ? t('quotaIconLabel', {
      rolling: t('usageRollingShort'), rollingLeft: remainingShare(usage.rolling),
      weekly: t('usageWeekShort'), weeklyLeft: remainingShare(usage.weekly),
    })
    : undefined
  const label = usage
    ? `${t('usageRollingShort')} ${displayPercent(usage.rolling)}% · ${t('usageWeekShort')} ${displayPercent(usage.weekly)}%${sidebar ? ` · ${t('usage_monthly')} ${displayPercent(usage.monthly)}%` : monthlyAlert ? ` · ${t('usageMonthShort')} ${displayPercent(usage.monthly)}%` : ''}${limited ? ` · ${t('usageLimited')}` : ''}${failure || stale ? ` · ${t('usageStaleShort')}` : ''}${staleUpdated}${notice ? ` · ${t('usageFallbackShort')}` : ''}${accounts.length > 1 ? ` · ${accountName}` : ''}`
    : `${failure ? t('usageUnavailable') : stale ? t('usageRefreshFailed') : '…'}${notice ? ` · ${t('usageFallbackShort')}` : ''}${accounts.length > 1 ? ` · ${accountName}` : ''}`
  /** The pill's segments concatenate to exactly `label`: the two readings, the optional stale and
   *  fallback wording, and the active account's full name once a second account exists. The
   *  @container tiers in UsagePill.module.css can hide the unit words and the stale/fallback
   *  wording, while the account name truncates with an ellipsis instead of pushing the readings
   *  out. jsdom does not evaluate container queries, so the tests exercise the full label in
   *  every tier. */
  const unavailableSegments = <>
    <span className={css.pillStatus} data-warning={failure || stale || notice ? '' : undefined} aria-hidden="true" />
    {failure ? t('usageUnavailable') : stale ? t('usageRefreshFailed') : '…'}
    {notice ? <span className={css.fallback}> · {t('usageFallbackShort')}</span> : null}
    {accounts.length > 1 ? <>{' · '}<span className={css.account}>{accountName}</span></> : null}
  </>
  const triggerClass = variant === 'sidebar' ? css.sidebarCard : variant === 'sidebar-icon' ? css.sidebarIcon
    : [css.trigger, !pillBorder ? css.plain : undefined].filter(Boolean).join(' ')
  const Trigger = sidebar ? 'span' : 'button'
  // In the sidebar, the reading is a floating card rather than an in-row
  // occupant: the footer lane is one non-wrapping flex row shared with every other
  // plugin, and a multi-row card there takes its width from its neighbours. The
  // seat keeps the lane's icon size; the card opens above it on hover or focus.
  const sidebarSeat = variant === 'sidebar' ? <button type="button" className={css.sidebarIcon} data-seat="" ref={seatRef}
    aria-expanded={seatOpen} onClick={() => { seatOpen ? collapseSeat() : setSeatOpen(true) }}
    aria-label={`${t('usageTitle')}: ${label}`} title={label}
    data-stale={failure || stale ? '' : undefined}>
    {usage ? <QuotaMark usage={usage} size={17} /> : <KodoMark size={17} />}
  </button> : null
  return <span className={[css.root, sidebar ? css.sidebarRoot : undefined].filter(Boolean).join(' ')}
    data-wide={sidebar ? String(variant === 'sidebar') : undefined}
    data-open={variant === 'sidebar' ? String(seatOpen) : undefined}
    ref={root} style={themeStyle(tokens)}>
    {sidebarSeat}
    <Trigger type={sidebar ? undefined : 'button'} role={sidebar ? 'group' : undefined}
      ref={!sidebar ? triggerRef : undefined} className={triggerClass}
      style={sidebar && cardBox ? { left: `${cardBox.left}px`, width: `${cardBox.width}px` } : undefined}
      data-pill-style={!sidebar ? pillStyle : undefined}
      data-pill-border={!sidebar ? String(pillBorder) : undefined}
      aria-expanded={sidebar ? undefined : open}
      aria-controls={!sidebar ? panelId : undefined}
      aria-haspopup={sidebar ? undefined : 'dialog'} data-fallback={notice ? '' : undefined}
      data-stale={failure || stale ? '' : undefined}
      aria-label={variant === 'sidebar-icon' && iconLabel ? iconLabel : `${t('usageTitle')}: ${label}`}
      title={variant === 'sidebar-icon' && iconLabel ? iconLabel : label}
      onClick={sidebar ? undefined : () => {
        if (open) { setOpen(false); focusTrigger() } else { setView('usage'); setOpen(true) }
      }}>
      {variant === 'sidebar' ? <span className={css.sidebarCardBody}>
        {/* Two header rows: the wordmark shares the first with the two buttons,
            the account control owns the second. In one row the card's real width
            (the footer lane, measured at ~190px in a 220px pane) cut both the
            wordmark and the account name to an ellipsis. */}
        <span className={css.sidebarCardHead}>
          <span className={css.sidebarHead}>
            <strong>OpenKodo</strong>
            <span className={css.sidebarHeadRight}>
              <button type="button" className={css.sidebarRefresh} disabled={refreshing}
                aria-label={t(refreshing ? 'usageRefreshing' : 'usageRefresh')}
                title={t(refreshing ? 'usageRefreshing' : 'usageRefresh')}
                onClick={() => { retry.current() }}>
                <RefreshIcon />
              </button>
              {/* A card that is open by default needs a way back to the icon seat,
                  otherwise it covers the sidebar until the reader toggles it. */}
              <button type="button" className={css.sidebarRefresh} data-close=""
                aria-label={t('sidebarQuotaCollapse')} title={t('sidebarQuotaCollapse')}
                onClick={collapseSeat}>
                <ChevronDown />
              </button>
            </span>
          </span>
          <span className={css.sidebarAccountRow}>
            {onViewAccount ? <SidebarAccountPicker accounts={accounts} activeRef={activeRef} callingRef={callingRef}
              accountName={accountName} onSelect={onViewAccount} onReturnToMain={() => onViewAccount()} t={t} />
              : <span className={css.sidebarBadge} title={accountName}>{accounts.length ? accountName : 'OpenKodo'}</span>}
          </span>
        </span>
        {(['rolling', 'weekly', 'monthly'] as const).map(key => <span className={css.sidebarWindow} key={key}>
          <span>{t(`usage_${key}`)}</span>
          <progress aria-label={t(`usage_${key}`)} max={100} value={usage ? Math.min(100, Math.max(0, usage[key].percent)) : 0}
            className={[key === 'rolling' ? css.progressRolling : key === 'weekly' ? css.progressWeekly : css.progressMonthly, usage ? usageLevel(usage[key]) : undefined].filter(Boolean).join(' ')} />
          <strong>{usage ? `${displayPercent(usage[key])}%` : failure ? '—' : '…'}</strong>
        </span>)}
        {usage?.requests ? <span className={css.sidebarWindow} data-guardrail="">
          <span className={css.sidebarWindowLabel} title={t('usageRequests')}>{t('usageRequests')}</span>
          <progress aria-label={t('usageRequests')} max={100} value={clampPercent(usage.requests.percent)}
            className={requestLevel(usage.requests) ?? ''} />
          <strong>{t('usageRequestsCount', { used: usage.requests.used, limit: usage.requests.limit })}</strong>
        </span> : null}
        {failure ? <span className={css.sidebarStatus} role="status">
          {usageFailureCopy(failure, t)}
          {failure.message ? <span className={css.sidebarDiagnostic} title={truncateDiagnostic(failure.message)}>{truncateDiagnostic(failure.message)}</span> : null}
        </span> : null}
        {!failure && stale && current ? <span className={css.sidebarStatus} data-stale="">{t('usageStaleShort')}</span> : null}
        {lastRequest ? <span className={css.sidebarNote} title={usage?.lastRequest?.requestId}>{lastRequest}</span> : null}
        {usage?.lastSwitch ? <span className={css.sidebarNote} role="status">
          {failoverNoticeText(usage.lastSwitch, accounts, t)}
        </span> : null}
      </span> : variant === 'sidebar-icon' ? (usage
        ? <QuotaMark usage={usage} size={17} />
        : <KodoMark size={17} />)
        : usage ? <UsageTriggerContent style={pillStyle} rolling={usage.rolling} weekly={usage.weekly} monthly={usage.monthly}
          rollingShort={t('usageRollingShort')} weekShort={t('usageWeekShort')} monthShort={t('usageMonthShort')}
          accountName={accounts.length > 1 ? accountName : undefined}
          stale={Boolean(failure || stale)} staleLabel={t('usageStaleShort')}
          fallback={Boolean(notice)} fallbackLabel={t('usageFallbackShort')} />
        : unavailableSegments}
    </Trigger>
    {!sidebar && open && <div className={css.panel} id={panelId} ref={panelRef} role="dialog"
      style={{
        ...panelAnchor === undefined ? {} : { left: panelAnchor.left, bottom: panelAnchor.bottom },
        ...panelShiftX === 0 ? {} : { transform: `translateX(${panelShiftX}px)` },
      }}
      aria-label={t('usageTitle')} aria-busy={refreshing} tabIndex={-1}>
      {/* Keep the surface separate from the scroller so its border stays fixed. */}
      <div className={css.material} aria-hidden="true" />
      <div className={css.body}>
      {accountsView ? <>
        <div className={css.panelHead}>
          <button type="button" className={css.back} aria-label={t('accountSwitchBack')}
            onClick={() => { setView('usage'); focusTrigger() }}>
            <ChevronLeft />
          </button>
          <strong>{t('accountSwitchTitle')}</strong>
        </div>
        <div className={css.list} role="listbox" aria-label={t('accountSwitchTitle')} aria-orientation="vertical"
          onKeyDown={event => {
            if (event.key === 'Escape') { event.stopPropagation(); setView('usage'); focusTrigger(); return }
            const options = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]'))
            if (!options.length) return
            const focused = options.findIndex(option => option === document.activeElement)
            const at = focused >= 0 ? focused : Math.min(roving, options.length - 1)
            const next = event.key === 'ArrowDown' ? (at + 1) % options.length
              : event.key === 'ArrowUp' ? (at - 1 + options.length) % options.length
              : event.key === 'Home' ? 0
              : event.key === 'End' ? options.length - 1
              : -1
            if (next < 0) return
            event.preventDefault()
            setRovingIndex(next)
            options[next]?.focus()
          }}>
          {accounts.map((account, index) => {
            const preview = accountQuotas[account.apiKeyEnv]
            const rowUsage = preview && preview !== 'failed' ? preview : undefined
            const rowTone = rowUsage
              ? (windowTone(rowUsage.rolling) === 'limited' || windowTone(rowUsage.weekly) === 'limited' || windowTone(rowUsage.monthly) === 'limited'
                ? 'limited'
                : windowTone(rowUsage.rolling) === 'high' || windowTone(rowUsage.weekly) === 'high' || windowTone(rowUsage.monthly) === 'high'
                  ? 'high' : 'normal')
              : undefined
            return <Fragment key={account.id}>
              {index ? <div className={css.divider} /> : null}
              <button type="button" role="option" aria-selected={account.apiKeyEnv === activeRef}
                data-selected={account.apiKeyEnv === activeRef ? '' : undefined}
                className={css.option} disabled={switching}
                tabIndex={index === roving ? 0 : -1}
                onFocus={() => { setRovingIndex(index) }}
                onClick={() => { switchTo(account.apiKeyEnv) }}>
                <span className={css.optionName}>{account.name || t('accountDefault')}</span>
                {rowUsage ? <span className={css.optionQuota} data-level={rowTone}>
                  {t('usageRollingShort')} {rowUsage.rolling.percent}% · {t('usageWeekShort')} {rowUsage.weekly.percent}%
                </span> : preview === 'failed' ? <span className={css.optionQuotaFailed}>{t('usageUnavailable')}</span> : null}
                {account.apiKeyEnv === activeRef ? <Tick /> : null}
              </button>
            </Fragment>
          })}
        </div>
        {switchFailed ? <p className={css.warning} role="alert">{t('accountSwitchFailed')}</p> : null}
        <p className={css.hint}>{t('accountSwitchHint')}</p>
      </> : <>
        <div className={css.panelHead}>
          <strong>{t('usageTitle')}</strong>
          {accounts.length ? (switchable
            ? <button type="button" className={css.accChip} aria-haspopup="listbox" disabled={switching}
              aria-label={`${t('accountSwitchAction')} · ${accountName} · ${t('accountSessionMain')}`}
              onClick={() => { setView('accounts') }}>
              <span className={css.dot} />
              <span className={css.accChipName}>{accountName}</span>
              {accounts.length > 1 ? <span className={css.tag}>{t('accountSessionMain')}</span> : null}
              <ChevronDown />
            </button>
            : <span className={css.accChip}>
              <span className={css.dot} />
              <span className={css.accChipName}>{accountName}</span>
              {accounts.length > 1 ? <span className={css.tag}>{t('accountSessionMain')}</span> : null}
            </span>)
            : null}
        </div>
        {switchFailed ? <p className={css.warning} role="alert">{t('accountSwitchFailed')}</p> : null}
        {notice ? <p className={css.warning} role="status">
          {t(notice.reason === 'quota' ? 'accountFallbackQuota'
            : notice.reason === 'rate-limit' ? 'accountFallbackRateLimit' : 'accountFallbackCredential')}{' '}
          {accounts.find(account => account.apiKeyEnv === notice.toRef)?.name || t('accountDefault')}
          {' · '}{panelDateTime(notice.at, getLocale?.())}
        </p> : null}
        {failure ? <div className={css.warning} role="alert">
          <strong>{usageFailureCopy(failure, t)}</strong>
          {failure.message ? <p className={css.diagnostic}>{truncateDiagnostic(failure.message)}</p> : null}
          {usage ? <p>{t('usageStaleHint')}</p> : null}
          {failure.missingCredential && openSettings
            ? <button type="button" className={css.retry} onClick={() => {
              if (openSettings()) setOpen(false)
              else setSettingsMiss(true)
            }}>
              {t('usageAddKey')}
            </button>
            : null}
          {failure.missingCredential && (!openSettings || settingsMiss) ? <p>{t('usageAddKeyHint')}</p> : null}
        </div> : null}
        {failure ? <button type="button" className={css.retry} disabled={refreshing}
          onClick={() => { retry.current() }}>{t(refreshing ? 'usageRefreshing' : 'usageRetry')}</button> : null}
        {!failure && !usage && stale ? <div className={css.warning} role="alert">
          <strong>{t('usageRefreshFailed')}</strong>
          <p>{t('usageUnavailable')}</p>
          <button type="button" className={css.retry} disabled={refreshing}
            onClick={() => { retry.current() }}>{t(refreshing ? 'usageRefreshing' : 'usageRetry')}</button>
        </div> : null}
        {usage ? <>
          {usage.plan ? <p className={css.sectionTitle}>
            <span className={css.planBadge}>{t('usagePlanLabel')}: {usage.plan}</span>
            {planPrice === undefined ? null : <span className={css.planPrice}>{formatCredits(planPrice, getLocale?.())}</span>}
          </p> : null}
          <div className={css.windows}>
            {(['rolling', 'weekly', 'monthly'] as const).map(key => {
              const item = usage[key]
              // A wallet-only account has no pool to spend from, so the row must
              // not read as "0% of nothing".
              const walletOnly = key === 'monthly' && usage.monthly.limit === undefined
              const lines = key === 'monthly' ? monthlyLines(usage, t, getLocale?.()) : {
                amount: spendAmount(item, t, getLocale?.()),
                note: item.used === undefined || item.limit === undefined ? undefined
                  : t('usageRemaining', { amount: formatCredits(Math.max(0, item.limit - item.used), getLocale?.()) }),
              }
              const level = windowTone(item)
              return <div className={css.win} key={key}>
                <div className={css.meta}>
                  <span className={css.winLabel}>{t(`usage_${key}`)}</span>
                  <span className={css.winReset}>{key === 'monthly'
                    ? monthlyResetText(item.resetsAt, t, getLocale?.())
                    : releaseText(item.resetsAt, t, getLocale?.())}</span>
                  {walletOnly ? null : <strong className={css.winPercent} data-level={level}>{displayPercent(item)}%</strong>}
                </div>
                {walletOnly ? null : <progress className={[usageLevel(item), key === 'rolling' ? css.progressRolling : key === 'weekly' ? css.progressWeekly : css.progressMonthly].filter(Boolean).join(' ')}
                  aria-label={t(`usage_${key}`)} max={100} value={Math.min(100, item.percent)} />}
                {lines.amount || lines.note ? <div className={css.winFigures}>
                  {lines.amount ? <span className={css.winAmount}>{lines.amount}</span> : null}
                  {lines.note ? <span className={css.winNote}>{lines.note}</span> : null}
                </div> : null}
                {item.status === 'rate-limited' && <div className={css.limitedText}>{t('usageLimited')}</div>}
              </div>
            })}
          </div>
          {/* The popover shows the three windows and what the last request
              cost, and nothing else: per-model request guardrails and the
              per-model capacity estimate belong to the console, where there is
              room to read them. Keeping them here turned a glance into a
              scroll. */}
          {lastRequest ? <p className={css.hint} title={usage.lastRequest?.requestId}>{lastRequest}</p> : null}
        </> : failure || stale ? null : <p className={css.hint}>{t('usageLoading')}</p>}
        {!sidebar && sessionId && readSessionUsage ? <SessionUsageBlock sessionId={sessionId}
          readSessionUsage={readSessionUsage} catalog={catalog} endpointKey={endpointKey} t={t} getLocale={getLocale} /> : null}
        {current ? <div className={css.actions}>
          <span className={css.updated}>{t('usageLastUpdated')} {panelDateTime(current.updatedAt, getLocale?.())}</span>
          {!failure ? <button type="button" className={css.refresh} disabled={refreshing}
            onClick={() => { retry.current() }}>{t(refreshing ? 'usageRefreshing' : 'usageRefresh')}</button> : null}
        </div> : null}
      </>}
      </div>
    </div>}
  </span>
}
