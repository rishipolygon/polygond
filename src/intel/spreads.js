// Spreads, worked out in the browser from the live prices on the dashboard.
// Each one is a formula over live quotes (data.live, where the front months of WTI, Brent and gas
// move every 3 seconds) or over the live curve (cme.js liveCurve). The same formula on each leg's
// prior settlement gives the spread at the last settle, so the change is like for like.
// No React here.
import { liveCurve, calSpreads, keyShort } from './cme.js'
import { rollDay, tradeDay } from './hl.js'

export const MWH_PER_MMBTU = 3.412142 // MMBtu in one MWh
const GAL = 42 // US gallons per barrel
const fresh = (q) => q && !q.stale && q.price != null && q.time && Date.now() - Date.parse(q.time) < 4 * 864e5
const ROLL = { wti: 'xyz:CL', brent: 'xyz:BRENTOIL', ng: 'xyz:NATGAS' }

// The three live curves, built once per tick
export function liveCurves(data) {
  const out = {}, day = tradeDay(new Date().toISOString())
  for (const k of ['wti', 'brent', 'ng']) {
    const c = data?.futures?.[k]
    if (!c?.points?.length || c.points[0].ym == null) continue
    const lc = liveCurve(c, data.live?.[k], rollDay(ROLL[k], day))
    if (lc) out[k] = lc
  }
  return out
}

// f: the formula over the legs' prices, in order. series: the dashboard series this spread is the latest point of.
const DEFS = [
  { id: 'brent_wti', group: 'Crude', name: 'Brent – WTI', note: 'front months as listed', unit: 'US$/bbl', legs: ['brent', 'wti'], formula: 'Brent − WTI', f: (b, w) => b - w, series: 'brent_wti_f' },
  { id: 'crack_321', group: 'Products', name: '3-2-1 crack', note: 'refining margin', unit: 'US$/bbl', legs: ['rb', 'ho', 'wti'], formula: '(2 × RBOB + ULSD) × 42 ÷ 3 − WTI', f: (r, h, w) => ((2 * r + h) * GAL) / 3 - w, series: 'crack_321f' },
  { id: 'rb_crack', group: 'Products', name: 'Gasoline crack', note: 'RBOB against WTI', unit: 'US$/bbl', legs: ['rb', 'wti'], formula: 'RBOB × 42 − WTI', f: (r, w) => r * GAL - w },
  { id: 'ho_crack', group: 'Products', name: 'Diesel crack', note: 'ULSD against WTI', unit: 'US$/bbl', legs: ['ho', 'wti'], formula: 'ULSD × 42 − WTI', f: (h, w) => h * GAL - w },
  { id: 'ho_rb', group: 'Products', name: 'Diesel – gasoline', note: 'ULSD against RBOB', unit: 'US$/bbl', legs: ['ho', 'rb'], formula: '(ULSD − RBOB) × 42', f: (h, r) => (h - r) * GAL },
  { id: 'ttf_usd', group: 'Gas', name: 'TTF in US$', note: 'European gas, front month', unit: 'US$/MMBtu', legs: ['ttf', 'eur'], formula: 'TTF (€/MWh) × EUR/USD ÷ 3.412', f: (t, e) => (t * e) / MWH_PER_MMBTU, series: 'ttf_usd', level: true },
  { id: 'ttf_hh', group: 'Gas', name: 'TTF – Henry Hub', note: 'transatlantic gas spread', unit: 'US$/MMBtu', legs: ['ttf', 'eur', 'ng'], formula: 'TTF × EUR/USD ÷ 3.412 − Henry Hub', f: (t, e, n) => (t * e) / MWH_PER_MMBTU - n, series: 'ttf_hh' },
]

// One clock for a spread: 'live' when every leg that can be live is on the 3-second feed
function clock(qs) {
  const times = qs.map((q) => q.time).filter(Boolean).sort()
  return { hl: qs.some((q) => q.hl), allHl: qs.every((q) => q.hl), oldest: times[0] || null, newest: times.at(-1) || null }
}

// → [{ id, group, name, note, unit, value, settle, chg, formula, legs: [{ code, price, hl, time }], hl, oldest, series }]
export function liveSpreads(data, curves = liveCurves(data)) {
  const L = data?.live || {}, out = []
  for (const d of DEFS) {
    const qs = d.legs.map((k) => L[k])
    if (!qs.every(fresh)) continue
    const value = d.f(...qs.map((q) => q.price))
    // Prior settle of each leg. For WTI, Brent and gas it is the settle of the contract the quote is
    // on now (matched on the curve): Yahoo's own "previous close" can be the month before after a roll.
    const month = d.legs.map((k) => curves[k]?.anchor || null)
    const prevs = qs.map((q, i) => month[i]?.settle ?? q.prev)
    const settle = prevs.every((v) => v != null) ? d.f(...prevs) : null
    if (!Number.isFinite(value)) continue
    out.push({
      ...d, f: undefined, value, settle, chg: settle == null ? null : value - settle,
      legs: qs.map((q, i) => ({ code: `${q.tick || q.code}${month[i] ? ` ${keyShort(month[i].ym)}` : ''}`, price: q.price, unit: q.unit, hl: Boolean(q.hl), time: q.time })),
      ...clock(qs), hlRef: qs.find((q) => q.hl)?.hl || null,
    })
  }
  // same delivery month: Brent's front month against the WTI contract for that month (the arb, not the headline)
  const b0 = curves.brent?.points[0], w = b0 && curves.wti?.by.get(b0.ym)
  if (b0 && w) {
    out.splice(1, 0, {
      id: 'brent_wti_m', group: 'Crude', name: 'Brent – WTI, same month', note: `both ${keyShort(b0.ym)}`, unit: 'US$/bbl',
      value: b0.live - w.live, settle: b0.settle != null && w.settle != null ? b0.settle - w.settle : null,
      chg: b0.settle != null && w.settle != null ? b0.live - w.live - (b0.settle - w.settle) : null,
      formula: `Brent ${keyShort(b0.ym)} − WTI ${keyShort(w.ym)}`,
      legs: [{ code: `BZ ${keyShort(b0.ym)}`, price: b0.live, basis: b0.basis }, { code: `CL ${keyShort(w.ym)}`, price: w.live, basis: w.basis }],
      hl: curves.brent.hl || curves.wti.hl, allHl: curves.brent.hl && curves.wti.hl, curve: true,
    })
  }
  // calendar spreads off each live curve
  const NAME = { wti: 'WTI', brent: 'Brent', ng: 'Henry Hub' }, GROUP = { wti: 'Crude', brent: 'Crude', ng: 'Gas' }
  for (const k of ['wti', 'brent', 'ng']) {
    const lc = curves[k]
    for (const s of calSpreads(lc)) {
      out.push({
        id: `${k}_${s.id}`, group: GROUP[k], cal: k, name: `${NAME[k]} ${s.label}`, note: s.id.startsWith('m1') ? `${s.id.replace('m1m', 'M1–M')}` : 'calendar spread', unit: s.unit,
        value: s.value, settle: s.settle, chg: s.settle == null ? null : s.value - s.settle, formula: s.formula, legs: s.legs,
        hl: lc.hl, allHl: lc.hl && s.legs.every((l) => l.basis !== 'model'), curve: true,
      })
    }
  }
  return out
}
