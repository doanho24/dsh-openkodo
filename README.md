# dsh-openkodo

**OpenKodo model access, quota insight and multi-account management** for [DeepSeek Harness (DSH)](https://github.com/deepseek-ai/deepseek-harness): it connects OpenKodo models to DSH, shows the quota windows inside the conversation, and manages several accounts with failover before output.

[简体中文](README.zh.md) · [Features](#features) · [Quick start](#quick-start) · [Sidebar console](#sidebar-console) · [Quota insight](#quota-insight) · [Multiple accounts and failover](#multiple-accounts-and-failover) · [Coexistence with other plugins](#coexistence-with-other-plugins) · [Settings reference](#settings-reference) · [FAQ](#faq) · [Compatibility](#compatibility) · [Development and verification](#development-and-verification) · [License](#license)

> **Fork notice**: this repository is a fork of [`dsh-opencode-go`](https://github.com/Duskriver/dsh-opencode-go), reworked for OpenKodo and developed independently from it. It is **not** the upstream project: changes, fixes and issues made here belong to this fork, and the original authors (Duskriver and the upstream `dsh-opencode-go` contributors) are credited for the work this project started from. The upstream project keeps its own OpenCode Go support; this fork implements OpenKodo only.
>
> **Unofficial third-party plugin**: this project is not affiliated with OpenKodo or DeepSeek, and neither provides support for it.
>
> **Lineage**: the fork's adapter, settings UI and `src/conversion.ts` were originally derived from DeepSeek Harness (MIT, © DeepSeek) through `dsh-opencode-go` 0.5.4 (MIT, © Duskriver). The copyright notices are retained in [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Current version `0.8.3`; requires DSH `0.3.0-rc.4` or newer (Cordis `~4.2.1`).

![OpenKodo console overview with the three quota windows, service state and model summary](docs/assets/screenshots/01-console-overview.png)

## Features

- **One OpenKodo route**: registers `dsh-openkodo` (display name **DSH OpenKodo**) only while the plugin is enabled and at least one account has a usable credential. Disabling it withdraws the route immediately; a stream that already started is allowed to finish.
- **Two-source model catalog**: the authenticated `GET /v1/models` decides which models your plan includes, while the public `GET /api/public/models` supplies prices, vendor, capabilities and release dates. Both are cached with ETag revalidation.
- **Per-model protocol**: models whose public catalog capabilities include `responses` use OpenAI Responses by default, models whose vendor is Anthropic use Anthropic Messages, and everything else uses OpenAI Chat Completions. If a Responses request is refused before any output (404/405/501, or 400/422 naming an unsupported field or parameter), the plugin retries once on Chat Completions and remembers that model. Override it per model through the `modelProtocols` configuration field.
- **Quota insight**: rolling 5-hour, 7-day and monthly credit windows plus a per-model 5-hour request guardrail, shown in the composer usage pill, the sidebar quota card and the model picker's request-estimate badge. The collapsed sidebar icon draws one quota bar under the brand mark; its length follows whichever of the 5-hour and 7-day windows allows less, drawn in the danger tone when a window refuses requests.
- **Per-request credits**: reads the upstream `X-OpenKodo-Credits-Used-Micros` / `X-OpenKodo-Credits-Remaining-Micros` (response headers on non-streaming responses, HTTP trailers on streams), shows what the last request cost in the composer pill popover, the sidebar quota card and the console Overview, and updates the shared-pool balance from that value between quota reads. Trailers are captured through undici's request API because the WHATWG fetch does not expose trailers; setting the configuration field `requestCredits` to `false` turns this off and sends every request through the standard fetch transport.
- **Price states per model**: the model list and the price details show each model's multiplier, its peak rate beside the off-peak one, a limited-time free window (`free_until`) and a promotional discount (`discount_percent` / list rates).
- **Remaining-request estimates**: "about X requests left" for three workload profiles (chat / coding / long-context agent), labelled with the limiting window.
- **Multiple accounts with failover before output**: up to 20 accounts, keys kept by the host credential service, and a backup account tried when a request fails for quota, credential or rate-limit reasons before anything was emitted. The last account switch is shown in the composer pill, the console Overview, the Accounts tab and the sidebar quota card.
- **Sidebar console (opt-in)**: six tabs — Overview / Accounts / Models / Appearance / Advanced / About — sharing one state with the settings section.
- **Accessibility and consistency**: hit targets are at least 24px, inputs and segmented controls follow the host metrics, and the quota-failure copy in the sidebar card and the Overview is localized.
- **Security boundaries**: keys are never written to the settings document, logs or diagnostics; when a key is added or replaced it crosses the local browser→Host RPC once and goes straight to the host credential service, and the UI never echoes it after saving; the usage endpoint is read-only; the plugin contains no telemetry.

## Quick start

### 1. Install the plugin

Pick one of the three ways:

**Option A: install the GitHub Release tarball**

1. Download `dsh-openkodo-0.8.3.tgz` from the Releases page (the same file is committed at the repository root).
2. Install it from the command line (replace the path with your local one):
   ```sh
   # Web profile
   dsh plugin --profile web add ./dsh-openkodo-0.8.3.tgz

   # Headless profile
   dsh plugin --profile headless add ./dsh-openkodo-0.8.3.tgz
   ```

**Option B: install from a local clone**

1. Clone the repository; `lib/` is committed, so no build is needed first.
2. In DSH open **Plugins → Add plugin**, choose that local directory, install it and enable it.

**Option C: install straight from GitHub**

```sh
dsh plugin --profile web add github:doanho24/dsh-openkodo
```

The package ships its built `lib/`, so no install script has to run. If pnpm still asks for an `allowBuilds` entry, add the package name to the profile's `pnpm-workspace.yaml` as it suggests.

The plugin normally takes effect immediately (a first install activates through hot reload). Restart the client or `dsh web` if the OpenKodo entry does not appear in settings or in the sidebar, and after upgrading from an older version.

### 2. Add an API key

1. Open **Settings → OpenKodo**. On first run, while nothing is configured, the Accounts card on the **Overview** tab expands automatically.
2. Click **Add account**, then enter a name and an OpenKodo API key, and pick the plan tier. The choices follow the gateway's live public plan catalog (`GET /api/public/plans`), falling back to Lite / Go / Pro when it cannot be read.
   - The key must start with `ok_live_`; for an account that has no key yet the action is **Configure key** (an account that already has one shows **Replace key**).
   - The key crosses the local browser→Host RPC once and goes straight into the host credential service; the UI never echoes it after saving. The plan tier backs the on-screen estimates and plan-mode model list; it changes neither the requests nor upstream billing.
3. *(Optional)* Turn on **Sidebar entry** in Overview to add the OpenKodo console to the DSH sidebar (off by default).

### 3. Pick a model

Choose a model under **DSH OpenKodo** in any conversation's model picker. An account with a positive wallet balance sees every enabled model, including wallet-only ones, even while a plan is active. With a zero or unknown balance the list follows the plan. Prices, capabilities and context windows come from the public catalog.

### Upgrading and uninstalling

```sh
# Upgrade: remove the old version, then install the new .tgz (saved keys and settings are kept)
dsh plugin --profile web remove dsh-openkodo
dsh plugin --profile web add ./dsh-openkodo-<version>.tgz

# Uninstall
dsh plugin --profile web remove dsh-openkodo
```

Restart the client or `dsh web` after upgrading from an older version. Removing the plugin does not revoke a key; revoke the `ok_live_` key in the OpenKodo console if it should stop working.

## Sidebar console

After **Sidebar entry** (`sidebarEntry`) is turned on in **Settings → OpenKodo → Overview**, DSH registers an OpenKodo row in the sidebar that opens the console in the main content area. While the switch is off, no sidebar row is registered and the settings section keeps every capability.

| Tab | Contents |
| --- | --- |
| **Overview** | The current account's three quota windows, what the last request cost, inline account switching, the "Automatic fallback" switch, a summary of the account fallback chain, the last account switch, the plugin enable switch and shortcuts |
| **Accounts** | Add, edit and remove accounts, reorder them (order is priority), choose a plan tier per account, read each account's quota and see the last account switch |
| **Models** | Catalog refresh and source status, search plus filters and sorting, visibility switches, bulk enable/disable with undo, price details (multiplier, peak/off-peak rates, discounts, free windows), context window / max output / thinking budget overrides and default reasoning effort, the per-model 5-hour request guardrail and the estimated full-capacity request count |
| **Appearance** | Usage display mode, composer pill style and border switch, sidebar quota switch, model-picker multiplier switch |
| **Advanced** | Gateway address, HTTP(S)/SOCKS5 proxy, catalog refresh and the three timeouts, request retry policy, image budgets |
| **About** | Version, package name, minimum host version, sidebar slot status, diagnostics and documentation links |

**Single save gesture**: only **Advanced** waits for the Save button at the bottom; every other switch, appearance, account and model change applies immediately.

### Accounts

Order is priority: add, edit, remove and drag accounts, pick a plan tier per account, and read each account's quota.

![Console account management with the account list, priority order and per-account quota](docs/assets/screenshots/02-console-accounts.png)

### Models and capacities

Catalog refresh and source status, search, filters and sorting, bulk enable/disable, price details, context window / max output / thinking budget overrides and default reasoning effort, the per-model 5-hour request guardrail and the estimated full-capacity request count.

Select a model under **Models** and choose a **Default reasoning effort**. Options reflect the selected protocol and model. On models with numeric budgets, add a preset under **Thinking budgets** first. Changes save immediately.

A session selection, including Off, takes priority. Choose Default in the session to follow the model setting again. Choose Unspecified in the model settings to use the gateway default. If a protocol or output limit change makes a saved choice unavailable, the plugin warns you, keeps the setting and uses the gateway default for that request.

For example, set `modelLimits.<model ID>.defaultReasoningEffort` to `high`. A custom value such as `budget:4096` requires `4096` in the same model's `thinkingBudgets`. Omit the field to inherit a profile setting or use `null` to clear it.

![Console model management and capacity overrides](docs/assets/screenshots/03-console-models.png)

### Appearance

Usage display mode, composer pill style and border, the sidebar quota switch and the model-picker request estimate switch all apply immediately.

![Console appearance settings with the pill style preview and switches](docs/assets/screenshots/04-console-appearance.png)

## Quota insight

Every figure comes from the read-only `GET /api/plugin/usage` endpoint (the gateway reports micro-USD; the UI shows US dollars).

| Window | Shown as | How it resets |
| --- | --- | --- |
| **5 hours** | `$used / $limit` plus a percentage | Rolling window: capacity is released as the oldest spend reaches 5 hours; no reset countdown is shown while nothing has been spent |
| **7 days** | `$used / $limit` plus a percentage | Rolling window: released as the oldest spend reaches 7 days; no countdown while nothing has been spent |
| **Monthly** | `$used / $limit`, like the other windows, with the remaining amount on its own line | Resets as a whole at the end of the billing period; a wallet-only account without a plan grant shows "No monthly pool" (its balance is still shown on its own line) instead of 0% |
| **Per-model 5-hour requests** | `used / limit` requests | Ages out with the 5-hour window, oldest request first |

**Remaining-request estimate**: "about X requests left" is the remaining credits of the tightest window divided by the estimated cost of one request, labelled with the limiting window (5 hours / 7 days / Monthly / requests). The composer's remaining-request figure always uses the **Coding** profile's token shape and the public catalog tariff; switching the workload profile or previewing another plan on the **Models** tab only changes the "Estimated full-capacity requests" preview there:

| Profile | Input | Cached input | Output |
| --- | --- | --- | --- |
| Chat | 800 | 4,000 | 350 |
| Coding | 1,000 | 44,000 | 450 |
| Long-context agent | 2,000 | 120,000 | 900 |

The badge in the model picker is the **pool multiplier**: what one standard request (`100K` input with a 90% cache hit plus `500` output) costs against the monthly pool, where `1.00×` is the baseline, `0.83×` is cheaper and `34×` far dearer; `10×` and above switches to the warning tone. A model with peak pricing costs more inside the peak window, shows in the warning tone then, and its tooltip lists both the off-peak and peak multipliers. The ratio does not depend on the tier (a tier only changes the pool), so the absolute request count lives on the console Models tab. It is no longer published once "Show request estimates in model picker" is turned off.

**Per-request credits**: besides the periodic quota reads, the plugin reads the upstream `X-OpenKodo-Credits-Used-Micros` and `X-OpenKodo-Credits-Remaining-Micros` — response headers on non-streaming responses, HTTP trailers on streams — shows what the last request cost in the composer pill popover, the sidebar quota card and the console Overview, and updates the shared-pool balance from that value between quota reads. Trailers are captured through undici's request API because the WHATWG fetch does not expose trailers; setting the configuration field `requestCredits` to `false` turns this off, and every request then goes through the standard fetch transport.

Prices come from the public catalog: for DeepSeek models the off-peak rate is the standard one, and the model list and price details show both the peak multiplier and the peak rates (peak hours are Monday–Friday `01:00–04:00` and `06:00–10:00` UTC; all other times, weekends and Chinese public holidays are off-peak). When the catalog publishes a promotion (`discount_percent` / `list_*`), the UI shows a discount chip, the discounted rates and the struck-through list price; an unexpired `free_until` marks the model free and prices it as free until the cutoff. Prompts above a published threshold use the high-rate tier; models without a published price show no estimate.

Estimates are for planning only, because the real cost depends on each turn's context length and cache-hit rate. Missing statistics fail instead of showing zero, and a failed read is explained in the UI with a next step — no usable key for the account (with an **Add API key** action), 401/403 (the key is invalid or was revoked: check it in the OpenKodo console, then replace it), 402 (credits are exhausted: wait for the next period, top up or switch account) or 429 (the 5-hour or concurrency limit was reached: wait for capacity to free up or switch account) — while a retryable failure keeps the last successful data.

Quota stays in view in three places: the quota panel at the foot of the sidebar, the pill at the right of the composer, and the pill's popover.

The composer popover also includes a **This session** block: requests completed by this plugin in the open conversation, input/output tokens, cache hit rate and estimated cost. It is computed from local session token counts at the published rates (per request, so context tiers apply correctly) and refreshes every 4 seconds while the popover is open.

![Sidebar quota panel with the three windows, the request guardrail and the last request cost](docs/assets/screenshots/06-sidebar-quota.png)

![Composer quota popover with the three window percentages, their reset times and the last request cost](docs/assets/screenshots/07-composer-quota.png)

## Multiple accounts and failover

- **Order is priority**: up to 20 accounts, the first one is the default for new sessions, and switching from the composer pill affects the current session only.
- **Key isolation**: account metadata lives in the settings document, while keys live only in the host credential service (references look like `DSH_OPENKODO_ACCOUNT_<32 hex digits>`; the default account uses `OPENKODO_API_KEY`).
- **Failover before output**: with **Automatic fallback** (`autoSwitch`) on, a quota, credential or rate-limit failure that happens before any content was emitted makes the plugin try the next usable account in order.
  - Quota or credential reason: the serving account becomes the session's main account and the rejected key cools down for 5 minutes.
  - Transient rate limit: a backup account is only borrowed, the order is unchanged, and the cooldown follows the upstream `Retry-After` (clamped to 1–300 seconds).
  - A request that already emitted output or incurred usage is never resent.
- **Switch notice**: the last account switch is shown in the composer pill, the console Overview, the Accounts tab and the sidebar quota card.
- **Model-scoped errors never switch accounts**: `403 model_not_in_plan` triggers neither failover nor a cooldown.

## Coexistence with other plugins

With this fork and the upstream `dsh-opencode-go` plugin installed at the same time, neither overrides the other:

- Each registers its own settings section, sidebar row, composer usage pill and sidebar quota card; their order is fixed and does not depend on which plugin loaded first.
- The model-picker label slot has a single occupant: one plugin renders its own label, while the other plugin's badge still appears through the host model catalog's `badge` field, without that plugin's own tooltip.
- To vacate the label slot, turn off "Show request estimates in model picker" on the **Appearance** tab.

## Settings reference

The fields below are the plugin's configuration (the `config` of a profile patch, or the settings section). Amounts are in US dollars unless stated otherwise. Only the fields on the **Advanced** tab wait for Save.

| Field | Default | Meaning |
| --- | --- | --- |
| `enabled` | `true` | Master switch; off withdraws the route and its models while the settings section stays usable |
| `sidebarEntry` | `false` | Whether the sidebar console entry is registered |
| `usageDisplay` | `auto` | Composer pill visibility: `auto` (only while an OpenKodo model is selected) / `always` / `off` |
| `showSidebarQuota` | `false` | Whether the sidebar quota card is shown |
| `showModelBadge` | `true` | Whether the model picker publishes the request-estimate badge |
| `usagePillStyle` | `badge` | Pill style: `badge` / `concentric` / `fill` / `bars` / `rings` |
| `usagePillBorder` | `true` | Whether the pill draws an outer border and background |
| `kodoPlan` | `go` | Default plan tier used for estimates and plan-mode filtering. Accepts the gateway's live plan codes (built-in fallback: `lite` / `go` / `pro`; legacy `max` stays readable) |
| `apiKeyEnv` | `OPENKODO_API_KEY` | Credential reference of the current account (an environment variable name) |
| `accounts` | `null` | Account list: `id` / `name` / `apiKeyEnv` / `plan`, at most 20 entries |
| `autoSwitch` | `false` | Try backup accounts before output |
| `baseURL` | `https://api.openkodo.ai/v1` | OpenAI-compatible gateway base; usage and the public catalog live on the same origin |
| `proxyURL` | `''` | HTTP / HTTPS / SOCKS5 proxy address |
| `refreshMinutes` | `60` | Model catalog lifetime in minutes |
| `streamIdleTimeoutMs` | `300000` | Largest idle gap allowed between stream events |
| `requestPreparationTimeoutMs` | `60000` | Bound on discovery and on each attempt's credential/image preparation |
| `requestTimeoutMs` | `1800000` | Whole dispatch deadline, including discovery and account fallback |
| `retryPolicy` | `normal`, at most 5 retries, 500 ms initial delay, 300000 ms cap, 0.1 jitter | Host retry policy; retryable codes `EMPTY_RESPONSE` / `RATE_LIMIT` / `SERVER` / `TIMEOUT` / `TRANSPORT` |
| `maxImages` | unlimited | Cap on retained image occurrences per request |
| `maxRequestImageBytes` | `20971520` | Base64 image payload cap per request, in bytes |
| `requestImagePixelBudget` | `4194304` | Total-pixel budget for one request image (2048 × 2048) |
| `requestImageMaxBytes` | `1048576` | Encoded-byte target for one request image |
| `modelVisibility` | `{}` | Per-model visibility switches |
| `modelLimits` | `{}` | Per-model context window / max output / thinking budget overrides and default reasoning effort |
| `modelProtocols` | `{}` | Per-model protocol overrides: `openai-completions` / `openai-responses` / `anthropic-messages` (a configuration field; the settings section has no editor for it — without an override the protocol follows the public catalog capabilities and vendor) |
| `requestCredits` | `true` | Whether the `X-OpenKodo-Credits-*` response headers and HTTP trailers are read to show what the last request cost; `false` sends every request through the standard fetch transport |

A headless profile patch example is in [examples/headless.patch.yml](examples/headless.patch.yml).

## FAQ

**Q: DSH OpenKodo does not appear in the model picker.**
The route is registered only while the plugin is enabled and at least one account has a usable credential. Check the account status in **Settings → OpenKodo → Overview** and make sure the plugin is enabled; if the entry never appears, restart the client or `dsh web`.

**Q: Why are some models missing from the list?**
The catalog comes from the authenticated `/v1/models`, which lists only the models your plan includes. Any positive wallet balance unlocks the full list, including wallet-only models, regardless of the active plan; a zero balance stays plan-filtered. Models you disabled in settings, and public catalog entries marked as coming soon, non-chat or inactive, are never served. Requesting a model outside your plan returns `403 model_not_in_plan`.

**Q: Why is no request estimate shown?**
An estimate needs a price published in the public catalog; models without one show nothing. The composer's remaining-request figure additionally requires a successful usage read; when a read fails, the UI states the reason (no key configured, an invalid or revoked key, credits exhausted, or the 5-hour / concurrency limit) and the next step.

**Q: Why do the 5-hour and 7-day windows sometimes show no reset countdown?**
Both windows are rolling: a reset time exists only while something has been spent in the window, and it is when the oldest spend ages out.

**Q: Why does Monthly say "No monthly pool"?**
A wallet-only account without a plan grant has no monthly pool; the plugin says so explicitly (its balance is still shown on its own line) instead of showing 0%.

**Q: What should I do about 429 rate limits?**
The plugin honours the upstream `Retry-After` (clamped to 1–300 seconds), and the host retry policy allows the full range by default. If limits still trigger often, lower the number of concurrent subagents or configure several accounts and turn on **Automatic fallback**.

**Q: One model keeps failing with `503 provider_not_configured`.**
The gateway lists a model before the upstream provider behind it is wired up (Anthropic models, for instance, while that provider is not enabled on the OpenKodo side). It is neither your key nor your quota: switching accounts or waiting will not change it. The plugin records that refusal per model — the Models tab marks the row **Not serving**, shows the status and upstream reason in the detail pane, and locks its switch — and classifies the response as `MODEL_UNSUPPORTED` so it never enters the retry queue. Pick another model until the provider is enabled.

**Q: A request failed with `502` and a Cloudflare `origin_bad_gateway` message.**
That is an outage on OpenKodo's side: Cloudflare reached the gateway but its origin answered with an error. The plugin treats every 5xx as a retryable `SERVER` failure and summarises the gateway's own report (the zone, the `retry after` seconds and the ray id). Retry after the stated delay; if it persists, quote the ray id to OpenKodo support. It is not caused by your key, your account or this plugin.

**Q: A long conversation occasionally fails with 400.**
Usually the context plus the output budget exceeds the model's context window. Run `/compact` in the conversation, or lower that model's Max output on the **Models** tab.

**Q: Does the plugin upload my keys or conversations anywhere?**
No. Requests go only to the `baseURL` you configured (models, public catalog, usage and inference) and to the proxy you configured. Keys live only in the host credential service: adding or replacing a key sends it over the local browser→Host RPC once, the UI never echoes it after saving, and it is never written to the settings document, logs or diagnostics.

**Q: Which protocols are supported?**
Each model uses exactly one protocol, chosen from the public catalog: models whose capabilities include `responses` use OpenAI Responses, models whose vendor is Anthropic use Anthropic Messages, and everything else uses OpenAI Chat Completions. If a Responses request is refused before any output (404/405/501, or 400/422 naming an unsupported field or parameter), the plugin retries once on Chat Completions and remembers that model. A per-model override is still available through the `modelProtocols` configuration field. This plugin has no Google protocol.

**Q: What did the last request cost?**
The plugin reads the upstream `X-OpenKodo-Credits-Used-Micros` / `X-OpenKodo-Credits-Remaining-Micros` (response headers on non-streaming responses, HTTP trailers on streams) and shows what the last request cost in the composer pill popover, the sidebar quota card and the console Overview. Trailers are captured through undici's request API because the WHATWG fetch does not expose trailers; setting `requestCredits` to `false` turns this off.

**Q: Can the usage endpoint change my subscription or billing?**
No. `GET /api/plugin/usage` is read-only, and the plugin never creates, modifies or revokes keys.

## Compatibility

This fork targets the DSH 0.3 line and the pi-ai 1.9+ provider contract:

| Component | Version |
| --- | --- |
| `engines.dsh` | `>=0.3.0-rc.4` |
| Cordis (peer) | `~4.2.1` |
| pi-ai (through the `openkodo-pi-ai` alias) | `1.10.0` |

The development dependencies are pinned to DSH `0.3.0-rc.4` and Cordis `4.2.1`, matching what the desktop runtime ships. Host-internal differences this package knows about are recorded in `tests/compat.spec.ts`; `scripts/retarget.mjs` can point a checkout at another published line without committing that change.

## Development and verification

Node.js `^22.19.0 || >=24.0.0` is required; development dependencies are pinned to DSH `0.3.0-rc.4` and Cordis `4.2.1`.

```sh
npm ci
npm run typecheck      # host and browser TypeScript projects
npm test               # Vitest
npm run compile        # rebuild lib/ (must be committed)
npm run check:dist     # compare the committed lib/ with a fresh rebuild
npm run pack:release   # pack and verify the root dsh-openkodo-<version>.tgz
npm run check:pack
npm run verify         # typecheck + check:hygiene + test:ci + verify:installed + check:index
```

Release flow: change the sources → `npm run compile` → commit `lib/` → `npm run pack:release` → commit the tarball → tag `vX.Y.Z` → publish the GitHub Release (`release.yml` re-verifies and uploads the tarball to that release). The repository layout, test strategy and further notes are in [docs/development.md](docs/development.md).

## License

[MIT](LICENSE). Third-party notices are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), the security policy in [SECURITY.md](SECURITY.md) and the change log in [CHANGELOG.md](CHANGELOG.md).

[![](https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)
