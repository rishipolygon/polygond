// Three plain-language insights for a series, computed from its own history:
// 1. where it sits in its 1-year range, 2. its trend, 3. a statistical
// 1-month range from its volatility. Not a forecast of direction.
import { fmt } from './TermChart.jsx'

const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length
const sd = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) ** 2))) }
const ts = (d) => new Date(d).getTime()

function lastYear(data) {
  const end = ts(data.at(-1)[0])
  return data.filter((p) => ts(p[0]) >= end - 365 * 864e5)
}

function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

const SPREADS = new Set(['wcs_wti', 'brent_wti', 'crack_321', 'curve_2s10s'])

export function insights(s, id) {
  if (!s?.data || s.data.length < 8) return []
  const data = s.data.filter((p) => p[1] != null)
  const monthly = s.freq === 'monthly'
  const weekly = s.freq === 'weekly'
  const y = lastYear(data)
  const vals = y.map((p) => p[1])
  const last = data.at(-1)[1]
  const f = (v) => fmt(v, s.unit)
  const out = []

  // 1. Position in the 1-year range
  const lo = Math.min(...vals), hi = Math.max(...vals)
  const pct = Math.round((vals.filter((v) => v <= last).length / vals.length) * 100)
  const where = pct >= 85 ? 'near the top of' : pct <= 15 ? 'near the bottom of' : pct >= 60 ? 'in the upper half of' : pct <= 40 ? 'in the lower half of' : 'in the middle of'
  out.push({
    k: 'Range', tone: pct >= 60 ? 'up' : pct <= 40 ? 'dn' : 'flat',
    h: `${where[0].toUpperCase()}${where.slice(1)} its 1-year range`,
    t: `At ${f(last)}, it sits at the ${ordinal(pct)} percentile of the last year (low ${f(lo)}, high ${f(hi)}).`,
  })

  // 2. Trend: short vs long average
  const nS = monthly ? 3 : weekly ? 8 : 50
  const nL = monthly ? 12 : weekly ? 26 : 200
  const all = data.map((p) => p[1])
  if (all.length >= nL) {
    const aS = mean(all.slice(-nS)), aL = mean(all.slice(-nL))
    const lbl = monthly ? ['3-month', '12-month'] : weekly ? ['8-week', '26-week'] : ['50-day', '200-day']
    const up = aS > aL
    const gap = last - aS
    const h = up ? (gap < 0 ? 'Uptrend, but cooling' : 'Trend is up') : (gap > 0 ? 'Downtrend, but recovering' : 'Trend is down')
    out.push({
      k: 'Trend', tone: up ? 'up' : 'dn', h,
      t: `The ${lbl[0]} average (${f(aS)}) is ${up ? 'above' : 'below'} the ${lbl[1]} average (${f(aL)}). The last value is ${f(Math.abs(gap))} ${gap >= 0 ? 'above' : 'below'} the ${lbl[0]} average.`,
    })
  }

  // 3. Statistical 1-month range from volatility (one standard deviation)
  const step = monthly ? 1 : weekly ? 4 : 21 // periods in about one month
  const pos = all.every((v) => v > 0) && !SPREADS.has(id)
  const hist = all.slice(-(monthly ? 37 : weekly ? 157 : 757))
  const chg = []
  for (let i = 1; i < hist.length; i++) chg.push(pos ? Math.log(hist[i] / hist[i - 1]) : hist[i] - hist[i - 1])
  if (chg.length >= 6) {
    const recent = chg.slice(-(monthly ? 12 : weekly ? 52 : 252))
    const v1 = sd(recent), vAll = sd(chg)
    const band = v1 * Math.sqrt(step)
    const a = pos ? last * Math.exp(-band) : last - band
    const b = pos ? last * Math.exp(band) : last + band
    const calm = v1 < vAll * 0.85, wild = v1 > vAll * 1.15
    out.push({
      k: 'Outlook', tone: 'flat',
      h: `Typical 1-month range: ${f(a)} to ${f(b)}`,
      t: `About two months in three, a month ends inside this range, based on the last year's moves. Volatility is ${wild ? 'higher than' : calm ? 'lower than' : 'close to'} its 3-year average.`,
    })
  }
  return out
}

// What a prediction market implies for a series, if one is linked.
const LINK = { wti: 'k_wti', us_gasoline: 'k_gas', fed_funds: 'k_fed', ust_2y: 'k_fed' }
export function marketView(id, markets) {
  const m = markets?.find((x) => x.id === LINK[id])
  if (!m || m.error || !m.rows?.length) return null
  if (m.kind === 'ladder') {
    const u = m.unit === '%' ? '' : '$'
    const v = m.median != null ? `${u}${m.median}` : m.below != null ? `below ${u}${m.below}` : `above ${u}${m.above}`
    return { venue: m.venue, title: m.title, text: `Traders on ${m.venue} price the middle outcome at ${v}.`, url: m.url }
  }
  const top = [...m.rows].sort((a, b) => b.p - a.p)[0]
  return { venue: m.venue, title: m.title, text: `Traders on ${m.venue} give "${top.label}" a ${Math.round(top.p * 100)}% chance.`, url: m.url }
}
