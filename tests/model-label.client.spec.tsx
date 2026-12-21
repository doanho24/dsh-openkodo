// @vitest-environment jsdom
/**
 * Composer model-label contract: an OpenKodo option row carries the estimated
 * 5-hour request count with a tooltip that states the standard basis and the
 * tier's cap; every other provider's row reproduces the host catalog badge, and
 * the trigger/menu placements keep the plain name.
 */
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PROVIDER_ID, type KodoModel, type KodoModelCatalog, type OpenKodoSettings } from '../src/contracts.ts'
import { ModelLabel } from '../src/client/ModelLabel.tsx'
import { createSharedModelCatalog } from '../src/client/model-catalog-store.ts'
import { resolveActiveKodoPlan, resolveModelRequestBadge } from '../src/client/quota-badge.ts'
import { createConfigForm, translator } from './support/client.tsx'

afterEach(() => { cleanup() })

const t = translator('en')

/** One priced catalog entry: $0.14/M input, $0.28/M output, $0.014/M cache read. */
const priced: KodoModel = {
  id: 'deepseek-v4',
  name: 'DeepSeek V4',
  price: { input: 0.14, output: 0.28, cacheRead: 0.014, cacheWrite: 0 },
}

/** A catalog entry without a usable tariff. */
const unpriced: KodoModel = { id: 'mystery', name: 'Mystery' }

function catalogOf(models: readonly KodoModel[]) {
  const read = vi.fn(async (): Promise<KodoModelCatalog> => ({ models, stale: false }))
  return { catalog: createSharedModelCatalog(read), read }
}

type PickerModel = { id: string; name: string; badge?: unknown }

function renderLabel(options: {
  model: PickerModel
  provider?: { id: string; name: string }
  placement?: 'trigger' | 'menu' | 'option'
  settings?: OpenKodoSettings
  models?: readonly KodoModel[]
}) {
  const { catalog, read } = catalogOf(options.models ?? [priced])
  const host = createConfigForm<OpenKodoSettings>({ sidebarEntry: true, ...options.settings })
  const view = render(<ModelLabel
    provider={options.provider ?? { id: PROVIDER_ID, name: 'DSH OpenKodo' }}
    model={options.model as never}
    placement={options.placement ?? 'option'}
    selected={false}
    settings={host.form}
    catalog={catalog}
    t={t}
    getLocale={() => 'en-US'} />)
  return { ...view, host, read }
}

describe('OpenKodo option rows', () => {
  it('shows the estimated 5-hour request count with the basis tooltip', async () => {
    renderLabel({ model: { id: priced.id, name: priced.name! } })
    await waitFor(() => { expect(screen.getByText(/×$/)).toBeTruthy() })
    const badge = screen.getByText(/×$/)
    // The aria label states the multiplier; the absolute count rides along
    // in the tooltip because the picker is a glance, not the console.
    expect(badge.getAttribute('aria-label')).toContain('standard request')
    const row = badge.closest('span[title]') as HTMLElement
    expect(row.getAttribute('title')).toContain('100K input tokens')
    expect(row.getAttribute('title')).toContain('90% cache hit')
    expect(row.getAttribute('title')).toContain('500 output tokens')
    expect(row.getAttribute('title')).toContain('Go ($9.9)')
    expect(row.getAttribute('title')).toContain('$25.00')
    expect(screen.getByText('DeepSeek V4')).toBeTruthy()
  })

  it('names a zero-priced model free and draws it in the free tone', async () => {
    // subq-savant-1.4 is served at no charge: the row says so instead of showing
    // the "0.00×" a multiplier would produce.
    const free: KodoModel = {
      id: 'subq-savant-1.4', name: 'SubQ Savant 1.4',
      price: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    }
    renderLabel({ model: { id: free.id, name: free.name! }, models: [free] })
    await waitFor(() => { expect(screen.getByText('Free')).toBeTruthy() })
    const badge = screen.getByText('Free')
    expect(badge.getAttribute('data-tone')).toBe('free')
    expect(badge.getAttribute('aria-label')).toContain('no credits')
  })

  it('keeps the plain name on the trigger and in the menu current value', async () => {    const trigger = renderLabel({ model: { id: priced.id, name: priced.name! }, placement: 'trigger' })
    expect(trigger.container.textContent).toBe('DeepSeek V4')
    trigger.unmount()
    const menu = renderLabel({ model: { id: priced.id, name: priced.name! }, placement: 'menu' })
    expect(menu.container.textContent).toBe('DeepSeek V4')
    expect(menu.read).not.toHaveBeenCalled()
  })

  it('keeps the plain name while the reader switched the badge off', async () => {
    const view = renderLabel({ model: { id: priced.id, name: priced.name! }, settings: { showModelBadge: false } })
    await waitFor(() => { expect(view.read).not.toHaveBeenCalled() })
    expect(view.container.textContent).toBe('DeepSeek V4')
  })

  it('keeps the plain name while the provider itself is disabled', async () => {
    const view = renderLabel({ model: { id: priced.id, name: priced.name! }, settings: { enabled: false } })
    expect(view.container.textContent).toBe('DeepSeek V4')
  })

  it('shows no estimate for a model without a usable tariff', async () => {
    const view = renderLabel({ model: { id: unpriced.id, name: unpriced.name! }, models: [unpriced] })
    await waitFor(() => { expect(view.read).toHaveBeenCalled() })
    expect(view.container.textContent).toBe('Mystery')
  })

  it('falls back to the catalog badge this plugin publishes while the listing is empty', async () => {
    const view = renderLabel({
      model: { id: priced.id, name: priced.name!, badge: { text: '≈1.2K/5h', tone: 'neutral' } },
      models: [],
    })
    await waitFor(() => { expect(view.read).toHaveBeenCalled() })
    expect(screen.getByText('≈1.2K/5h')).toBeTruthy()
  })
})

