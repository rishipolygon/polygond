// Sanity check on the fresh dashboard.json, printed in the deploy log:
// freshness of key series, the futures curves, COT, and the WTI CMA as the
// terminal computes it. Never fails the deploy.
import { readFileSync } from 'node:fs'
import { buildWtiCma } from '../../src/intel/wticma.js'

const d = JSON.parse(readFileSync(new URL('../../public/data/dashboard.json', import.meta.url), 'utf8'))
const S = d.series
const line = (...a) => console.log(...a)
line(`generated ${d.generated}`)
for (const k of ['wti', 'wti_f1', 'brent', 'henry_hub', 'ng_f1', 'wti_m1m4', 'usdcad_boc', 'cad_usd', 'wcs_wti']) {
  const s = S[k]
  line(`  ${k.padEnd(11)} ${s ? `${s.data.at(-1).join(' ')}  n=${s.data.length}${s.stale ? '  STALE' : ''}` : 'MISSING'}`)
}
for (const [k, f] of Object.entries(d.futures || {})) for (const c of f.curve) line(`  curve ${k} ${c.label.padEnd(12)} ${c.date} ${c.prices.join(' / ')}`)
line(`  cot ${d.cot?.markets?.length || 0} markets, week to ${d.cot?.markets?.[0]?.date}`)

const m = buildWtiCma(d)
if (!m) { line('CMA: no result'); process.exit(0) }
const c = m.current
line(`CMA ${c.label}: ${m.estimate ? 'ESTIMATE (spot)' : 'futures settles'}; as of ${m.asOf}`)
line(`  roll after ${c.roll}: ${c.leg1} ${c.leg1Price ?? '-'} x ${c.n1} / ${c.leg2} ${c.leg2Price ?? '-'} x ${c.n2}`)
line(`  settled ${c.settledDays}/${c.days}  MTD ${c.mtd?.toFixed(3)}  projected ${c.projected?.toFixed(3)}  C$ ${(c.projected * m.fx).toFixed(3)} @ ${m.fx} (${m.fxSource})`)
for (const r of c.rows.filter((r) => r.actual)) line(`    ${r.date} ${r.usd}`)
for (const h of m.history.slice(-3)) line(`  final ${h.label}: ${h.usd.toFixed(3)} (${h.days} days) C$ ${h.cad?.toFixed(3)}`)
for (const f of m.forward) line(`  forward ${f.label}: ${f.leg1} ${f.p1} x ${f.n1} + ${f.leg2} ${f.p2} x ${f.n2} = ${f.usd.toFixed(3)}`)
if (m.wcs) line(`  WCS est: diff ${m.wcs.diff} (${m.wcs.month})`)
