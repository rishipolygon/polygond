// Check on the fresh dashboard.json, run in the deploy workflow after `npm run data`.
// Prints freshness for every block and writes a summary to the Actions run page.
// On scheduled runs it fails the build (so the last good site stays live) when:
//   - the data job did not write a fresh file (it crashed), or
//   - more than 30% of series are stale, or
//   - Yahoo gave fewer than 8 fresh live quotes (a total outage keeps the old quotes, marked stale).
// Scheduled and manual runs fail. On pushes it only warns, so code changes can still ship.
import { readFileSync, appendFileSync } from 'node:fs'

const d = JSON.parse(readFileSync(new URL('../../public/data/dashboard.json', import.meta.url), 'utf8'))
const out = []
const line = (s) => { out.push(s); console.log(s) }
const warn = (s) => { line(`WARN  ${s}`); console.log(`::warning::${s}`) }
const fatal = []

const ageMin = (Date.now() - Date.parse(d.generated)) / 6e4
line(`generated ${d.generated} (${Math.round(ageMin)} min ago), schema ${d.schema ?? 1}`)
if (!(ageMin < 120) || d.schema !== 3) fatal.push('dashboard.json was not rebuilt by this run (the data job crashed)')

const S = Object.values(d.series || {})
for (const s of S) line(`  ${s.id.padEnd(12)} ${String(s.data?.at(-1)?.join(' ')).padEnd(22)} n=${String(s.data?.length).padEnd(5)}${s.stale ? ` STALE: ${s.staleReason || ''}` : ''}`)
const stale = S.filter((s) => s.stale)
if (S.length && stale.length / S.length > 0.3) fatal.push(`${stale.length} of ${S.length} series are stale`)
else if (stale.length) warn(`${stale.length} stale: ${stale.map((s) => s.id).join(', ')}`)

for (const v of Object.values(d.live || {})) line(`  live ${v.id.padEnd(6)} ${String(v.price).padEnd(10)} prev ${v.prev} ${v.time} ${v.symbol}${v.stale ? ' STALE' : ''}`)
if (!d.live?.wti) warn('no live WTI quote')
const freshLive = Object.values(d.live || {}).filter((v) => !v.stale && v.price != null)
if (freshLive.length < 8) fatal.push(`only ${freshLive.length} fresh live quotes (need 8): Yahoo failed`)
else if (d.live?.wti?.stale) warn('the live WTI quote is stale')
for (const v of Object.values(d.implied || {})) line(`  implied ${v.id.padEnd(6)} ${v.price ?? '—'} (${v.lo ?? ''}-${v.hi ?? ''})${v.stale ? ' STALE' : ''}`)
for (const [k, c] of Object.entries(d.futures || {})) line(`  curve ${k.padEnd(9)} ${c.points.map((p) => `${p.contract}:${p.price}`).join('  ')}`)
// daily settlements the page shows: latest closed session per curve, and how far the curve runs
for (const [k, c] of Object.entries(d.futures || {})) {
  const withHist = c.points.filter((p) => p.hist?.length), days = [...new Set(withHist.flatMap((p) => p.hist.map(([x]) => x)))].sort()
  line(`  settles ${k.padEnd(7)} ${withHist.length} of ${c.points.length} months with daily settles, ${days.at(0) ?? '—'} to ${days.at(-1) ?? '—'} · curve to ${c.points.at(-1)?.contract}${c.stale ? ' STALE' : ''} · betas ${c.points.filter((p) => p.beta != null).length}`)
  if (k === 'wti' && withHist.length < c.points.length * 0.9) warn(`wti: only ${withHist.length} of ${c.points.length} months carry daily settles`)
}
if (d.settlements) { const st = d.settlements
  for (const k of ['wti', 'brent', 'ng']) line(`  cme ${k.padEnd(10)} ${st[k] ? `${st[k].tradeDate}${st[k].stale ? ' STALE' : ''} · ${st[k].rows.length} months · front ${st[k].rows[0]?.month} settle ${st[k].rows[0]?.settle} OI ${st[k].rows[0]?.oi}${k === 'wti' ? ` · ${Object.keys(st[k].history || {}).length} days of history` : ''}` : 'not loaded'}`) }
for (const [k, c] of Object.entries(d.futures || {})) line(`  closes ${k.padEnd(8)} ${[...(c.expired || []).map((p) => `${p.contract} (expired)`), ...c.points.filter((p) => p.hist).map((p) => p.contract)].join(', ') || 'none'} · daily closes: ${[...(c.expired || []), ...c.points].filter((p) => p.hist).map((p) => `${p.contract.slice(0, 3)} ${p.hist.length}`).join(', ')}`)
line(`  storage week ${d.storage?.week}${d.storage?.stale ? ' STALE' : ''}; balance week ${d.balance?.week}${d.balance?.stale ? ' STALE' : ''}`)
line(`  cot ${d.cot?.markets?.length || 0} markets, week to ${d.cot?.markets?.[0]?.date}${d.cot?.stale ? ' STALE' : ''}`)
line(`  predictions ${d.predictions?.markets?.length || 0} markets${d.predictions?.stale ? ' STALE' : ''}`)
for (const e of d.errors || []) warn(e)
for (const w of d.warnings || []) line(`  note: ${w}`)

if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, '### Data check\n```\n' + out.join('\n') + '\n```\n' + (fatal.length ? `**Failed:** ${fatal.join('; ')}\n` : ''))
if (fatal.length) {
  for (const f of fatal) console.log(`::error::${f}`)
  if (['schedule', 'workflow_dispatch'].includes(process.env.GITHUB_EVENT_NAME)) process.exit(1)
}
