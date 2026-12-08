// Sanity check on the fresh dashboard.json, printed in the deploy log:
// freshness of key series, the futures curves and COT. Never fails the deploy.
import { readFileSync } from 'node:fs'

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
