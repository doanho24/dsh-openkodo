// @vitest-environment jsdom
/**
 * Settings section contract: the controller's typed drafts (immediate vs staged
 * fields, validation, save/discard, retry policy, accounts and the model
 * listing) and the section's four tabs.
 */
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OpenKodoSection } from '../src/client/Section.tsx'
import { KodoPage } from '../src/client/pages/Page.tsx'
import { resetPageTab, setPageTab } from '../src/client/pages/nav.ts'
import {
  IMMEDIATE_TEXT_FIELDS,
  OpenKodoSectionController,
  STAGED_TEXT_FIELDS,
  TEXT_FIELDS,
  type OpenKodoSettings,
} from '../src/client/controller.ts'
import { RemoteError, createConfigForm, sectionProps, translator } from './support/client.tsx'
import { en } from '../src/client/presentation.ts'
import { pageShellOf, usageOf } from './support/pages.tsx'
import type { KodoModelCatalog, KodoUsage } from '../src/contracts.ts'

afterEach(() => { cleanup() })
beforeEach(() => {
  vi.clearAllMocks()
  // The section remembers its open tab for the session; each test starts on the
  // overview landing state.
  sessionStorage.clear()
})

const t = translator('en')

interface ControllerHarness {
  controller: OpenKodoSectionController
  host: ReturnType<typeof createConfigForm<OpenKodoSettings>>
  describe: ReturnType<typeof vi.fn>
  readUsage: ReturnType<typeof vi.fn>
  readModels: ReturnType<typeof vi.fn>
  execute: ReturnType<typeof vi.fn>
}

function harness(options: {
  value?: OpenKodoSettings
  user?: Record<string, unknown>
  usage?: KodoUsage | ((ref: string) => Promise<KodoUsage>)
  catalog?: KodoModelCatalog
  describeResult?: Record<string, { configured: boolean; writable: boolean }>
} = {}): ControllerHarness {
  const host = createConfigForm<OpenKodoSettings>({ enabled: true, ...options.value })
  if (options.user) host.publish({ user: options.user })
  const describe = vi.fn(async () => ({ ok: true, value: options.describeResult ?? {} }))
  const readUsage = vi.fn(async (ref: string) => (typeof options.usage === 'function' ? options.usage(ref) : options.usage ?? usageOf()))
  const readModels = vi.fn(async () => ({ ok: true, value: options.catalog ?? { models: [], stale: false } }))
  const execute = vi.fn(async () => 'applied' as const)
  const controller = new OpenKodoSectionController(
    host.form,
    { remote: { credentials: { describe } } } as never,
    readModels,
    readUsage,
    execute,
  )
  return { controller, host, describe, readUsage, readModels, execute }
}

describe('field classification', () => {
  it('applies display switches immediately and stages only the advanced tuning', () => {
    expect(IMMEDIATE_TEXT_FIELDS).toEqual(['usageDisplay', 'usagePillStyle', 'usagePillBorder', 'kodoPlan',
      'showSidebarQuota', 'showModelBadge'])
    expect(STAGED_TEXT_FIELDS).toContain('baseURL')
    expect(STAGED_TEXT_FIELDS).toContain('proxyURL')
    expect(STAGED_TEXT_FIELDS).toContain('retryMode')
    // The Free channel and the theme picker are gone from both lists.
    for (const field of TEXT_FIELDS) {
      expect(field).not.toMatch(/free|theme/i)
    }
  })
})