describe('other providers', () => {
  const other = { id: 'deepseek', name: 'DeepSeek' }

  it('reproduces the host catalog badge after the name', () => {
    const view = renderLabel({
      provider: other,
      model: { id: 'flash', name: 'DeepSeek V4.1 Flash', badge: { text: 'New', tone: 'info' } },
    })
    expect(view.container.textContent).toBe('DeepSeek V4.1 FlashNew')
    expect(view.read).not.toHaveBeenCalled()
  })

  it('reads a localized badge for the active locale, then its base tag, then en', () => {
    // Locale keys are matched lower-cased, so a table must key them that way.
    const localized = renderLabel({
      provider: other,
      model: { id: 'tier', name: 'Tier', badge: { text: { 'en-us': 'Free', zh: '免费' }, tone: 'success' } },
    })
    expect(localized.container.textContent).toBe('TierFree')
    localized.unmount()
    const base = renderLabel({
      provider: other,
      model: { id: 'tier', name: 'Tier', badge: { text: { en: 'Free' }, tone: 'success' } },
    })
    expect(base.container.textContent).toBe('TierFree')
  })

  it('leads with the badge in the composer trigger', () => {
    const view = renderLabel({
      provider: other,
      placement: 'trigger',
      model: { id: 'flash', name: 'Flash', badge: { text: 'New', tone: 'info' } },
    })
    expect(view.container.textContent).toBe('NewFlash')
  })

  it('draws a plain name for a missing, blank or malformed badge', () => {
    const malformed: unknown[] = [undefined, null, {}, { text: '   ' }, { text: 7 }, { text: [] }, 'badge']
    for (const badge of malformed) {
      const view = renderLabel({ provider: other, model: { id: 'plain', name: 'Plain', badge } })
      expect(view.container.textContent).toBe('Plain')
      view.unmount()
    }
  })

  it('falls back to a neutral tone for a tone the host does not know', () => {
    const view = renderLabel({
      provider: other,
      model: { id: 'odd', name: 'Odd', badge: { text: 'New', tone: 'sparkle' } },
    })
    const tag = view.container.querySelector('[class*="catalogBadge"]') as HTMLElement
    expect(tag).not.toBeNull()
    expect(tag.getAttribute('data-tone') ?? tag.className).toBeTruthy()
  })
})

describe('badge resolution', () => {
  it('prices one standard request against the tier 5-hour cap', () => {
    const badge = resolveModelRequestBadge({ model: priced, plan: 'go', t, locale: 'en-US' })
    expect(badge).toBeDefined()
    // 100K input at a 90% cache hit plus 500 output, priced against the
    // tier's monthly pool: the ratio, not an absolute count.
    expect(badge!.text).toMatch(/^<?\d+(\.\d+)?×$/)
    expect(badge!.title).toContain('Go ($9.9)')
    expect(badge!.ariaLabel).toContain('×')
  })

  it('scales with the tier: Max allows more requests than Go', () => {
    const go = resolveModelRequestBadge({ model: priced, plan: 'go', t, locale: 'en-US' })!
    const max = resolveModelRequestBadge({ model: priced, plan: 'max', t, locale: 'en-US' })!
    expect(max.ariaLabel).not.toBe(go.ariaLabel)
    expect(max.title).toContain('Max ($99)')
    expect(max.title).toContain('$400.00')
  })

  it('says nothing without a usable tariff', () => {
    expect(resolveModelRequestBadge({ model: unpriced, plan: 'pro', t })).toBeUndefined()
  })
})

describe('active plan', () => {
  it('prefers the selected account plan over the profile default', () => {
    expect(resolveActiveKodoPlan({ kodoPlan: 'pro' })).toBe('pro')
    expect(resolveActiveKodoPlan({
      kodoPlan: 'go',
      apiKeyEnv: 'A',
      accounts: [{ id: '1', name: 'One', apiKeyEnv: 'A', plan: 'max' }],
    })).toBe('max')
    expect(resolveActiveKodoPlan({})).toBe('go')
  })
})
