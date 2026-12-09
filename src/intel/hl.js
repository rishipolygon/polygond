// Hyperliquid: free, keyless, CORS-open prices that trade 24/7. Its oil, gas,
// diesel, gold, S&P and euro contracts track the real markets but sit at a
// basis to the NYMEX/COMEX front month. So we do not show Hyperliquid's own
// price. We take its move since the last Yahoo quote and apply that move to
// the Yahoo price:  estimate = yahoo × (Hyperliquid now ÷ Hyperliquid at the Yahoo quote time).
// No React here, so the data job can run the same code as a check.

export const HL_API = 'https://api.hyperliquid.xyz/info'
export const HL_DEX = 'xyz'
// live key (Yahoo quote id) → Hyperliquid coin
export const HL_COINS = { wti: 'xyz:CL', brent: 'xyz:BRENTOIL', ng: 'xyz:NATGAS', ho: 'xyz:HO', gold: 'xyz:GOLD', spx: 'xyz:SP500', eur: 'xyz:EUR' }
const MIN_VOLUME = 250_000 // US$ traded in 24 h; quieter markets are left out
const MAX_MARK_ORACLE = 0.01 // mark more than 1% from the oracle: book is off, skip
// A move this large since the Yahoo quote is treated as bad data, per market (a roll or a bad print, not a real move)
const MAX_MOVE = { 'xyz:CL': 0.1, 'xyz:BRENTOIL': 0.1, 'xyz:NATGAS': 0.08, 'xyz:HO': 0.08, 'xyz:GOLD': 0.05, 'xyz:SP500': 0.05, 'xyz:EUR': 0.02 }
// Hyperliquid keeps about 3.5 days of 1-minute candles: an older Yahoo quote has no anchor
export const MAX_ANCHOR_AGE = 3 * 864e5

