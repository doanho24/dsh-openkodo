# OpenKodo plugin details

Connects **OpenKodo** models to DeepSeek Harness (DSH), shows quota inside the conversation, and manages several accounts.

> This is an **unofficial third-party plugin**. It is not affiliated with OpenKodo.

## What it does

- **Model access**: registers the `dsh-openkodo` route (display name **DSH OpenKodo**). The catalog merges two sources: the authenticated `GET /v1/models` (which models your plan actually includes) and the public `GET /api/public/models` (prices, vendor, capabilities, release date).
- **Protocol choice**: models whose public catalog capabilities include `responses` use OpenAI Responses by default, models whose vendor is Anthropic use Anthropic Messages, and everything else uses OpenAI Chat Completions. If a Responses request is refused before any output (404/405/501, or 400/422 naming an unsupported field or parameter), the plugin retries once on Chat Completions and remembers that model. Override it per model through the `modelProtocols` configuration field.
- **Quota insight**: a usage pill in the conversation composer, a sidebar quota card, a request-estimate badge in the model picker, and an opt-in sidebar console (Overview / Accounts / Models / Appearance / Advanced / About). The collapsed sidebar icon draws one quota bar under the brand mark; its length follows whichever of the 5-hour and 7-day windows allows less, drawn in the danger tone when a window refuses requests.
- **Per-request credits**: reads the upstream `X-OpenKodo-Credits-Used-Micros` / `X-OpenKodo-Credits-Remaining-Micros` (response headers on non-streaming responses, HTTP trailers on streams), shows what the last request cost in the composer pill popover, the sidebar quota card and the console Overview, and updates the shared-pool balance from that value between quota reads. Trailers are captured through undici's request API because the WHATWG fetch does not expose trailers; setting `requestCredits` to `false` turns this off.
- **Multiple accounts**: up to 20 accounts, with keys kept by the host credential service and optional failover to a backup account before any output. The last account switch is shown in the composer pill, the console Overview, the Accounts tab and the sidebar quota card.
- **Accessibility and consistency**: hit targets are at least 24px, inputs and segmented controls follow the host metrics, and the quota-failure copy in the sidebar card and the Overview is localized.

## Getting started

1. Install and enable the plugin (DSH `0.2.1-rc.5` or newer). It normally takes effect immediately (a first install activates through hot reload); restart the client or `dsh web` if the OpenKodo entry does not appear in settings or in the sidebar, and after upgrading from an older version.
2. Open **Settings → OpenKodo → Overview**. On first run, while nothing is configured, the Accounts card expands automatically; click **Add account** and enter a name and an OpenKodo API key (it must start with `ok_live_`). Pick the plan tier (Go / Pro / Max); it only backs the on-screen estimates. For an account that has no key yet the action is **Configure key** (an account that already has one shows **Replace key**).
3. *(Optional)* Turn on **Sidebar entry** in Overview to add the OpenKodo console to the DSH sidebar. While it is off, no sidebar row is registered.
4. Pick a model under **DSH OpenKodo** in any conversation's model picker.

Only the parameters on the Advanced tab wait for Save; every other switch, account and model change applies immediately.

## What the quota numbers mean

Every figure comes from the read-only `GET /api/plugin/usage` endpoint; amounts are shown in US dollars (the gateway reports micro-USD).

| Window | Meaning | How it resets |
| --- | --- | --- |
| **5 hours** | Rolling 5-hour spend window, shown as `$used / $limit` plus a percentage | Capacity is released as the oldest spend reaches 5 hours; no reset countdown is shown while nothing has been spent |
| **7 days** | Rolling 7-day spend window, shown as `$used / $limit` plus a percentage | Released as the oldest spend reaches 7 days; no countdown while nothing has been spent |
| **Monthly** | The shared credit pool of the current billing period, shown as `$used / $limit` like the other windows, with the remaining amount on its own line | Resets as a whole at the end of the period; a wallet-only account without a plan grant shows "No monthly pool" (its balance is still shown on its own line) instead of 0% |
| **Per-model 5-hour requests** | A rolling 5-hour request guardrail for some models, shown as `used / limit` | Ages out with the 5-hour window, oldest request first |

