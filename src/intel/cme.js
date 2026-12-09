// NYMEX calendar and WTI calendar-month averages.
// - US exchange holidays (days with no NYMEX settlement), trading days, contract expiry.
// - Each calendar month averages its prompt WTI contract day by day: the contract for
//   delivery next month until that contract expires (in this month), then the one after.
//   This is the standard calendar-month average that Canadian crude (WCS and grades)
//   prices against, plus or minus a differential.
// Holidays follow the standard rules; a one-off exchange closure would need adding by hand.

const pad = (n) => String(n).padStart(2, '0')
const toYmd = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
const D = (y, m, d) => new Date(Date.UTC(y, m - 1, d)) // m is 1-12
const addDays = (d, n) => new Date(d.getTime() + n * 864e5)

function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451)
  const mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1
  return D(y, mo, da)
}
// n-th weekday (0 = Sunday … 6 = Saturday) of a month; n = -1 for the last
function nth(y, m, wd, n) {
  if (n > 0) { const f = D(y, m, 1); return addDays(f, ((wd - f.getUTCDay() + 7) % 7) + (n - 1) * 7) }
  const l = D(y, m + 1, 0)
  return addDays(l, -((l.getUTCDay() - wd + 7) % 7))
}
const obs = (d) => (d.getUTCDay() === 6 ? addDays(d, -1) : d.getUTCDay() === 0 ? addDays(d, 1) : d)
const HOL = new Map()
export function holidays(y) {
  if (!HOL.has(y)) {
    const ny = D(y, 1, 1)
    HOL.set(y, new Set([
      ny.getUTCDay() === 0 ? D(y, 1, 2) : ny, // a Saturday New Year is not moved
      nth(y, 1, 1, 3), nth(y, 2, 1, 3), addDays(easter(y), -2), nth(y, 5, 1, -1),
      obs(D(y, 6, 19)), obs(D(y, 7, 4)), nth(y, 9, 1, 1), nth(y, 11, 4, 4), obs(D(y, 12, 25)),
    ].map(toYmd)))
  }
  return HOL.get(y)
}
export function isTradingDay(ymd) {
  const d = new Date(ymd + 'T00:00:00Z'), w = d.getUTCDay()
  return w !== 0 && w !== 6 && !holidays(d.getUTCFullYear()).has(ymd)
}
export function tradingDays(y, m) {
  const out = []
  for (let d = D(y, m, 1); d.getUTCMonth() === m - 1; d = addDays(d, 1)) { const s = toYmd(d); if (isTradingDay(s)) out.push(s) }
  return out
}
const back = (ymd, n) => { let d = new Date(ymd + 'T00:00:00Z'); while (n > 0) { d = addDays(d, -1); if (isTradingDay(toYmd(d))) n-- } return toYmd(d) }
// WTI (CL) last trading day for delivery month m of year y: 3 trading days before the 25th of
// the month before (or before the last trading day before the 25th, if the 25th is not one)
export function clExpiry(y, m) {
  let base = D(y, m - 1, 25)
  while (!isTradingDay(toYmd(base))) base = addDays(base, -1)
  return back(toYmd(base), 3)
}

// contract key: year × 12 + month index (0-11), as the data job writes it
export const keyOf = (y, m) => y * 12 + (m - 1)
export const keyName = (k) => `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][k % 12]} ${Math.floor(k / 12)}`
export const keyShort = (k) => `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][k % 12]} '${String(Math.floor(k / 12)).slice(2)}`

// Which contract prices each trading day of calendar month (y, m)
export function monthPlan(y, m) {
  const near = keyOf(y, m) + 1 // delivery next month
  const ny = Math.floor(near / 12), nm = (near % 12) + 1
  const expiry = clExpiry(ny, nm)
  const days = tradingDays(y, m).map((d) => ({ d, key: d <= expiry ? near : near + 1 }))
  return { y, m, near, next: near + 1, expiry, days, nNear: days.filter((x) => x.key === near).length, nNext: days.filter((x) => x.key === near + 1).length }
}

// —— New York time: trade date and whether today's settlement is in ——
const NYF = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: 'numeric', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit' })
export function nyNow(t = Date.now()) {
  const o = {}
  for (const p of NYF.formatToParts(new Date(t))) o[p.type] = p.value
  return { ymd: `${o.year}-${o.month}-${o.day}`, h: +o.hour, min: +o.minute }
}
// A day counts as settled once it is in the past, or it is today after the 14:30 ET settlement
export function settled(ymd, now = nyNow()) {
  if (ymd < now.ymd) return true
  return ymd === now.ymd && (now.h > 14 || (now.h === 14 && now.min >= 30))
}

