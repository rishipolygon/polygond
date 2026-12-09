// Prediction markets for the Polygon Intel terminal. Public, key-free APIs:
//   Kalshi     https://api.elections.kalshi.com/trade-api/v2
//   Polymarket https://gamma-api.polymarket.com
// Prices are probabilities (0-1). We keep only what a desk would watch:
// oil, gasoline, natural gas, the Fed, inflation and recession.

const UA = 'PolygonDigitalData/1.0 (+https://polygond.com/polygon-intel)'
async function json(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Encoding': 'gzip' }, signal: AbortSignal.timeout(45000) })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.json()
}
const num = (v) => (v == null || v === '' ? null : +v)
const r3 = (v) => (v == null || Number.isNaN(v) ? null : Math.round(v * 1000) / 1000)

// —— Kalshi ——
const K = 'https://api.elections.kalshi.com/trade-api/v2'
function kProb(m) {
  const bid = num(m.yes_bid_dollars), ask = num(m.yes_ask_dollars), last = num(m.last_price_dollars)
  if (bid != null && ask != null && ask > 0 && ask - bid <= 0.15) return (bid + ask) / 2
  return last ?? bid ?? null
}
const kPrev = (m) => num(m.previous_price_dollars)

async function kSeries(series, pick) {
  const d = await json(`${K}/markets?series_ticker=${series}&status=open&limit=200`)
  const ms = d.markets || []
  if (!ms.length) throw new Error(`kalshi ${series}: no open markets`)
  const byEvent = new Map()
  for (const m of ms) {
    if (!byEvent.has(m.event_ticker)) byEvent.set(m.event_ticker, [])
    byEvent.get(m.event_ticker).push(m)
  }
  // the nearest event: earliest close
  const evs = [...byEvent.entries()].sort((a, b) => Date.parse(a[1][0].close_time) - Date.parse(b[1][0].close_time))
  const [ev, list] = pick === 'last' ? evs[evs.length - 1] : evs[0]
  return { ev, list }
}

// Kalshi ladders come in two shapes:
//   "greater": one market per strike, P(settle > strike)
//   buckets:   "less" / "between" / "greater" ranges that add up to 1 (e.g. KXWTIW)
// Both become one curve of P(above strike), forced to fall as the strike rises.
function aboveCurve(list, maxSpread = 1) {
  const quote = (m) => {
    const bid = num(m.yes_bid_dollars), ask = num(m.yes_ask_dollars)
    if (bid == null || ask == null || ask <= 0 || ask - bid > maxSpread) return null
    return (bid + ask) / 2
  }
  const types = new Set(list.map((m) => m.strike_type))
  let pts
  if (types.has('between') || types.has('less')) {
    // buckets: P(above floor of bucket k) = sum of the buckets at or above it
    const bk = list.map((m) => ({ lo: m.strike_type === 'less' ? -Infinity : +m.floor_strike, p: quote(m) ?? kProb(m), prev: kPrev(m) }))
      .filter((r) => r.p != null).sort((x, y) => x.lo - y.lo)
    const tot = bk.reduce((t, r) => t + r.p, 0)
    if (!(tot > 0)) return []
    let acc = 0, accPrev = 0, havePrev = bk.every((r) => r.prev != null)
    const totPrev = havePrev ? bk.reduce((t, r) => t + r.prev, 0) : 0
    pts = []
    for (let i = bk.length - 1; i >= 0; i--) {
      acc += bk[i].p; accPrev += bk[i].prev ?? 0
      if (Number.isFinite(bk[i].lo)) pts.push({ strike: bk[i].lo, p: acc / tot, prev: havePrev && totPrev > 0 ? accPrev / totPrev : null })
    }
    pts.reverse()
  } else {
    pts = list.filter((m) => m.floor_strike != null)
      .map((m) => ({ strike: +m.floor_strike, p: maxSpread < 1 ? quote(m) : kProb(m), prev: kPrev(m) }))
      .filter((r) => r.p != null).sort((x, y) => x.strike - y.strike)
  }
  // pool adjacent violators: P(above) may not rise with the strike
  const blocks = []
  for (const r of pts) {
    blocks.push({ s: r.p, n: 1, items: [r] })
    while (blocks.length > 1 && blocks.at(-2).s / blocks.at(-2).n < blocks.at(-1).s / blocks.at(-1).n) {
      const b = blocks.pop(), a = blocks.at(-1); a.s += b.s; a.n += b.n; a.items.push(...b.items)
    }
  }
  return blocks.flatMap((b) => b.items.map((r) => ({ ...r, p: b.s / b.n })))
}

// strike where P(above) crosses q (0.5 = median), by straight-line interpolation
function quantile(rows, q) {
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i]
    if (a.p >= q && b.p < q) return a.strike + ((a.p - q) / (a.p - b.p || 1)) * (b.strike - a.strike)
  }
  return null
}

