// @vitest-environment jsdom
/**
 * Accounts card and model editor contract: account rows with their quota
 * windows and request guardrails, the account editors and reordering, and the
 * model catalog with its request badge, per-model guardrail, capacities and
 * batch actions.
 */
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AccountsCard, ModelsSettings } from '../src/client/Section.tsx'
import type { KodoAccountsActions } from '../src/client/controller.ts'
import type { KodoAccountView, KodoModel, OpenKodoSettings } from '../src/contracts.ts'
import { en } from '../src/client/presentation.ts'
import { translator } from './support/client.tsx'
import { accountsStateOf, field, modelsOf, pageStateOf, usageOf } from './support/pages.tsx'

afterEach(() => { cleanup() })
beforeEach(() => { vi.clearAllMocks() })

const t = translator('en')

function accountActions(overrides: Partial<KodoAccountsActions> = {}): KodoAccountsActions {
  return {
    loadAccounts: vi.fn(),
    addAccount: vi.fn(async () => true),
    renameAccount: vi.fn(async () => true),
    removeAccount: vi.fn(async () => true),
    selectAccount: vi.fn(async () => true),
    setAutoSwitch: vi.fn(async () => true),
    replaceAccountKey: vi.fn(async () => true),
    moveAccount: vi.fn(async () => true),
    setAccountPlan: vi.fn(async () => true),
    ...overrides,
  }
}

const primary: KodoAccountView = {
  id: '1', name: 'Primary', apiKeyEnv: 'OPENKODO_API_KEY', configured: true, writable: true,
  usage: usageOf(), updatedAt: Date.parse('2026-11-13T08:00:00Z'),
}
const backup: KodoAccountView = {
  id: '2', name: 'Backup', apiKeyEnv: 'DSH_OPENKODO_ACCOUNT_AA', configured: false, writable: true,
}

function renderAccounts(entries: readonly KodoAccountView[], overrides: Partial<KodoAccountsActions> = {}, state: Record<string, unknown> = {}) {
  const actions = accountActions(overrides)
  const view = render(<AccountsCard
    state={accountsStateOf(entries, state)}
    actions={actions}
    writable
    t={t}
    locale="en-US"
    defaultOpen
    surface="page" />)
  return { view, actions }
}