// —— the live curve: every listed month priced off the live front month ——
// Yahoo gives each contract a last trade (about 10 minutes delayed, read every 15 minutes) and, for
// months that have not traded, only the prior settlement. The front month is live (Hyperliquid's move
// applied to the Yahoo price, every 3 seconds). Every other month follows it:
//
//   traded today      live = its Yahoo price + β × (front now − front at the same Yahoo read)
//   not traded today  live = its prior settle + β × (front now − front's prior settle)
//
// β is that contract's own sensitivity to the front month: the slope of its daily settlement changes
// on the front contract's, over about three months (the data job works it out; near 1 at the front,
// lower down the curve). basis says which rule priced a month: 'live', 'quoted' or 'model'.
const MIN_VOLUME = 25 // contracts traded today for a Yahoo last price to count as a quote
const freshQ = (q) => q && !q.stale && q.price != null && q.time && Date.now() - Date.parse(q.time) < 4 * 864e5
// q: the live front-month quote (data.live.wti and so on). roll: today is a roll day for that quote.
export function liveCurve(curve, q, roll = false) {
  const pts = curve?.points
  if (!pts?.length) return null
  const f0 = pts[0]
  const y0 = f0.live ?? f0.price, s0 = f0.settle ?? f0.prevClose ?? null
  if (y0 == null) return null
  // Which listed month is the quote? Yahoo's front-month symbol moves to the next contract some days
  // before the old one expires, so it is matched by price against the first three months: the closest,
  // within 0.6% at the Yahoo read and clearly closer than the runner-up. No match (or a roll day): no live move.
  const base = q?.hl ? q.hl.base : q?.price
  const betas = []
  pts.reduce((b, p) => { const v = p.beta ?? b; betas.push(v); return v }, 1)
  betas[0] = 1
  let j = -1
  if (freshQ(q) && !roll && base != null) {
    const errs = pts.slice(0, 3).map((p) => { const v = p.live ?? p.price; return v == null ? Infinity : Math.abs(base / v - 1) })
    const best = Math.min(...errs), second = Math.min(...errs.filter((e) => e !== best), Infinity)
    if (best < 0.006 && best < 0.5 * second) j = errs.indexOf(best)
  }
  const yj = j >= 0 ? pts[j].live ?? pts[j].price : null, bj = j >= 0 ? Math.max(betas[j], 0.3) : 1
  // the quoted month's move, carried to the front month through that month's β
  const toFront = (v) => (j < 0 ? y0 : j === 0 ? v : y0 + (v - yj) / bj)
  const F = Math.round(toFront(j >= 0 ? q.price : y0) * 1e4) / 1e4
  const hl = j >= 0 && Boolean(q.hl)
  const newest = pts.reduce((m, p) => (p.date > m ? p.date : m), '')
  const points = pts.map((p, i) => {
    const settle = p.settle ?? p.prevClose ?? p.price ?? null
    const beta = i === j ? bj : betas[i]
    if (i === 0) return { ...p, settle, live: F, beta: 1, a: 0, b: 1, basis: hl && j === 0 ? 'live' : 'quoted' }
    const quoted = i === j || (p.date === newest && (p.volume ?? 0) >= MIN_VOLUME && p.live != null && (settle == null || Math.abs(p.live / settle - 1) < 0.2))
    // live(F) = a + b × F, so the whole curve can be re-priced at any front-month price
    const a = quoted ? (p.live ?? p.price) - beta * y0 : settle != null && s0 != null ? settle - beta * s0 : null
    if (a == null) return { ...p, settle, live: p.live ?? p.price ?? settle, beta, a: p.live ?? p.price ?? settle, b: 0, basis: 'quoted' }
    return { ...p, settle, live: Math.round((a + beta * F) * 1e4) / 1e4, beta, a, b: beta, basis: i === j && hl ? 'live' : quoted ? 'quoted' : 'model' }
  })
  // Far out, only some months are listed (for WTI: a few a year past the fourth year). The months
  // between two listed contracts are a straight line between them, marked 'interp'.
  const all = []
  points.forEach((p, i) => {
    all.push(p)
    const n = points[i + 1], gap = n ? n.ym - p.ym : 0
    for (let k = 1; k < gap && gap <= 12; k++) {
      const w = k / gap, mix = (x, y) => (x == null || y == null ? null : x + (y - x) * w)
      all.push({ ym: p.ym + k, contract: keyName(p.ym + k), interp: true, basis: 'interp', settle: mix(p.settle, n.settle), live: mix(p.live, n.live), a: mix(p.a, n.a), b: mix(p.b, n.b), beta: mix(p.beta, n.beta) })
    }
  })
  return {
    id: curve.id, unit: curve.unit, name: curve.name, points, all, by: new Map(all.map((p) => [p.ym, p])),
    front: F, frontSettle: s0, hl, time: j >= 0 ? q.time : pts[0]?.fetched ?? null,
    // the live quote, the month it is, and its price as a front-month price (for intraday paths)
    frontLive: j >= 0 ? q : null, anchor: j >= 0 ? points[j] : null, toFront,
  }
}