describe('controller: immediate fields', () => {
  it('keeps a default-only entry, rolls back a refused write and saves an explicit reset', async () => {
    const modelLimits = { model: { defaultReasoningEffort: 'off' } }
    const { controller, host } = harness({ value: { modelLimits } })
    const face = controller.inject()
    const state = () => face.hooks.openkodo.getSnapshot()
    expect(state().modelLimitDraft).toEqual(modelLimits)
    host.set.mockResolvedValueOnce(false)
    face.editModelLimits({ model: { defaultReasoningEffort: 'high' } })
    await waitFor(() => { expect(state().writeFailed).toBe('modelLimits') })
    expect(state().modelLimitDraft).toEqual(modelLimits)
    const reset = { model: { defaultReasoningEffort: null } }
    face.editModelLimits(reset)
    await waitFor(() => { expect(state().modelLimitDraft).toEqual(reset) })
    expect(host.set).toHaveBeenLastCalledWith('modelLimits', reset)
    expect(state().writeFailed).toBeUndefined()
    face.resetField('modelLimits')
    await waitFor(() => { expect(state().modelLimitDraft).toEqual(modelLimits) })
  })

  it('writes a display switch straight through and never stages a draft', async () => {
    const { controller, host } = harness()
    controller.inject().edit('showModelBadge', 'false')
    await waitFor(() => { expect(host.set).toHaveBeenCalledWith('showModelBadge', false) })
    const state = controller.inject().hooks.openkodo.getSnapshot()
    expect(state.dirty).toBe(false)
    expect(state.showModelBadge.text).toBe('false')
  })

  it('writes the plan as a tier id', async () => {
    const { controller, host } = harness()
    controller.inject().edit('kodoPlan', 'max')
    await waitFor(() => { expect(host.set).toHaveBeenCalledWith('kodoPlan', 'max') })
    expect(controller.inject().hooks.openkodo.getSnapshot().kodoPlan.text).toBe('max')
  })

  it('names the field whose immediate write was refused', async () => {
    const { controller, host } = harness()
    host.set.mockImplementation(async () => false)
    controller.inject().edit('usageDisplay', 'always')
    await waitFor(() => {
      expect(controller.inject().hooks.openkodo.getSnapshot().writeFailed).toBe('usageDisplay')
    })
  })

  it('refuses an unknown enum value without writing', async () => {
    const { controller, host } = harness()
    controller.inject().edit('usagePillStyle', 'sparkles')
    await waitFor(() => {
      expect(controller.inject().hooks.openkodo.getSnapshot().writeFailed).toBe('usagePillStyle')
    })
    expect(host.set).not.toHaveBeenCalled()
  })

  it('clears an immediate field back to its inherited value', async () => {
    const { controller, host } = harness({ value: { showSidebarQuota: true } })
    controller.inject().resetField('showSidebarQuota')
    await waitFor(() => { expect(host.unset).toHaveBeenCalledWith('showSidebarQuota') })
  })
})

