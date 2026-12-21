/** Serialized account commands, primary selection and plugin usage reads. */
import {
  type SettingsWriteResult,
  PROFILE_ENTRY_ID,
  type KodoAccountSwitch,
  ACCOUNT_REF_PREFIX,
  accountRefOf,
  accountsOf,
  DEFAULT_KODO_PLAN,
  MAX_ACCOUNTS,
  moveAccountFirst,
  type AccountSettings,
  type KodoAccount,
  type KodoSessionAccount,
  parseAccountCommand,
  type AccountCommand,
  type KodoPlan,
  type KodoPlanCode,
  parseKodoUsage,
  parseKodoAllowances,
  type KodoAllowances,
  type KodoSessionUsage,
  type KodoUsage,
  type KodoRequestCredits,
  type KodoLastFailure,
  type UsageWindow,
  assertProxyURL,
} from './contracts.ts'
import { credentialRef, type CredentialProvider } from '@deepseek-ai/dsh-credentials'
import type { KodoAccountSettlement } from './adapter.ts'
import { type OpenKodoConfig, assertBaseURL } from './config.ts'
import type { Context } from '@deepseek-ai/cordis'
import type { SessionEvent, SessionId } from '@deepseek-ai/dsh-session'
import { TypertRemoteService, RemoteError } from '@deepseek-ai/dsh-typert-protocol'
import { randomUUID } from 'node:crypto'
import { attributionHeaders } from '@deepseek-ai/dsh-llm'
import {
  diagnosticURL,
  fetchJsonResponse,
  transportFailure,
  ProxyTransport,
  readUsageError,
} from './transport.ts'
import { readOpenKodoUsage } from './usage.ts'
import { summarizeSessionUsage } from './session-usage.ts'
import type { RequestCreditMicros } from './credits.ts'
import { setTimeout as delay } from 'node:timers/promises'

export interface AccountSettingsWriter {
  describe(): readonly { ns: string; revision: number; value: unknown }[]
  mutate(ns: string, ops: readonly { op: 'set'; path: string[]; value: unknown }[], expectedRevision?: number): Promise<unknown>
}

/** Locate the profile entry that owns this mount's account metadata. */
export function accountSettingsRow(settings: AccountSettingsWriter) {
  const rows = settings.describe()
  return rows.find(row => row.ns === PROFILE_ENTRY_ID)
}

export interface AttemptOutcome {
  failure?: { code: string }
  emitted: boolean
  totalTokens: number
  aborted: boolean
  hasNext: boolean
}

/** Switching accounts must never replay output, charged work or model permission failures. */
export function accountFallback(outcome: AttemptOutcome): KodoAccountSwitch['reason'] | undefined {
  if (outcome.emitted || outcome.totalTokens > 0 || outcome.aborted || !outcome.hasNext) return undefined
  switch (outcome.failure?.code) {
    case 'RATE_LIMIT': return 'rate-limit'
    case 'QUOTA': return 'quota'
    case 'AUTH':
    case 'MISSING_CREDENTIAL':
    case 'INVALID_CREDENTIAL': return 'credential'
    default: return undefined
  }
}

/** Default key cooldown (5 minutes) for quota exhaustion and rejected credentials. */
export const REJECTED_KEY_TTL_MS = 5 * 60_000

/** Default key cooldown (15 seconds) for transient HTTP 429 rate limits without a Retry-After header. */
export const DEFAULT_RATE_LIMIT_KEY_TTL_MS = 15_000

/** Minimum key cooldown for transient HTTP 429 rate limits. */
export const MIN_RATE_LIMIT_KEY_TTL_MS = 1_000

/** Only credential, rate and quota failures cool down a key; PERMISSION_DENIED is model-scoped. */
export function isGatewayKeyRejection(failure: { code: string }): boolean {
  return ['INVALID_CREDENTIAL', 'AUTH', 'RATE_LIMIT', 'QUOTA'].includes(failure.code)
}