// —— CME hours and trade dates (New York time) ——
const NYF = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit' })
function nyParts(iso) {
  const o = {}
  for (const p of NYF.formatToParts(new Date(iso))) o[p.type] = p.value
  return { wd: o.weekday, h: +o.hour, ymd: `${o.year}-${o.month}-${o.day}` }
}
const addDays = (ymd, n) => { const d = new Date(ymd + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
// Globex is shut Friday 17:00 to Sunday 18:00 ET and 17:00 to 18:00 ET on other days
export function cmeOpen(iso) {
  const { wd, h } = nyParts(iso)
  return !(wd === 'Sat' || h === 17 || (wd === 'Fri' && h >= 17) || (wd === 'Sun' && h < 18))
}
// A trade after 18:00 ET belongs to the next day's session
export function tradeDay(iso) {
  const { h, ymd } = nyParts(iso)
  return h >= 18 ? addDays(ymd, 1) : ymd
}

// —— roll days: Hyperliquid and Yahoo may switch contract on different days ——
const isBD = (ymd) => { const w = new Date(ymd + 'T12:00:00Z').getUTCDay(); return w !== 0 && w !== 6 }
const bdAdd = (ymd, n) => { let d = ymd; const st = n < 0 ? -1 : 1; for (let i = 0; i < Math.abs(n); i++) { do d = addDays(d, st); while (!isBD(d)) } return d }
const bdBack = (ymd) => { let d = ymd; while (!isBD(d)) d = addDays(d, -1); return d }
const lastBD = (y, m) => bdBack(new Date(Date.UTC(y, m + 1, 0)).toISOString().slice(0, 10)) // m is 0-based
const bdIndex = (ymd) => { const days = Math.round((Date.parse(ymd + 'T12:00:00Z') - Date.parse('2000-01-03T12:00:00Z')) / 864e5); return Math.floor(days / 7) * 5 + Math.min(((days % 7) + 7) % 7, 4) }
const near = (a, b) => Math.abs(bdIndex(a) - bdIndex(b)) <= 1
export function rollDay(coin, ymd) {
  const y = +ymd.slice(0, 4), m = +ymd.slice(5, 7) - 1
  if (coin === 'xyz:CL') { // 3 business days before the 25th (or the business day before it)
    return [m - 1, m, m + 1].some((k) => { const yy = y + Math.floor(k / 12), mm = ((k % 12) + 12) % 12; return near(ymd, bdAdd(bdBack(`${yy}-${String(mm + 1).padStart(2, '0')}-25`), -3)) })
  }
  if (coin === 'xyz:NATGAS') { // 3 business days before the first of the month
    return [m, m + 1].some((k) => { const yy = y + Math.floor(k / 12), mm = k % 12; return near(ymd, bdAdd(`${yy}-${String(mm + 1).padStart(2, '0')}-01`, -3)) })
  }
  if (coin === 'xyz:BRENTOIL' || coin === 'xyz:HO') { // last business day of the month
    return [m - 1, m].some((k) => { const yy = y + Math.floor(k / 12), mm = ((k % 12) + 12) % 12; return near(ymd, lastBD(yy, mm)) })
  }
  return false
}

async function post(body, fetchImpl = fetch) {
  const r = await fetchImpl(HL_API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout?.(5000) })
  if (!r.ok) throw new Error(`Hyperliquid ${r.status}`)
  return r.json()
}

// Volume and oracle checks need the heavy call (weight 20 against Hyperliquid's per-IP limit), so it runs once
// a minute and is kept. The 3-second poll is allMids (weight 2).
let checks = { at: 0, ok: {} }
async function refreshChecks(fetchImpl) {
  if (Date.now() - checks.at < 60_000) return checks.ok
  const [meta, ctxs] = await post({ type: 'metaAndAssetCtxs', dex: HL_DEX }, fetchImpl)
  const want = new Set(Object.values(HL_COINS)), ok = {}
  meta.universe.forEach((u, i) => {
    if (!want.has(u.name)) return
    const c = ctxs[i] || {}
    const mark = +c.markPx, oracle = +c.oraclePx, vol = +c.dayNtlVlm
    ok[u.name] = mark > 0 && vol >= MIN_VOLUME && !(oracle > 0 && Math.abs(mark / oracle - 1) > MAX_MARK_ORACLE) ? { mark, oracle, vol } : null
  })
  checks = { at: Date.now(), ok }
  return ok
}

// Current mid for each coin we use. A coin that failed the volume or oracle check is left out.
export async function hlNow(fetchImpl) {
  const [mids, ok] = await Promise.all([post({ type: 'allMids', dex: HL_DEX }, fetchImpl), refreshChecks(fetchImpl)])
  const out = {}
  for (const coin of Object.values(HL_COINS)) {
    const mid = +mids[coin]
    if (mid > 0 && ok[coin]) out[coin] = { mid, ...ok[coin] }
  }
  return out
}

// Hyperliquid price at a past moment: the close of the last 1-minute candle
// that started at or before it. Yahoo's quote time is the start of its last
// 5-minute bar and the price is the latest trade in that bar, so we read
// Hyperliquid 4 minutes after it (not past now).
export async function hlAt(coin, iso, fetchImpl) {
  const t0 = Date.parse(iso)
  if (!t0) return null
  const t = Math.min(t0 + 4 * 6e4, Date.now())
  const rows = await post({ type: 'candleSnapshot', req: { coin, interval: '1m', startTime: t - 30 * 6e4, endTime: t + 6e4 } }, fetchImpl)
  if (!Array.isArray(rows) || !rows.length) return null
  const before = rows.filter((r) => r.t <= t)
  const row = before.length ? before.at(-1) : rows[0]
  const v = +(before.length ? row.c : row.o)
  return v > 0 ? v : null
}

// Yahoo quote + Hyperliquid move → estimated live quote, or null.
// The result is rounded to the market's own tick (gas and fuels 3 decimals, FX 4).
export function estimate(q, now, anchor, coin) {
  if (!q?.price || !now?.mid || !anchor) return null
  const r = now.mid / anchor
  if (!(Math.abs(r - 1) <= (MAX_MOVE[coin] ?? 0.05))) return null
  const d = /per/.test(q.unit || '') ? 4 : q.unit === 'US$/MMBtu' || q.unit === 'US$/gal' ? 3 : 2
  const price = q.price * r
  return Math.round(price * 10 ** d) / 10 ** d
}

// Put the estimates into the data's live quotes. Everything downstream
// (strip, charts, compare, spreads) then uses them.
export function applyHL(raw, hl) {
  if (!raw?.live || !hl?.at || !Object.keys(hl.est).length || !cmeOpen(hl.at)) return raw
  const live = { ...raw.live }
  for (const [k, e] of Object.entries(hl.est)) {
    const q = live[k]
    if (!q) continue
    const chg = q.prev != null ? e.price - q.prev : null
    live[k] = {
      ...q, price: e.price, time: hl.at,
      chg, chgPct: chg != null && q.prev ? (chg / q.prev) * 100 : null,
      high: q.high != null ? Math.max(q.high, e.price) : q.high, low: q.low != null ? Math.min(q.low, e.price) : q.low,
      path: q.path?.length ? [...q.path, [hl.at, e.price]] : q.path,
      hl: { coin: e.coin, mid: e.mid, anchor: e.anchor, base: q.price, baseTime: q.time },
    }
  }
  return { ...raw, live }
}