function ladder(list, unit, fmtStrike) {
  const rows = aboveCurve(list).map((r) => ({ ...r, p: r3(r.p), prev: r3(r.prev) }))
  const median = quantile(rows, 0.5)
  // keep the informative middle of the ladder (4%..96%), at most 9 rows
  let mid = rows.filter((r) => r.p >= 0.04 && r.p <= 0.96)
  if (mid.length > 9) { const step = Math.ceil(mid.length / 9); mid = mid.filter((_, i) => i % step === 0) }
  const below = rows.length && rows[0].p < 0.5 ? rows[0].strike : null
  const above = rows.length && rows[rows.length - 1].p >= 0.5 ? rows[rows.length - 1].strike : null
  return { unit, below, above, median: median == null ? null : Math.round(median * 100) / 100, rows: mid.map((r) => ({ ...r, label: `Above ${fmtStrike(r.strike)}` })) }
}

const kUrl = (series) => `https://kalshi.com/markets/${series.toLowerCase()}`
// Kalshi closes at e.g. 04:59 UTC for an Eastern-time day: name the day in New York time
const day = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/New_York' })

const KALSHI = [
  { id: 'k_wti', series: 'KXWTIW', group: 'Oil', kind: 'ladder', title: (m) => `WTI settle on ${day(m.close_time)}`, unit: 'US$/bbl', fs: (v) => `$${v.toFixed(2)}` },
  { id: 'k_gas', series: 'KXAAAGASM', group: 'Oil', kind: 'ladder', title: (m) => `US gasoline (AAA) on ${day(m.close_time)}`, unit: 'US$/gal', fs: (v) => `$${v.toFixed(2)}` },
  { id: 'k_fed', series: 'KXFEDDECISION', group: 'Rates', kind: 'outcomes', title: (m) => `Fed decision, ${m.event_ticker.split('-')[1]}` },
  { id: 'k_cpi', series: 'KXCPI', group: 'Inflation', kind: 'ladder', title: (m) => `CPI month on month, ${m.event_ticker.split('-')[1]}`, unit: '%', fs: (v) => `${v}%` },
  { id: 'k_rec', series: 'KXRECSSNBER', group: 'Growth', kind: 'binary', pick: 'last', title: (m) => (m.title || 'US recession').replace(/^Will there be an? /i, 'US ').replace(/\?$/, '') },
]

async function kalshi() {
  const out = []
  for (const k of KALSHI) {
    try {
      const { ev, list } = await kSeries(k.series, k.pick)
      const base = { id: k.id, venue: 'Kalshi', group: k.group, title: k.title(list[0]), closes: list[0].close_time, url: kUrl(k.series), event: ev }
      if (k.kind === 'ladder') out.push({ ...base, kind: 'ladder', ...ladder(list, k.unit, k.fs) })
      else if (k.kind === 'outcomes') {
        const rows = list.map((m) => ({ label: m.yes_sub_title || m.ticker, p: r3(kProb(m)), prev: r3(kPrev(m)) }))
          .filter((r) => r.p != null).sort((a, b) => b.p - a.p)
        out.push({ ...base, kind: 'outcomes', rows })
      } else {
        const m = list[0]
        out.push({ ...base, kind: 'binary', rows: [{ label: 'Yes', p: r3(kProb(m)), prev: r3(kPrev(m)) }] })
      }
    } catch (e) { out.push({ id: k.id, venue: 'Kalshi', error: e.message }) }
  }
  return out
}

// —— Polymarket ——
const P = 'https://gamma-api.polymarket.com'
const POLY = [
  { group: 'Rates', q: 'Fed decision', take: 1, must: /fed/i },
  { group: 'Growth', q: 'US recession', take: 1, must: /recession/i },
  { group: 'Oil', q: 'crude oil', take: 2, must: /crude|oil|wti|brent/i },
  { group: 'Gas', q: 'natural gas', take: 1, must: /natural gas|\bNG\b/i },
  { group: 'Oil', q: 'OPEC', take: 1, must: /opec/i },
]
const noise = (e) => /up-?or-?down|updown/i.test(e.slug || '')

async function polymarket() {
  const seen = new Set(), out = []
  for (const s of POLY) {
    try {
      const d = await json(`${P}/public-search?q=${encodeURIComponent(s.q)}&limit_per_type=12&events_status=active`)
      const evs = (d.events || [])
        // thin markets are noise: at least $25k traded
        .filter((e) => !noise(e) && (!s.must || s.must.test(e.title || '')) && !e.closed && !seen.has(e.slug) && Date.parse(e.endDate) > Date.now() && (+e.volume || 0) >= 25000)
        .sort((a, b) => (+b.volume || 0) - (+a.volume || 0)).slice(0, s.take)
      for (const e0 of evs) {
        seen.add(e0.slug)
        const [e] = await json(`${P}/events?slug=${encodeURIComponent(e0.slug)}`)
        const rows = (e?.markets || []).filter((m) => !m.closed && m.active !== false).map((m) => {
          let p = null
          try { p = +JSON.parse(m.outcomePrices)[0] } catch { p = null }
          return { label: m.groupItemTitle || m.question, p: r3(p), chg1d: r3(num(m.oneDayPriceChange)), vol: Math.round(+m.volume || 0) }
        }).filter((r) => r.p != null && (r.vol >= 1000 || (e?.markets || []).length === 1))
        if (!rows.length) continue
        const binary = rows.length === 1
        out.push({
          id: `p_${e.slug}`.slice(0, 80), venue: 'Polymarket', group: s.group, title: e.title, closes: e.endDate,
          url: `https://polymarket.com/event/${e.slug}`, volume: Math.round(+e.volume || 0),
          kind: binary ? 'binary' : 'outcomes',
          rows: binary ? [{ ...rows[0], label: 'Yes' }] : rows.sort((a, b) => b.p - a.p).slice(0, 6),
        })
      }
    } catch (e) { out.push({ id: `p_${s.q}`, venue: 'Polymarket', error: e.message }) }
  }
  return out
}