/**
 * Compute how long a gateway-rejected key should be cooled down before being
 * retried. Credential and quota rejections use the 5-minute window; transient
 * `RATE_LIMIT` failures honor `providerRetryAfterMs` (defaulting to 15s, bounded
 * to `[1s, 5m]`).
 */
export function gatewayKeyRejectionTtlMs(failure: { code: string; providerRetryAfterMs?: number }): number | undefined {
  if (!isGatewayKeyRejection(failure)) return undefined
  if (failure.code === 'RATE_LIMIT') {
    const raw = failure.providerRetryAfterMs
    const delay = typeof raw === 'number' && Number.isFinite(raw) && raw > 0
      ? Math.ceil(raw)
      : DEFAULT_RATE_LIMIT_KEY_TTL_MS
    return Math.min(Math.max(delay, MIN_RATE_LIMIT_KEY_TTL_MS), REJECTED_KEY_TTL_MS)
  }
  return REJECTED_KEY_TTL_MS
}

type AccountCredentials = Pick<CredentialProvider, 'describe' | 'resolve' | 'set' | 'unset'>

type Connection = { settings: AccountSettingsWriter; credentials: AccountCredentials }

function accountIdentity(config: OpenKodoConfig): string {
  return JSON.stringify([config.enabled, accountRefOf(config), config.accounts, config.autoSwitch, config.baseURL, config.proxyURL])
}

/** The profile plan mirrors the first account's own tier, so the picker never contradicts it. */
function syncedPlanPatch(accounts: readonly KodoAccount[], previousPlan: KodoPlanCode | undefined): { kodoPlan: KodoPlanCode } | Record<string, never> {
  const nextPlan = accounts[0]?.plan ?? (previousPlan && previousPlan !== DEFAULT_KODO_PLAN ? DEFAULT_KODO_PLAN : undefined)
  return nextPlan ? { kodoPlan: nextPlan } : {}
}

function ownsAccountCredential(account: KodoAccount): boolean {
  return /^[a-f0-9]{32}$/.test(account.id) && account.apiKeyEnv === ACCOUNT_REF_PREFIX + account.id.toUpperCase()
}

/** Profile changes are serialized. Request selections belong to the individual session. */
export class KodoAccountManager {
  private connection: Connection | undefined
  private queue: Promise<unknown> = Promise.resolve()
  private generation = 0
  private signature = ''
  private credentialGeneration = 0
  private settingsGeneration = 0
  private latestSeq = -1
  private notice: KodoAccountSwitch | undefined
  private sessionRevision = 0
  private readonly sessions = new Map<string, { ref?: string; notice?: KodoAccountSwitch; revision: number; seq: number }>()

  constructor(
    private readonly config: () => OpenKodoConfig,
    private readonly logger: { warn(message: string): void },
  ) {}

  connect(settings: AccountSettingsWriter, credentials: AccountCredentials): () => void {
    const connection = this.connection = { settings, credentials }
    this.signature = ''
    this.capture()
    return () => {
      if (this.connection !== connection) return
      this.connection = undefined
      this.sessions.clear()
      this.signature = ''
      this.capture()
    }
  }

  private enqueue<T>(work: () => Promise<T>): Promise<T> {
    const pending = this.queue.then(work)
    // Keep the lane occupied until actual writes settle, even if the RPC caller leaves.
    this.queue = pending.catch(() => {})
    return pending
  }

  private read(connection: Connection) {
    if (this.connection !== connection) throw new Error('Account connection changed')
    const row = accountSettingsRow(connection.settings)
    if (!row) throw new Error('Account settings are unavailable')
    return { ...row, value: row.value as AccountSettings }
  }

  private async write(connection: Connection, patch: Record<string, unknown>): Promise<SettingsWriteResult> {
    const row = this.read(connection)
    await connection.settings.mutate(row.ns, Object.entries(patch).map(([field, value]) => ({ op: 'set' as const, path: [field], value })), row.revision)
    this.settingsGeneration++
    return 'applied'
  }