**Remaining-request estimate**: "about X requests left" is the remaining credits of the tightest window divided by the estimated cost of one request, labelled with the limiting window (5 hours / 7 days / Monthly / requests). The composer's remaining-request figure always uses the **Coding** profile's token shape and the public catalog tariff; switching the workload profile or previewing another plan on the Models tab only changes the "Estimated full-capacity requests" preview there:

- Chat: `800` input + `4,000` cached input + `350` output
- Coding: `1,000` input + `44,000` cached input + `450` output
- Long-context agent: `2,000` input + `120,000` cached input + `900` output

The badge in the model picker is the **pool multiplier**: what one standard request (`100K` input with a 90% cache hit plus `500` output) costs against the monthly pool, where `1.00×` is the baseline. The ratio does not depend on the tier; the absolute request count lives on the console Models tab. Prices come from the public catalog: for DeepSeek models the off-peak rate is the standard one; inside peak hours (Monday–Friday `01:00–04:00` and `06:00–10:00` UTC, excluding weekends and Chinese public holidays) the peak factor applies and the badge turns to its warning tone, with both multipliers in the tooltip. The Models tab shows the peak chip, the peak rates and the schedule. An unexpired `free_until` is treated as a free model; a discount (`discount_percent` / `list_*`) shows its chip and struck-through list price. Prompts above a published threshold use the high-rate tier.

**Per-request credits**: besides the periodic quota reads, the plugin reads the upstream `X-OpenKodo-Credits-Used-Micros` and `X-OpenKodo-Credits-Remaining-Micros` — response headers on non-streaming responses, HTTP trailers on streams — shows what the last request cost in the composer pill popover, the sidebar quota card and the console Overview, and updates the shared-pool balance from that value between quota reads. Trailers are captured through undici's request API because the WHATWG fetch does not expose trailers; setting the configuration field `requestCredits` (default `true`) to `false` turns this off, and every request then goes through the standard fetch transport.

Estimates are for planning only: the real cost depends on each turn's context length and cache-hit rate. The plugin never reads usage more often than the gateway allows (at most once per 10 seconds per account). A failed read is explained in the UI with a next step — no usable key for the account (with an **Add API key** action), 401/403 (the key is invalid or was revoked: check it in the OpenKodo console, then replace it), 402 (credits are exhausted: wait for the next period, top up or switch account) or 429 (the 5-hour or concurrency limit was reached: wait for capacity to free up or switch account) — and a retryable failure keeps the last successful data.

## Multiple accounts and failover

- Account order is priority; the first account is the default for new sessions, and switching from the pill affects the current session only.
- With **Automatic fallback** on, a quota, credential or rate-limit failure **before any output has been emitted** makes the plugin try the next usable account in order. A quota or credential reason promotes the serving account to the session's main account; a transient rate limit only borrows a backup without reordering.
- A rejected key is cooled down: 5 minutes for credential or quota reasons, and the upstream `Retry-After` (clamped to 1–300 seconds) for rate limits.
- The last account switch is shown in the composer pill, the console Overview, the Accounts tab and the sidebar quota card.
- "Model not in plan" (403 `model_not_in_plan`) is a model-scoped error: it triggers neither failover nor a cooldown.

## Coexistence with other plugins

Installed alongside `dsh-opencode-go`, neither plugin overrides the other: each registers its own settings section, sidebar row, composer usage pill and sidebar quota card, and their order is fixed rather than decided by load order. The model-picker label slot has a single occupant — one plugin renders its own label, while the other plugin's badge still appears through the host model catalog's `badge` field, without that plugin's own tooltip. To vacate the slot, turn off "Show request estimates in model picker" on the Appearance tab.

## Known limitations

- Unofficial plugin; neither OpenKodo nor DSH provides support for it.
- The usage endpoint is read-only: the plugin never changes subscriptions, keys or billing.
- API keys are stored only through the host credential service and are never written to the settings document, logs or diagnostics; when a key is added or replaced it crosses the local browser→Host RPC once and goes straight to the credential service, and the UI never echoes it after saving; `ok_live_` keys can be revoked in the OpenKodo console.
- Missing statistics fail instead of showing zero, and all estimates are approximations.
- Requires DSH `0.2.1-rc.5` or newer; host seats such as the settings navigation icon exist only on DSH 0.2.2+, and older hosts use the plugin's own icon.

Project home: https://github.com/miluli-web/dsh-openkodo