describe('controller: staged fields', () => {
  it('keeps a draft until Save and writes one batched mutation', async () => {
    const { controller, host } = harness()
    const face = controller.inject()
    face.edit('baseURL', 'https://api.openkodo.dev/v1')
    face.edit('refreshMinutes', '30')
    const staged = face.hooks.openkodo.getSnapshot()
    expect(staged.dirty).toBe(true)
    expect(staged.baseURL.text).toBe('https://api.openkodo.dev/v1')
    expect(host.mutate).not.toHaveBeenCalled()
    face.save()
    await waitFor(() => { expect(host.mutate).toHaveBeenCalledTimes(1) })
    const [ops] = host.mutate.mock.calls[0]!
    expect(ops).toEqual([
      { op: 'set', path: ['baseURL'], value: 'https://api.openkodo.dev/v1' },
      { op: 'set', path: ['refreshMinutes'], value: 30 },
    ])
    await waitFor(() => { expect(face.hooks.openkodo.getSnapshot().dirty).toBe(false) })
  })

  it('marks an invalid draft and refuses to save it', async () => {
    const { controller, host } = harness()
    const face = controller.inject()
    face.edit('proxyURL', 'ftp://example.com')
    expect(face.hooks.openkodo.getSnapshot().proxyURL.invalid).toBe(true)
    expect(face.hooks.openkodo.getSnapshot().invalid).toBe(true)
    face.save()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(host.mutate).not.toHaveBeenCalled()
  })

  it('refuses a base URL with embedded credentials, a query or a fragment', () => {
    const { controller } = harness()
    const face = controller.inject()
    for (const draft of ['https://user:pass@api.openkodo.dev/v1', 'https://api.openkodo.dev/v1?x=1', 'not a url']) {
      face.edit('baseURL', draft)
      expect(face.hooks.openkodo.getSnapshot().baseURL.invalid).toBe(true)
      face.discard()
    }
  })

  it('refuses an out-of-range number and a retry delay below the initial delay', () => {
    const { controller } = harness()
    const face = controller.inject()
    face.edit('refreshMinutes', '0')
    expect(face.hooks.openkodo.getSnapshot().refreshMinutes.invalid).toBe(true)
    face.discard()
    face.edit('retryMaxDelayMs', '100')
    expect(face.hooks.openkodo.getSnapshot().retryMaxDelayMs.invalid).toBe(true)
  })

  it('discards every staged draft without writing', () => {
    const { controller, host } = harness()
    const face = controller.inject()
    face.edit('proxyURL', 'http://127.0.0.1:7890')
    face.discard()
    expect(face.hooks.openkodo.getSnapshot().dirty).toBe(false)
    expect(face.hooks.openkodo.getSnapshot().proxyURL.text).toBe('')
    expect(host.mutate).not.toHaveBeenCalled()
  })

  it('stages a reset for the Advanced save gesture', async () => {
    const { controller, host } = harness({
      value: { proxyURL: 'http://127.0.0.1:7890' },
      user: { proxyURL: 'http://127.0.0.1:7890' },
    })
    const face = controller.inject()
    face.resetField('proxyURL')
    expect(face.hooks.openkodo.getSnapshot().dirty).toBe(true)
    face.save()
    await waitFor(() => { expect(host.mutate).toHaveBeenCalled() })
    expect(host.mutate.mock.calls[0]![0]).toEqual([{ op: 'unset', path: ['proxyURL'] }])
  })

  it('writes the retry policy as one object', async () => {
    const { controller, host } = harness()
    const face = controller.inject()
    face.edit('retryMode', 'always')
    face.save()
    await waitFor(() => { expect(host.mutate).toHaveBeenCalled() })
    const ops = host.mutate.mock.calls[0]![0] as Array<{ op: string; path: string[]; value?: unknown }>
    expect(ops).toHaveLength(1)
    expect(ops[0]!.path).toEqual(['retryPolicy'])
    expect(ops[0]!.value).toMatchObject({ mode: 'always' })
  })
})