  execute(raw: AccountCommand): Promise<SettingsWriteResult> {
    const command = parseAccountCommand(raw)
    const connection = this.connection
    return this.enqueue(async () => {
      if (!connection || this.connection !== connection) return 'rejected'
      try { return await this.executeCommand(connection, command) }
      catch {
        this.logger.warn('llm-openkodo: account command failed; reload settings and retry')
        return 'unknown'
      }
    })
  }

  /**
   * Write one or more profile fields on the same serialized lane as account
   * commands. Used by native surfaces that manage settings the Web UI owns in
   * its own form (model visibility, auto-switch, ...).
   */
  updateProfile(patch: Record<string, unknown>): Promise<SettingsWriteResult> {
    const connection = this.connection
    return this.enqueue(async () => {
      if (!connection || this.connection !== connection) return 'rejected'
      try { return await this.write(connection, patch) }
      catch {
        this.logger.warn('llm-openkodo: profile update failed; reload settings and retry')
        return 'unknown'
      }
    })
  }

  private async executeCommand(connection: Connection, command: AccountCommand): Promise<SettingsWriteResult> {
    const { credentials } = connection
    let value = this.read(connection).value
    if (command.kind === 'auto-switch') return this.write(connection, { autoSwitch: command.value })
    if (command.kind === 'add') {
      const ref = ACCOUNT_REF_PREFIX + command.id.toUpperCase()
      if (value.accounts?.some(account => account.id === command.id && account.apiKeyEnv === ref)) return 'applied'
      const previousRef = accountRefOf(value)
      let accounts = [...accountsOf(value)]
      const configured = await Promise.all(accounts.map(account => credentials.describe(credentialRef(account.apiKeyEnv))))
      // The implicit environment reference remains usable for existing profiles.
      // Do not create an empty row for it when adding the first real account.
      if (value.accounts == null) accounts = accounts.filter((account, index) => account.name || configured[index]?.configured)
      if (accounts.length >= MAX_ACCOUNTS || accounts.some(account => account.id === command.id || account.apiKeyEnv === ref)) return 'rejected'
      await credentials.set(credentialRef(ref), command.key.trim())
      try {
        value = this.read(connection).value
        const retained = accountsOf(value).filter(account => value.accounts != null || account.name || accounts.some(saved => saved.apiKeyEnv === account.apiKeyEnv))
        if (retained.length >= MAX_ACCOUNTS || retained.some(account => account.id === command.id || account.apiKeyEnv === ref)) {
          throw new Error('Account list changed while storing the credential')
        }
        const added: KodoAccount = {
          id: command.id,
          name: command.name.trim(),
          apiKeyEnv: ref,
          ...(command.plan ? { plan: command.plan } : {}),
        }
        const selected = accountRefOf(value) === previousRef && configured.every(info => !info.configured) ? ref : accountRefOf(value)
        const next = [...moveAccountFirst([...retained, added], selected)]
        return await this.write(connection, {
          accounts: next,
          apiKeyEnv: next[0]!.apiKeyEnv,
          ...(command.plan ? syncedPlanPatch(next, value.kodoPlan) : {}),
        })
      } catch (error) {
        // A refused metadata write must not leave the new secret behind.
        await credentials.unset(credentialRef(ref)).catch(() => {
          this.logger.warn('llm-openkodo: could not clean up an unused account credential')
        })
        throw error
      }
    }
    const account = accountsOf(value).find(account => account.apiKeyEnv === command.ref)
    if (!account) return 'rejected'
    if (command.kind === 'replace-key') {
      const info = await credentials.describe(credentialRef(command.ref))
      if (!info.writable) return 'rejected'
      if (!accountsOf(this.read(connection).value).some(entry => entry.id === account.id && entry.apiKeyEnv === command.ref)) return 'rejected'
      await credentials.set(credentialRef(command.ref), command.key.trim())
      return 'applied'
    }
    if (command.kind === 'remove') {
      let previous: Awaited<ReturnType<AccountCredentials['resolve']>>
      if (ownsAccountCredential(account)) {
        const info = await credentials.describe(credentialRef(command.ref))
        if (info.configured && !info.writable) return 'rejected'
        previous = await credentials.resolve(credentialRef(command.ref))
        if (!accountsOf(this.read(connection).value).some(entry => entry.id === account.id && entry.apiKeyEnv === command.ref)) return 'rejected'
        if (info.configured) await credentials.unset(credentialRef(command.ref))
      }
      try {
        value = this.read(connection).value
        const accounts = accountsOf(value).filter(entry => entry.apiKeyEnv !== command.ref)
        return await this.write(connection, {
          accounts: [...accounts],
          apiKeyEnv: accounts[0]?.apiKeyEnv ?? accountRefOf(value),
          ...(accounts.length > 0 ? syncedPlanPatch(accounts, value.kodoPlan) : {}),
        })
      } catch (error) {
        if (previous && this.connection === connection && accountsOf(this.read(connection).value).some(entry => entry.id === account.id && entry.apiKeyEnv === command.ref)) await credentials.set(credentialRef(command.ref), previous.value).catch(() => {
          this.logger.warn('llm-openkodo: could not restore an account credential after a refused removal')
        })
        throw error
      }
    }
    const accounts = [...accountsOf(this.read(connection).value)]
    if (command.kind === 'rename') return this.write(connection, {
      accounts: accounts.map(account => account.apiKeyEnv === command.ref ? { ...account, name: command.name.trim() } : account),
    })
    if (command.kind === 'set-plan') {
      if (value.accounts?.some(entry => entry.apiKeyEnv === command.ref)) {
        return this.write(connection, {
          accounts: accounts.map(entry => entry.apiKeyEnv === command.ref ? { ...entry, plan: command.plan } : entry),
          ...(command.ref === accountRefOf(value) ? { kodoPlan: command.plan } : {}),
        })
      }
      if (value.accounts == null && command.ref === accountRefOf(value)) {
        return this.write(connection, { kodoPlan: command.plan })
      }
      return 'rejected'
    }
    if (command.kind === 'select') {
      const next = [...moveAccountFirst(accounts, command.ref)]
      return this.write(connection, {
        accounts: next,
        apiKeyEnv: command.ref,
        ...syncedPlanPatch(next, value.kodoPlan),
      })
    }
    const from = accounts.findIndex(account => account.apiKeyEnv === command.ref)
    if (from < 0 || command.toIndex >= accounts.length) return 'rejected'
    if (from === command.toIndex) return 'applied'
    const [moved] = accounts.splice(from, 1)
    accounts.splice(command.toIndex, 0, moved!)
    return this.write(connection, {
      accounts,
      apiKeyEnv: accounts[0]!.apiKeyEnv,
      ...syncedPlanPatch(accounts, value.kodoPlan),
    })
  }

