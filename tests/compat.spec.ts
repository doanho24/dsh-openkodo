/**
 * Compatibility contract: what the plugin needs from the Host, and the
 * Host-internal shapes this checkout is pinned to.
 *
 * The package targets the DSH 0.3 line, where the model API moved to the
 * `@earendil-works/pi-ai` 1.9+ provider contract. The entries below record the
 * places where that line differs from the 0.2 hosts the plugin used to target,
 * so a reader can see the gap instead of trusting an all-green run.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const manifest = JSON.parse(readFileSync(fileURLToPath(new URL('../package.json', import.meta.url)), 'utf8')) as {
  engines: { dsh: string }
  devDependencies: Record<string, string>
}

/** The line CI actually installed, when a compat job set it. */
const LINE = process.env.DSH_COMPAT_LINE

/** Host-internal behaviours that differ from the 0.2 lines. */
const KNOWN_DIFFERENCES = [
  {
    area: 'Session construction moved out of SessionStore',
    detail: 'DSH 0.3 splits the Session value class into `@deepseek-ai/dsh-session-store` and its '
      + 'array-backed data into `@deepseek-ai/dsh-session-data`; `SessionStore` no longer exposes '
      + '`create`, `fork` or `fromRestore`, and a fork header no longer names `parentSession`.',
    effect: '`tests/adapter.spec.ts` builds sessions through `Session.fromData`, `ArraySessionData` '
      + 'and `buildForkCreation` instead of the removed store shortcuts.',
  },
  {
    area: 'pi-ai 1.9+ provider contract',
    detail: 'DSH 0.3 depends on `@earendil-works/pi-ai` ^1.9.0, where stream functions take a '
      + '`TranscriptContext` and providers implement `stream` plus `streamSimple`. The plugin pins '
      + '1.10.0 through the `openkodo-pi-ai` alias.',
    effect: '`src/adapter.ts` normalises the transcript with `normalizeContext`, estimates with '
      + '`estimateContextTokens(transcript)` and calls `provider.streamSimple(model, transcript, options)`.',
  },
  {
    area: 'Host UI primitives entry point',
    detail: 'DSH 0.3 keeps the package root as its empty Host entry and serves `Button`, `Switch`, '
      + '`Tag` and the icons from the `./client` subpath.',
    effect: '`src/client/primitives.ts` is the one import; `scripts/retarget.mjs` points its specifier '
      + 'at whichever entry the installed Host ships.',
  },
  {
    area: 'Client bundle format',
    detail: 'DSH 0.3 ships its browser packages as `__ModuleLoader__` chunks that only the running '
      + 'page installs, so a plain jsdom import cannot load the Host primitives.',
    effect: 'The client suites are pinned to the host page; `DSH_COMPAT_LINE` lets a job exclude them '
      + 'when it only has the published packages to install.',
  },
  {
    area: 'cordis 4.2 Loader composition',
    detail: 'cordis 4.2 guards `ctx.parent` behind an injection and reads `Entry#id` through '
      + '`parent.tree.ctx.fiber.entry`, so a Loader built from a bare `new Context()` cannot mount '
      + 'child entries; the shipped runtime composes through the boot chain.',
    effect: '`scripts/installed-smoke.mjs` reports SKIP when it cannot compose through a bare Loader.',
  },
  {
    area: '`@deepseek-ai/dsh-error` peer',
    detail: 'DSH 0.3 keeps `dsh-error` as a peer of `dsh-llm` instead of installing it transitively.',
    effect: 'The plugin does not depend on it; a host install brings its own copy.',
  },
] as const

describe('compatibility contract', () => {
  it('declares a DSH engine range that covers the lines CI exercises', () => {
    expect(manifest.engines.dsh).toContain('0.3.0-rc.4')
    // The range is open-ended upward; the upper bound is not pinned because the
    // peer ranges already state which lines are accepted.
    expect(manifest.engines.dsh).toMatch(/^>=0\.3\.0-rc\.4/)
  })

  it('reports which line this run installed', () => {
    // The baseline job leaves the variable unset; a compat job names its line, so
    // a failure report says which dependency set produced it.
    const installed = manifest.devDependencies['@deepseek-ai/dsh-llm']
    if (LINE === undefined) {
      expect(installed).toBe('0.3.0-rc.4')
    } else {
      expect(['baseline']).toContain(LINE)
    }
  })

  it('documents every known Host-internal difference', () => {
    // A difference that is not written down here would look like a plugin bug in
    // the compat log. Keep the list non-empty and each entry complete.
    expect(KNOWN_DIFFERENCES.length).toBeGreaterThan(0)
    for (const entry of KNOWN_DIFFERENCES) {
      expect(entry.area.length).toBeGreaterThan(0)
      expect(entry.detail.length).toBeGreaterThan(20)
      expect(entry.effect.length).toBeGreaterThan(20)
    }
  })
})