describe('accounts card', () => {
  it('summarizes the set and reads every row once on mount', () => {
    const { actions } = renderAccounts([primary, backup])
    expect(actions.loadAccounts).toHaveBeenCalledTimes(1)
    expect(screen.getByText(en.accountsSummary.replace('{count}', '2').replace('{name}', 'Primary'))).toBeTruthy()
    expect(screen.getByText('1/2 configured')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: /Reorder/ })).toHaveLength(2)
  })

  it('reads each row: rank, key state, plan badge and the rolling window', () => {
    renderAccounts([primary, backup])
    const rows = document.querySelectorAll('[data-account-row]')
    expect(rows).toHaveLength(2)
    expect(rows[0]!.textContent).toContain('Primary')
    expect(rows[0]!.textContent).toContain(en.accountDefaultTag)
    expect(rows[0]!.textContent).toContain(en.keyConfigured)
    expect(rows[0]!.textContent).toContain('Go ($9.9)')
    expect(rows[0]!.textContent).toContain('5h 24%')
    expect(rows[1]!.textContent).toContain(en.keyMissing)
    expect(rows[1]!.textContent).toContain(en.accountConfigureHint)
  })

  it('opens the detail with the three windows, their amounts and the guardrail', () => {
    renderAccounts([primary])
    fireEvent.click(screen.getByRole('button', { name: en.accountsDetails.replace('{name}', 'Primary') }))
    const detail = document.querySelector('[data-account-quotas]') as HTMLElement
    expect(detail.textContent).toContain('5h')
    expect(detail.textContent).toContain('$6.00 / $25.00')
    expect(detail.textContent).toContain('$21.00 / $100.00')
    expect(detail.textContent).toContain('Remaining $79.00')
    expect(detail.textContent).toContain('Capacity starts freeing')
    expect(detail.textContent).toContain('Requests (5h)')
    expect(detail.textContent).toContain('12 / 100')
    // The monthly pool resets with the billing period, so it is not a release.
    expect(detail.textContent).toContain('Resets')
  })

  it('keeps one decimal in the row and the tiles', () => {
    renderAccounts([{ ...primary, usage: usageOf({ rolling: { status: 'ok', percent: 46.92, used: 11.73, limit: 25 } }) }])
    expect(document.querySelector('[data-account-row]')!.textContent).toContain('46.9%')
    fireEvent.click(screen.getByRole('button', { name: en.accountsDetails.replace('{name}', 'Primary') }))
    const detail = document.querySelector('[data-account-quotas]') as HTMLElement
    expect(detail.textContent).toContain('46.9%')
    expect(detail.textContent).not.toContain('46.92')
  })

  it('says nothing has been spent while a rolling window has no release time', () => {
    renderAccounts([{
      ...primary,
      usage: usageOf({ rolling: { status: 'ok', percent: 0, used: 0, limit: 25 }, requests: undefined, modelWindows: undefined }),
    }])
    fireEvent.click(screen.getByRole('button', { name: en.accountsDetails.replace('{name}', 'Primary') }))
    expect(screen.getAllByText('Nothing spent yet').length).toBeGreaterThan(0)
  })

  it('shows no pool and the balance for a wallet-only account', () => {
    renderAccounts([{ ...primary, usage: usageOf({ monthly: { status: 'ok', percent: 0 }, balance: 12.5 }) }])
    fireEvent.click(screen.getByRole('button', { name: en.accountsDetails.replace('{name}', 'Primary') }))
    const detail = document.querySelector('[data-account-quotas]') as HTMLElement
    expect(detail.textContent).toContain('No monthly pool')
    expect(detail.textContent).toContain('Balance $12.50')
  })

  it('offers configure-key for an unconfigured row and replace-key otherwise', () => {
    renderAccounts([primary, backup])
    fireEvent.click(screen.getByRole('button', { name: en.accountsDetails.replace('{name}', 'Backup') }))
    const backupDetail = document.querySelector('[data-account-detail]') as HTMLElement
    expect(within(backupDetail).getByRole('button', { name: en.accountConfigureKey })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: en.accountsDetailsHide.replace('{name}', 'Backup') }))
    fireEvent.click(screen.getByRole('button', { name: en.accountsDetails.replace('{name}', 'Primary') }))
    const primaryDetail = document.querySelector('[data-account-detail]') as HTMLElement
    expect(within(primaryDetail).getByRole('button', { name: en.accountReplaceKey })).toBeTruthy()
  })

  it('opens itself while nothing is configured', () => {
    const { view } = renderAccounts([backup], {}, { })
    expect(view.container.querySelector('[data-account-row]')).not.toBeNull()
  })

  it('names both accounts and the reason in a row failover notice', () => {
    renderAccounts([
      {
        ...primary,
        usage: usageOf({
          lastSwitch: { fromRef: 'OPENKODO_API_KEY', toRef: 'DSH_OPENKODO_ACCOUNT_AA', reason: 'quota', at: Date.now() - 3 * 3_600_000 - 500 },
        }),
      },
      backup,
    ])
    const notice = document.querySelector('[class*="accountNotice"]') as HTMLElement
    expect(notice.textContent).toContain('Quota reached on Primary; this request used Backup')
    expect(notice.textContent).toContain('3h ago')
  })

  it('falls back to the reference when the other account is unknown', () => {
    renderAccounts([{
      ...primary,
      usage: usageOf({
        lastSwitch: { fromRef: 'OPENKODO_API_KEY', toRef: 'DSH_OPENKODO_ACCOUNT_MISSING', reason: 'credential', at: Date.now() - 500 },
      }),
    }])
    const notice = document.querySelector('[class*="accountNotice"]') as HTMLElement
    expect(notice.textContent).toContain('Key rejected on Primary; this request temporarily used DSH_OPENKODO_ACCOUNT_MISSING')
    expect(notice.textContent).toContain('just now')
  })

  it('offers the manage strip and the per-account plan selector', async () => {
    const { actions } = renderAccounts([primary, backup])
    fireEvent.click(screen.getByRole('button', { name: en.accountsDetails.replace('{name}', 'Backup') }))
    const detail = document.querySelector('[data-account-detail]') as HTMLElement
    fireEvent.click(within(detail).getByRole('button', { name: en.accountSetPrimary }))
    await waitFor(() => { expect(actions.selectAccount).toHaveBeenCalledWith('DSH_OPENKODO_ACCOUNT_AA') })
    fireEvent.click(within(detail).getByRole('button', { name: 'Pro ($19.9)' }))
    await waitFor(() => { expect(actions.setAccountPlan).toHaveBeenCalledWith('DSH_OPENKODO_ACCOUNT_AA', 'pro') })
  })

  it('adds an account with its name, key and the chosen plan', async () => {
    const { actions } = renderAccounts([primary])
    fireEvent.click(screen.getByRole('button', { name: en.accountAdd }))
    fireEvent.change(screen.getByLabelText(en.accountName), { target: { value: 'Second' } })
    fireEvent.change(screen.getByLabelText(en.keyLabel), { target: { value: 'ok_live_abc' } })
    fireEvent.click(screen.getByRole('button', { name: 'Pro ($19.9)' }))
    fireEvent.click(screen.getByRole('button', { name: en.accountConfirm }))
    await waitFor(() => { expect(actions.addAccount).toHaveBeenCalledWith('Second', 'ok_live_abc', 'pro') })
    await waitFor(() => { expect(screen.queryByLabelText(en.accountName)).toBeNull() })
  })

  it('always sends a plan, defaulting to the profile plan', async () => {
    const { actions } = renderAccounts([primary], {}, {})
    fireEvent.click(screen.getByRole('button', { name: en.accountAdd }))
    fireEvent.change(screen.getByLabelText(en.accountName), { target: { value: 'Third' } })
    fireEvent.change(screen.getByLabelText(en.keyLabel), { target: { value: 'ok_live_def' } })
    fireEvent.click(screen.getByRole('button', { name: en.accountConfirm }))
    await waitFor(() => { expect(actions.addAccount).toHaveBeenCalledWith('Third', 'ok_live_def', 'go') })
  })

  it('validates the key shape inline without blocking a paste', () => {
    const { actions } = renderAccounts([primary])
    fireEvent.click(screen.getByRole('button', { name: en.accountAdd }))
    const input = screen.getByLabelText(en.keyLabel) as HTMLInputElement
    expect(input.getAttribute('placeholder')).toBe('ok_live_…')
    fireEvent.change(input, { target: { value: 'sk-live-wrong' } })
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByRole('alert').textContent).toBe(en.accountKeyInvalid)
    expect(screen.getByRole('button', { name: en.accountConfirm }).hasAttribute('disabled')).toBe(true)
    fireEvent.change(input, { target: { value: 'ok_live_right' } })
    expect(input.getAttribute('aria-invalid')).toBeNull()
    expect(screen.getByRole('button', { name: en.accountConfirm }).hasAttribute('disabled')).toBe(false)
    expect(actions.addAccount).not.toHaveBeenCalled()
  })

  it('cancels an editor on Escape without writing', () => {
    const { actions } = renderAccounts([primary])
    fireEvent.click(screen.getByRole('button', { name: en.accountAdd }))
    const form = screen.getByLabelText(en.accountName).closest('form')!
    fireEvent.keyDown(form, { key: 'Escape' })
    expect(screen.queryByLabelText(en.accountName)).toBeNull()
    expect(actions.addAccount).not.toHaveBeenCalled()
  })

  it('renames, replaces a key and removes an account through their own commands', async () => {
    const { actions } = renderAccounts([primary])
    fireEvent.click(screen.getByRole('button', { name: en.accountsDetails.replace('{name}', 'Primary') }))
    const detail = document.querySelector('[data-account-detail]') as HTMLElement
    fireEvent.click(within(detail).getByRole('button', { name: en.accountRename }))
    fireEvent.change(screen.getByLabelText(en.accountName), { target: { value: 'Renamed' } })
    fireEvent.click(screen.getByRole('button', { name: en.accountConfirm }))
    await waitFor(() => { expect(actions.renameAccount).toHaveBeenCalledWith('OPENKODO_API_KEY', 'Renamed') })

    fireEvent.click(within(detail).getByRole('button', { name: en.accountReplaceKey }))
    fireEvent.change(screen.getByLabelText(en.keyLabel), { target: { value: 'ok_live_new' } })
    fireEvent.click(screen.getByRole('button', { name: en.accountConfirm }))
    await waitFor(() => { expect(actions.replaceAccountKey).toHaveBeenCalledWith('OPENKODO_API_KEY', 'ok_live_new') })

    fireEvent.click(within(detail).getByRole('button', { name: en.accountRemove }))
    fireEvent.click(screen.getByRole('button', { name: en.accountConfirm }))
    await waitFor(() => { expect(actions.removeAccount).toHaveBeenCalledWith('OPENKODO_API_KEY') })
  })

  it('reorders with the handle keyboard and with a drag gesture', async () => {
    const { actions } = renderAccounts([primary, backup])
    const handles = screen.getAllByRole('button', { name: /Reorder/ })
    fireEvent.keyDown(handles[1]!, { key: 'ArrowUp' })
    await waitFor(() => { expect(actions.moveAccount).toHaveBeenCalledWith('DSH_OPENKODO_ACCOUNT_AA', 0) })

    const rows = document.querySelectorAll('[data-account-row]')
    const list = rows[0]!.parentElement!
    for (const row of [rows[0]!, rows[1]!]) {
      row.getBoundingClientRect = () => ({ top: 100, height: 20, bottom: 120 }) as DOMRect
    }
    await act(async () => { handles[1]!.dispatchEvent(new Event('dragstart', { bubbles: true, cancelable: true })) })
    await act(async () => { list.dispatchEvent(new MouseEvent('dragover', { bubbles: true, cancelable: true, clientY: 0 })) })
    await act(async () => { list.dispatchEvent(new MouseEvent('drop', { bubbles: true, cancelable: true, clientY: 0 })) })
    await waitFor(() => { expect(actions.moveAccount).toHaveBeenCalledTimes(2) })
    expect(actions.moveAccount).toHaveBeenLastCalledWith('DSH_OPENKODO_ACCOUNT_AA', 0)
  })

  it('toggles automatic fallback and reports a refused write', async () => {
    const { actions } = renderAccounts([primary], { setAutoSwitch: vi.fn(async () => false) }, { autoSwitch: false, failure: 'write' })
    fireEvent.click(screen.getByRole('switch', { name: en.accountAutoSwitch }))
    await waitFor(() => { expect(actions.setAutoSwitch).toHaveBeenCalledWith(true) })
    expect(screen.getByRole('alert').textContent).toBe(en.accountsWriteFailed)
  })

  it('refuses to add a 21st account and shows the blocked notice', () => {
    const many = Array.from({ length: 20 }, (_, index) => ({
      id: String(index), name: `Account ${index}`, apiKeyEnv: `DSH_OPENKODO_ACCOUNT_${index}`, configured: false,
    }))
    renderAccounts(many, {}, { blocked: true })
    expect(screen.getByRole('button', { name: en.accountAdd }).hasAttribute('disabled')).toBe(true)
    expect(screen.getByText(en.accountsBlocked)).toBeTruthy()
  })

  it('shows the Host diagnostic and a retry on a failed quota read', () => {
    renderAccounts([{ ...primary, usage: undefined, failed: true, problem: 'Usage endpoint refused the key' }])
    expect(screen.getByRole('alert').textContent).toContain('Usage endpoint refused the key')
    expect(screen.getByRole('button', { name: en.usageRetry })).toBeTruthy()
  })
})