// Calendar spreads off the live curve, near minus far: above zero is backwardation.
// Each has the live value and the same spread at the prior settlements.
const MC = 'FGHJKMNQUVXZ'
export function calSpreads(lc) {
  if (!lc?.points?.length) return []
  const f = lc.points[0].ym, out = []
  const add = (id, a, b, label) => {
    const x = lc.by.get(a), y = lc.by.get(b)
    if (!x || !y || x.interp || y.interp || x.live == null || y.live == null) return
    out.push({
      id, label: label || `${keyShort(a)} – ${keyShort(b)}`, near: a, far: b, unit: lc.unit,
      value: x.live - y.live, settle: x.settle != null && y.settle != null ? x.settle - y.settle : null,
      formula: `${keyShort(a)} − ${keyShort(b)}`, legs: [x, y].map((p) => ({ code: keyShort(p.ym), price: p.live, basis: p.basis })),
    })
  }
  add('m1m2', f, f + 1); add('m1m6', f, f + 5); add('m1m12', f, f + 11)
  const first = (mi, from = f) => { for (let k = from; k <= from + 12; k++) if (k % 12 === mi) return k; return null }
  if (lc.id === 'ng') {
    const h = first(2); add('hj', h, h + 1) // March–April: the end-of-winter spread
    const v = first(9); add('vf', v, v + 3) // October–January: summer against winter
  } else {
    const z = first(11); add('zz', z, z + 12)
  }
  return out
}
export const contractCode = (root, ym) => `${root}${MC[ym % 12]}${String(Math.floor(ym / 12)).slice(2)}`

// —— the WTI book: contracts by key with settle, live and daily closes ——
// lc: the live curve (liveCurve above). st: CME Group settlements for WTI ({ tradeDate, rows, history });
// official settles win over Yahoo's when that feed is on.
export function wtiBook(curve, lc, st) {
  if (!curve?.points?.length) return null
  const by = new Map()
  for (const c of [...(curve.expired || []), ...curve.points]) by.set(c.ym, { ...c, ...(lc?.by.get(c.ym) || {}), hist: c.hist ? new Map(c.hist) : null })
  if (st?.rows?.length && !st.stale) {
    for (const r of st.rows) {
      const c = by.get(r.ym)
      if (c) by.set(r.ym, { ...c, settle: r.settle, settleDate: st.tradeDate, oi: r.oi, cme: r })
    }
  }
  for (const [d, rows] of Object.entries(st?.history || {})) {
    for (const [ym, v] of rows) {
      const c = by.get(ym) || { ym, contract: keyName(ym), hist: null }
      if (!c.hist) c.hist = new Map()
      c.hist.set(d, v); c.cmeHist = true
      by.set(ym, c)
    }
  }
  // months interpolated between listed contracts (far end of the curve)
  for (const [k, c] of lc?.by || []) if (!by.has(k)) by.set(k, { ...c, hist: null })
  const front = curve.points[0]
  return { by, front: front.ym, last: Math.max(...by.keys()) }
}
// The same book with every month re-priced at front-month price F (see liveCurve: live = a + b × F)
export function bookAt(book, F) {
  const by = new Map()
  for (const [k, c] of book.by) by.set(k, c.a != null && c.b != null ? { ...c, live: c.a + c.b * F } : c)
  return { ...book, by }
}
const liveOf = (c) => c?.live ?? c?.price ?? null
const settleOf = (c) => c?.settle ?? c?.prevClose ?? c?.price ?? null

// Daily settlement table: the last n settled trade dates for every listed month, from the contracts'
// own daily closes. A day counts once its session has closed (17:00 New York), when the exchange's
// settlement price has replaced the last trade in the daily bar.
export function settleFinal(ymd, now = nyNow()) { return ymd < now.ymd || (ymd === now.ymd && now.h >= 17) }
export function settleTable(curve, n = 6) {
  const now = nyNow(), dates = new Set()
  const rows = (curve?.points || []).map((p) => {
    const h = (p.hist || []).filter(([d]) => settleFinal(d, now))
    for (const [d] of h.slice(-n)) dates.add(d)
    return { p, h: new Map(h), last: h.at(-1), prev: h.at(-2) }
  })
  const days = [...dates].sort().slice(-n)
  const tradeDate = days.at(-1) || null
  return {
    days, tradeDate,
    rows: rows.filter((r) => r.h.size).map(({ p, h }) => {
      const s = tradeDate ? h.get(tradeDate) ?? null : null, pd = days.at(-2), ps = pd ? h.get(pd) ?? null : null
      // the day's own bar (open, high, low, volume) is only this settlement's if the bar is that date
      const bar = p.date === tradeDate
      return { ym: p.ym, contract: p.contract, symbol: p.symbol, expiry: p.expiry, settle: s, change: s != null && ps != null ? s - ps : null, by: h,
        open: bar ? p.open : null, high: bar ? p.high : null, low: bar ? p.low : null, volume: bar ? p.volume : null }
    }),
  }
}