  /**
   * The Host announces every revision of this profile entry, including edits
   * made outside this manager (forms, native config, `A -> C -> A` round
   * trips). Counting them keeps `capture()` free of `settings.describe()`,
   * which deep-clones every namespace, on request and usage-poll hot paths.
   */
  settingsChanged(): void { this.settingsGeneration++ }

  /** A freshness fence prevents an old request from overriding a later user choice. */
  capture(): number {
    const config = this.config()
    const signature = JSON.stringify([accountIdentity(config), this.credentialGeneration, this.settingsGeneration])
    if (signature !== this.signature) {
      this.signature = signature
      this.generation++
      this.notice = undefined
      const refs = new Set(accountsOf(config).map(account => account.apiKeyEnv))
      for (const [id, selection] of this.sessions) {
        if (selection.ref !== undefined && !refs.has(selection.ref)) this.sessions.delete(id)
        else if (selection.notice) delete selection.notice
      }
    }
    return this.generation
  }

  credentialChanged(): void { this.credentialGeneration++; this.capture() }
  lastSwitch(): KodoAccountSwitch | undefined { this.capture(); return this.notice }

  sessionAccount(sessionId: string, config = this.config()): KodoSessionAccount & { revision: number } {
    this.capture()
    const selected = this.sessions.get(sessionId)
    const ref = selected?.ref !== undefined && accountsOf(config).some(account => account.apiKeyEnv === selected.ref)
      ? selected.ref : accountRefOf(config)
    return {
      ref,
      revision: selected?.revision ?? 0,
      ...(selected?.ref === ref && selected.notice ? { notice: selected.notice } : {}),
    }
  }

