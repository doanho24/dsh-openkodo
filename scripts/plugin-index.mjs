#!/usr/bin/env node
/**
 * Build the DSH plugin-index file this repository serves to the Discover tab.
 *
 * A DSH plugin index is one JSON file listing installable bundles. DSH ships no
 * index source of its own, so a publisher serves one from any static host and a
 * reader adds its URL under Plugins → Discover → Add index source.
 *
 * The file lists this package's released versions as git sources pinned to a
 * commit, which needs no npm account: DSH installs `git+<url>.git#<commit>`.
 * Run it after tagging a release and commit the result.
 *
 * Usage: node scripts/plugin-index.mjs [--check]
 *   --check  exit non-zero when the committed index is out of date
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outputDir = join(root, 'plugin-index')
const indexPath = join(outputDir, 'index.json')
const check = process.argv.includes('--check')

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const readme = readFileSync(join(root, 'README.md'), 'utf8')

/** The version's release commit: the tag when it exists, otherwise HEAD. */
function releaseCommit() {
  for (const ref of [`v${pkg.version}`, 'HEAD']) {
    try {
      const sha = execFileSync('git', ['-C', root, 'rev-list', '-n', '1', ref], { encoding: 'utf8' }).trim()
      if (/^[0-9a-f]{40}$/.test(sha)) return sha
    } catch { /* the tag may not exist yet */ }
  }
  throw new Error('cannot resolve a release commit; run this inside the git checkout')
}

/** The version's publish time in Unix seconds, from its tag date or from now. */
function publishTimestamp() {
  try {
    const value = execFileSync('git', ['-C', root, 'log', '-1', '--format=%ct', `v${pkg.version}`], { encoding: 'utf8' }).trim()
    const seconds = Number(value)
    if (Number.isSafeInteger(seconds) && seconds > 0) return seconds
  } catch { /* fall through to the commit date */ }
  return Math.floor(Date.now() / 1000)
}

/** Localized strings from the package locale files, with English as the base. */
function localized(field) {
  const read = name => {
    const path = join(root, 'locale', `${name}.json`)
    if (!existsSync(path)) return undefined
    try { return JSON.parse(readFileSync(path, 'utf8')).meta?.[field] } catch { return undefined }
  }
  const en = read('en'), zh = read('zh')
  return typeof en === 'string' ? { ...(zh === undefined ? {} : { zh }), en } : undefined
}

const versions = (() => {
  const list = []
  let tags = []
  try {
    tags = execFileSync('git', ['-C', root, 'tag', '--list', 'v*'], { encoding: 'utf8' }).split('\n').filter(Boolean)
    for (const tag of tags) {
      const version = tag.replace(/^v/, '')
      if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) continue
      const commit = execFileSync('git', ['-C', root, 'rev-list', '-n', '1', tag], { encoding: 'utf8' }).trim()
      const published = Number(execFileSync('git', ['-C', root, 'log', '-1', '--format=%ct', tag], { encoding: 'utf8' }).trim())
      // Each release advertises the range its own tag declared, not the working tree's.
      const tagged = JSON.parse(execFileSync('git', ['-C', root, 'show', `${tag}:package.json`], { encoding: 'utf8' }))
      list.push({ version, publishTimestamp: published, source: { type: 'git', url: repositoryUrl(), commit }, engines: { dsh: tagged.engines?.dsh } })
    }
  } catch { /* not a git checkout: fall back to the version in package.json */ }
  // A shallow checkout has no tags, so the index cannot be reproduced there.
  // Say so instead of reporting a diff the reader cannot act on.
  if (list.length === 0 && check) {
    console.error('plugin-index/index.json cannot be checked: this checkout has no release tags (use a full clone, `fetch-depth: 0` in CI)')
    process.exit(1)
  }
  if (!list.some(entry => entry.version === pkg.version)) {
    list.push({ version: pkg.version, publishTimestamp: publishTimestamp(), source: { type: 'git', url: repositoryUrl(), commit: releaseCommit() }, engines: { dsh: pkg.engines?.dsh } })
  }
  // Newest first, so the card's recommended version is the first compatible entry.
  return list.sort((a, b) => compareVersions(b.version, a.version))
})()

/** `git+https://…` style repository URL resolved to a plain https page. */
function repositoryUrl() {
  const raw = typeof pkg.repository === 'string' ? pkg.repository : pkg.repository?.url ?? ''
  return raw.replace(/^git\+/, '').replace(/\.git$/, '')
}

/**
 * Compare two SemVer strings, pre-releases before their release.
 * @param a - left version.
 * @param b - right version.
 * @returns the usual comparator sign.
 */
function compareVersions(a, b) {
  const split = value => {
    const [core, pre] = value.split('-')
    return { parts: core.split('.').map(Number), pre: pre ?? '' }
  }
  const left = split(a), right = split(b)
  for (let index = 0; index < 3; index += 1) {
    const difference = (left.parts[index] ?? 0) - (right.parts[index] ?? 0)
    if (difference !== 0) return difference
  }
  if (left.pre === right.pre) return 0
  if (left.pre === '') return 1
  if (right.pre === '') return -1
  return left.pre < right.pre ? -1 : 1
}

const title = localized('title') ?? pkg.name
const description = localized('description') ?? pkg.description
const summary = readme.split('\n').find(line => line.trim() && !line.startsWith('#') && !line.startsWith('['))?.trim()

const index = {
  format: 1,
  title: { en: `${pkg.name} index`, zh: `${pkg.name} 插件索引` },
  description: {
    en: 'Releases of the OpenKodo bundle for DeepSeek Harness.',
    zh: 'DeepSeek Harness 的 OpenKodo 插件发布源。',
  },
  metadata: {
    categories: {
      providers: { title: { en: 'Model providers', zh: '模型接入' } },
      usage: { title: { en: 'Usage and quota', zh: '用量与额度' } },
    },
    labels: {
      openkodo: { title: { en: 'OpenKodo', zh: 'OpenKodo' } },
      quota: { title: { en: 'Quota insight', zh: '配额透视' } },
      multi_account: { title: { en: 'Multiple accounts', zh: '多账号' } },
    },
    sortKeys: { github_stars: { title: { en: 'GitHub stars', zh: 'GitHub 星标' }, order: 'desc' } },
  },
  plugins: [{
    name: pkg.name,
    title,
    description,
    icon: 'icons/icon.svg',
    author: 'miluli-web',
    homepage: `${repositoryUrl()}#readme`,
    repository: { url: repositoryUrl() },
    metadata: { category: 'providers', labels: ['openkodo', 'quota', 'multi_account'] },
    versions,
  }],
}

const serialized = JSON.stringify(index, null, 2) + '\n'
if (check) {
  const current = existsSync(indexPath) ? readFileSync(indexPath, 'utf8') : ''
  if (current !== serialized) {
    console.error('plugin-index/index.json is out of date; run node scripts/plugin-index.mjs and commit it')
    process.exit(1)
  }
  console.log('PASS: plugin-index/index.json matches the released versions')
} else {
  mkdirSync(join(outputDir, 'icons'), { recursive: true })
  copyFileSync(join(root, 'assets', 'icon.svg'), join(outputDir, 'icons', 'icon.svg'))
  writeFileSync(indexPath, serialized)
  console.log(`wrote plugin-index/index.json with ${versions.length} version(s): ${versions.map(entry => entry.version).join(', ')}`)
  if (summary === undefined) console.log('note: the README has no summary line for the index description')
}