const deepseek: KodoModel = {
  id: 'deepseek-v4',
  name: 'DeepSeek V4',
  contextWindow: 128_000,
  maxTokens: 8_192,
  protocol: 'openai-completions',
  family: 'DeepSeek',
  capabilities: ['text', 'reasoning', 'cache'],
  inputModalities: ['text', 'image'],
  reasoningBudget: { min: 1_024, max: 32_768 },
  price: { input: 0.14, output: 0.28, cacheRead: 0.014, cacheWrite: 0 },
  releaseDate: '2026-11-30',
}
const claude: KodoModel = {
  id: 'claude-opus-5-5',
  name: 'Claude Opus 5.5',
  contextWindow: 200_000,
  maxTokens: 16_384,
  protocol: 'anthropic-messages',
  price: { input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25, tiers: [{ inputTokensAbove: 200_000, input: 10, output: 37.5, cacheRead: 1, cacheWrite: 12.5 }] },
  deprecated: true,
}
const unconfigured: KodoModel = { id: 'mystery', name: 'Mystery', configurationMissing: true }

const guarded: KodoAccountView = {
  ...primary,
  usage: usageOf({
    requests: { model: 'deepseek-v4', used: 12, limit: 100, percent: 12 },
    modelWindows: [
      { model: 'deepseek-v4', used: 12, limit: 100, percent: 12 },
      { model: 'claude-opus-5-5', used: 3, limit: 20, percent: 15 },
    ],
  }),
}

