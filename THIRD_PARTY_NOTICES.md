# Third-party notices

The adapter, the settings UI and `src/conversion.ts` in this package were derived from DeepSeek Harness, copyright (c) 2026 DeepSeek, under the MIT license included in LICENSE. The original DeepSeek copyright notice is retained for these derived portions. The conversion code is maintained in this package because the published DSH pi-ai package does not export its conversion helpers.

This package is itself derived from `dsh-opencode-go` 0.5.4, copyright (c) 2026 Duskriver, under the MIT license. The portions carried over from that project — the adapter, the settings and console UI, the account and quota plumbing, and the build and release scripts — remain under that project's copyright notice, which LICENSE records together with this project's own contributor attribution.

Original additions and subsequent modifications made in this project are copyright (c) 2026 dsh-openkodo contributors and are also licensed under MIT. LICENSE records the upstream attributions and this project's contributor attribution.

The host bundle includes the required portions of `@earendil-works/pi-ai@1.10.0` and its bundled dependencies; SDK declarations include pi-ai, pi-telemetry and pi-schema types. Their original licenses are reproduced in `lib/vendor-licenses.txt`, including `data-uri-to-buffer`'s MIT license taken from its published README. The pi packages' license comes from the [upstream v1.10.0 license](https://github.com/earendil-works/pi/blob/v1.10.0/LICENSE), which their npm distributions omit, and is retained in `scripts/licenses/pi-1.10.0-LICENSE`. The OpenAI and Anthropic transport SDKs remain separate runtime dependencies.

pi-ai 1.10.0 keeps its schema validation in `@earendil-works/pi-schema@1.10.0` rather than depending on TypeBox directly. pi-schema includes format checks and value conversion rules adapted from TypeBox 1.3.27, copyright (c) 2017-2026 Haydn Paterson, under MIT. Its bundled `THIRD_PARTY_NOTICES/typebox-LICENSE` is also reproduced in `lib/vendor-licenses.txt`. pi-ai pins both pi-schema and pi-telemetry to 1.10.0, so this package needs no dependency override.
