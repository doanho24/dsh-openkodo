# Development

The development and full-acceptance baseline is DSH `0.2.1-rc.5`, Cordis `4.0.5` and Schemastery `3.18.5`. The published package requires DSH `>=0.2.1-rc.5 <0.2.2-0 || >=0.2.2-rc.1`, Cordis `^4.0.5` and `@deepseek-ai/schemastery >=3.18.5 <4` as Host-provided peer dependencies. The `||` branch is not decoration: node-semver only lets a prerelease satisfy a range when a comparator on the same `major.minor.patch` tuple itself carries a prerelease tag, so a plain `>=0.2.1-rc.5` silently excludes every `0.2.2-rc.*` host build. Node.js must satisfy `^22.19.0 || >=24.0.0`. Install the locked dependencies with `npm ci` (CI uses `npm ci --strict-peer-deps`).

## Commands

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Check the host and browser TypeScript projects |
| `npm run compile` | Rebuild the host bundle, the browser factory, the declarations, `lib/vendor-licenses.txt` and `lib/build-info.json` in `lib/` |
| `npm run check:dist` | Compare an independent rebuild with every shipped artifact |
| `npm run pack:release` | Verify `check:dist`, remove stale root `dsh-openkodo-*.tgz` archives, pack `dsh-openkodo-<version>.tgz` at the repository root, and run `check:pack` |
| `npm run check:pack` | Assert the npm tarball contains every required runtime, locale, docs and notice file, and assert the single tracked root `dsh-openkodo-<version>.tgz` matches the workspace byte-for-byte |
| `npm run check:hygiene` | Check tracked source hygiene: UTF-8 without BOM, LF endings, no trailing whitespace, a single final newline, no tabs in `src/`/`scripts/`, and the client CSS rules |
| `npm test` | Run the Vitest suite |
| `npm run test:ci` | Check artifacts, then run the Vitest suite |
| `npm run verify:installed -- /path/to/consumer` | Exercise the built package through a consumer's real Cordis resolver; defaults to this checkout |
| `npm run verify` | Run type checks, source hygiene, artifact comparison, the complete Vitest suite and the installed-package smoke |

`test:ci` runs `check:dist` followed by `npm test`. `verify` runs `typecheck`, `check:hygiene`, `test:ci` and `verify:installed`. CI runs `npm ci --strict-peer-deps`, `npm run verify` and `npm run check:pack` on Linux and Windows with Node 22.19.0 and 24. Inference smoke checks use a synthetic credential and a loopback mock, never a real key or the real gateway.

## Repository layout

```text
src/
├── index.ts + config.ts          plugin mounting, settings schema, live config and route lifecycle
├── contracts.ts                  browser-safe config, accounts, catalog/usage wire types and Typert remotes
├── adapter.ts                    request execution, protocol hand-off, account failover and cooldowns
├── catalog.ts + pricing.ts       two-source model discovery, tariff parsing, ETag and disk cache
├── usage.ts                      `GET /api/plugin/usage` → `KodoUsage`
├── quota-estimate.ts             request cost, window remaining and per-model request estimates
├── model-badge.ts                catalog badge and active plan resolution
├── accounts.ts                   serial account command queue, credential custody and the usage service
├── conversion.ts                 context, image and stream protocol conversion
├── sdk-types.ts                  public type surface of the bundled SDK
├── transport.ts                  HTTP(S)/SOCKS5 proxy transport, bounded reads and redacted errors
└── client/
    ├── index.ts + controller.ts  settings forms wiring and the live state controller
    ├── host-slots.ts             sidebar console and composer slot contracts
    ├── pages/                    console shell and its tabs
    ├── Section.tsx               settings section and the reusable cards
    ├── UsagePill.tsx             composer pill, estimate popover and sidebar quota card
    ├── ModelLabel.tsx            model picker label badge
    ├── model-catalog-store.ts, usage-store.ts, quota-badge.ts
    │                             client-side catalog, usage and badge state
    ├── settings-nav-icon.tsx     settings navigation icon (host seat plus DOM fallback)
    ├── KodoMark.tsx              sidebar row icon, settings-nav mask and page brand mark
    ├── build-info.ts             client mirror of `lib/build-info.json`
    └── presentation.ts           bilingual copy, `--kodo-*` tokens and formatting
scripts/
├── build.mjs                     declarations, host bundle, client factory, vendor licenses, build info
├── check-pack.mjs                tarball contents and byte identity with the workspace
├── check-source.mjs              source hygiene gate
├── installed-smoke.mjs           real Loader mount against a loopback OpenKodo mock
├── pack-release.mjs              the single tracked release tarball
└── licenses/pi-1.10.0-LICENSE     upstream pi license used when a package omits its own
```

### Build details

