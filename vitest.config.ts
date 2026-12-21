import { fileURLToPath } from 'node:url'
import { configDefaults, defineConfig } from 'vitest/config'

/**
 * The `0.3` Host line ships its browser packages as `__ModuleLoader__` chunks
 * that only the running page installs, so a plain jsdom suite cannot import the
 * Host primitives. A compat job sets `DSH_COMPAT_LINE`; with it, the Host-side
 * suites still run and the client suites are excluded, which
 * `tests/compat.spec.ts` records as a known difference.
 */
const compatLine = process.env.DSH_COMPAT_LINE
const clientSuitesUnavailable = compatLine !== undefined && compatLine !== 'baseline'

export default defineConfig({
  resolve: {
    // DSH 0.3 publishes its browser packages as ModuleLoader chunks. The package
    // also ships the plain TSX source those chunks were built from, so tests
    // import that source instead of a chunk a jsdom page cannot install.
    alias: {
      '@deepseek-ai/dsh-client-ui-primitives': fileURLToPath(new URL(
        './node_modules/@deepseek-ai/dsh-client-ui-primitives/src/client/index.ts',
        import.meta.url,
      )),
    },
  },
  test: {
    setupFiles: ['tests/setup.ts'],
    include: clientSuitesUnavailable
      ? ['tests/*.spec.ts']
      : ['tests/*.spec.ts', 'tests/*.client.spec.tsx'],
    // The release-notes suite exercises release tooling (changelog parity and
    // the generated compare link), not Host compatibility. `core` already
    // runs it on every OS and Node combination; repeating it on each compat
    // line only multiplies the same signal, so compat skips it.
    exclude: compatLine
      ? [...configDefaults.exclude, 'tests/release-notes.spec.ts']
      : configDefaults.exclude,
    testTimeout: 15000,
    sequence: { hooks: 'stack' },
    server: { deps: { inline: ['@deepseek-ai/dsh-client-ui-primitives', 'openkodo-pi-ai'] } },
  },
})
