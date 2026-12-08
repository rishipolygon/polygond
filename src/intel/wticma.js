// WTI Calendar Month Average (CMA): the benchmark Canadian crude is priced off
// (for example WCS = WTI CMA + the Hardisty differential).
//
// CMA for month M = equal-weight average of the prompt NYMEX CL settle on every
// NYMEX trading day of M. During M the prompt is the M+1 delivery contract up to
// its last trading day (LTD), then the M+2 contract for the rest of the month.
//
// CL LTD (NYMEX rule 200101): trading ends 3 business days before the 25th
// calendar day of the month before delivery; if the 25th is not a business day,
// 4 business days before the 25th.
//
// Data: EIA's daily republication of NYMEX settles, contracts 1-4. EIA's
// "contract 1" is the contract nearest expiry, so on each day it is the prompt:
// exactly the series the CMA averages. Until the futures feed is loaded, the
// WTI Cushing spot price stands in and the result is marked as an estimate.

// NYMEX settlement holidays (CME closes energy settlement on these US holidays).
const HOL = new Set([
  '2025-01-01', '2025-01-20', '2025-02-17', '2025-04-18', '2025-05-26', '2025-06-19', '2025-07-04', '2025-09-01', '2025-11-27', '2025-12-25',
  '2026-01-01', '2026-01-19', '2026-02-16', '2026-04-03', '2026-05-25', '2026-06-19', '2026-07-03', '2026-09-07', '2026-11-26', '2026-12-25',
  '2027-01-01', '2027-01-18', '2027-02-15', '2027-03-26', '2027-05-31', '2027-06-18', '2027-07-05', '2027-09-06', '2027-11-25', '2027-12-24',
  '2028-01-17', '2028-02-21', '2028-04-14', '2028-05-29', '2028-06-19', '2028-07-04', '2028-09-04', '2028-11-23', '2028-12-25',
])
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const iso = (d) => d.toISOString().slice(0, 10)
const D = (y, m, d) => new Date(Date.UTC(y, m - 1, d))
export const isTradingDay = (d) => { const w = d.getUTCDay(); return w !== 0 && w !== 6 && !HOL.has(iso(d)) }
const addM = ([y, m], n) => { const t = y * 12 + (m - 1) + n; return [Math.floor(t / 12), (t % 12) + 1] }
const ymKey = ([y, m]) => `${y}-${String(m).padStart(2, '0')}`
export const ymLabel = ([y, m]) => `${MON[m - 1]} ${y}`
export const contractLabel = ([y, m]) => `${MON[m - 1].toUpperCase()} ${String(y % 100).padStart(2, '0')}`

// Last trading day of the CL contract for delivery month ym.
export function lastTradeDate(ym) {
  const [py, pm] = addM(ym, -1)
  const d25 = D(py, pm, 25)
  let back = isTradingDay(d25) ? 3 : 4
  const d = new Date(d25)
  while (back > 0) { d.setUTCDate(d.getUTCDate() - 1); if (isTradingDay(d)) back-- }
  return d
}

// Trading days of production month ym, split at the roll.
export function monthLegs(ym) {
  const [y, m] = ym
  const ltd = lastTradeDate(addM(ym, 1))
  const days = []
  for (let d = D(y, m, 1); d.getUTCMonth() === m - 1; d.setUTCDate(d.getUTCDate() + 1)) if (isTradingDay(d)) days.push(iso(d))
  const roll = iso(ltd)
  return { days, roll, n1: days.filter((x) => x <= roll).length, n2: days.filter((x) => x > roll).length, leg1: addM(ym, 1), leg2: addM(ym, 2) }
}

// Delivery month of EIA "contract 1" on date isoDate: the first contract whose LTD is on or after that date.
function promptOn(isoDate) {
  const [y, m] = isoDate.split('-').map(Number)
  let c = addM([y, m], 1)
  while (iso(lastTradeDate(c)) < isoDate) c = addM(c, 1)
  return c
}

const last = (s) => s?.data?.at(-1)