  /** Give a pending dispatch a revision without pinning the default
   * account before settlement or creating state from UI reads. */
  captureSession(sessionId: string, config = this.config()): { ref: string; revision: number } {
    const { ref, revision } = this.sessionAccount(sessionId, config)
    if (revision !== 0) return { ref, revision }
    const next = ++this.sessionRevision
    this.sessions.set(sessionId, { revision: next, seq: -1 })
    return { ref, revision: next }
  }

  selectSession(sessionId: string, ref: string): KodoSessionAccount {
    const config = this.config()
    if (!accountsOf(config).some(account => account.apiKeyEnv === ref)) {
      throw new RemoteError('gateway/bad-request', 'Unknown OpenKodo account', {})
    }
    this.capture()
    this.sessions.set(sessionId, { ref, revision: ++this.sessionRevision, seq: -1 })
    return { ref }
  }

  removeSession(sessionId: string): void {
    // Remove only this session's revision. A reused ID gets a new revision.
    this.sessions.delete(sessionId)
  }

  settle(event: KodoAccountSettlement): void {
    if (event.generation !== this.capture()) return
    if (accountIdentity(this.config()) !== accountIdentity(event.config)
      || !accountsOf(this.config()).some(account => account.apiKeyEnv === event.ref)) return
    if (event.sessionId === undefined) {
      if (event.seq < this.latestSeq) return
      this.latestSeq = event.seq
      this.notice = event.notice
      return
    }
    const session = this.sessions.get(event.sessionId)
    if (!session || event.sessionRevision !== session.revision || event.seq < session.seq) return
    const { revision } = session
    const promote = event.notice && event.notice.reason !== 'rate-limit' && event.config.autoSwitch
    const ref = promote ? event.ref : session.ref ?? accountRefOf(event.config)
    this.sessions.set(event.sessionId, {
      ref,
      revision: promote && ref !== session.ref ? ++this.sessionRevision : revision,
      seq: event.seq,
      ...(event.notice ? { notice: event.notice } : {}),
    })
  }
}

/** The browser sends commands; the host owns credentials and metadata writes. */
export class KodoAccountsService extends TypertRemoteService {
  constructor(ctx: Context, private readonly options: { manager: KodoAccountManager }) {
    super(ctx, 'openkodoAccounts')
  }

  execute(command: AccountCommand) {
    return this.options.manager.execute(command)
  }

  readSession(sessionId: string): KodoSessionAccount {
    this.requireOwner()
    const { ref, notice } = this.options.manager.sessionAccount(sessionId)
    return { ref, ...(notice ? { notice } : {}) }
  }

  selectSession(sessionId: string, ref: string): KodoSessionAccount {
    this.requireOwner()
    return this.options.manager.selectSession(sessionId, ref)
  }

  private requireOwner(): void {
    if (this.ctx.invocation?.peer.principal.kind !== 'owner') {
      throw new RemoteError('gateway/bad-request', 'OpenKodo session account requires the host owner', {})
    }
  }
}

const USAGE_MAX_BYTES = 1024 * 1024

/** The plans document is larger than a usage reading but still small. */
const ALLOWANCES_MAX_BYTES = 2 * 1024 * 1024

/** Published plans change rarely, so one read serves every planner view. */
const ALLOWANCES_TTL_MS = 30 * 60_000

/** OpenKodo allows 60 usage reads a minute per account and caches for ~10 s. */
export const USAGE_MIN_INTERVAL_MS = 10_000

