/**
 * Diff `KODO_PLAN_INFO` against OpenKodo's published plans.
 *
 * The table in `src/contracts.ts` only backs estimates made without live usage
 * and the plan labels, so a silent drift is invisible until a reader's estimate
 * is wrong — which is how the Max tier's 5-hour cap stayed at $250 after the
 * gateway moved it to $400. This reports the drift so it can be fixed in the
 * same commit that notices it.
 *
 * It needs the network and the plugin's own table, so it is a manual check
 * rather than part of `npm run verify`:
 *
 *   node scripts/check-plans.mjs
 *
 * Exit code 1 means the table disagrees with the gateway.
 */
import { readFileSync } from 'node:fs'

const ENDPOINT = process.env.OPENKODO_PLANS_URL ?? 'https://api.openkodo.ai/api/public/plans'

/** The table as `src/contracts.ts` declares it, read without importing the plugin. */
function declaredPlans() {
  const source = readFileSync(new URL('../src/contracts.ts', import.meta.url), 'utf8')
  const block = /export const KODO_PLAN_INFO[^=]*=\s*\{([\s\S]*?)\n\}/.exec(source)
  if (block === null) throw new Error('KODO_PLAN_INFO not found in src/contracts.ts')
  const plans = new Map()
  for (const [, code, body] of block[1].matchAll(/(\w+):\s*\{([^}]*)\}/g)) {
    const read = field => {
      const match = new RegExp(`${field}:\\s*([\\d.]+)`).exec(body)
      return match === null ? undefined : Number(match[1])
    }
    plans.set(code, {
      priceUsd: read('priceUsd'),
      monthlyUsd: read('monthlyUsd'),
      fiveHourUsd: read('fiveHourUsd'),
      weeklyUsd: read('weeklyUsd'),
    })
  }
  return plans
}

const declared = declaredPlans()
const response = await fetch(ENDPOINT, { headers: { accept: 'application/json' } })
if (!response.ok) throw new Error(`${ENDPOINT} answered ${response.status}`)
const official = (await response.json()).plans ?? []

const problems = []
const seen = new Set()
for (const plan of official) {
  if (plan.is_active === false || plan.coming_soon === true) continue
  seen.add(plan.code)
  const ours = declared.get(plan.code)
  const theirs = {
    priceUsd: plan.price_cents / 100,
    monthlyUsd: plan.included_credits_micros / 1e6,
    fiveHourUsd: plan.credits_per_5h_micros / 1e6,
    weeklyUsd: plan.credits_per_week_micros / 1e6,
  }
  if (ours === undefined) {
    problems.push(`${plan.code}: the gateway sells this tier and the plugin does not know it ${JSON.stringify(theirs)}`)
    continue
  }
  for (const field of Object.keys(theirs)) {
    if (Math.abs(ours[field] - theirs[field]) > 0.005) {
      problems.push(`${plan.code}.${field}: plugin ${ours[field]} -> gateway ${theirs[field]}`)
    }
  }
}
for (const code of declared.keys()) {
  if (!seen.has(code)) problems.push(`${code}: the plugin quotes a tier the gateway no longer sells`)
}

console.log(`checked ${official.length} published plans against ${declared.size} declared`)
if (problems.length === 0) {
  console.log('PASS: the plugin table matches the gateway')
} else {
  console.log(`FAIL: ${problems.length} difference(s)`)
  for (const problem of problems) console.log('  ' + problem)
  process.exit(1)
}