export function buildWtiCma(data) {
  const spot = data.series.wti
  const fresh = (s) => s?.data?.length && (!spot?.data?.length || Date.parse(s.data.at(-1)[0]) >= Date.parse(spot.data.at(-1)[0]) - 10 * 864e5)
  const fut = fresh(data.series.wti_f1) ? data.series.wti_f1 : null
  const src = fut || spot
  if (!src?.data?.length) return null
  const estimate = !fut
  const boc = data.series.usdcad_boc?.data?.length ? data.series.usdcad_boc : null
  const fxS = boc || data.series.cad_usd
  const fx = last(fxS)?.[1] ?? null
  const byDate = new Map(src.data)
  const [asOf] = last(src)
  const cur = asOf.slice(0, 7).split('-').map(Number)

  // contract prices on the latest settle date: EIA contracts 1-4 mapped to delivery months
  const c0 = data.futures?.wti?.curve?.[0]
  const curve = c0 && Date.parse(c0.date) >= Date.parse(last(src)[0]) - 10 * 864e5 ? c0 : null
  const full = data.curves?.wti // full monthly curve, when a source provides one: { date, months: [[ 'YYYY-MM', settle ]], source }
  const prices = new Map()
  if (full?.months?.length) {
    for (const [k, v] of full.months) if (v != null && iso(lastTradeDate(k.split('-').map(Number))) >= full.date) prices.set(k, v)
  } else if (curve?.prices?.length) {
    let c = promptOn(curve.date)
    curve.prices.forEach((p) => { if (p != null) prices.set(ymKey(c), p); c = addM(c, 1) })
  } else {
    prices.set(ymKey(promptOn(asOf)), last(src)[1]) // flat at the latest price
  }
  const priceOf = (c) => prices.get(ymKey(c)) ?? null
  const lastPrice = last(src)[1]

  // —— current month: settled days plus projected days ——
  const L = monthLegs(cur)
  const rows = L.days.map((d) => {
    const leg = d <= L.roll ? 1 : 2
    if (byDate.has(d) && d <= asOf) return { date: d, leg, usd: byDate.get(d), actual: true }
    const p = priceOf(leg === 1 ? L.leg1 : L.leg2) ?? lastPrice
    return { date: d, leg, usd: p, actual: false, flat: priceOf(leg === 1 ? L.leg1 : L.leg2) == null }
  })
  const settled = rows.filter((r) => r.actual)
  const avg = (a) => (a.length ? a.reduce((s, r) => s + r.usd, 0) / a.length : null)
  const current = {
    ym: cur, label: ymLabel(cur), roll: L.roll, n1: L.n1, n2: L.n2,
    leg1: contractLabel(L.leg1), leg2: contractLabel(L.leg2),
    leg1Price: priceOf(L.leg1), leg2Price: priceOf(L.leg2),
    days: L.days.length, settledDays: settled.length,
    mtd: avg(settled), projected: avg(rows), rows,
  }

  // —— finished months: average of the prompt settles recorded in each month ——
  const months = new Map()
  for (const [d, v] of src.data) { const k = d.slice(0, 7); if (k < ymKey(cur)) { const m = months.get(k) || []; m.push(v); months.set(k, m) } }
  const history = [...months.entries()].slice(-13).map(([k, v]) => {
    const ym = k.split('-').map(Number)
    const fxm = fxS?.data?.filter(([d]) => d.startsWith(k)).map((p) => p[1]) || []
    const f = fxm.length ? fxm.reduce((a, b) => a + b, 0) / fxm.length : null
    return { ym, label: ymLabel(ym), usd: v.reduce((a, b) => a + b, 0) / v.length, days: v.length, cad: f ? (v.reduce((a, b) => a + b, 0) / v.length) * f : null, fx: f }
  })

  // —— forward production months: (CL[M+1] x n1 + CL[M+2] x n2) / (n1 + n2) ——
  const forward = []
  for (let i = 1; i <= 120; i++) {
    const ym = addM(cur, i), lg = monthLegs(ym)
    const p1 = priceOf(lg.leg1), p2 = priceOf(lg.leg2)
    if (p1 == null || p2 == null) break
    forward.push({ ym, label: ymLabel(ym), leg1: contractLabel(lg.leg1), leg2: contractLabel(lg.leg2), p1, p2, n1: lg.n1, n2: lg.n2, roll: lg.roll,
      usd: (p1 * lg.n1 + p2 * lg.n2) / (lg.n1 + lg.n2) })
  }

  // strips from the full curve: complete quarters, balance of year, calendar years
  const strips = []
  if (full?.months?.length) {
    const live = [...prices.entries()].sort()
    const q = new Map(), yr = new Map()
    for (const [k, v] of live) {
      const [y, m] = k.split('-').map(Number)
      const qk = `Q${Math.floor((m - 1) / 3) + 1}-${String(y % 100).padStart(2, '0')}`
      q.set(qk, [...(q.get(qk) || []), v]); yr.set(y, [...(yr.get(y) || []), v])
    }
    const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length
    ;[...q.entries()].filter(([, v]) => v.length === 3).slice(0, 8).forEach(([k, v]) => strips.push({ period: k, usd: mean(v), months: 3 }))
    const fy = Math.min(...yr.keys())
    if (yr.get(fy)?.length) strips.push({ period: `BAL-${String(fy % 100).padStart(2, '0')}`, usd: mean(yr.get(fy)), months: yr.get(fy).length })
    ;[...yr.entries()].filter(([, v]) => v.length === 12).slice(0, 5).forEach(([y, v]) => strips.push({ period: `CAL-${String(y % 100).padStart(2, '0')}`, usd: mean(v), months: 12 }))
  }

  // WCS estimate: CMA plus the latest published Hardisty differential
  const diff = last(data.series.wcs_wti)
  return {
    fxSource: boc ? 'Bank of Canada daily rate' : 'US Federal Reserve noon rate (Bank of Canada rate loads with the next data update)',
    estimate, full: Boolean(full?.months?.length), strips, asOf, fx, fxDate: last(fxS)?.[0], current, history, forward,
    curveDate: full?.date ?? curve?.date ?? null,
    m1m2: curve?.prices?.[1] != null ? curve.prices[0] - curve.prices[1] : null,
    wcs: diff ? { diff: diff[1], month: diff[0].slice(0, 7) } : null,
    source: (fut || src).source,
  }
}