describe('controller: accounts and models', () => {
  it('describes every key, then reads each configured account quota', async () => {
    const { controller, describe: describeCredentials, readUsage } = harness({
      value: { apiKeyEnv: 'OPENKODO_API_KEY', accounts: [{ id: '1', name: 'Primary', apiKeyEnv: 'OPENKODO_API_KEY' }] },
      describeResult: { OPENKODO_API_KEY: { configured: true, writable: true } },
    })
    controller.accountActions().loadAccounts()
    await waitFor(() => { expect(readUsage).toHaveBeenCalledWith('OPENKODO_API_KEY') })
    expect(describeCredentials).toHaveBeenCalledWith(['OPENKODO_API_KEY'])
    const entry = controller.accountState().entries[0]!
    expect(entry.configured).toBe(true)
    expect(entry.usage?.rolling.percent).toBe(24)
    expect(entry.updatedAt).toBeGreaterThan(0)
  })

  it('marks an unconfigured key without reading a quota', async () => {
    const { controller, readUsage } = harness({
      value: { apiKeyEnv: 'OPENKODO_API_KEY', accounts: [{ id: '1', name: 'Primary', apiKeyEnv: 'OPENKODO_API_KEY' }] },
      describeResult: { OPENKODO_API_KEY: { configured: false, writable: true } },
    })
    controller.accountActions().loadAccounts()
    await waitFor(() => { expect(controller.accountState().entries[0]!.configured).toBe(false) })
    expect(readUsage).not.toHaveBeenCalled()
  })

  it('keeps the previous reading for a retryable failure on the same source', async () => {
    let attempt = 0
    const { controller } = harness({
      value: { apiKeyEnv: 'OPENKODO_API_KEY', accounts: [{ id: '1', name: 'Primary', apiKeyEnv: 'OPENKODO_API_KEY' }] },
      describeResult: { OPENKODO_API_KEY: { configured: true, writable: true } },
      usage: async () => {
        attempt += 1
        if (attempt === 1) return usageOf({ source: 'acct-1' })
        throw new RemoteError('openkodo/usage-unavailable', 'Upstream refused', {
          retryable: true, retainPrevious: true, source: 'acct-1',
        })
      },
    })
    controller.accountActions().loadAccounts()
    await waitFor(() => { expect(controller.accountState().entries[0]!.usage).toBeDefined() })
    controller.accountActions().loadAccounts()
    await waitFor(() => { expect(controller.accountState().entries[0]!.failed).toBe(true) })
    const entry = controller.accountState().entries[0]!
    expect(entry.stale).toBe(true)
    expect(entry.usage?.rolling.percent).toBe(24)
    expect(entry.problem).toContain('Upstream refused')
  })

  it('drops the reading when the failure names another source', async () => {
    let attempt = 0
    const { controller } = harness({
      value: { apiKeyEnv: 'OPENKODO_API_KEY', accounts: [{ id: '1', name: 'Primary', apiKeyEnv: 'OPENKODO_API_KEY' }] },
      describeResult: { OPENKODO_API_KEY: { configured: true, writable: true } },
      usage: async () => {
        attempt += 1
        if (attempt === 1) return usageOf({ source: 'acct-1' })
        throw new RemoteError('openkodo/usage-unavailable', 'Switched account', {
          retryable: true, retainPrevious: true, source: 'acct-2',
        })
      },
    })
    controller.accountActions().loadAccounts()
    await waitFor(() => { expect(controller.accountState().entries[0]!.usage).toBeDefined() })
    controller.accountActions().loadAccounts()
    await waitFor(() => { expect(controller.accountState().entries[0]!.failed).toBe(true) })
    expect(controller.accountState().entries[0]!.usage).toBeUndefined()
  })

  it('runs account commands through the remote and reports a refused write', async () => {
    const { controller, execute } = harness()
    const actions = controller.accountActions()
    await expect(actions.addAccount('Primary', 'ok_live_x')).resolves.toBe(true)
    expect(execute).toHaveBeenCalledWith(expect.objectContaining({ kind: 'add', name: 'Primary', key: 'ok_live_x' }))
    execute.mockImplementation(async () => 'rejected' as const)
    await expect(actions.renameAccount('OPENKODO_API_KEY', 'Renamed')).resolves.toBe(false)
    expect(controller.accountState().failure).toBe('write')
  })

  it('sets an account plan through its own command', async () => {
    const { controller, execute } = harness()
    await controller.accountActions().setAccountPlan!('OPENKODO_API_KEY', 'pro')
    expect(execute).toHaveBeenCalledWith({ kind: 'set-plan', ref: 'OPENKODO_API_KEY', plan: 'pro' })
  })

  it('publishes the model listing and its diagnostics', async () => {
    const { controller } = harness({
      catalog: {
        models: [{ id: 'deepseek-v4', name: 'DeepSeek V4' }],
        stale: false,
        sources: { account: { updatedAt: 1 }, public: { updatedAt: 2 } },
      },
    })
    controller.loadModels()
    await waitFor(() => { expect(controller.inject().hooks.openkodo.getSnapshot().models.status).toBe('ready') })
    const models = controller.inject().hooks.openkodo.getSnapshot().models
    expect(models.status === 'ready' && models.count).toBe(1)
    expect(models.status === 'ready' && models.sources?.account.updatedAt).toBe(1)
  })

  it('reports an empty stale listing as a failure instead of a healthy empty catalog', async () => {
    const { controller } = harness({ catalog: { models: [], stale: true, error: 'listing refused' } })
    controller.loadModels()
    await waitFor(() => { expect(controller.inject().hooks.openkodo.getSnapshot().models.status).toBe('failed') })
    const models = controller.inject().hooks.openkodo.getSnapshot().models
    expect(models.status === 'failed' && models.message).toBe('listing refused')
  })

  it('exposes the state through the openkodo hooks compartment and stops listening on dispose', () => {
    const { controller, host } = harness()
    const before = host.listenerCount()
    expect(controller.inject().hooks.openkodo.getSnapshot().enabled).toBe(true)
    controller.dispose()
    expect(host.listenerCount()).toBe(before - 1)
  })
})