interface UsageOptions {
  baseURL: () => string
  proxyURL?: () => string
  transport?: ProxyTransport
  resolveApiKey: (ref?: string) => Promise<string | undefined>
  activeRef?: () => string
  accountRefs?: () => readonly string[]
  lastSwitch?: () => KodoAccountSwitch | undefined
  /** The most recent request failure, for the console's diagnostic line. */
  lastFailure?: () => KodoLastFailure | undefined
  /** Host session store, when the profile exposes one. */
  sessions?: () => { get(id: SessionId): { readEvents(): Promise<readonly SessionEvent[]> } | undefined } | undefined
}

/** One account's opaque identity, its last upstream call and its last usable read. */
interface UsageIdentity {
  baseURL: string
  proxyURL: string
  key: string
  source: string
  lastCallAt: number
  inFlight?: Promise<KodoUsage>
  lastResult?: KodoUsage
}

/**
 * Move the monthly pool to a balance the gateway just reported.
 *
 * The pool's cap is a plan fact, so only the spend side moves. An account
 * without a pool (welcome credits or wallet only) keeps its balance-shaped row.
 * @param window - the last reading's monthly window.
 * @param remaining - the pool balance after the request, in US dollars.
 * @returns the patched window.
 */
function patchMonthlyWindow(window: UsageWindow, remaining: number): UsageWindow {
  if (window.limit === undefined || window.limit <= 0) return window
  const used = Math.round(Math.max(0, window.limit - remaining) * 100) / 100
  return {
    ...window,
    status: remaining <= 0 ? 'rate-limited' : 'ok',
    percent: Math.round(Math.min(100, Math.max(0, (used / window.limit) * 100)) * 100) / 100,
    used,
  }
}

/** Account statistics are fetched on the Host; credentials never enter the browser. */
export class KodoUsageService extends TypertRemoteService {
  private readonly identities = new Map<string, UsageIdentity>()
  private readonly transport: ProxyTransport
  private allowances: { value: KodoAllowances } | undefined
  private allowancesUntil = 0

  constructor(ctx: Context, private readonly options: UsageOptions) {
    super(ctx, 'openkodoUsage')
    this.transport = options.transport ?? new ProxyTransport()
    if (!options.transport) ctx.effect(() => () => this.transport.dispose())
  }

  async read(): Promise<KodoUsage> {
    try {
      const usage = await this.readRef(this.options.activeRef?.())
      const lastSwitch = this.options.lastSwitch?.()
      const lastFailure = this.options.lastFailure?.()
      return { ...usage,
        ...lastSwitch === undefined ? {} : { lastSwitch },
        ...lastFailure === undefined ? {} : { lastFailure } }
    } catch (error) {
      const lastSwitch = this.options.lastSwitch?.()
      if (lastSwitch && error instanceof RemoteError && error.code === 'openkodo/usage-unavailable') {
        throw new RemoteError('openkodo/usage-unavailable', error.message,
          { ...(error as RemoteError<'openkodo/usage-unavailable'>).details, lastSwitch }, { cause: error })
      }
      throw error
    }
  }

  async readAccount(ref: string): Promise<KodoUsage> {
    if (!this.options.accountRefs?.().includes(ref)) {
      throw new RemoteError('gateway/bad-request', 'Unknown OpenKodo account', {})
    }
    return this.readRef(ref)
  }

  /** Token usage of this plugin's committed replies in one DSH session. */
  async readSessionUsage(sessionId: string): Promise<KodoSessionUsage> {
    const session = this.options.sessions?.()?.get(sessionId as SessionId)
    if (!session) return summarizeSessionUsage(sessionId, [])
    return summarizeSessionUsage(sessionId, await session.readEvents())
  }

