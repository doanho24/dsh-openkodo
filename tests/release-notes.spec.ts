/**
 * The release notes keep the shape the upstream `deepseek-ai/deepseek-harness`
 * releases use, and both changelogs describe the same releases.
 *
 * These assertions exist because the release body is generated from two files:
 * a version missing from one of them, a language section that silently lost its
 * anchor, or a compare link left off would each ship a broken release page.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { releaseBody } from '../scripts/release-notes.mjs'

const read = name => readFileSync(fileURLToPath(new URL(`../${name}`, import.meta.url)), 'utf8')

/** `## [x.y.z]` headings of one changelog, newest first. */
function versionsOf(text) {
  return [...text.matchAll(/^## \[(\d+\.\d+\.\d+)\]/gm)].map(match => match[1])
}

const cn = read('CHANGELOG.md')
const en = read('CHANGELOG.en.md')

describe('changelog parity', () => {
  it('lists the same versions in both languages', () => {
    // A version released with only one language written would produce a release
    // page whose other half is empty.
    expect(versionsOf(en)).toEqual(versionsOf(cn))
  })

  it('uses the same set of sections in both languages', () => {
    // The Chinese file follows Keep a Changelog's English section names
    // (`### Added`, `### Removed`) by convention, and the English file matches
    // it, so a section added to one language must be added to the other.
    const sectionsOf = text => new Set([...text.matchAll(/^### (.+)$/gm)].map(match => match[1].trim()))
    expect([...sectionsOf(en)].sort()).toEqual([...sectionsOf(cn)].sort())
  })
})

describe('release body', () => {
  const body = releaseBody('0.6.0')

  it('opens with the two anchor links', () => {
    expect(body.split('\n')[0]).toBe('[中文](#cn-v0.6.0) | [English](#en-v0.6.0)')
  })

  it('anchors both language headings so the links resolve', () => {
    expect(body).toContain('<h3 id="cn-v0.6.0">')
    expect(body).toContain('<h3 id="en-v0.6.0">')
  })

  it('carries both languages as separate prose', () => {
    // The Chinese half is Chinese and the English half reads as English. A
    // translated heading over untranslated text is what this rules out; a stray
    // CJK term inside the English half (a quote from the upstream message) is
    // fine, so the check is that the English half is predominantly Latin.
    const cnStart = body.indexOf('<h3 id="cn-v0.6.0">')
    const enStart = body.indexOf('<h3 id="en-v0.6.0">')
    expect(cnStart).toBeGreaterThan(0)
    expect(enStart).toBeGreaterThan(cnStart)
    const chineseHalf = body.slice(cnStart, enStart)
    const englishHalf = body.slice(enStart)
    expect(chineseHalf).toMatch(/[\u4e00-\u9fff]/)
    const cjk = (englishHalf.match(/[\u4e00-\u9fff]/g) ?? []).length
    // A few quoted characters are acceptable; a copied paragraph is not.
    expect(cjk).toBeLessThan(englishHalf.length / 100)
  })

  it('ends with a compare link to the previous version', () => {
    // The previous version comes from the changelog headings, not from git
    // tags, so the link is generated in any clone, including a shallow
    // checkout with no tags fetched. Assert it unconditionally: a missing
    // link here is a generator regression, not a clone artifact.
    expect(body.trim().split('\n').at(-1))
      .toBe('Full Changelog: https://github.com/doanho24/dsh-openkodo/compare/v0.5.2...v0.6.0')
  })

  it('folds an indented continuation into its own bullet', () => {
    // A bullet written across several indented lines used to be split into a
    // stray paragraph, which landed *after* the compare link. Every version's
    // body must end there, and no continuation may survive as its own block.
    const all = versionsOf(cn)
    for (const [index, version] of all.entries()) {
      const rendered = releaseBody(version)
      const lines = rendered.trim().split('\n')
      const last = lines.at(-1)
      // Every release but the first ends with the compare link to the version
      // below it in the changelog; the first release has nothing to compare
      // against and ends with a bullet. Either way it is never a dangling
      // prose line.
      const previous = all[index + 1]
      if (previous === undefined) {
        expect(last === undefined ? '' : last).toMatch(/^[-*] /)
      } else {
        expect(last).toBe(
          `Full Changelog: https://github.com/doanho24/dsh-openkodo/compare/v${previous}...v${version}`,
        )
      }
    }
  })

  it('renders every released version without throwing', () => {
    // A version whose changelog entry was renamed would break here rather than at
    // release time.
    for (const version of versionsOf(cn)) {
      const rendered = releaseBody(version)
      expect(rendered).toContain(`id="cn-v${version}"`)
      expect(rendered).toContain(`id="en-v${version}"`)
    }
  })
})
