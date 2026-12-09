// Check the Hyperliquid live estimate against the Yahoo quotes just fetched.
// Runs in the data dry run; prints only, never fails the job.
import { readFileSync } from 'node:fs'
import { HL_COINS, hlNow, hlAt, estimate } from '../../src/intel/hl.js'

const d = JSON.parse(readFileSync(new URL('../../public/data/dashboard.json', import.meta.url)))
try {
  const now = await hlNow()
  console.log('Hyperliquid coins passing volume and oracle checks:', Object.keys(now).join(', ') || 'none')
  for (const [k, coin] of Object.entries(HL_COINS)) {
    const q = d.live?.[k], n = now[coin]
    if (!q || !n) { console.log(`  ${k.padEnd(6)} skipped (${!q ? 'no Yahoo quote' : 'Hyperliquid check failed'})`); continue }
    const anchor = await hlAt(coin, q.time)
    const est = estimate(q, n, anchor, coin)
    console.log(`  ${k.padEnd(6)} Yahoo ${q.price} @ ${q.time} | HL ${coin} anchor ${anchor} now ${n.mid} (basis ${(n.mid - q.price).toFixed(3)}) | estimate ${est} (move ${est == null ? '—' : (est - q.price).toFixed(3)})`)
  }
} catch (e) {
  console.log('Hyperliquid check failed:', e.message)
}