  /**
   * The per-model spend allowances OpenKodo publishes for every tier.
   *
   * The endpoint is public, carries no account state and changes only when the
   * gateway re-publishes its plans, so one answer is reused for a long while
   * rather than fetched per page view. A failure keeps the last good answer: a
   * planner showing slightly stale caps is better than one that cannot open.
   * @returns the published allowances.
   */
  async readAllowances(): Promise<KodoAllowances> {
    if (this.allowances && Date.now() < this.allowancesUntil) return this.allowances.value
    const origin = this.options.baseURL().replace(/\/v1$/, '')
    const endpoint = diagnosticURL(`${origin}/api/public/plans`)
    const signal = AbortSignal.timeout(10_000)
    let result: Awaited<ReturnType<typeof fetchJsonResponse>>
    try {
      result = await fetchJsonResponse(`${origin}/api/public/plans`, {
        headers: { ...attributionHeaders(), Accept: 'application/json' },
        signal,
        redirect: 'error',
      }, ALLOWANCES_MAX_BYTES, 'identity', this.transport.forProxy(this.options.proxyURL?.() ?? ''))
    } catch (error: unknown) {
      if (this.allowances) return this.allowances.value
      const invalid = error instanceof SyntaxError || error instanceof RangeError
      throw new RemoteError('openkodo/allowances-unavailable', `Could not read ${endpoint}: ${transportFailure(error)}`, {
        retryable: true, retainPrevious: !invalid,
      }, { cause: error })
    }
    const { response, body } = result
    if (!response.ok) {
      if (this.allowances) return this.allowances.value
      throw new RemoteError('openkodo/allowances-unavailable',
        `OpenKodo allowances unavailable (HTTP ${response.status})`, {
          retryable: response.status === 408 || response.status === 429 || response.status >= 500,
          retainPrevious: response.status === 408 || response.status === 429 || response.status >= 500,
          status: response.status,
        })
    }
    const value = parseKodoAllowances(body)
    this.allowances = { value }
    this.allowancesUntil = Date.now() + ALLOWANCES_TTL_MS
    return value
  }

  /**
   * Record what the gateway said one finished request cost.
   *
   * The value arrives between quota reads, so the pool balance is patched into
   * the last reading instead of forcing another upstream call; the next read
   * inside the spacing window then returns the patched snapshot, and a later one
   * refreshes the rolling windows from upstream.
   * @param ref - the account that served the request.
   * @param credits - the amounts the gateway reported, in micro-credits.
   */
  recordRequestCredits(ref: string, credits: RequestCreditMicros): void {
    const refs = this.options.accountRefs?.()
    if (refs && !refs.includes(ref)) return
    const record = this.identities.get(ref)
    // Without a cached reading there is nothing to patch: the next read reports
    // the same facts from upstream and carries the credits as `lastRequest`.
    if (record?.lastResult === undefined) return
    const remaining = credits.remainingMicros / 1_000_000
    const reported: KodoRequestCredits = {
      used: credits.usedMicros / 1_000_000,
      remaining,
      at: Number.isSafeInteger(credits.at) && credits.at >= 0 ? credits.at : Date.now(),
      ...credits.model === undefined ? {} : { model: credits.model },
      ...credits.requestId === undefined ? {} : { requestId: credits.requestId },
    }
    record.lastResult = {
      ...record.lastResult,
      monthly: patchMonthlyWindow(record.lastResult.monthly, remaining),
      balance: Math.round(remaining * 100) / 100,
      lastRequest: reported,
    }
  }