// This month (or any month with daily closes), day by day
export function monthDays(book, y, m, fallback = null) {
  const plan = monthPlan(y, m), now = nyNow()
  const fb = fallback ? new Map(fallback) : null
  let sum = 0, n = 0, sumS = 0
  const rows = plan.days.map(({ d, key }) => {
    const c = book.by.get(key)
    let v = null, kind, src = keyShort(key)
    if (settled(d, now)) {
      v = c?.hist?.get(d) ?? null
      if (v == null && fb?.has(d)) { v = fb.get(d); src = 'front-month series' }
      kind = v == null ? 'missing' : 'settled'
    }
    let vs = v
    if (v == null && kind !== 'missing') {
      v = liveOf(c); vs = settleOf(c)
      kind = key === plan.near ? 'live front' : 'next contract'
    }
    if (v != null) { sum += v; n++; sumS += vs ?? v }
    return { d, key, contract: src, v, kind, avg: n ? sum / n : null }
  })
  const done = rows.filter((r) => r.kind === 'settled')
  const missing = rows.filter((r) => r.kind === 'missing').length
  return {
    plan, rows, missing,
    settledAvg: done.length ? done.reduce((a, r) => a + r.v, 0) / done.length : null, nSettled: done.length,
    // a day with no close (a gap in the source) is left out of the average and counted in `missing`
    proj: n ? sum / n : null, projSettle: n ? sumS / n : null,
  }
}

// Forward calendar months: trading-day-weighted blend of the two prompt contracts
export function forwardMonths(book, fromKey) {
  const out = []
  for (let k = fromKey; ; k++) {
    const y = Math.floor(k / 12), m = (k % 12) + 1
    const p = monthPlan(y, m)
    const a = book.by.get(p.near), b = book.by.get(p.next)
    if (!a || !b) break
    const n = p.nNear + p.nNext
    const live = (p.nNear * liveOf(a) + p.nNext * liveOf(b)) / n
    const settle = (p.nNear * settleOf(a) + p.nNext * settleOf(b)) / n
    // how the month is priced: 'interp' if a contract is interpolated, 'model' if one is its settle moved with the front, else traded today
    out.push({ key: k, y, m, plan: p, live, settle, basis: a.interp || b.interp ? 'interp' : a.basis === 'model' || b.basis === 'model' ? 'model' : a.basis === 'live' ? 'live' : 'quoted' })
  }
  return out
}

// Strips: balance of year, quarters, calendar years, from monthly averages (key → { live, settle })
export function strips(months, curKey) {
  const by = new Map(months.map((x) => [x.key, x]))
  const avg = (keys) => {
    const xs = keys.map((k) => by.get(k))
    if (!xs.length || xs.some((x) => !x)) return null
    return { live: xs.reduce((s, x) => s + x.live, 0) / xs.length, settle: xs.reduce((s, x) => s + x.settle, 0) / xs.length, keys }
  }
  const y0 = Math.floor(curKey / 12), out = []
  const bal = []; for (let k = curKey; k < (y0 + 1) * 12; k++) bal.push(k)
  const b = avg(bal); if (b) out.push({ id: `BAL ${y0}`, label: `Balance of ${y0}`, ...b })
  // quarters that start after the current month
  let q0 = Math.floor(curKey / 3) * 3 + 3
  for (let i = 0; i < 12; i++, q0 += 3) {
    const r = avg([q0, q0 + 1, q0 + 2]); if (!r) break
    out.push({ id: `Q${((q0 % 12) / 3) + 1} ${Math.floor(q0 / 12)}`, label: `${keyShort(q0)} to ${keyShort(q0 + 2)}`, ...r })
  }
  for (let y = y0 + 1; y <= y0 + 12; y++) {
    const ks = Array.from({ length: 12 }, (_, i) => y * 12 + i)
    const r = avg(ks); if (!r) break
    out.push({ id: `CAL ${y}`, label: `Jan to Dec ${y}`, ...r })
  }
  return out
}
