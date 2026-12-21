/**
 * Build facts shown on the About page.
 *
 * The client bundle cannot import \`package.json\` (it would inline the entire
 * manifest), and the build script only stamps \`lib/build-info.json\` after the
 * bundle is written. This tiny constant is the client-side mirror; a test in
 * \`tests/sidebar-page.client.spec.tsx\` asserts it matches \`package.json\` so a
 * release bump cannot drift.
 */
export declare const CLIENT_BUILD_INFO: {
    readonly packageName: "dsh-openkodo";
    readonly version: "0.8.3";
    readonly minHost: "0.3.0-rc.4";
    readonly build: "esbuild + lightningcss";
};
