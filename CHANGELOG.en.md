# Changelog

Notable changes to dsh-openkodo. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and versions follow [Semantic Versioning](https://semver.org/).

The Chinese original lives in [CHANGELOG.md](CHANGELOG.md); both files describe
the same releases and are kept in step.

## [Unreleased]

### Added

- **Plan-aware model list**: the model picker now lists only models included in the active OpenKodo plan, read from the public `model_allowances` tiers. Models absent from every tier (free or promo) stay listed, wallet-only models are hidden, and an unavailable plan document leaves the list unchanged.
- **Per-model peak, limited-time free and discount pricing**: when the catalog publishes a peak factor (DeepSeek V4.1 Flash: off-peak `$0.15/$0.60`, 2× peak `$0.30/$1.20`), the model list shows a "Peak 2×" chip and the badge tooltip lists both multipliers; the price block shows off-peak and peak rates side by side. Peak hours are Monday–Friday `01:00–04:00` and `06:00–10:00` UTC, and multipliers and estimated requests switch to peak rates during them; weekends and Chinese public holidays (official 2026–2027 calendar) are off-peak all day. `discount_percent` / `list_*` show a discount chip, the discounted rates and the struck-through list price; an unexpired `free_until` shows "Free until {date}" and is treated as a free model until it elapses.
- **Session usage block**: the composer quota popover now shows a "This session" block with the number of requests this plugin has completed in the open conversation, input/output tokens, cache hit rate and estimated cost. Cost is priced per request from local token counts at published rates, including peak multipliers, long-context tiers, cache writes and free models. The block reads the host's session events, refreshes every 4 seconds while the popover is open and stays hidden until the first metered reply.

### Changed

- Adapted to DSH 0.3 and pi-ai 1.10.0: the plugin now requires DSH `>=0.3.0-rc.4` and Cordis `~4.2.1`, uses the `TranscriptContext` streaming contract, migrates its tests to the 0.3 session-construction API, and updates the build and licenses for pi-ai 1.10.0.
- `README.md` is now the English entry point, the Chinese README moved to `README.zh.md`, and the old `README.en.md` was removed. The Chinese README now states the correct minimum DSH version, `0.3.0-rc.4`.

### Fixed

- An OpenKodo in-stream `model_error` ("The model could not complete this request. Please retry.") is now classified as a retryable server failure instead of a permanent `PI_AI_ERROR`.
- The default retry wait ceiling is now 300 seconds instead of 30, so upstream `Retry-After` values in the accepted 1–300 second range are honored.
- The default gateway is now the canonical `https://api.openkodo.ai/v1`, avoiding connection resets and timeouts seen on the older `api.openkodo.dev` domain; the old domain is still accepted for manual model discovery.

## [0.8.3] - 2026-12-12

### Added

- **Per-model default reasoning effort** ([#3](https://github.com/miluli-web/dsh-openkodo/issues/3)). Choose a model under **Models** and set **Default reasoning effort**. Changes save immediately. Choices reflect the model and protocol, including saved thinking budgets where supported.
- Explicit session selections take priority, including Off. Select Default in the session to follow the model setting again. Choose Unspecified in the model settings to use the gateway default.

### Fixed

- When falling back from OpenAI Responses to Chat Completions, the plugin checks reasoning choices against the Chat protocol. If the saved default is unavailable, the plugin warns you, keeps the setting and uses the gateway default for that request.

## [0.8.2] - 2026-12-10

### Added

- **Free models**: a model the gateway prices at zero (currently `subq-savant-1.4`) is no longer read as "price unpublished". The model list, the picker and the parameter page say **Free** in the success colour, and the month planner lists the row on every tier the catalog grants it to — marked free, claiming no pool and carrying no slider.
- **Tier membership from the catalog**: the planner now reads the public catalog's `plan_codes` and uses it to decide whether a tier includes a model, falling back to the tier's published cap when the list is empty.

### Changed

- **Gateway 5xx backoff and reporting**: when the response carries no `Retry-After` header the client now honours the `retry_after` stated in the body (capped at one hour), instead of spending five attempts inside the first fifteen seconds of a longer outage. A Cloudflare error document is folded into one line that keeps the `ray_id`.

### Fixed

- **A zero list price was read as "no price"**: list rates now accept 0 while off-peak fields still require a positive value, so "no off-peak window" is never mistaken for "free".

## [0.8.1] - 2026-12-08

### Changed

- **The sidebar quota card is no longer clipped**: it sizes itself to the pane it opens in and splits its header into a wordmark row and an account row, so neither the title nor the account name collapses into an ellipsis.
- **Month plan interaction and loading**: every included row starts switched on, the list holds only the models the selected tier includes and re-filters as tiers change, and a pending usage read shows a loading state instead of a misleading .00.

### Fixed

- **A used model's slider can still add above its spend**: in the month plan, a model with usage was locked as a whole (switch and slider disabled), so nothing more could be allocated to it. The requirement is a floor, not a lock: the spent amount stays fixed and the remaining room up to the cap stays draggable (cap 100, spent 10, the other 90 adjustable). The slider's minimum is now the pinned spend and its value is spend plus top-up; the switch stays locked on, and the bar draws spent and chosen segments separately.
- **Kept allocations no longer overrun the new tier's caps**: a tier switch kept amounts by coverage only, without clamping them — $20 allocated to Haiku on Go still read $20 on a tier capping it at $5, with request figures at four times the published count. Kept amounts are now re-clamped in row order whenever the plan changes (tier switch, caps arriving, the period spending more); a stale allocation on a model the tier drops or the catalog retires no longer counts toward the totals, the bar, or the request figures, while its pinned spend still does. Switching accounts starts a fresh plan instead of inheriting the previous account's allocations and tier preview.
- **Plan edge cases no longer produce wrong figures**: a published zero cap now reads as "not included" instead of falling through to the whole-pool denominator; unusable usage figures (NaN) fall back to known values instead of stating NaN%; a duplicated catalog id is planned once; a zero tariff no longer divides into Infinity requests; and a topped-up row's spent and chosen bar segments no longer share a React key.
- **Compact counts no longer read 1000K**: 999,999 rounded to `1000K` at one decimal without promoting the unit; it reads `1M` now, and 999,999,999 reads `1B`.

## [0.8.0] - 2026-12-07

### Added

- **A "Month plan" tab**: divide one month's pool across models, with each slider showing the requests it buys. Models already used are checked and **pinned** to what they actually cost, so the sliders only divide what is left — the gateway's own planner can only be dragged from zero. Pinned amounts split the period's spend by each model's share of requests in the last 5 hours (OpenKodo reports per-model request counts for that window, not per-model spend for the period), and the tab says so. A tier switch previews what an upgrade would leave. Every model counts against its own cap and the bar draws one segment per model.

### Fixed

- **The Lite tier is new and the Max caps moved up**: `KODO_PLANS` gained `lite` ($4.99/mo, $40 pool, $10 per 5 hours, $20 per week), and Max's 5-hour cap went from $250 to $400 while its weekly cap went from $500 to $625, all read from the official `GET /api/public/plans`. The plugin did not know `lite` before, so a Lite account was rejected outright by `assertAccounts` and its multiplier was priced against the wrong $100 pool.
- **An unknown tier no longer makes the plugin reject accounts**: tier validation moved from "must be in the known list" to "must be a well-formed tier code". A plan the gateway adds later no longer takes the whole account list down; estimates fall back to the default tier instead. The cost is that a well-formed typo is accepted too — it only affects the pool an estimate uses, whereas rejecting a real new tier made every account unusable.
- **A model's budget is no longer the whole pool**: the planner used `plan.poolUsd` as every model's budget, so Haiku showed $100 on Go where OpenKodo caps it at $20. The caps now come from `model_allowances` in `GET /api/public/plans` (`openkodoUsage.readAllowances`, cached for 30 minutes) and follow the gateway's shared-pool rule: spending half of one model's cap halves what every other model may still spend. A model a tier does not list reads "Not included" and cannot be allocated to; when the caps cannot be read the planner falls back to "every model may draw on the whole pool" and says so.
- **Switching tiers no longer clears the plan**: an allocation now follows its model across a tier switch, clamped to the new cap, and a model the new tier does not cover loses its row and its allocation together — keeping it would claim pool that tier cannot spend.
- **A slider keeps its length**: each range is fixed to the model's own cap, so taking pool in one row no longer shortens another row's slider; a drag that would overrun the plan stops at what is left. The previous version narrowed `max`, so filling one model made the next slider visibly shorter.
- **The bar shows one segment per model**: segments follow the model list rather than the order they were dragged, alternate in tone, and pinned spend reads apart from chosen spend, so the bar says which models hold the plan instead of only how much of it is held.
- **Request figures are stated in whole hundreds**: the value is still computed exactly from the counts the gateway publishes for each cap, and only the display is rounded, matching the gateway planner's own reading (8,835 reads as 8,800).
- **The sidebar quota card's title was truncated**: its head holds the wordmark, the account badge and two buttons inside 216px, and at 15px those need about 197px in a 192px row, so the title read `OpenKo...`. The size is 13px now (about 188px). The ellipsis and the shrinkable width stay, so a narrower sidebar still yields the title rather than pushing a neighbour plugin out of the shared footer lane.
- **The Lite label carried no price**: every other plan label states one (`Go ($9.9)`, `Pro ($19.9)`, `Max ($99)`), and `Lite` shipped as a bare name. It reads `Lite ($4.99)` now, and an assertion requires a price on every plan label.
- **`CHANGELOG.en.md` did not ship with the package**: `package.json`'s `files[]` listed only `CHANGELOG.md`, so the English edition never reached the install package. It is listed now, and `scripts/check-pack.mjs` requires it.
- **The release-notes compare link no longer depends on git tags**: `scripts/release-notes.mjs` now derives the previous version from the `CHANGELOG.md` version headings, so the `Full Changelog` link renders in a shallow, tagless clone too; the repository falls back to `package.json`'s `repository.url` when no git remote answers. `tests/release-notes.spec.ts` asserts the compare link unconditionally again and pins the exact expected link for every version; compat runs no longer repeat the release-notes suite.

## [0.7.0] - 2026-12-06

### Added

- **A five-card usage summary at the top of the Overview tab**: plan used, credits left, requests, tokens and the plan itself. The tab used to open straight onto the account card, so answering "how much is left this month" meant scrolling to the quota windows and subtracting three figures by hand; it now reads at a glance.
  Every figure comes from `GET /api/plugin/usage` — the `usage` block and the credit fields. The plugin only converts what the gateway states in pieces: the plan percentage is recomputed from the two dollar amounts the card shows, so `$6.86 / $100.00` can never sit above a separately-rounded third number.
- **`KodoPeriodTotals`**: the contract gained this period's cumulative requests, input tokens and output tokens, read by `src/usage.ts` from `usage.requests` / `usage.input_tokens` / `usage.output_tokens`. A missing or malformed `usage` block drops only the totals, never the window reading — the windows are what the page's alarms depend on.
- **`src/client/usage-summary.ts`**: the card arithmetic as pure functions that need no rendering, plus `formatCompact` for `2.3K` / `812.8M` (exact below a thousand, one decimal from a thousand up, trailing `.0` dropped).

### Changed

- **A card with no data is omitted rather than shown as zero**: on a dashboard "genuinely zero" and "unknown" look identical. A wallet-only account has a balance but no plan pool, where `0%` would be a false statement; requests and tokens are absent the same way when the gateway sends no `usage` block.

### Verification

Rendered against a real gateway payload: `credits_included_micros: 100000000`, `credits_remaining_micros: 93446687`, `input_tokens: 811446030`, `output_tokens: 1317528`, `requests: 2250` produced `6.6%` / `$6.55 / $100.00` / `$93.45` / `2.3K` / `812.8M` / `811.4M in / 1.3M out`. `tests/overview-summary-live.client.spec.tsx` pins that payload as a regression case.

## [0.6.1] - 2026-12-06

### Changed

- **Release notes follow one fixed shape**: the release body is generated in the form the upstream `deepseek-ai/deepseek-harness` releases use — the `[中文](#cn-vX.Y.Z) | [English](#en-vX.Y.Z)` anchor links at the top, a Chinese section and an English section with their own entries, and a `Full Changelog` compare link at the end. `npm run release:notes <version>` renders the body from `CHANGELOG.md` / `CHANGELOG.en.md` instead of it being written by hand.
- **Fix a paragraph landing in the wrong place**: an indented continuation (a second paragraph of the same entry) was treated as its own paragraph and pushed *after* the compare link; it is now folded into the bullet above it. `tests/release-notes.spec.ts` pins a regression check that every version's body ends with the compare link or a bullet.
- **`npm run release:publish <version>`** does the publishing in one step: the body goes to a UTF-8 temp file and then to `gh`, because routing it through a shell redirect on Windows rewrites it as UTF-16 and the release page shows mojibake.
- **`CHANGELOG.en.md` added**: all twelve versions are translated, version for version. `tests/release-notes.spec.ts` pins the contract — both files list the same versions, use the same sections, carry both anchors, keep the two languages as separate prose, end with the right compare link, and render for every released version.
## [0.6.0] - 2026-12-06

### Removed

- **The usage-history feature is gone.** The History tab, the `usageHistory` / `usageHistoryDays` settings, the Appearance switch and retention field, the `openkodoHistory` remote namespace, the on-disk `${DSH_HOME}/storages/dsh-openkodo/usage-history.json`, and the CSV / JSON export were all removed.
  Why: the feature depended on the gateway reporting what each request cost, and it does not. A streamed answer declares `trailer` and never sends it — the raw TCP bytes end in an empty trailer block (`0\r\n\r\n`), and `undici`'s `trailers` is always `{}`. 0.5.2 filled the gap by pricing each request from its usage frame, but an estimate is not the gateway's accounting; better to withdraw the entry point than keep showing a "for reference only" figure.
  Afterwards the console's tabs are **Overview / Accounts / Models / Appearance / Advanced / About**, and the plugin writes no usage data to disk. Quota insight, the per-request cost (the non-streaming header path), the model catalog, multi-account management and failover are unaffected.

### Changed

- **The per-request cost still falls back to the usage frame**: when `creditObservingFetch` gets no trailer, the `priceOf` hook prices the request from the discovered catalog so the quota pill's balance keeps moving. The estimate marker stays on that path, but it no longer writes any history file.
- **`check:hygiene` tolerates a staged deletion**: `git ls-files` lists a path that has been `git add`ed for deletion but not yet committed, and the file is already gone; the checker now skips those entries instead of throwing `ENOENT`.

## [0.5.2] - 2026-12-05

### Fixed

- **The History tab was still empty (the real cause)**: the `readConfig` fix in 0.5.1 was a genuine defect but not what caused this symptom. The real problem is upstream — the gateway declares `trailer: X-Openkodo-Credits-Used-Micros, X-Openkodo-Credits-Remaining-Micros` on a streamed answer but **never sends it**: reading the raw TCP bytes, the chunked body ends with an empty block `0\r\n\r\n` and no trailer fields at all, while `undici`'s `res.trailers` is always `{}`. A non-streaming answer carries the credits as ordinary headers, so only the streamed path (the one actually in use) never received a report.
  A stream that finishes without a real report is now priced from the response's `usage` frame (`prompt_tokens` / `completion_tokens` / `cached_tokens`) times the published tariff. A real report always wins; the estimate fires only in its absence and is marked `estimated: true`.
- **An estimate no longer impersonates the gateway's accounting**: history entries and the `UsageHistory` summary both carry `estimated`, and the History tab states it ("N of these M requests were costed from token usage"), in all six languages.

### Added

- **A `priceOf` hook and `OpenKodoCatalog.current()`**: the request path reads a model's tariff synchronously from the snapshot already discovered, so looking up a price never triggers a catalog refresh.

### Verification

Measured against the real gateway: one streamed request reported a `usage` frame of `prompt_tokens: 32, completion_tokens: 16`, which at Flash's `$0.15 / $0.60` per million comes to 14 micro-credits (about `$0.000014`) — the right order of magnitude — while the same response's `trailers` stayed `{}`.

## [0.5.1] - 2026-12-05

### Fixed

- **The History tab was always empty**: `readConfig` called `.get()` on every declared field's live reference, but the existing profile had been written before `usageHistory` / `usageHistoryDays` existed, and the host builds no reference for a field the document never stored. Every request therefore threw `TypeError: Cannot read properties of undefined (reading 'get')`; the request path wraps observers in `observe()`, which by design swallows exceptions so diagnostics can never fail a request, so the error reached neither the log nor the caller — the only visible symptom was "a full day of use, not one row of history".
  `readConfig` now reads through a guarded accessor and falls back to the schema default for an absent field, which also keeps any future field compatible with an older profile instead of silently disabling its feature.
  The regression test `tests/stale-config.spec.ts` reproduces the stale profile and pins the path: with the fix reverted it fails with the same `TypeError`.

## [0.5.0] - 2026-12-05

### Added

- **Structured upstream failures**: a failed request now yields a set of structured facts (`KodoFailureFacts`) alongside the human sentence: upstream HTTP status, the gateway's own code and message, the **request id**, `retryable`, the retry instant, `accountScoped` / `modelScoped`, and `providerUnavailable`. The console's Overview → Provider status renders the most recent failure by field instead of making you hunt through one long string, and the log line is built from the same fields. Every flag mirrors a recovery path the adapter actually takes, so the facts never promise a remedy the code does not attempt.
- **The compatibility matrix grows to three lines**: DSH `0.2.3-alpha.3` / Cordis `4.2.0-alpha.2` joins the baseline and 0.2.2. That line moved the host UI primitives to a `./client` subpath, so `src/client/primitives.ts` becomes the single import and `scripts/retarget.mjs` points it at whichever entry the installed host ships.

### Changed

- **A leaner composer popover**: the per-model 5-hour request list and the "about N calls left" block are gone. The popover now holds the three quota windows and the last request's cost — a glance should not need scrolling, and per-model capacity belongs on the console's Models tab. `GuardrailRows`, the popover's now-unused catalog fetch and four orphaned imports went with it.
- **The model-picker badge is now a pool multiplier**: `≈N/5h` (an absolute count) became a `×` ratio — what one standard request (`100K` input, 90% cache hit plus `500` output) costs against the monthly pool, `1.00×` being the baseline, with `10×` and above switching to the warning tone. The formula matches the reference plugin for the same gateway (`requestUsd × 50000 / monthlyUsd`); the ratio is tier-independent, so the absolute count stays on the Models tab.

### Fixed

- **An over-strict retry-policy assertion**: 0.2.3 added `INVALID_TOOL_ARGUMENTS` to the retryable-code table, which made an exact-equality comparison fail. The test now checks the codes the plugin configures.

## [0.4.0] - 2026-12-05

### Added

- **Statistics export**: the History tab gained **CSV** / **JSON** export. CSV uses `section,name,date,spent,requests` across three sections (per day / per model / per account) plus a totals row, follows RFC 4180 quoting and CRLF line endings, and prefixes any cell starting with `= + - @` with a single quote so a spreadsheet never runs gateway-supplied text as a formula. JSON carries a `format` / `version` / `exportedAt` / `windowDays` / `totals` header so a script need not guess the shape. The browser writes the file with no extra request, and the data never leaves the machine.
- **Four more languages: Japanese, German, French and Spanish.** With Chinese and English that covers six of the eight locales DSH ships, for both the interface copy and the `locale/*.json` market description. All 450 keys are translated and every placeholder checked; `tests/locales.spec.ts` pins "key set and order match, no blanks, no lost placeholders, brand and `ok_live_` untranslated, badge title keeps its two-line break".
- **The compatibility matrix enters CI**: a new `compat` job retargets the dependencies onto **DSH 0.2.1-rc.5 / Cordis 4.0.5** and **DSH 0.2.2-rc.5 / Cordis 4.1.0** and runs typecheck, hygiene, the full suite and the installed smoke on each. "Which versions are supported" used to be a documentation promise; now every line is really installed and executed.
- **`tests/compat.spec.ts`**: records the known host differences between the lines (`SessionStore` fork header, cordis 4.1's Loader composition limit, the narrowed `LlmError` code union, `settings.section.icon` declared by the host, `dsh-error` becoming a 0.2.2 peer) with the test-side handling, so a green run never hides a gap.

### Changed

- **`INVALID_CATALOG` replaces a local code**: a model that is advertised but cannot be configured used to raise the plugin's own `MODEL_METADATA_UNAVAILABLE`. DSH 0.2.2 narrowed `LlmError` to its built-in union, so a custom code no longer typechecked; the plugin now uses `INVALID_CATALOG`, which every supported line defines and which means the same thing.
- **The `settings.section.icon` declaration now matches the host verbatim** (`inline: true`, `owner: { size, active }`): 0.2.2 declares that slot itself, and interface merging requires both sides to be identical or compilation fails. Older hosts lack the declaration and still gain the seat after merging.
- **`installHostSettings`'s `internal/config` listener takes an explicit `this: unknown`**: 0.2.2 typed the listener's `this` while 0.2.1 leaves it implicit; the annotation lets both lines compile.
- **The Loader-composition test mounts the Loader from a child fiber**: cordis 4.1 moves `ctx.parent` behind an injection, and the root context has no fiber to chain from; both lines share one code path.

### Docs

- Both READMEs gained the History tab, export, languages and compatibility matrix; `docs/DETAIL` follows.
- New FAQ entry: what `503 provider_not_configured` means and how the plugin behaves.

## [0.3.1] - 2026-12-05

### Added

- **A visible state for models the gateway cannot serve**: the gateway lists a model in `/v1/models` before its upstream provider is wired up, and until then every request for it returns 503 `provider_not_configured`. The plugin now records that refusal per model: the Models tab tags the row "Not serving", its detail states the HTTP status and the upstream reason, and its switch is disabled (turning it on cannot work around the problem) — bulk enable/disable skips it too.

### Fixed

- **Treating "provider not configured" as a retryable server error**: 503 `provider_not_configured` used to fall through the generic 5xx branch and be classified as `SERVER`, which the host retry policy retries by default, so selecting that model failed again after every backoff (the "retry delay: 8323 ms" symptom). Such a response is now classified as `MODEL_UNSUPPORTED` first: it is not retried, the account is not cooled down, and no backup account is tried — switching accounts or waiting will not make an upstream provider that is not wired up appear.

## [0.3.0] - 2026-12-05

### Added

- **A usage-history dashboard**: a new History tab. The `X-OpenKodo-Credits-Used-Micros` each request reports is now stored in `${DSH_HOME}/storages/dsh-openkodo/usage-history.json`, and the console charts it as daily spend with rankings by model and account, plus total spend, request count, average per request and the busiest day. The window switches between 7 / 14 / 30 / 90 days, days are bucketed by the **reader's local timezone**, empty days stay on the axis, and the axis never skips.
- **Switchable and clearable**: the Appearance tab gained a **Usage history** switch and a **retention** field (`0` stops recording without deleting what is stored); the History tab offers **Clear history**, in memory and on disk. Defaults are 30 days, capped at 20,000 entries and 8 MiB, with atomic temp-file replacement, and a failed write only affects persistence, never the in-memory data the page reads.
- **`src/history.ts` / `src/history-service.ts`**: the buffer coalesces writes on a 500 ms debounce; the `openkodoHistory` typert namespace offers `read` and `clear`, and a missing remote degrades the page to an explanation rather than an empty chart.
- **Layout contract tests** (`tests/layout-contract.client.spec.tsx`): the layout problems fixed over these rounds are pinned as assertions — the composer popover must be `position: fixed` with `z-index: 1100`, the settings page must isolate its stacking and keep its tab strip above the cards and uncompressed, the model browser and capacity grid must stack in a narrow column, the History page's grid must collapse in a narrow column, and every chart colour must be a `--kodo-*` theme token. These run in plain jsdom, with no browser dependency.

### Changed

- The console's tab order is Overview → Accounts → Models → **History** → Appearance → Advanced → About.
- The console's page background uses `--kodo-page-bg` (the theme colour over an opaque fallback), so a translucent host background no longer shows the session column through it.
- New settings `usageHistory` (default `true`) and `usageHistoryDays` (default 30; `0` turns recording off).

## [0.2.3] - 2026-12-05

### Changed

- **Host peer ranges cover the 0.2.2 prereleases**: every `@deepseek-ai/dsh-*` peer moved from `>=0.2.1-rc.5` to `>=0.2.1-rc.5 <0.2.2-0 || >=0.2.2-rc.1`. node-semver only accepts a prerelease when the same major.minor.patch tuple appears with a prerelease tag inside the range, so the old form, though it looked like an open lower bound, silently excluded every `0.2.2-rc.*` — a host running 0.2.2-rc.5 produced a peer warning for a match that should have succeeded, showing up as `missing peer` in `pnpm peers check`. A `tests/plugin.spec.ts` case pins the rule.

### Added

- **`screenshots.json`**: six screenshots declared at the repository root for the DSH marketplace detail page to display in a fixed order, replacing extraction from the README.
- **`assets/icon-180.png`**: a 180×180 bitmap rendered from `assets/icon.svg`. The DSH marketplace and plugin list only accept GitHub-hosted bitmaps; `package.json`'s `icon` still points at the SVG (the host reads it directly and it does not ship in the npm package). Regenerate it with `python scripts/render-icon.py` (needs `resvg-py`); do not edit the bitmap by hand.

## [0.2.2] - 2026-12-05

### Added

- **A DSH plugin index**: `plugin-index/index.json` and `scripts/plugin-index.mjs` turn the released versions into an index DSH Discover can use (git source plus commit, no npm dependency), and `check:index` joins `npm run verify`. Hosting and usage are documented in [plugin-index/README.md](plugin-index/README.md).
- **Install instructions**: the README gained "install straight from GitHub" (`dsh plugin add github:miluli-web/dsh-openkodo`) and the official DSH badge.
- **README screenshots**: six of them — console overview, accounts, models and capacity, appearance, the sidebar quota panel and the composer quota popover (`docs/assets/screenshots/`), each placed in the matching section of both READMEs.

### Changed

- The README dropped the "private repository" note and now names the install package.
- **Surfaces inside the settings dialog follow the host**: the settings section now continues the host dialog's own surface (resolved through the new `--kodo-sheet-bg` in `presentation.ts`) instead of the console's page background. It used to be a visibly darker slab with seams at the corners; the tab-strip backdrop and the Appearance preview follow the same token, so scrolling reveals no colour band.

### Fixed

- **The tab strip vanished in the dialog's narrow column**: the strip was a flex child of the scroll container while the tab panel used `flex: 1 0 auto`, so in the dialog's roughly 440 px content box it was squeezed to a 1 px border and all four tabs disappeared, taking the page's only navigation with them. The strip no longer shrinks (`flex: none`) and the panel scrolls itself.
- **The model browser was crushed in the dialog's narrow column**: after the 620 px breakpoint stacked list and detail, each still kept a 240 px / 460 px height cap and scrolled independently, so page, list and detail fought over three nested scrollbars. Stacked, they now expand to content height and only the page scrolls; the duplicate rules in the 440 px breakpoint are gone.
- **A gap in the accounts footer in a narrow column**: `space-between` pushed "Add account" and "Automatically use a backup account" to the two ends once the columns wrapped, leaving a large empty middle; stacked, they now sit together.

## [0.2.1] - 2026-12-05

### Changed

- **Brand mark**: the package icon, the sidebar/settings navigation icon and the page header mark became the new K mark (rounded square, off-white stroke, coral dot). The inline icon keeps only the stroke and dot and inherits the host's text colour; the page mark keeps the coral dot.

### Fixed

- **The collapsed quota indicator**: the new mark no longer carries two arcs of its own, so the collapsed sidebar icon now draws a quota bar beneath the mark, its length taken from the tighter of the 5-hour and 7-day windows, in the warning tone once a window refuses requests; the accessible label still reports both windows' remaining percentages.

## [0.2.0] - 2026-12-04

### Added

- **Per-request cost**: reads the upstream `X-OpenKodo-Credits-Used-Micros` / `X-OpenKodo-Credits-Remaining-Micros` (response headers on a non-streaming answer, HTTP trailers on a stream) and shows the last request's cost in the composer popover, the sidebar quota card and the console overview, using it to move the shared pool balance between quota polls; a new `requestCredits` setting (default `true`; `false` sends every request over standard fetch). Trailers are read through undici's request API because WHATWG fetch does not expose them.
- **A notice for the most recent account switch**: besides the composer pill, the console overview, the Accounts tab and the sidebar quota card show the last switch too.
- **A collapsed sidebar icon**: two arcs for the 5-hour and 7-day windows, in the warning tone at the limit.

### Changed

- **Protocol defaults**: a model whose public-catalog capabilities include `responses` defaults to OpenAI Responses (vendors marked Anthropic keep Anthropic Messages, the rest use OpenAI Chat Completions); if a Responses request is refused before it emits anything (404/405/501, or 400/422 naming an unsupported field or parameter), the plugin retries once on Chat Completions and remembers the model. `modelProtocols` still overrides per model.
- **Accessibility and metrics**: clickable areas are at least 24 px and the inputs and segmented controls align to the host's metrics; the sidebar quota card's and overview's quota-failure copy is localised.

### Notes

- Version `0.2.0`; the install package is `dsh-openkodo-0.2.0.tgz`.
- Requires DSH `0.2.1-rc.5` or later; v0.2 still has no usage-history dashboard or statistics export, and no Google protocol support.

## [0.1.0] - 2026-12-04

The first release.

### Added

- **OpenKodo model access**: registers the `dsh-openkodo` route (display name `DSH OpenKodo`) only while the plugin is enabled and at least one account has a usable key; the catalog merges the authenticated `GET /v1/models` (plan models) with the public `GET /api/public/models` (prices, vendor, capabilities, release date), with ETag revalidation and a disk cache.
- **A protocol per model**: OpenAI Chat Completions by default; models whose public catalogue entry marks the vendor as Anthropic use Anthropic Messages; the `modelProtocols` setting overrides per model (the settings page offers no editor).
- **Quota insight**: the read-only `GET /api/plugin/usage` rolling 5-hour / 7-day / monthly windows plus the per-model 5-hour request guardrail; a composer usage pill, a sidebar quota card and a request-count badge in the model picker; on failure, a localised reason and next step (key not configured, key invalid or revoked, quota exhausted, 5-hour or concurrency limit hit).
- **Remaining-request estimates**: three workload profiles (light chat / standard coding / long-context agent), bottleneck annotation, and an `≈N/5h` catalogue badge at the pricing page's standard basis.
- **Multi-account management**: up to 20 accounts, keys kept only in the host credential service; per-session account switching, ordering, plan tier and credential replacement; the account card expands automatically on first use, an account without a key offers "Configure key", and a key must start with `ok_live_`.
- **Failover before the first token**: quota, credential and rate-limit failures try backup accounts in order before anything is emitted; a rejected key cools down for 5 minutes and rate limits follow the upstream `Retry-After` (clamped to 1–300 seconds).
- **Coexistence with other model plugins**: installed alongside `dsh-opencode-go`, each registers its own settings section, sidebar entry, composer pill and sidebar quota card; the model-picker label slot has a single occupant, so the other plugin's badge shows through the host model catalog's `badge` field.
- **An opt-in sidebar console**: six sub-pages (Overview / Accounts / Models / Appearance / Advanced / About); the settings page keeps Overview / Models / Appearance / Advanced sections.
- **Plugin metadata and docs**: bilingual locales, a plugin detail page (`docs/DETAIL.md`, `docs/DETAIL.en.md`), an SVG package icon and development notes.
- **Build, checks and CI**: `scripts/build.mjs` (declarations, host and browser bundles, third-party licence collection, `build-info.json`), `check:dist`, `check:pack`, `check:hygiene`, an install-package smoke test, and the `verify.yml` / `release.yml` workflows.

### Changed

- Relative to upstream `dsh-opencode-go` 0.5.4: removed the OpenCode Go free channel and Google protocol, the official usage-history dashboard, the classic theme and the DSH Go native console; identity constants, the settings namespace, the credential reference prefix, the log prefix and the client CSS variables (`--go-*` → `--kodo-*`) are all OpenKodo-named; the pi-ai import alias moved from `opencode-go-pi-ai` to `openkodo-pi-ai`.
- Release style: not published to npm; each GitHub Release carries an installable `dsh-openkodo-<version>.tgz`, and the repository root commits the same file.

### Notes

- This project derives from [`dsh-opencode-go`](https://github.com/Duskriver/dsh-opencode-go) 0.5.4 (MIT, © Duskriver), whose adapter, settings UI and `src/conversion.ts` in turn derive from DeepSeek Harness (MIT, © DeepSeek). The upstream copyright notices are kept in `LICENSE` and `THIRD_PARTY_NOTICES.md`.
- This plugin is an unofficial third-party plugin, not affiliated with OpenKodo or DeepSeek; neither provides support.
- Requires DSH `0.2.1-rc.5` or later; v0.1 has no usage-history dashboard or statistics export.