// —— Market-implied prices from Kalshi price ladders ——
// The strike where P(settle above) crosses 50% is the market's median for the
// next settlement: in effect a live read of the front-month price, refreshed
// every data run. Only tight quotes count; a thin ladder gives no number.
const MONTHS = { F: 'Jan', G: 'Feb', H: 'Mar', J: 'Apr', K: 'May', M: 'Jun', N: 'Jul', Q: 'Aug', U: 'Sep', V: 'Oct', X: 'Nov', Z: 'Dec' }
function contractName(cs) {
  const t = cs?.front_month_contract
  const m = t && /(\d{2})([FGHJKMNQUVXZ])/.exec(t)
  return m ? `${MONTHS[m[2]]} 20${m[1]}${/ICE/i.test(t) ? ' (ICE)' : ''}` : null
}
const IMPLIED = [
  { id: 'wti', label: 'WTI crude, front month', unit: 'US$/bbl', d: 2, series: ['KXWTI', 'KXWTIW'], settles: 'ICE WTI futures settlement' },
  { id: 'brent', label: 'Brent crude, front month', unit: 'US$/bbl', d: 2, series: ['KXBRENTD', 'KXBRENTW'], settles: 'Pyth Brent reference price' },
  { id: 'ng', label: 'Henry Hub natural gas, front month', unit: 'US$/MMBtu', d: 3, series: ['KXNATGASD', 'KXNATGASW'], settles: 'Pyth natural gas reference price' },
]
async function impliedOne(c) {
  const tried = []
  for (const series of c.series) {
    try {
      const d = await json(`${K}/markets?series_ticker=${series}&status=open&limit=500`)
      const byEvent = new Map()
      for (const m of d.markets || []) {
        if (Date.parse(m.close_time) <= Date.now()) continue
        if (!byEvent.has(m.event_ticker)) byEvent.set(m.event_ticker, [])
        byEvent.get(m.event_ticker).push(m)
      }
      const evs = [...byEvent.values()].sort((a, b) => Date.parse(a[0].close_time) - Date.parse(b[0].close_time))
      for (const list of evs) {
        const bucket = list.some((m) => m.strike_type === 'between')
        const rows = aboveCurve(list, bucket ? 1 : 0.06)
        const mid = quantile(rows, 0.5), lo = quantile(rows, 0.75), hi = quantile(rows, 0.25)
        const liquid = rows.filter((r) => r.p > 0.08 && r.p < 0.92).length
        if (mid == null || lo == null || hi == null || liquid < 2 || (hi - lo) / mid > 0.12) { tried.push(`${list[0].event_ticker}: too thin`); continue }
        const k = 10 ** c.d, rd = (v) => Math.round(v * k) / k
        const vol = list.reduce((t, m) => t + (+m.volume_fp || +m.volume || 0), 0)
        return {
          id: c.id, label: c.label, unit: c.unit, price: rd(mid), lo: rd(lo), hi: rd(hi),
          settles: list[0].close_time, settlesOn: c.settles, contract: contractName(list[0].custom_strike),
          event: list[0].event_ticker, volume: Math.round(vol), asOf: new Date().toISOString(),
          url: kUrl(series), source: { name: 'Kalshi price ladder (market-implied)', url: kUrl(series) },
        }
      }
      if (!evs.length) tried.push(`${series}: no open markets`)
    } catch (e) { tried.push(`${series}: ${e.message}`) }
  }
  return { id: c.id, error: tried.join('; ') || 'no ladder' }
}
export async function implied(previous = {}) {
  const out = {}
  for (const c of IMPLIED) {
    const r = await impliedOne(c)
    const old = previous?.[c.id]
    // keep a short intraday record: one point per run, 10 days
    const cut = Date.now() - 10 * 864e5
    const hist = (old?.hist || []).filter(([t]) => Date.parse(t) > cut)
    if (r.error) { out[c.id] = old ? { ...old, stale: true, error: r.error, hist } : r; continue }
    hist.push([r.asOf, r.price])
    out[c.id] = { ...r, stale: false, hist }
  }
  return out
}

export async function predictions() {
  const [k, p] = await Promise.all([kalshi(), polymarket()])
  return { updated: new Date().toISOString(), markets: [...k, ...p] }
}