describe('settings section', () => {
  function renderSection(harnessOptions: Parameters<typeof harness>[0] = {}, extra: Record<string, unknown> = {}) {
    const built = harness(harnessOptions)
    const props = { ...sectionProps(built.controller), ...extra }
    const view = render(<OpenKodoSection {...props} />)
    return { ...built, view, props }
  }

  it('renders the four settings tabs and their panels', () => {
    renderSection()
    const tabs = screen.getAllByRole('tab')
    expect(tabs.map(tab => tab.textContent)).toEqual([
      en.settingsTabOverview, en.settingsTabModels, en.settingsTabAppearance, en.settingsTabAdvanced,
    ])
    expect(screen.getByRole('tabpanel').getAttribute('id')).toMatch(/^openkodo-.+-panel-overview$/)
  })

  it('keeps the reading view, the tab and its panel across a re-mount', () => {
    const { view } = renderSection()
    fireEvent.click(screen.getByRole('tab', { name: en.settingsTabModels }))
    expect(screen.getByRole('tab', { name: en.settingsTabModels }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getByRole('tabpanel').getAttribute('id')).toMatch(/-panel-models$/)
    // The Host may recreate the section while the store ticks: the open tab is
    // remembered for the session, so a re-mount must not snap back to Overview.
    view.unmount()
    renderSection()
    expect(screen.getByRole('tab', { name: en.settingsTabModels }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getByRole('tabpanel').getAttribute('id')).toMatch(/-panel-models$/)
  })

  it('moves between tabs with the arrow, Home and End keys', () => {
    renderSection()
    const overview = screen.getByRole('tab', { name: en.settingsTabOverview })
    overview.focus()
    fireEvent.keyDown(overview, { key: 'ArrowRight' })
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: en.settingsTabModels }))
    fireEvent.keyDown(document.activeElement!, { key: 'End' })
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: en.settingsTabAdvanced }))
    fireEvent.keyDown(document.activeElement!, { key: 'Home' })
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: en.settingsTabOverview }))
  })

  it('offers the enabled switch, the plan selector and the sidebar entry on Overview', () => {
    const { controller } = renderSection()
    expect(screen.getByRole('switch', { name: en.enabledLabel })).toBeTruthy()
    expect(screen.getByRole('group', { name: en.kodoPlanLabel })).toBeTruthy()
    expect(screen.getByRole('switch', { name: en.sidebarEntryLabel })).toBeTruthy()
    // An account exists, so the selector tells the account itself; the Host
    // writes both the account plan and the profile default.
    expect(screen.queryByRole('button', { name: 'Max ($99)' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Pro ($19.9)' }))
    expect(controller.inject().hooks.openkodo.getSnapshot().kodoPlan.text).toBe('go')
  })

  it('routes the plan selector through the active account', async () => {
    const { execute } = renderSection({
      value: { apiKeyEnv: 'OPENKODO_API_KEY', accounts: [{ id: '1', name: 'Primary', apiKeyEnv: 'OPENKODO_API_KEY' }] },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Pro ($19.9)' }))
    await waitFor(() => {
      expect(execute).toHaveBeenCalledWith({ kind: 'set-plan', ref: 'OPENKODO_API_KEY', plan: 'pro' })
    })
  })

  it('writes the profile plan directly when no account exists', async () => {
    const { host } = renderSection({ value: { accounts: [] } })
    fireEvent.click(screen.getByRole('button', { name: 'Pro ($19.9)' }))
    await waitFor(() => { expect(host.set).toHaveBeenCalledWith('kodoPlan', 'pro') })
  })

  it('marks the save failure as an alert', async () => {
    const { controller, host } = renderSection()
    host.mutate.mockImplementation(async () => false)
    controller.inject().edit('proxyURL', 'http://127.0.0.1:7890')
    fireEvent.click(screen.getByRole('tab', { name: en.settingsTabAdvanced }))
    fireEvent.click(screen.getByRole('button', { name: en.save }))
    await waitFor(() => { expect(screen.getByRole('alert').textContent).toBe(en.savedFailed) })
  })

  it('keeps DOM ids unique while the section and the console page are both mounted', () => {
    const built = harness({
      value: { apiKeyEnv: 'OPENKODO_API_KEY', accounts: [{ id: '1', name: 'Primary', apiKeyEnv: 'OPENKODO_API_KEY' }] },
    })
    render(<OpenKodoSection {...sectionProps(built.controller)} />)
    setPageTab('accounts')
    const shell = pageShellOf({
      state: {
        accounts: {
          entries: [{ id: '1', name: 'Primary', apiKeyEnv: 'OPENKODO_API_KEY', configured: true, usage: usageOf() }],
          activeRef: 'OPENKODO_API_KEY', autoSwitch: true, busy: false, blocked: false, refreshing: false,
        },
      },
    })
    render(<KodoPage {...shell} />)
    const ids = [...document.querySelectorAll('[id]')].map(element => element.id)
    expect(ids.length).toBeGreaterThan(4)
    expect(new Set(ids).size).toBe(ids.length)
    resetPageTab()
  })

  it('offers no theme picker and no Free channel on Appearance', () => {
    renderSection()
    fireEvent.click(screen.getByRole('tab', { name: en.settingsTabAppearance }))
    expect(screen.queryByText('Interface theme')).toBeNull()
    expect(screen.queryByRole('radio', { name: /Classic/ })).toBeNull()
    expect(screen.queryByText(/Free channel/)).toBeNull()
    // The display switches that remain.
    expect(screen.getByRole('radiogroup', { name: en.usageDisplayLabel })).toBeTruthy()
    expect(screen.getByRole('radiogroup', { name: en.usagePillStyleLabel })).toBeTruthy()
    expect(screen.getByRole('switch', { name: en.usagePillBorderLabel })).toBeTruthy()
    expect(screen.getByRole('switch', { name: en.showSidebarQuotaLabel })).toBeTruthy()
    expect(screen.getByRole('switch', { name: en.showModelBadgeLabel })).toBeTruthy()
  })

  it('writes an appearance switch immediately', async () => {
    const { host } = renderSection()
    fireEvent.click(screen.getByRole('tab', { name: en.settingsTabAppearance }))
    fireEvent.click(screen.getByRole('switch', { name: en.showModelBadgeLabel }))
    await waitFor(() => { expect(host.set).toHaveBeenCalledWith('showModelBadge', false) })
  })

  it('shows the Advanced tuning with its own save gesture and the connection probe', async () => {
    const probeConnection = vi.fn(async () => ({
      models: { ok: true, latencyMs: 42, modelCount: 7 },
      usage: { ok: false, latencyMs: 9, status: 503, error: 'usage refused' },
    }))
    renderSection({ value: { baseURL: 'https://api.openkodo.dev/v1' } }, { probeConnection })
    fireEvent.click(screen.getByRole('tab', { name: en.settingsTabAdvanced }))
    expect(screen.getByText(en.advancedSaveHint)).toBeTruthy()
    expect(screen.getByLabelText(en.baseURLLabel)).toBeTruthy()
    expect(screen.getByLabelText(en.proxyURLLabel)).toBeTruthy()
    // No Free gateway field remains.
    expect(screen.queryByLabelText(/Free gateway/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: en.probeConnection }))
    await waitFor(() => { expect(probeConnection).toHaveBeenCalledWith({ baseURL: 'https://api.openkodo.dev/v1', proxyURL: '' }) })
    const status = await screen.findByRole('status')
    expect(within(status).getByText(en.probeModelsLabel).parentElement!.textContent).toContain('42 ms · 7 models')
    expect(within(status).getByText(en.probeUsageLabel).parentElement!.textContent).toContain('usage refused')
  })

  it('shows Save and Discard only on the Advanced tab', () => {
    const { controller } = renderSection()
    expect(screen.queryByRole('button', { name: en.save })).toBeNull()
    controller.inject().edit('proxyURL', 'http://127.0.0.1:7890')
    fireEvent.click(screen.getByRole('tab', { name: en.settingsTabAdvanced }))
    expect(screen.getByRole('button', { name: en.save }).hasAttribute('disabled')).toBe(false)
    expect(screen.getByRole('button', { name: en.discard })).toBeTruthy()
  })

  it('marks the Advanced tab while it holds an override', () => {
    renderSection({
      value: { proxyURL: 'http://127.0.0.1:7890' },
      user: { proxyURL: 'http://127.0.0.1:7890' },
    })
    const advanced = screen.getByRole('tab', { name: en.settingsTabAdvanced })
    expect(advanced.getAttribute('data-marked')).toBe('')
    expect(advanced.getAttribute('data-mark-tone')).toBe('override')
  })

  it('says the document is read-only and locks its controls', () => {
    const { host, controller } = harness()
    host.publish({ writable: false })
    render(<OpenKodoSection {...sectionProps(controller)} />)
    expect(screen.getByText(en.readOnly)).toBeTruthy()
    expect(screen.getByRole('switch', { name: en.enabledLabel }).hasAttribute('disabled')).toBe(true)
  })

  it('shows loading and unavailable notices instead of a broken page', () => {
    const loading = harness()
    loading.host.publish({ status: 'loading', value: undefined })
    const view = render(<OpenKodoSection {...sectionProps(loading.controller)} />)
    expect(screen.getByRole('status').textContent).toBe(en.settingsLoading)
    view.unmount()
    const unavailable = harness()
    unavailable.host.publish({ status: 'unavailable', value: undefined })
    render(<OpenKodoSection {...sectionProps(unavailable.controller)} />)
    expect(screen.getByText(en.unavailable)).toBeTruthy()
  })

  it('offers the full-page button only when the console page is registered', () => {
    const openPage = vi.fn()
    const { view } = renderSection({}, { openPage })
    fireEvent.click(screen.getByRole('button', { name: en.openFullPage }))
    expect(openPage).toHaveBeenCalled()
    view.unmount()
    renderSection()
    expect(screen.queryByRole('button', { name: en.openFullPage })).toBeNull()
  })

  it('links to the project repository', () => {
    renderSection()
    expect(screen.getByRole('link', { name: /Star it on GitHub/ }).getAttribute('href'))
      .toBe('https://github.com/miluli-web/dsh-openkodo')
  })
})

describe('translator coverage', () => {
  it('keeps both dictionaries in sync', async () => {
    const { zh, en: english } = await import('../src/client/presentation.ts')
    expect(Object.keys(zh).sort()).toEqual(Object.keys(english).sort())
    expect(t('usageTitle')).toBe('OpenKodo quota')
  })
})
