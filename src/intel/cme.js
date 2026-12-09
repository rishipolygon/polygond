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

// —— the WTI book: contracts by key with settle, live and daily closes ——
// st: CME Group settlements for WTI ({ tradeDate, rows, history }); official settles win over Yahoo's
export function wtiBook(curve, liveFront, st) {
  if (!curve?.points?.length) return null
  const by = new Map()
  for (const c of [...(curve.expired || []), ...curve.points]) by.set(c.ym, { ...c, hist: c.hist ? new Map(c.hist) : null })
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
  // the front contract takes the live front-month price (Yahoo, moved by Hyperliquid every few seconds)
  const front = curve.points[0]
  if (front && liveFront?.price != null) by.set(front.ym, { ...by.get(front.ym), live: liveFront.price, liveAt: liveFront.time, liveHL: !!liveFront.hl })
  const keys = curve.points.map((p) => p.ym)
  return { by, front: front.ym, last: Math.max(...keys) }
}
const liveOf = (c) => c?.live ?? c?.price ?? null
const settleOf = (c) => c?.settle ?? c?.prevClose ?? c?.price ?? null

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
    out.push({ key: k, y, m, plan: p, live, settle, basis: a.live != null && b.live != null ? 'live' : 'settle' })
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
  for (let i = 0; i < 8; i++, q0 += 3) {
    const r = avg([q0, q0 + 1, q0 + 2]); if (!r) break
    out.push({ id: `Q${((q0 % 12) / 3) + 1} ${Math.floor(q0 / 12)}`, label: `${keyShort(q0)} to ${keyShort(q0 + 2)}`, ...r })
  }
  for (let y = y0 + 1; y <= y0 + 3; y++) {
    const ks = Array.from({ length: 12 }, (_, i) => y * 12 + i)
    const r = avg(ks); if (!r) break
    out.push({ id: `CAL ${y}`, label: `Jan to Dec ${y}`, ...r })
  }
  return out
}