  private async readRef(ref?: string): Promise<KodoUsage> {
    const identityKey = ref ?? ''
    // Retire removed accounts, including their secret-bearing identity records.
    const refs = this.options.accountRefs?.()
    if (refs) for (const saved of this.identities.keys()) {
      if (saved && !refs.includes(saved)) this.identities.delete(saved)
    }
    const baseURL = assertBaseURL(this.options.baseURL()).replace(/\/$/, '')
    const proxyURL = assertProxyURL(this.options.proxyURL?.())
    let key: string | undefined
    try {
      key = await this.options.resolveApiKey(ref)
    } catch (error: unknown) {
      this.identities.delete(identityKey)
      const missing = error instanceof Error && 'code' in error && error.code === 'MISSING_CREDENTIAL'
      throw new RemoteError('openkodo/usage-unavailable', missing
        ? 'OpenKodo API key is not configured' : 'Could not resolve the OpenKodo API key', {
        retryable: !missing, retainPrevious: false, ...(missing ? { missingCredential: true } : {}),
      }, { cause: error })
    }
    if (!key) {
      this.identities.delete(identityKey)
      throw new RemoteError('openkodo/usage-unavailable', 'OpenKodo API key is not configured', {
        retryable: false, retainPrevious: false, missingCredential: true,
      })
    }
    let identity = this.identities.get(identityKey)
    if (identity?.baseURL !== baseURL || identity.proxyURL !== proxyURL || identity.key !== key) {
      identity = { baseURL, proxyURL, key, source: randomUUID(), lastCallAt: 0 }
      this.identities.set(identityKey, identity)
    }
    const record = identity
    const { source } = record
    if (record.inFlight) return record.inFlight
    const since = Date.now() - record.lastCallAt
    if (since < USAGE_MIN_INTERVAL_MS && record.lastResult !== undefined) return record.lastResult
    const pending = (record.inFlight = (async () => {
      // Space upstream calls per account: the server allows 60 a minute and
      // caches for ~10 s, so a second read inside the window is pure waste.
      if (since < USAGE_MIN_INTERVAL_MS) await delay(USAGE_MIN_INTERVAL_MS - since)
      record.lastCallAt = Date.now()
      const usage = await this.fetchUsage(baseURL, key!, source, proxyURL, this.transport.forProxy(proxyURL))
      record.lastResult = usage
      return usage
    })())
    try { return await pending } finally { if (record.inFlight === pending) record.inFlight = undefined }
  }

  private async fetchUsage(baseURL: string, key: string, source: string, proxyURL: string, fetcher?: typeof globalThis.fetch): Promise<KodoUsage> {
    const origin = baseURL.replace(/\/v1$/, '')
    const endpoint = diagnosticURL(`${origin}/api/plugin/usage`)
    const signal = AbortSignal.timeout(10_000)
    let result: Awaited<ReturnType<typeof fetchJsonResponse>>
    try {
      result = await fetchJsonResponse(`${origin}/api/plugin/usage`, {
        headers: { ...attributionHeaders(), Authorization: `Bearer ${key}`, Accept: 'application/json' },
        signal,
        redirect: 'error',
      }, USAGE_MAX_BYTES, 'identity', fetcher,
      response => readUsageError(response, { apiKey: key, baseURL, proxyURL, signal }))
    } catch (error: unknown) {
      const invalid = error instanceof SyntaxError || error instanceof RangeError
      const detail = error instanceof SyntaxError ? 'invalid JSON response'
        : error instanceof RangeError ? `response exceeds the ${USAGE_MAX_BYTES} byte limit`
          : transportFailure(error)
      throw new RemoteError('openkodo/usage-unavailable', `Could not read ${endpoint}: ${detail}`, {
        retryable: true, retainPrevious: !invalid, source,
      }, { cause: error })
    }
    const { response, body } = result
    if (!response.ok) {
      const temporary = response.status === 408 || response.status === 429 || response.status >= 500
      // The browser maps `status` to localized copy; the English sentence here is the diagnostic fallback.
      const hint = response.status === 401 || response.status === 403 ? '. Check your API key and OpenKodo plan permissions.'
        : response.status === 402 ? '. The account is out of credits; wait for the next period, top up, or switch to another account.'
          : response.status === 429 ? '. The 5-hour limit or the concurrency cap was reached; wait for the Retry-After window or switch to another account.'
            : ''
      const reason = typeof body === 'string' && body ? ` Upstream: ${body}` : ''
      throw new RemoteError('openkodo/usage-unavailable', `OpenKodo usage unavailable (HTTP ${response.status})${hint}${reason}`, {
        retryable: temporary, retainPrevious: temporary, status: response.status, source,
      })
    }
    try {
      const usage = parseKodoUsage(readOpenKodoUsage(body))
      return { ...usage, source }
    } catch (error: unknown) {
      throw new RemoteError('openkodo/usage-unavailable', 'Invalid OpenKodo usage response', {
        retryable: true, retainPrevious: false, source,
      }, { cause: error })
    }
  }
}
