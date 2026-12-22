// @vitest-environment jsdom
/**
 * Plan tab: the models already used are pinned as a floor, and every slider
 * may still divide what is left above that floor.
 *
 * The behaviour that matters is the floor: a used model must not be dragged
 * below its attributed spend or unchecked, an unused one must not be
 * draggable until it is checked, and no slider may
 * push the plan past the pool. Each row states its own cap, because a cap is
 * that model's share of the one shared pool rather than the pool itself.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { PlanPage } from '../src/client/pages/PlanPage.tsx'
import { accountsStateOf, modelsOf, pagePropsOf, usageOf } from './support/pages.tsx'
import type { KodoAllowances, KodoModel } from '../src/contracts.ts'

const flash: KodoModel = {
  id: 'flash', name: 'Flash',
  price: { input: 0.15, output: 0.6, cacheRead: 0.003, cacheWrite: 0 },
}
const haiku: KodoModel = {
  id: 'haiku', name: 'Haiku',
  price: { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0 },
}
const excluded: KodoModel = {
  id: 'flashx', name: 'FlashX',
  price: { input: 0.37, output: 1.25, cacheRead: 0.075, cacheWrite: 0 },
}

/** Go's published caps: Flash $100, Haiku $20, and no FlashX at all. */
const goAllowances: KodoAllowances = {
  enforced: true,
  caps: { go: { flash: 100, haiku: 20 } },
  requests: { go: { flash: { monthly: 48000 }, haiku: { monthly: 9300 } } },
}

function renderPlan(overrides: {
  models?: readonly KodoModel[]
  used?: number
  spentUsd?: number
  poolUsd?: number
  planCode?: string
  allowances?: KodoAllowances | undefined
} = {}) {
  const models = overrides.models ?? [flash, haiku, excluded]
  const usage = usageOf({
    planCode: overrides.planCode ?? 'go',
    monthly: { status: 'ok', percent: 10, used: overrides.spentUsd ?? 20, limit: overrides.poolUsd ?? 100 },
    modelWindows: [{ model: 'flash', used: overrides.used ?? 8, limit: 12077, percent: 0 }],
  })
  const allowances = 'allowances' in overrides ? overrides.allowances : goAllowances
  return render(<PlanPage {...pagePropsOf({
    state: {
      models: modelsOf(models),
      accounts: accountsStateOf([{ id: 'a1', name: 'Account', apiKeyEnv: 'OPENKODO_API_KEY', usage }]),
    },
    readers: { readAllowances: async () => allowances ?? goAllowances },
  })} />)
}

/** The slider of one row, by its accessible name. */
function sliderOf(model: string): HTMLInputElement {
  return screen.getByLabelText(`Budget for ${model}`) as HTMLInputElement
}

/** The row element that holds one model's slider. */
function rowOf(model: string): HTMLElement {
  return sliderOf(model).closest('div')!.parentElement!
}