- **Host bundle**: esbuild bundles `src/index.ts` as Node ESM with splitting, keeping `@deepseek-ai/*`, `undici`, `openai` and `@anthropic-ai/sdk` external. The pi-ai SDK is bundled from the `openkodo-pi-ai` alias (`@earendil-works/pi-ai@1.10.0`).
- **Declarations**: `tsc` emits both projects into `lib/types`, then rollup inlines the bundled SDK types into `lib/types/sdk-types.d.ts` so consumers never need pi-ai installed.
- **Vendor licenses**: every package retained in the host bundle contributes its license to `lib/vendor-licenses.txt`; the pi packages fall back to `scripts/licenses/pi-1.10.0-LICENSE`, and `data-uri-to-buffer` is read from its published README.
- **Client factory**: esbuild emits a minified CJS bundle wrapped in `window.__ModuleLoader__.load({ id: <package name>, … })`; CSS modules are compiled with lightningcss. The external allow-list is `react`, `react/jsx-runtime`, `@deepseek-ai/cordis`, `@deepseek-ai/dsh-client-store`, `@deepseek-ai/dsh-client-ui-slots` and `@deepseek-ai/dsh-client-ui-primitives`; any other external import fails the build.
- **`lib/build-info.json`** records the package version, both external lists and the SDK version. It deliberately stores no git revision, so `check:dist` can rebuild before the release commit and again from the committed tree.
- **Client CSS** may only use `--kodo-*` custom properties derived from host `--dsw-alias-*` tokens (the host tokens themselves live in `presentation.ts`), no `!important`, and no `:global()` selector that reaches host hash classes. `check:hygiene` enforces this.
- **Line endings**: `.gitattributes` pins `eol=lf` for every text file, because `check:hygiene` rejects CRLF while `windows-latest` checks out with `core.autocrlf=true`.

### Settings save model

The settings UI uses a single Save gesture: only the **Advanced settings** tab stages a draft behind Save/Discard. Every other control writes immediately.

| Surface | Fields |
| --- | --- |
| Writes on change (no Save) | `enabled`, `sidebarEntry`, `usageDisplay`, `showSidebarQuota`, `showModelBadge`, `usagePillStyle`, `usagePillBorder`, `kodoPlan`, `modelVisibility`, `modelLimits`, every account action |
| Staged until Advanced Save | `baseURL`, `proxyURL`, `refreshMinutes`, `streamIdleTimeoutMs`, `requestPreparationTimeoutMs`, `requestTimeoutMs`, `retryPolicy` (edited as `retryMode` / `retryMaxRetries` / `retryMaxDelayMs`), `maxImages`, `maxRequestImageBytes`, `requestImagePixelBudget`, `requestImageMaxBytes` |

`modelProtocols` has no settings editor; set it in a profile patch or the settings document.

## Build and release flow

1. **Compile** — `npm run compile` regenerates `lib/`. `lib/` is generated output and **must be committed**; `npm run check:dist` fails whenever it is stale.
2. **Commit `lib/`** together with the source change.
3. **Pack** — `npm run pack:release` runs `check:dist`, deletes any previous `dsh-openkodo-*.tgz` at the repository root, packs `dsh-openkodo-<version>.tgz` and runs `check:pack`.
4. **Commit the tarball** — the repository tracks exactly one prebuilt archive at its root. `.gitignore` ignores `*.tgz` except `/dsh-openkodo-*.tgz`, and `.gitattributes` marks `*.tgz binary`.
5. **Tag** — create and push `vX.Y.Z`, matching `package.json`'s `version`.
6. **Release** — publish the GitHub Release. `.github/workflows/release.yml` verifies that the tag is `v<package.json version>`, runs `npm ci --strict-peer-deps`, `npm run verify` and `npm run pack:release`, and uploads `dsh-openkodo-<version>.tgz` to that release with `gh release upload --clobber`. Nothing is published to npm.

### Distribution

- The `.` and `./client` exports point at the built host entry (`lib/index.js`) and browser factory (`lib/client.js`); `./locale/*.json` exposes the Plugin Manager metadata.
- `package.json` → `files` packs `assets/icon.svg`, `lib`, `cordis.patch.yml`, `locale/*.json`, `docs/*.md`, `THIRD_PARTY_NOTICES.md`, `scripts/licenses`, `CHANGELOG.md` and `SECURITY.md`; npm always adds `package.json`, the README files and `LICENSE`.
- `package.json` → `icon` points at `assets/icon.svg`, the only icon the package ships. `check:pack` asserts that the manifest icon is one of the required packed files.
- `assets/icon-180.png` is the same mark rasterised at 180×180. Storefronts and the plugin list only accept a GitHub-hosted raster, so it is committed for `raw.githubusercontent.com` links and deliberately kept out of `files`. Regenerate it from the SVG rather than editing it by hand.
- The package declares no install scripts, so installing the tarball needs no build approval.

## Test strategy

- **Unit and component tests** run on Vitest. Host specs import `src/` directly; client specs opt into jsdom with `// @vitest-environment jsdom`.
- **No real network**: `tests/setup.ts` gives each test a temporary `DSH_HOME`, allows loopback HTTP fixtures and rejects everything else. Gateways are mocked in-process.
- **Coverage by domain**:
  - plugin mounting, route lifecycle, settings writes and hot configuration;
  - accounts: CRUD, the 20-account cap, serial writes, failover promotion and per-reason cooldowns;
  - catalog: the two-source merge, ETag and disk cache, protocol choice, tariff parsing;
  - usage, quota estimates and the catalog badge;
  - adapter and conversion: request shaping, protocol serialization, cancellation and timeouts;
  - transport: bounded reads, classified and redacted errors, proxies;
  - client: settings section, console page, composer pill, model label and locale copy.
- **Installed-package smoke** (`scripts/installed-smoke.mjs`) covers what unit tests cannot: it resolves `dsh-openkodo` by name, mounts the built plugin through the real Cordis Loader in an isolated `DSH_HOME`, and drives it against a loopback OpenKodo mock (`GET /v1/models` with a Bearer key, `GET /api/public/models`, `GET /api/plugin/usage`, SSE `POST /v1/chat/completions`). The credential comes from `OPENKODO_INSTALL_TEST_KEY=ok_live_test`. It asserts the provider id `dsh-openkodo`, model discovery, streamed text, the `Authorization: Bearer …` header, the absence of any `x-opencode-session` header and a clean unload. It runs on Windows as well as Linux.
