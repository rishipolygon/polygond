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

// "Above X" ladder: rows, plus the implied median (where P(above) crosses 50%)
function ladder(list, unit, fmtStrike) {
  const rows = list
    .filter((m) => m.floor_strike != null)
    .map((m) => ({ strike: +m.floor_strike, p: r3(kProb(m)), prev: r3(kPrev(m)) }))
    .filter((r) => r.p != null)
    .sort((a, b) => a.strike - b.strike)
  let median = null
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i]
    if (a.p >= 0.5 && b.p < 0.5) { median = a.strike + ((a.p - 0.5) / (a.p - b.p || 1)) * (b.strike - a.strike); break }
  }
  // keep the informative middle of the ladder (4%..96%), at most 9 rows
  let mid = rows.filter((r) => r.p >= 0.04 && r.p <= 0.96)
  if (mid.length > 9) { const step = Math.ceil(mid.length / 9); mid = mid.filter((_, i) => i % step === 0) }
  const below = rows.length && rows[0].p < 0.5 ? rows[0].strike : null
  const above = rows.length && rows[rows.length - 1].p >= 0.5 ? rows[rows.length - 1].strike : null
  return { unit, below, above, median: median == null ? null : Math.round(median * 100) / 100, rows: mid.map((r) => ({ ...r, label: `Above ${fmtStrike(r.strike)}` })) }
}

const kUrl = (series) => `https://kalshi.com/markets/${series.toLowerCase()}`
const day = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })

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
        .filter((e) => !noise(e) && (!s.must || s.must.test(e.title || '')) && !e.closed && !seen.has(e.slug) && Date.parse(e.endDate) > Date.now())
        .sort((a, b) => (+b.volume || 0) - (+a.volume || 0)).slice(0, s.take)
      for (const e0 of evs) {
        seen.add(e0.slug)
        const [e] = await json(`${P}/events?slug=${encodeURIComponent(e0.slug)}`)
        const rows = (e?.markets || []).filter((m) => !m.closed && m.active !== false).map((m) => {
          let p = null
          try { p = +JSON.parse(m.outcomePrices)[0] } catch { p = null }
          return { label: m.groupItemTitle || m.question, p: r3(p), chg1d: r3(num(m.oneDayPriceChange)), vol: Math.round(+m.volume || 0) }
        }).filter((r) => r.p != null)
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

export async function predictions() {
  const [k, p] = await Promise.all([kalshi(), polymarket()])
  return { updated: new Date().toISOString(), markets: [...k, ...p] }
}
