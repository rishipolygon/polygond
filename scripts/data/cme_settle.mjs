// CME Group end-of-day settlements (public settlements page data, cmegroup.com).
// Official settle, open, high, low, volume and open interest per contract month, by trade date.
// - Latest published trade date for WTI (CL), Brent last-day financial (BZ) and Henry Hub (NG).
// - Daily WTI settles from the first of last month, for calendar-month averages. Days already
//   in the previous dashboard.json are kept, so a normal run makes only a few requests.
// Requests are spaced and use the same honest user agent as the rest of the data job.

const BASE = 'https://www.cmegroup.com/CmeWS/mvc/Settlements/Futures/Settlements'
export const CME_PRODUCTS = { wti: { id: 425, root: 'CL', name: 'WTI crude oil (NYMEX CL)' }, brent: { id: 424, root: 'BZ', name: 'Brent last day financial (NYMEX BZ)' }, ng: { id: 444, root: 'NG', name: 'Henry Hub natural gas (NYMEX NG)' } }
const MON = { JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5, JLY: 6, JUL: 6, AUG: 7, SEP: 8, OCT: 9, NOV: 10, DEC: 11 }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
// "81.59", "81.59B", "+.35", "-1.02", "191,233", "-", "UNCH"
const num = (s) => { if (s == null) return null; const t = String(s).replace(/,/g, '').replace(/[A-Za-z]+$/, '').trim(); if (!t || t === '-' ) return null; const v = +t; return Number.isFinite(v) ? v : null }
const mdy = (ymd) => `${ymd.slice(5, 7)}/${ymd.slice(8, 10)}/${ymd.slice(0, 4)}`

export function parseMonth(s) {
  const m = /^([A-Z]{3})\s+(\d{2})$/.exec(String(s || '').trim().toUpperCase())
  if (!m || !(m[1] in MON)) return null
  return (2000 + +m[2]) * 12 + MON[m[1]]
}

async function day(ua, product, ymd) {
  const url = `${BASE}/${product}/FUT?strategy=DEFAULT&tradeDate=${encodeURIComponent(mdy(ymd))}&pageSize=500`
  const res = await fetch(url, { headers: { 'User-Agent': ua, Accept: 'application/json' }, signal: AbortSignal.timeout(20000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const j = await res.json()
  const rows = (j.settlements || []).map((r) => ({
    ym: parseMonth(r.month), month: r.month, open: num(r.open), high: num(r.high), low: num(r.low), last: num(r.last),
    change: num(r.change), settle: num(r.settle), volume: num(r.volume), oi: num(r.openInterest),
  })).filter((r) => r.ym != null && r.settle != null)
  return { rows, final: /final/i.test(j.settlementType || j.updateTime || '') || null, updated: j.updateTime || null }
}

// tradingDays: list of YYYY-MM-DD trading days, oldest first, ending today (New York)
export async function cmeSettlements({ ua, tradingDays, previous }) {
  const out = { source: { name: 'CME Group settlements', url: 'https://www.cmegroup.com/markets/energy/crude-oil/light-sweet-crude.settlements.html' }, errors: [] }
  const days = [...tradingDays].reverse() // newest first
  for (const [k, p] of Object.entries(CME_PRODUCTS)) {
    try {
      // newest trade date that has settlements (today's appear after the 14:30 ET settlement)
      let got = null
      for (const d of days.slice(0, 4)) {
        const r = await day(ua, p.id, d); await sleep(700)
        if (r.rows.length) { got = { tradeDate: d, ...r }; break }
      }
      if (!got) throw new Error('no settlements in the last 4 trading days')
      out[k] = { name: p.name, tradeDate: got.tradeDate, updated: got.updated, rows: got.rows.slice(0, 40) }
    } catch (e) {
      out.errors.push(`${k}: ${e.message}`)
      const prev = previous?.[k]
      if (prev?.rows?.length) out[k] = { ...prev, stale: true }
    }
  }
  // WTI daily settles for the calendar-month averages: prompt months only
  if (out.wti?.rows?.length) {
    const hist = { ...(previous?.wti?.history || {}) }
    const keep = new Set(tradingDays)
    for (const d of Object.keys(hist)) if (!keep.has(d)) delete hist[d]
    const slim = (rows) => rows.filter((r) => r.ym != null).slice(0, 4).map((r) => [r.ym, r.settle])
    if (!out.wti.stale) hist[out.wti.tradeDate] = slim(out.wti.rows)
    let n = 0
    for (const d of tradingDays) {
      if (hist[d] || d >= (out.wti.tradeDate || '')) continue
      if (n++ >= 30) break
      try { const r = await day(ua, CME_PRODUCTS.wti.id, d); if (r.rows.length) hist[d] = slim(r.rows) } catch (e) { out.errors.push(`wti ${d}: ${e.message}`); break }
      await sleep(700)
    }
    out.wti.history = Object.fromEntries(Object.entries(hist).sort(([a], [b]) => (a < b ? -1 : 1)))
  }
  return out
}
