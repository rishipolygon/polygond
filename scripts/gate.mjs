// Publishing gate, run by the deploy workflow before the build.
//
// The writing routines are told to run `npm run check` before they commit. This makes it
// a control: GitHub runs the same checks itself. A note that fails is held back (removed
// from this build only, never from the repository), so the rest of the site and the live
// prices still update. A problem outside a note stops the deploy, and the last good site stays up.
import { spawnSync } from 'node:child_process'
import { appendFileSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const CHECKS = ['scripts/check-html.mjs', 'scripts/autopilot/check.mjs', 'scripts/tldr/check.mjs']
const run = (script) => {
  const r = spawnSync(process.execPath, [join(root, script)], { cwd: root, encoding: 'utf8' })
  return { ok: r.status === 0, out: `${r.stdout || ''}${r.stderr || ''}`.trim() }
}
const NOTE = /src\/posts\/[a-z0-9-]+\.md/g

const held = new Set()
for (const script of CHECKS) {
  const first = run(script)
  if (first.ok) continue
  console.log(first.out)
  for (const file of new Set(first.out.match(NOTE) || [])) {
    held.add(file)
    rmSync(join(root, file), { force: true })
  }
  const again = run(script)
  if (!again.ok) {
    console.log(`::error::${script} still fails after holding back notes, so nothing is deployed`)
    console.log(again.out)
    process.exit(1)
  }
}

const list = [...held]
for (const f of list) console.log(`::error file=${f}::Held back: this note failed the publishing checks`)
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `held=${list.join(' ')}\n`)
console.log(list.length ? `gate: held back ${list.join(', ')}` : 'gate: every note passed')