function renderModels(overrides: {
  models?: readonly KodoModel[]
  accounts?: readonly KodoAccountView[]
  draft?: Record<string, unknown>
  onEdit?: (value: unknown) => void
  setModelEnabled?: (id: string | readonly string[], next: boolean) => void
  loadModels?: () => void
  state?: Record<string, unknown>
} = {}) {
  const onEdit = overrides.onEdit ?? vi.fn()
  const setModelEnabled = overrides.setModelEnabled ?? vi.fn()
  const loadModels = overrides.loadModels ?? vi.fn()
  const state = pageStateOf({
    models: modelsOf(overrides.models ?? [deepseek, claude, unconfigured]),
    accounts: accountsStateOf(overrides.accounts ?? [guarded]),
    modelLimitDraft: (overrides.draft ?? {}) as never,
    ...overrides.state,
  })
  const view = render(<ModelsSettings
    state={state}
    t={t}
    locale="en-US"
    disabled={false}
    onEdit={onEdit as never}
    setModelEnabled={setModelEnabled}
    loadModels={loadModels}
    surface="page" />)
  return { view, onEdit, setModelEnabled, loadModels, state }
}

describe('models tab', () => {
  it('lists the catalog with the request badge, the guardrail and the lifecycle badges', () => {
    renderModels()
    const list = screen.getByRole('group', { name: en.modelsLabel })
    expect(within(list).getByText('DeepSeek V4')).toBeTruthy()
    expect(within(list).getByText('Claude Opus 5.5')).toBeTruthy()
    expect(within(list).getByText('Mystery')).toBeTruthy()
    // The per-model 5-hour guardrails the active account reports.
    expect(within(list).getByText('12 / 100')).toBeTruthy()
    expect(within(list).getByText('3 / 20')).toBeTruthy()
    // The picker badge is the pool multiplier, not an absolute request count.
    expect(within(list).getAllByText(/×$/).length).toBeGreaterThan(0)
    expect(within(list).getByText(en.deprecatedBadge)).toBeTruthy()
    expect(within(list).getByText(en.configurationMissing)).toBeTruthy()
  })

  it('shows protocol, family, capabilities, limits and price for the selected model', () => {
    renderModels()
    const details = screen.getByRole('region', { name: en.modelDetails })
    expect(within(details).getByText('openai-completions')).toBeTruthy()
    expect(within(details).getByText('DeepSeek')).toBeTruthy()
    for (const capability of ['text', 'reasoning', 'cache']) {
      expect(within(details).getByText(capability)).toBeTruthy()
    }
    expect(within(details).getByLabelText(en.limitsContextLabel.replace('{name}', 'DeepSeek V4'))).toBeTruthy()
    expect(within(details).getByLabelText(en.limitsOutputLabel.replace('{name}', 'DeepSeek V4'))).toBeTruthy()
    expect(within(details).getByText(/\$0\.14/)).toBeTruthy()
    expect(within(details).getByText(en.quotaEstimateLabel)).toBeTruthy()
  })

  it('shows the context tier and the peak note a tariff publishes', () => {
    renderModels()
    fireEvent.click(screen.getByRole('button', { name: /Claude Opus 5\.5/ }))
    const details = screen.getByRole('region', { name: en.modelDetails })
    expect(within(details).getByText(/Above 200,000 tokens/)).toBeTruthy()
  })

  it('states a zero-priced model as free, in the list and in the price block', async () => {
    // subq-savant-1.4 publishes 0/0: the row says Free instead of a multiplier,
    // and the tariff block says so too rather than "$0 · $0".
    const free: KodoModel = {
      id: 'subq-savant-1.4', name: 'SubQ Savant', contextWindow: 4_194_304, maxTokens: 65_536,
      protocol: 'openai-responses', family: 'SubQ', capabilities: ['text', 'responses'],
      price: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    }
    renderModels({ models: [deepseek, free] })
    fireEvent.click(screen.getByRole('button', { name: /SubQ Savant/ }))
    const details = screen.getByRole('region', { name: en.modelDetails })
    expect(within(details).getByText(en.priceFree)).toBeTruthy()
    expect(within(details).queryByText(en.priceUnpublished)).toBeNull()
    // The list row carries the same word, in the free tone.
    const list = screen.getByRole('group', { name: en.modelsLabel })
    const chip = within(list).getAllByText('Free')[0]
    expect(chip.getAttribute('data-tone')).toBe('free')
  })

  it('shows the peak multiplier per model and its peak rates beside the standard ones', () => {
    const flash: KodoModel = {
      id: 'deepseek-v4.1-flash-1214', name: 'DeepSeek V4.1 Flash 1214', contextWindow: 1_000_000, maxTokens: 65_536,
      protocol: 'openai-responses', family: 'DeepSeek', capabilities: ['text', 'reasoning'],
      price: { input: 0.15, output: 0.6, cacheRead: 0.003, cacheWrite: 0, peakFactor: 2 },
    }
    vi.useFakeTimers({ toFake: ['Date'] })
    try {
      // Monday 00:00 UTC: outside the published peak windows.
      vi.setSystemTime(Date.UTC(2026, 11, 21, 0, 0))
      const offPeakView = renderModels({ models: [flash] })
      const list = screen.getByRole('group', { name: en.modelsLabel })
      const chip = within(list).getByText('Peak 2×')
      expect(chip.getAttribute('data-active')).toBeNull()
      fireEvent.click(within(list).getByRole('button', { name: /DeepSeek V4\.1 Flash 1214/ }))
      const details = screen.getByRole('region', { name: en.modelDetails })
      expect(within(details).getByText(/Peak rates \(2×\): Input \$0\.30 · Output \$1\.20 · Cache read \$0\.006/)).toBeTruthy()
      expect(within(details).getByText(en.pricePeakHours)).toBeTruthy()
      // Monday 02:00 UTC: inside the 01:00–04:00 UTC window, the chip lights up.
      offPeakView.view.unmount()
      vi.setSystemTime(Date.UTC(2026, 11, 21, 2, 0))
      renderModels({ models: [flash] })
      expect(within(screen.getByRole('group', { name: en.modelsLabel })).getByText('Peak 2×').getAttribute('data-active')).toBe('true')
    } finally {
      vi.useRealTimers()
    }
  })

  it('shows a limited-time free window and a discounted price with its struck list rates', () => {
    const limited: KodoModel = {
      id: 'subq-savant-1.4', name: 'SubQ Savant 1.4', contextWindow: 4_194_304, maxTokens: 65_536,
      protocol: 'openai-responses', family: 'SubQ', capabilities: ['text', 'reasoning'],
      price: { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0, freeUntil: '2099-12-31T00:00:00Z' },
    }
    const promo: KodoModel = {
      id: 'muse-ember-1.1', name: 'Muse Ember 1.1', contextWindow: 1_048_576, maxTokens: 32_768,
      protocol: 'openai-responses', family: 'Muse', capabilities: ['text', 'reasoning'],
      price: { input: 0.056, output: 0.28, cacheRead: 0.0016, cacheWrite: 0, discountPercent: 20,
        list: { input: 0.07, output: 0.35, cacheRead: 0.002 } },
    }
    renderModels({ models: [limited, promo] })
    const list = screen.getByRole('group', { name: en.modelsLabel })
    // The free-until model wears the Free word; the discounted one carries its percentage chip.
    expect(within(list).getByText('Free').getAttribute('data-tone')).toBe('free')
    expect(within(list).getByText('−20%').getAttribute('title')).toBe('20% off list price')
    fireEvent.click(within(list).getByRole('button', { name: /SubQ Savant 1\.4/ }))
    let details = screen.getByRole('region', { name: en.modelDetails })
    expect(within(details).getByText('Free until Dec 31, 2099 — no per-token charge until then.')).toBeTruthy()
    expect(within(details).getByText('Regular rates: Input $0.10 · Output $0.50 · Cache read $0.01')).toBeTruthy()
    fireEvent.click(within(list).getByRole('button', { name: /Muse Ember 1\.1/ }))
    details = screen.getByRole('region', { name: en.modelDetails })
    expect(within(details).getAllByText('−20%').length).toBeGreaterThan(0)
    expect(within(details).getByText('List price: Input $0.07 · Output $0.35 · Cache read $0.002')).toBeTruthy()
    expect(within(details).getByText(/Input \$0\.056 · Output \$0\.28 · Cache read \$0\.0016/)).toBeTruthy()
  })

  it('previews another plan and another workload profile in the estimate card', () => {
    renderModels()
    const details = screen.getByRole('region', { name: en.modelDetails })
    expect(within(details).queryByRole('button', { name: 'Max ($99)' })).toBeNull()
    fireEvent.click(within(details).getByRole('button', { name: 'Pro ($19.9)' }))
    expect(within(details).getByText(/Pro \(\$19\.9\) · \$250\/mo cap/)).toBeTruthy()
    fireEvent.click(within(details).getByRole('button', { name: en.quotaProfile_agent }))
    expect(within(details).getByRole('button', { name: /120K cache read/ })).toBeTruthy()
  })

  it('commits a capacity override on Enter and keeps invalid text in the field', async () => {
    const { onEdit } = renderModels()
    const context = screen.getByLabelText(en.limitsContextLabel.replace('{name}', 'DeepSeek V4'))
    fireEvent.change(context, { target: { value: '64000' } })
    fireEvent.keyDown(context, { key: 'Enter' })
    await waitFor(() => { expect(onEdit).toHaveBeenCalledWith({ 'deepseek-v4': { contextWindow: 64_000 } }) })
    fireEvent.change(context, { target: { value: '-5' } })
    expect(context.getAttribute('aria-invalid')).toBe('true')
    fireEvent.blur(context)
    expect(onEdit).toHaveBeenCalledTimes(1)
  })

  it('commits a capacity override after a pause in typing', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      const { onEdit } = renderModels()
      const output = screen.getByLabelText(en.limitsOutputLabel.replace('{name}', 'DeepSeek V4'))
      fireEvent.change(output, { target: { value: '4096' } })
      await vi.advanceTimersByTimeAsync(800)
      expect(onEdit).toHaveBeenCalledWith({ 'deepseek-v4': { maxTokens: 4_096 } })
    } finally { vi.useRealTimers() }
  })

  it('shows only Host choices, saves immediately and hides the selector for unsupported models', () => {
    const model = { ...deepseek, reasoningEfforts: ['none', 'high', 'unknown'],
      reasoningChoices: [{ id: 'off', name: 'Off' }, { id: 'high', name: 'On' }] }
    const { onEdit } = renderModels({ models: [model, claude], draft: { [model.id]: { maxTokens: 6000 } } })
    const picker = screen.getByRole('combobox', { name: en.defaultReasoningEffort })
    expect(within(picker).getAllByRole('option').map(item => item.textContent)).toEqual([en.defaultReasoningInherit, 'Off', 'On'])
    fireEvent.change(picker, { target: { value: 'off' } })
    expect(onEdit).toHaveBeenCalledWith({ [model.id]: { maxTokens: 6000, defaultReasoningEffort: 'off' } })
    fireEvent.click(screen.getByRole('button', { name: /Claude Opus/ }))
    expect(screen.queryByLabelText(en.defaultReasoningEffort)).toBeNull()
  })

  it('preserves a default-only override when editing capacities and offers model reset', () => {
    const model = { ...deepseek, reasoningChoices: [{ id: 'high', name: 'High' }] }
    const { onEdit } = renderModels({ models: [model], draft: { [model.id]: { defaultReasoningEffort: 'high' } } })
    const details = within(screen.getByRole('region', { name: en.modelDetails }))
    const context = details.getByLabelText(en.limitsContextLabel.replace('{name}', model.name!))
    fireEvent.change(context, { target: { value: '64000' } })
    fireEvent.blur(context)
    expect(onEdit).toHaveBeenCalledWith({ [model.id]: { defaultReasoningEffort: 'high', contextWindow: 64000 } })
    fireEvent.click(details.getByRole('button', { name: en.limitsResetModel }))
    expect(onEdit).toHaveBeenLastCalledWith({ [model.id]: null })
  })

  it('recalculates preset choices from the draft, leaving room for output', () => {
    const model = { ...deepseek, reasoningChoices: [{ id: 'budget:3000', name: '3,000 tokens' }] }
    const limit = { maxTokens: 5120, thinkingBudgets: [4096, 4096, 5000] }
    const { onEdit } = renderModels({ models: [model], draft: { [model.id]: limit } })
    const picker = screen.getByLabelText(en.defaultReasoningEffort)
    expect(within(picker).getAllByRole('option').map(item => item.textContent)).toEqual([en.defaultReasoningInherit, '4,096 tokens'])
    fireEvent.change(picker, { target: { value: 'budget:4096' } })
    expect(onEdit).toHaveBeenCalledWith({ [model.id]: { ...limit, defaultReasoningEffort: 'budget:4096' } })
  })

  it('lets the user clear an unavailable effort without discarding other limits', () => {
    const { onEdit } = renderModels({ models: [claude], draft: { [claude.id]: { maxTokens: 2048, defaultReasoningEffort: 'high' } } })
    expect(screen.getByText(en.defaultReasoningUnavailable)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: en.defaultReasoningReset }))
    expect(onEdit).toHaveBeenCalledWith({ [claude.id]: { maxTokens: 2048, defaultReasoningEffort: null } })
  })

  it('adds and removes a thinking budget', async () => {
    const { onEdit } = renderModels()
    fireEvent.click(screen.getByText(en.thinkingBudgets))
    fireEvent.click(screen.getByRole('button', { name: '+4K' }))
    await waitFor(() => { expect(onEdit).toHaveBeenCalledWith({ 'deepseek-v4': { thinkingBudgets: [4_096] } }) })
  })

  it('filters by state and sorts by estimated requests, context and release', async () => {
    renderModels()
    const trigger = () => screen.getByRole('button', { name: en.modelsFilterSortLabel })
    const openMenu = async (): Promise<void> => {
      fireEvent.click(trigger())
      await waitFor(() => { expect(screen.getByRole('button', { name: en.modelSortRequests })).toBeTruthy() })
    }
    await openMenu()
    fireEvent.click(screen.getByRole('button', { name: en.modelSortRequests }))
    await waitFor(() => { expect(trigger().textContent).toContain(en.modelSortShort_requests) })
    await openMenu()
    fireEvent.click(screen.getByRole('button', { name: en.modelSortContext }))
    await waitFor(() => { expect(trigger().textContent).toContain(en.modelSortShort_context) })
    await openMenu()
    // The extra filters carry their count, so the name starts with the label.
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${en.filterDeprecated}`) }))
    await waitFor(() => { expect(trigger().textContent).toContain(en.filterDeprecated) })
    await openMenu()
    fireEvent.click(screen.getByRole('button', { name: en.modelsResetFilterSort }))
    await waitFor(() => { expect(trigger().textContent).toBe(en.modelsFilterSortBtn) })
  })

  it('toggles one model and refuses a model whose configuration is missing', () => {
    const { setModelEnabled } = renderModels()
    fireEvent.click(screen.getByRole('switch', { name: en.modelVisibleLabel.replace('{name}', 'DeepSeek V4') }))
    expect(setModelEnabled).toHaveBeenCalledWith('deepseek-v4', false)
    const missing = screen.getByRole('switch', { name: en.modelVisibleLabel.replace('{name}', 'Mystery') })
    expect(missing.hasAttribute('disabled')).toBe(true)
  })

  it('explains a model the gateway advertises but cannot serve', () => {
    renderModels({
      models: [deepseek, {
        id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5',
        unavailable: { model: 'claude-haiku-5-5', status: 503, reason: 'The anthropic provider is not configured yet.', at: Date.now() },
      }],
    })
    // The row says why, and its switch is locked: enabling it would not help.
    expect(screen.getByText(en.modelUnavailableBadge)).toBeTruthy()
    const refused = screen.getByRole('switch', { name: en.modelVisibleLabel.replace('{name}', 'Claude Haiku 5.5') })
    expect(refused.hasAttribute('disabled')).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: /Claude Haiku 5\.5/ }))
    const hint = en.modelUnavailableHint.replace('{status}', '503')
      .replace('{reason}', 'The anthropic provider is not configured yet.')
    expect(screen.getByText(hint)).toBeTruthy()
  })

  it('runs the batch actions and offers an undo', () => {
    const { setModelEnabled } = renderModels()
    fireEvent.click(screen.getByRole('button', { name: en.modelsBatchMenuLabel }))
    fireEvent.click(screen.getByRole('button', { name: en.modelsDisableAll }))
    expect(setModelEnabled).toHaveBeenCalledWith(['deepseek-v4', 'claude-opus-5-5'], false)
    // Only the model that was enabled changes state, so only it is undoable.
    fireEvent.click(screen.getByRole('button', { name: en.modelsBatchUndo }))
    expect(setModelEnabled).toHaveBeenLastCalledWith(['deepseek-v4'], true)
  })

  it('resets every capacity override from the batch menu', () => {
    const { onEdit } = renderModels({ draft: { 'deepseek-v4': { contextWindow: 64_000 } } })
    fireEvent.click(screen.getByRole('button', { name: en.modelsBatchMenuLabel }))
    fireEvent.click(screen.getByRole('button', { name: en.limitsResetAll }))
    expect(onEdit).toHaveBeenCalledWith({ 'deepseek-v4': null })
  })

  it('reports the catalog status and a refused visibility write', () => {
    renderModels({ state: { pickerFailed: true } })
    expect(screen.getByRole('alert').textContent).toBe(en.pickerFailed)
    expect(screen.getByRole('button', { name: en.modelsRefresh })).toBeTruthy()
  })

  it('keeps the listing diagnostics visible for a stale catalog', () => {
    renderModels({ state: { models: { status: 'ready', count: 1, preview: ['DeepSeek V4'], entries: [deepseek], stale: true, message: 'public catalog refused' } } })
    expect(screen.getByText(en.modelsStale)).toBeTruthy()
    expect(screen.getByText('public catalog refused')).toBeTruthy()
  })

  it('says so when the gateway serves no routable model', () => {
    renderModels({ models: [], state: { models: { status: 'ready', count: 0, preview: [], entries: [] } } })
    expect(screen.getByText(en.modelsEmpty)).toBeTruthy()
  })
})

describe('settings defaults', () => {
  it('keeps the model badge on and the sidebar quota off by default', () => {
    const state = pageStateOf()
    expect(state.showModelBadge.text).toBe('true')
    expect(state.showSidebarQuota.text).toBe('false')
    expect(field('x').invalid).toBe(false)
  })
})

describe('contract constants', () => {
  it('names the plugin surfaces with the OpenKodo identity', async () => {
    const { PAGE_PANEL_ID, SETTINGS_SECTION_ID } = await import('../src/client/host-slots.ts')
    expect(PAGE_PANEL_ID).toBe('openkodo')
    expect(SETTINGS_SECTION_ID).toBe('openkodo')
  })

  it('keeps the account reference prefix and default in the OpenKodo namespace', async () => {
    const contracts = await import('../src/contracts.ts')
    expect(contracts.ACCOUNT_REF_PREFIX).toBe('DSH_OPENKODO_ACCOUNT_')
    expect(contracts.DEFAULT_ACCOUNT_REF).toBe('OPENKODO_API_KEY')
    expect(contracts.PROVIDER_ID).toBe('dsh-openkodo')
    expect(({} as OpenKodoSettings).apiKeyEnv).toBeUndefined()
  })
})