describe('the plan tab', () => {
  afterEach(() => { cleanup() })

  it('states each model its own cap rather than the whole pool', async () => {
    // The bug this replaced: every row claimed the pool, so $100 showed up on a
    // model the tier caps at $20.
    renderPlan()
    await screen.findByText('Budget $100')
    expect(within(rowOf('Flash')).getByText('Budget $100')).toBeTruthy()
    expect(within(rowOf('Haiku')).getByText('Budget $20')).toBeTruthy()
  })

  it('lists only the models the tier includes', async () => {
    // The plan is that tier's own catalog: a model it names no cap for is not
    // part of what the reader can divide, so it does not take a row either.
    renderPlan()
    await screen.findByText('Budget $100')
    expect(screen.queryByLabelText('Budget for FlashX')).toBeNull()
    expect(screen.queryByText('FlashX')).toBeNull()
    expect(screen.getByLabelText('Budget for Flash')).toBeTruthy()
  })

  it('pins the used model at its attributed spend and lets its slider add above it', async () => {
    renderPlan({ used: 8, spentUsd: 20 })
    await screen.findByText('Used')
    const row = rowOf('Flash')
    expect(within(row).getByText('Used')).toBeTruthy()
    expect(within(row).getByText('$20')).toBeTruthy()
    const slider = sliderOf('Flash')
    expect(slider.disabled).toBe(false)
    expect(Number(slider.min)).toBe(20)
    expect(slider.value).toBe('20')
    // Spend already made cannot be unchecked away.
    expect((within(row).getByRole('switch') as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(slider, { target: { value: '50' } })
    expect(slider.value).toBe('50')
    expect(within(row).getByText('$50')).toBeTruthy()
    expect(within(row).getByText('≈ 24,000 requests')).toBeTruthy()
  })

  it('never drags a used model below what it already spent', async () => {
    renderPlan({ used: 8, spentUsd: 20 })
    await screen.findByText('Used')
    fireEvent.change(sliderOf('Flash'), { target: { value: '5' } })
    expect(sliderOf('Flash').value).toBe('20')
  })

  it('stops a pinned slider at what the rest of the plan leaves', async () => {
    // Flash spent $20 of its $100 cap; Haiku holding $10 of $20 speaks for
    // half the plan, so Flash may reach $50 in total, no further.
    renderPlan({ used: 8, spentUsd: 20 })
    await screen.findByText('Used')
    fireEvent.change(sliderOf('Haiku'), { target: { value: '10' } })
    fireEvent.change(sliderOf('Flash'), { target: { value: '100' } })
    expect(Number(sliderOf('Flash').value)).toBe(50)
  })

  it('draws pinned spend and a chosen top-up as separate bar segments', async () => {
    renderPlan({ used: 8, spentUsd: 20 })
    await screen.findByText('Used')
    fireEvent.change(sliderOf('Flash'), { target: { value: '50' } })
    const segments = screen.getByRole('progressbar').querySelectorAll('[data-model="flash"]')
    expect(segments.length).toBe(2)
    expect((segments[0] as HTMLElement).style.width).toBe('20%')
    expect((segments[1] as HTMLElement).style.width).toBe('30%')
  })

  it('lists a free model the catalog names for every tier, with no budget slider', async () => {
    // subq-savant-1.4: included everywhere, priced at zero, no published cap.
    const subq: KodoModel = {
      id: 'subq-savant-1.4', name: 'SubQ Savant',
      price: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
      planCodes: ['lite', 'go', 'pro', 'max'],
    }
    renderPlan({ models: [flash, subq], spentUsd: 0, used: 0 })
    await screen.findByText('Budget $100')
    // The row is present and says what it costs, in words.
    expect(screen.getByText('SubQ Savant')).toBeTruthy()
    expect(screen.getAllByText('Free').length).toBeGreaterThan(0)
    expect(screen.getByText('Free — this model uses none of the plan')).toBeTruthy()
    // With no credits to divide there is no slider, and the switch is locked.
    expect(screen.queryByLabelText('Budget for SubQ Savant')).toBeNull()
    expect((screen.getByRole('switch', { name: 'SubQ Savant' }) as HTMLButtonElement).disabled).toBe(true)
    // It claims no share of the plan.
    expect(screen.getByRole('progressbar').querySelectorAll('[data-model="subq-savant-1.4"]').length).toBe(0)
  })

  it('starts every included row switched on and ready to drag', async () => {
    // The reader came here to divide the pool: an off switch on every row made
    // the first allocation a two-step.
    renderPlan()
    await screen.findByText('Budget $20')
    const slider = sliderOf('Haiku')
    expect(slider.disabled).toBe(false)
    expect(slider.value).toBe('0')
    expect(within(rowOf('Haiku')).getByRole('switch').getAttribute('aria-checked')).toBe('true')
  })

  it('stops a drag at what is left instead of shrinking the slider', async () => {
    // The gateway's own example: $10 of Haiku's $20 leaves Flash at most $50.
    renderPlan({ spentUsd: 0, used: 0 })
    await screen.findByText('Budget $20')
    fireEvent.change(sliderOf('Haiku'), { target: { value: '10' } })
    fireEvent.change(sliderOf('Flash'), { target: { value: '100' } })
    expect(Number(sliderOf('Flash').value)).toBe(50)
  })

  it('keeps the slider one length whatever the other rows hold', async () => {
    // The range is the model's own cap, so filling Haiku must not shorten the
    // Flash slider; the drag stops instead, which is what the gateway does.
    renderPlan({ spentUsd: 0, used: 0 })
    await screen.findByText('Budget $20')
    expect(Number(sliderOf('Flash').max)).toBe(100)
    fireEvent.change(sliderOf('Haiku'), { target: { value: '10' } })
    expect(Number(sliderOf('Flash').max)).toBe(100)
    // The stored value stops at what is left of the plan.
    fireEvent.change(sliderOf('Flash'), { target: { value: '100' } })
    expect(Number(sliderOf('Flash').value)).toBe(50)
  })

  it('keeps the slider usable when the plan is already full', async () => {
    // Disabling the row would hide the fact that it is simply out of room.
    renderPlan({ spentUsd: 0, used: 0 })
    await screen.findByText('Budget $20')
    fireEvent.change(sliderOf('Flash'), { target: { value: '100' } })
    expect(sliderOf('Haiku').disabled).toBe(false)
    fireEvent.change(sliderOf('Haiku'), { target: { value: '10' } })
    expect(Number(sliderOf('Haiku').value)).toBe(0)
  })

  it('draws one bar segment per allocated model', async () => {
    renderPlan({ spentUsd: 0, used: 0 })
    await screen.findByText('Budget $20')
    const bar = screen.getByRole('progressbar')
    expect(within(bar).queryByText(/./)).toBeNull()
    expect(bar.querySelectorAll('[data-model]').length).toBe(0)

    fireEvent.change(sliderOf('Flash'), { target: { value: '60' } })
    expect(bar.querySelectorAll('[data-model]').length).toBe(1)
    expect(bar.querySelector('[data-model="flash"]')).toBeTruthy()

    fireEvent.change(sliderOf('Haiku'), { target: { value: '10' } })
    const segments = bar.querySelectorAll('[data-model]')
    expect(segments.length).toBe(2)
    // Row order, not drag order.
    expect([...segments].map(node => node.getAttribute('data-model'))).toEqual(['flash', 'haiku'])
  })

  it('falls back to the pool for a model without a published cap', async () => {
    renderPlan({
      allowances: { enforced: false, caps: {}, requests: {} },
      spentUsd: 0,
      used: 0,
    })
    // Every row states the pool, so match the Haiku row's own text rather than
    // the whole document.
    await screen.findByText(/publishes no per-model caps/)
    expect(within(rowOf('Haiku')).getByText('Whole pool $100')).toBeTruthy()
    expect(Number(sliderOf('Haiku').max)).toBe(100)
  })

  it('states request counts in whole hundreds, like the gateway', async () => {
    // $19 of Haiku's $20 cap buys 8,835 requests, which the gateway states as
    // 8,800 and its own planner shows the same way.
    renderPlan({ spentUsd: 0, used: 0 })
    await screen.findByText('Budget $20')
    fireEvent.change(sliderOf('Haiku'), { target: { value: '19' } })
    expect(within(rowOf('Haiku')).getByText('≈ 8,800 requests')).toBeTruthy()
  })

  it('refuses a value beyond what the plan still allows', async () => {
    renderPlan({ spentUsd: 0, used: 0 })
    await screen.findByText('Budget $20')
    fireEvent.change(sliderOf('Haiku'), { target: { value: '999' } })
    expect(Number(sliderOf('Haiku').value)).toBe(20)
  })

  it('gives a row its allocation back when it is unchecked', async () => {
    renderPlan({ spentUsd: 0, used: 0 })
    await screen.findByText('Budget $20')
    fireEvent.change(sliderOf('Haiku'), { target: { value: '10' } })
    expect(Number(sliderOf('Haiku').value)).toBe(10)
    // Rows start switched on, so one click is the reader opting this one out.
    fireEvent.click(within(rowOf('Haiku')).getByRole('switch'))
    expect(sliderOf('Haiku').value).toBe('0')
    expect(sliderOf('Haiku').disabled).toBe(true)
    // Switching it back on gives an empty slider, not the amount it held.
    fireEvent.click(within(rowOf('Haiku')).getByRole('switch'))
    expect(sliderOf('Haiku').disabled).toBe(false)
    expect(sliderOf('Haiku').value).toBe('0')
  })

  it('resets every allocation', async () => {
    renderPlan({ spentUsd: 0, used: 0 })
    await screen.findByText('Budget $20')
    fireEvent.change(sliderOf('Haiku'), { target: { value: '10' } })
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(sliderOf('Haiku').value).toBe('0')
    // Reset clears amounts; it does not switch the rows off.
    expect(sliderOf('Haiku').disabled).toBe(false)
  })

  it('states the requests the gateway publishes for the cap', async () => {
    // Go publishes 48,000 requests for Flash's $100 cap; $20 of it buys a fifth.
    renderPlan({ spentUsd: 20, used: 8 })
    await screen.findByText('Used')
    expect(within(rowOf('Flash')).getByText('≈ 9,600 requests')).toBeTruthy()
  })

  it('shows the window shares the tier allows', async () => {
    renderPlan()
    await screen.findByText('Budget $100')
    expect(screen.getByText('At most 25% of the plan per 5 hours and 50% per 7 days.')).toBeTruthy()
  })

  it('explains that the caps are shares of one pool', async () => {
    renderPlan()
    await screen.findByText('Budget $100')
    expect(screen.getByText(/Each cap is that model’s share of the one shared pool/)).toBeTruthy()
  })

  it('says so when the gateway publishes no caps', async () => {
    renderPlan({ allowances: { enforced: false, caps: {}, requests: {} } })
    await screen.findByText(/publishes no per-model caps/)
    // Every model may then draw on the whole pool.
    expect(within(rowOf('Haiku')).getByText('Whole pool $100')).toBeTruthy()
  })

  it('explains that the pinning is an attribution, not a ledger', async () => {
    renderPlan({ spentUsd: 20 })
    await screen.findByText('Used')
    expect(screen.getByText(/Pinned amounts split this period’s spend/)).toBeTruthy()
  })

  it('says so when nothing has been spent', async () => {
    renderPlan({ spentUsd: 0, used: 0 })
    await screen.findByText(/Nothing has been spent this period/)
  })

  it('reports spend no window could attribute', async () => {
    const usage = usageOf({
      planCode: 'go',
      monthly: { status: 'ok', percent: 10, used: 12, limit: 100 },
      modelWindows: [],
    })
    render(<PlanPage {...pagePropsOf({
      state: {
        models: modelsOf([flash, haiku]),
        accounts: accountsStateOf([{ id: 'a1', name: 'Account', apiKeyEnv: 'OPENKODO_API_KEY', usage }]),
      },
      readers: { readAllowances: async () => goAllowances },
    })} />)
    expect(await screen.findByText('$12 of this period’s spend could not be attributed to a model.')).toBeTruthy()
  })

  it('divides the published pool when previewing another tier', async () => {
    renderPlan({ spentUsd: 20, poolUsd: 100, planCode: 'go' })
    await screen.findByText('Used')
    expect(screen.queryByRole('button', { name: 'Max ($99)' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Pro ($19.9)' }))
    // The spend stays pinned; Pro has no published caps for these ids, so the
    // planner falls back to the whole pool.
    await screen.findByText(/Previewing another tier/)
    expect(sliderOf('Flash').value).toBe('20')
  })

  it('keeps the allocation when the tier changes, clamped to the new cap', async () => {
    // The gateway keeps the reader's choices across a tier switch: a model the
    // new tier also covers keeps its amount instead of resetting to zero.
    renderPlan({ spentUsd: 0, used: 0, planCode: 'go' })
    await screen.findByText('Budget $20')
    fireEvent.change(sliderOf('Haiku'), { target: { value: '10' } })
    expect(sliderOf('Haiku').value).toBe('10')

    // Lite caps Haiku at $50 rather than $20 here, so $10 still fits.
    fireEvent.click(screen.getByRole('button', { name: 'Lite ($4.99)' }))
    await screen.findByText(/Previewing another tier/)
    expect(sliderOf('Haiku').value).toBe('10')
  })

  it('hides a model the new tier does not cover, and drops its allocation', async () => {
    // The tab lists the selected tier's own models, so an uncovered one leaves
    // the list on the switch. Keeping its amount would claim pool the new tier
    // cannot spend, so that goes too.
    const liteOnly: KodoAllowances = {
      enforced: true,
      caps: { lite: { flash: 40 }, go: { flash: 100, haiku: 20 } },
      requests: { go: { flash: { monthly: 48000 } } },
    }
    renderPlan({ allowances: liteOnly, spentUsd: 0, used: 0, planCode: 'go' })
    await screen.findByText('Budget $20')
    fireEvent.change(sliderOf('Haiku'), { target: { value: '10' } })
    fireEvent.click(screen.getByRole('button', { name: 'Lite ($4.99)' }))
    await waitFor(() => { expect(screen.queryByLabelText('Budget for Haiku')).toBeNull() })
    // Back on Go the row returns, holding nothing: the allocation did not survive.
    fireEvent.click(screen.getByRole('button', { name: 'Go ($9.9)' }))
    await screen.findByLabelText('Budget for Haiku')
    expect(sliderOf('Haiku').value).toBe('0')
  })

  it('clears allocations only on Reset, not on a tier switch', async () => {
    renderPlan({ spentUsd: 0, used: 0 })
    await screen.findByText('Budget $20')
    fireEvent.change(sliderOf('Flash'), { target: { value: '60' } })
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(sliderOf('Flash').value).toBe('0')
  })

  it('notices when no model can be planned with', async () => {
    renderPlan({ models: [{ id: 'bare', name: 'Bare' }], used: 0, spentUsd: 0 })
    expect(await screen.findByText('No model has a usable tariff to plan with.')).toBeTruthy()
  })

  it('clamps a kept allocation to a smaller cap on the new tier', async () => {
    // Keeping $20 on a tier that caps the model at $5 would state four times
    // the requests the tier publishes and claim pool it cannot spend.
    const allowances: KodoAllowances = {
      enforced: true,
      caps: { go: { flash: 100, haiku: 20 }, lite: { flash: 40, haiku: 5 } },
      requests: { go: { haiku: { monthly: 9300 } }, lite: { haiku: { monthly: 2000 } } },
    }
    renderPlan({ allowances, spentUsd: 0, used: 0, planCode: 'go' })
    await screen.findByText('Budget $20')
    fireEvent.change(sliderOf('Haiku'), { target: { value: '20' } })
    expect(within(rowOf('Haiku')).getByText('$20')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Lite ($4.99)' }))
    await screen.findByText('Budget $5.00')
    expect(within(rowOf('Haiku')).getByText('$5.00')).toBeTruthy()
    expect(within(rowOf('Haiku')).queryByText('$20')).toBeNull()
    expect(within(rowOf('Haiku')).getByText('≈ 2,000 requests')).toBeTruthy()
  })

  it('drops an allocation when the caps arrive and exclude its model', async () => {
    // The planner opens uncapped while the caps are in flight; a model the
    // caps then exclude must not keep claiming pool behind a disabled slider.
    let resolveAllowances: (value: KodoAllowances) => void = () => {}
    const pending = new Promise<KodoAllowances>(resolve => { resolveAllowances = resolve })
    const usage = usageOf({
      planCode: 'go',
      monthly: { status: 'ok', percent: 0, used: 0, limit: 100 },
      modelWindows: [],
    })
    render(<PlanPage {...pagePropsOf({
      state: {
        models: modelsOf([flash, haiku, excluded]),
        accounts: accountsStateOf([{ id: 'a1', name: 'Account', apiKeyEnv: 'OPENKODO_API_KEY', usage }]),
      },
      readers: { readAllowances: () => pending },
    })} />)
    await screen.findByText(/publishes no per-model caps/)
    fireEvent.change(sliderOf('FlashX'), { target: { value: '50' } })
    expect(sliderOf('FlashX').value).toBe('50')

    resolveAllowances(goAllowances)
    // FlashX is not in Go, so its row leaves the list along with the pool it
    // had already been given.
    await waitFor(() => { expect(screen.queryByLabelText('Budget for FlashX')).toBeNull() })
    expect(screen.getByRole('progressbar').querySelectorAll('[data-model="flashx"]').length).toBe(0)
    expect(screen.getByText('0% of the plan allocated')).toBeTruthy()
  })

  it('draws the two segments of a topped-up row without a key clash', async () => {
    const errors: unknown[][] = []
    const original = console.error
    console.error = (...args: unknown[]) => { errors.push(args) }
    try {
      renderPlan({ used: 8, spentUsd: 20 })
      await screen.findByText('Used')
      fireEvent.change(sliderOf('Flash'), { target: { value: '50' } })
      expect(screen.getByRole('progressbar').querySelectorAll('[data-model="flash"]').length).toBe(2)
    } finally {
      console.error = original
    }
    expect(errors.flat().join(' ')).not.toMatch(/same key/)
  })

  it('starts a fresh plan when the account changes', async () => {
    // Allocations divide one account's pool against its spend; carrying them
    // to another account would plan against the wrong figures.
    const usageA = usageOf({
      planCode: 'go',
      monthly: { status: 'ok', percent: 0, used: 0, limit: 100 },
      modelWindows: [],
    })
    const usageB = usageOf({
      planCode: 'go',
      monthly: { status: 'ok', percent: 0, used: 0, limit: 100 },
      modelWindows: [],
    })
    const accounts = [
      { id: 'a1', name: 'One', apiKeyEnv: 'KEY_ONE', usage: usageA },
      { id: 'a2', name: 'Two', apiKeyEnv: 'KEY_TWO', usage: usageB },
    ]
    const view = (activeRef: string) => <PlanPage {...pagePropsOf({
      state: {
        models: modelsOf([flash, haiku]),
        accounts: accountsStateOf(accounts, { activeRef }),
      },
      readers: { readAllowances: async () => goAllowances },
    })} />
    const { rerender } = render(view('KEY_ONE'))
    await screen.findByText('Budget $20')
    fireEvent.change(sliderOf('Haiku'), { target: { value: '10' } })
    expect(sliderOf('Haiku').value).toBe('10')

    rerender(view('KEY_TWO'))
    await screen.findByText('Budget $20')
    expect(sliderOf('Haiku').value).toBe('0')
    // A fresh plan is back to its default: rows switched on, no amounts held.
    expect(sliderOf('Haiku').disabled).toBe(false)
  })
})
