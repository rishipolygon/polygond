// Technical analysis for any Polygon Intel series, from its own closes.
//
// Indicators: moving averages, RSI, MACD, Bollinger Bands, Donchian channels,
// rate of change, a close-only stochastic, realised volatility, and support /
// resistance from recent swing points.
// Strategies: seven classic rules, each with today's signal and a simple
// backtest on the series' own history, all over the same window, with a
// small cost per trade, and a t-statistic so luck is not read as skill.
// Summary: a consensus of the strategies, key levels and a statistical outlook.
//
// Our series are closes only (no intraday high, low or volume), so every
// indicator is the close-only form. Spreads and yields can go below zero, so
// their changes are measured in units, not percent.
//
// Not investment advice: these are rules applied to past data.

import { fmt } from './TermChart.jsx'

// —— periods by frequency ——
const P = {
  daily: { fast: 20, mid: 50, slow: 200, rsi: 14, bb: 20, don: 20, donL: 55, macd: [12, 26, 9], roc: 63, vol: 21, yr: 252, step: 21, swing: 5, unit: 'day' },
  weekly: { fast: 4, mid: 13, slow: 52, rsi: 14, bb: 20, don: 13, donL: 26, macd: [12, 26, 9], roc: 13, vol: 13, yr: 52, step: 4, swing: 3, unit: 'week' },
  monthly: { fast: 3, mid: 6, slow: 12, rsi: 6, bb: 12, don: 6, donL: 12, macd: [3, 6, 3], roc: 3, vol: 12, yr: 12, step: 1, swing: 2, unit: 'month' },
}
export const periodsFor = (freq) => P[freq] || P.daily

// Spreads, yields and other series that can be zero or negative.
export const LEVELS = new Set(['wcs_wti', 'hh_ab', 'ttf_hh', 'brent_wti', 'brent_wti_f', 'crack_321', 'crack_321f', 'curve_2s10s', 'wti_m1m4', 'ng_m1m4', 'fed_funds', 'ust_2y', 'ust_10y', 'can_10y', 'mich_infl'])
export const isLevel = (id, vals) => LEVELS.has(id) || vals.some((v) => v <= 0)

// —— indicator series (arrays aligned with the closes; null until warm) ——
export function sma(x, n) {
  const out = Array(x.length).fill(null); let s = 0
  for (let i = 0; i < x.length; i++) { s += x[i]; if (i >= n) s -= x[i - n]; if (i >= n - 1) out[i] = s / n }
  return out
}
export function ema(x, n) {
  const out = Array(x.length).fill(null), k = 2 / (n + 1); let e = null
  for (let i = 0; i < x.length; i++) {
    if (x[i] == null) continue
    if (e == null) { if (i >= n - 1) { let s = 0; for (let j = i - n + 1; j <= i; j++) s += x[j]; e = s / n } }
    else e = x[i] * k + e * (1 - k)
    out[i] = e
  }
  return out
}
// Wilder's RSI
export function rsi(x, n = 14) {
  const out = Array(x.length).fill(null); let g = 0, l = 0
  for (let i = 1; i < x.length; i++) {
    const d = x[i] - x[i - 1], up = Math.max(d, 0), dn = Math.max(-d, 0)
    // a series that did not move at all is neutral (50), not overbought
    const val = () => (g === 0 && l === 0 ? 50 : l === 0 ? 100 : 100 - 100 / (1 + g / l))
    if (i <= n) { g += up / n; l += dn / n; if (i === n) out[i] = val() }
    else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; out[i] = val() }
  }
  return out
}
export function macd(x, [f, s, sig]) {
  const a = ema(x, f), b = ema(x, s)
  const line = x.map((_, i) => (a[i] != null && b[i] != null ? a[i] - b[i] : null))
  const start = line.findIndex((v) => v != null)
  const sigLine = Array(x.length).fill(null)
  if (start >= 0) { const e = ema(line.slice(start), sig); e.forEach((v, i) => { sigLine[start + i] = v }) }
  return { line, signal: sigLine, hist: line.map((v, i) => (v != null && sigLine[i] != null ? v - sigLine[i] : null)) }
}
export function bollinger(x, n = 20, k = 2) {
  const mid = sma(x, n), up = [], lo = []
  for (let i = 0; i < x.length; i++) {
    if (mid[i] == null) { up.push(null); lo.push(null); continue }
    let v = 0; for (let j = i - n + 1; j <= i; j++) v += (x[j] - mid[i]) ** 2
    const sd = Math.sqrt(v / n); up.push(mid[i] + k * sd); lo.push(mid[i] - k * sd)
  }
  return { mid, up, lo }
}
// Highest and lowest close of the previous n periods (today excluded)
export function donchian(x, n) {
  const hi = Array(x.length).fill(null), lo = Array(x.length).fill(null)
  for (let i = n; i < x.length; i++) { let h = -Infinity, l = Infinity; for (let j = i - n; j < i; j++) { h = Math.max(h, x[j]); l = Math.min(l, x[j]) } hi[i] = h; lo[i] = l }
  return { hi, lo }
}
// Close-only stochastic %K: where today sits in the last n closes
export function stoch(x, n = 14) {
  return x.map((v, i) => {
    if (i < n - 1) return null
    let h = -Infinity, l = Infinity; for (let j = i - n + 1; j <= i; j++) { h = Math.max(h, x[j]); l = Math.min(l, x[j]) }
    return h > l ? ((v - l) / (h - l)) * 100 : 50
  })
}
const changes = (x, level) => x.map((v, i) => (i === 0 ? null : level ? v - x[i - 1] : Math.log(v / x[i - 1])))
const sd = (a) => { const m = a.reduce((s, v) => s + v, 0) / a.length; return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length) }

// Swing highs and lows: a close that is the extreme of `k` closes either side.
function swings(x, k, lookback) {
  const hi = [], lo = [], from = Math.max(k, x.length - lookback)
  for (let i = from; i < x.length - k; i++) {
    let isH = true, isL = true
    for (let j = i - k; j <= i + k; j++) { if (x[j] > x[i]) isH = false; if (x[j] < x[i]) isL = false }
    if (isH) hi.push(x[i]); if (isL) lo.push(x[i])
  }
  return { hi, lo }
}

// —— strategies ——
// Each rule gives a position for every period: +1 long, -1 short, 0 flat.
// The backtest earns the next period's change with today's position.
// P&L per period: prices in simple returns (a short earns -r, so shorts are
// not compounded as long 1/P), levels in units. Equity compounds for prices,
// adds up for levels. Cost: `cost` per unit of position change.
function backtest(pos, x, level, start, cost, yr) {
  let eq = level ? 0 : 1, peak = eq, dd = 0, trades = 0, wins = 0, open = null, last = 0, exposure = 0, n = 0, turn = 0
  const pnl = []
  for (let i = start; i < x.length - 1; i++) {
    const p = pos[i] ?? 0
    const r = level ? x[i + 1] - x[i] : x[i + 1] / x[i] - 1
    if (!Number.isFinite(r)) continue
    n++
    const tc = Math.abs(p - last) * cost; turn += Math.abs(p - last)
    if (p !== last) { if (open != null && last !== 0) { trades++; if (eq - open > 0) wins++ } open = eq; last = p }
    const raw = p * r - tc
    const g = level ? raw : Math.max(-1, raw) // a price position cannot lose more than everything; spread and yield units can
    pnl.push(g)
    eq = level ? eq + g : eq * (1 + g)
    if (p) exposure++
    peak = Math.max(peak, eq); dd = Math.min(dd, level ? eq - peak : eq / peak - 1)
  }
  if (open != null && last !== 0) { trades++; if (eq - open > 0) wins++ }
  let hold = level ? 0 : 1
  for (let i = start; i < x.length - 1; i++) hold = level ? hold + (x[i + 1] - x[i]) : hold * (x[i + 1] / x[i])
  const m = pnl.length ? pnl.reduce((a, v) => a + v, 0) / pnl.length : 0
  const v = pnl.length > 1 ? Math.sqrt(pnl.reduce((a, q) => a + (q - m) ** 2, 0) / (pnl.length - 1)) : 0
  return {
    ret: level ? eq : (eq - 1) * 100, hold: level ? hold : (hold - 1) * 100, maxDD: level ? dd : dd * 100,
    trades, winRate: trades ? wins / trades : null, exposure: n ? exposure / n : 0, periods: n, level,
    sharpe: v ? (m / v) * Math.sqrt(yr) : 0, t: v ? (m / v) * Math.sqrt(pnl.length) : 0, turnover: turn,
  }
}

const STRATS = [
  {
    id: 'cross', family: 'Trend', name: 'Moving-average cross',
    rule: (p) => `Long when the ${p.mid}-${p.unit} average is above the ${p.slow}-${p.unit} average, short when below.`,
    pos: (c) => c.x.map((_, i) => (c.mid[i] == null || c.slow[i] == null ? 0 : c.mid[i] > c.slow[i] ? 1 : c.mid[i] < c.slow[i] ? -1 : 0)),
    warm: (p) => p.slow,
    read: (c, s) => {
      let since = 0; for (let i = c.n - 1; i > 0 && Math.sign(c.mid[i] - c.slow[i]) === Math.sign(c.mid[i - 1] - c.slow[i - 1]); i--) since++
      const up = s > 0
      return `${up ? 'Golden' : 'Death'} cross in place: the ${c.p.mid}-${c.p.unit} average (${c.f(c.mid.at(-1))}) is ${up ? 'above' : 'below'} the ${c.p.slow}-${c.p.unit} (${c.f(c.slow.at(-1))}), for ${since} ${c.p.unit}s.`
    },
  },
  {
    id: 'trend', family: 'Trend', name: `Price vs long average`,
    rule: (p) => `Long above the ${p.slow}-${p.unit} average when that average is rising; short below it when it is falling; otherwise flat.`,
    pos: (c) => c.x.map((v, i) => {
      if (c.slow[i] == null || c.slow[i - c.p.fast] == null) return 0
      const rising = c.slow[i] > c.slow[i - c.p.fast]
      return v > c.slow[i] && rising ? 1 : v < c.slow[i] && !rising ? -1 : 0
    }),
    warm: (p) => p.slow + p.fast,
    read: (c, s) => {
      const rising = c.slow.at(-1) > c.slow.at(-1 - c.p.fast)
      const gap = c.last - c.slow.at(-1)
      return `Price is ${c.f(Math.abs(gap))} ${gap >= 0 ? 'above' : 'below'} its ${c.p.slow}-${c.p.unit} average, which is ${rising ? 'rising' : 'falling'}.${s === 0 ? ' The two disagree, so the rule is flat.' : ''}`
    },
  },
  {
    id: 'macd', family: 'Momentum', name: 'MACD',
    rule: (p) => `Long when the MACD line (${p.macd[0]}, ${p.macd[1]}) is above its ${p.macd[2]}-${p.unit} signal line, short when below.`,
    pos: (c) => c.m.line.map((v, i) => (v == null || c.m.signal[i] == null ? 0 : v > c.m.signal[i] ? 1 : v < c.m.signal[i] ? -1 : 0)),
    warm: (p) => p.macd[1] + p.macd[2],
    read: (c, s) => {
      const h = c.m.hist, now = h.at(-1), was = h.at(-4)
      const fading = Math.abs(now) < Math.abs(was ?? now)
      return `MACD is ${s > 0 ? 'above' : 'below'} its signal line and ${c.m.line.at(-1) >= 0 ? 'above' : 'below'} zero. The histogram is ${fading ? 'shrinking, so momentum is fading' : 'growing, so momentum is building'}.`
    },
  },
  {
    id: 'rsi', family: 'Momentum', name: 'RSI regime',
    rule: (p) => `RSI(${p.rsi}) above 50 is bullish momentum, below 50 bearish. Above 70 or below 30, the rule steps aside (stretched).`,
    pos: (c) => c.r.map((v) => (v == null ? 0 : v > 70 || v < 30 ? 0 : v > 50 ? 1 : -1)),
    warm: (p) => p.rsi + 1,
    read: (c) => {
      const v = c.r.at(-1)
      const zone = v >= 70 ? 'overbought: strong, but stretched' : v <= 30 ? 'oversold: weak, but stretched' : v >= 50 ? 'in bullish territory' : 'in bearish territory'
      return `RSI(${c.p.rsi}) is ${v.toFixed(0)}, ${zone}.`
    },
  },
  {
    id: 'boll', family: 'Mean reversion', name: 'Bollinger reversion',
    rule: (p) => `Buy a close below the lower band (${p.bb}-${p.unit}, 2 standard deviations); sell a close above the upper band; exit at the middle band.`,
    pos: (c) => {
      const out = Array(c.n).fill(0); let p = 0
      for (let i = 0; i < c.n; i++) {
        if (c.b.mid[i] == null) { out[i] = 0; continue }
        if (c.x[i] < c.b.lo[i]) p = 1
        else if (c.x[i] > c.b.up[i]) p = -1
        else if ((p === 1 && c.x[i] >= c.b.mid[i]) || (p === -1 && c.x[i] <= c.b.mid[i])) p = 0
        out[i] = p
      }
      return out
    },
    warm: (p) => p.bb,
    read: (c) => {
      const pb = c.pctB
      const where = pb > 1 ? 'above the upper band' : pb < 0 ? 'below the lower band' : pb > 0.8 ? 'near the upper band' : pb < 0.2 ? 'near the lower band' : 'inside the bands'
      return `Price is ${where} (%B ${pb.toFixed(2)}). Band width is ${c.squeeze ? 'the narrowest in six months: a squeeze, which often comes before a big move' : `${c.bwPct}th percentile of the past year`}.`
    },
  },
  {
    id: 'donchian', family: 'Breakout', name: `Donchian breakout`,
    rule: (p) => `Turtle-style: go long on a close above the ${p.donL}-${p.unit} high, short on a close below the ${p.donL}-${p.unit} low; exit on a ${p.don}-${p.unit} reversal.`,
    pos: (c) => {
      const out = Array(c.n).fill(0); let p = 0
      for (let i = 0; i < c.n; i++) {
        if (c.dL.hi[i] == null) { out[i] = 0; continue }
        if (c.x[i] > c.dL.hi[i]) p = 1
        else if (c.x[i] < c.dL.lo[i]) p = -1
        else if ((p === 1 && c.x[i] < c.dS.lo[i]) || (p === -1 && c.x[i] > c.dS.hi[i])) p = 0
        out[i] = p
      }
      return out
    },
    warm: (p) => p.donL,
    read: (c, s) => {
      const hi = c.dL.hi.at(-1), lo = c.dL.lo.at(-1)
      const pos = hi > lo ? (c.last - lo) / (hi - lo) : 0.5
      return `${s > 0 ? 'Long since a breakout above' : s < 0 ? 'Short since a break below' : 'No open breakout. Price is inside'} the ${c.p.donL}-${c.p.unit} channel (${c.f(lo)} to ${c.f(hi)}), ${Math.round(pos * 100)}% of the way up.`
    },
  },
  {
    id: 'tsmom', family: 'Momentum', name: 'Time-series momentum',
    rule: (p) => `Long if the price is higher than ${p.roc} ${p.unit}s ago, short if lower (about three months).`,
    pos: (c) => c.x.map((v, i) => (i < c.p.roc ? 0 : v > c.x[i - c.p.roc] ? 1 : v < c.x[i - c.p.roc] ? -1 : 0)),
    warm: (p) => p.roc,
    read: (c) => {
      const ago = c.x.at(-1 - c.p.roc), d = c.last - ago
      return `Over ${c.p.roc} ${c.p.unit}s the price is ${d >= 0 ? 'up' : 'down'} ${c.level ? c.f(Math.abs(d)) : `${Math.abs((d / ago) * 100).toFixed(1)}%`} (from ${c.f(ago)}).`
    },
  },
]

// Labels say which way the rules point, not a forecast and not advice.
const VERDICT = [[0.6, 'Signals: strongly long', 'up'], [0.2, 'Signals: long', 'up'], [-0.2, 'Signals: mixed', 'flat'], [-0.6, 'Signals: short', 'dn'], [-Infinity, 'Signals: strongly short', 'dn']]
const LEAN = { 'Signals: strongly long': 'strongly long', 'Signals: long': 'long', 'Signals: mixed': 'mixed', 'Signals: short': 'short', 'Signals: strongly short': 'strongly short' }

// A t-stat on a few dozen periods means nothing: below this many backtest periods a rule has no verdict weight.
const MIN_PERIODS = (p) => (p.unit === 'month' ? 30 : p.unit === 'week' ? 52 : 60)
const T_SIG = 2.5

// —— the whole analysis for one series ——
export function analyse(s, id) {
  if (!s?.data?.length) return null
  const data = s.data.filter((p) => p[1] != null && isFinite(p[1]))
  const p = periodsFor(s.freq)
  if (data.length < p.donL + 5) return null
  const x = data.map((d) => d[1]), dates = data.map((d) => d[0]), n = x.length
  const level = isLevel(id, x)
  const f = (v) => fmt(v, s.unit)
  const c = {
    x, dates, n, p, level, f, last: x[n - 1],
    fast: sma(x, p.fast), mid: sma(x, p.mid), slow: sma(x, Math.min(p.slow, n - 1)),
    r: rsi(x, p.rsi), m: macd(x, p.macd), b: bollinger(x, p.bb), k: stoch(x, Math.min(14, p.yr)),
    dS: donchian(x, p.don), dL: donchian(x, p.donL),
  }
  // Bollinger %B, band width percentile, squeeze (levels: absolute width, since
  // dividing by a mid near zero blows up)
  const bw = c.b.up.map((u, i) => (u == null ? null : level ? u - c.b.lo[i] : (u - c.b.lo[i]) / Math.max(1e-9, Math.abs(c.b.mid[i]))))
  const bwYear = bw.slice(-p.yr).filter((v) => v != null)
  const bwNow = bw.at(-1)
  c.pctB = (c.last - c.b.lo.at(-1)) / Math.max(1e-9, c.b.up.at(-1) - c.b.lo.at(-1))
  c.bwPct = Math.round((bwYear.filter((v) => v <= bwNow).length / bwYear.length) * 100)
  c.squeeze = bwNow <= Math.min(...bw.slice(-Math.round(p.yr / 2)).filter((v) => v != null)) + 1e-12

  // strategies: every backtest starts on the same date (after the longest warm-up)
  const live = STRATS.filter((st) => n > st.warm(p) + 10)
  const start = Math.max(...live.map((st) => st.warm(p)))
  // cost per unit of position change: 5 bp of price; for levels a tenth of the typical daily move
  const absCh = x.slice(1).map((v, i) => Math.abs(v - x[i])).sort((a, b) => a - b)
  const cost = level ? 0.1 * (absCh[Math.floor(absCh.length / 2)] || 0) : 0.0005
  const strategies = live.map((st) => {
    const pos = st.pos(c)
    const sig = pos[n - 1] ?? 0
    const bt = backtest(pos, x, level, start, cost, p.yr)
    return {
      id: st.id, family: st.family, name: st.name, rule: st.rule(p),
      signal: sig, label: sig > 0 ? 'Long' : sig < 0 ? 'Short' : 'Flat',
      why: st.read(c, sig),
      bt, tested: bt.periods >= MIN_PERIODS(p),
      // seven rules are tried on each series, so 'significant' asks for t of 2.5, not 2
      edge: bt.periods < MIN_PERIODS(p) ? 'short' : bt.t >= T_SIG ? 'significant' : bt.t >= 1 ? 'weak' : 'none',
    }
  })

  // indicator readings
  const rv = (() => {
    const ch = changes(x, level).slice(1)
    const now = sd(ch.slice(-p.vol)), yr = sd(ch.slice(-p.yr))
    const ann = Math.sqrt(p.yr)
    return { now: now * ann, yr: yr * ann, ratio: yr ? now / yr : 1 }
  })()
  const indicators = [
    { k: `SMA ${p.fast}`, v: f(c.fast.at(-1)), tone: c.last >= c.fast.at(-1) ? 'up' : 'dn', note: c.last >= c.fast.at(-1) ? 'Price above' : 'Price below' },
    { k: `SMA ${p.mid}`, v: f(c.mid.at(-1)), tone: c.last >= c.mid.at(-1) ? 'up' : 'dn', note: c.last >= c.mid.at(-1) ? 'Price above' : 'Price below' },
    { k: `SMA ${p.slow}`, v: f(c.slow.at(-1)), tone: c.last >= c.slow.at(-1) ? 'up' : 'dn', note: c.last >= c.slow.at(-1) ? 'Price above' : 'Price below' },
    { k: `RSI ${p.rsi}`, v: c.r.at(-1).toFixed(1), tone: c.r.at(-1) >= 70 ? 'dn' : c.r.at(-1) <= 30 ? 'up' : c.r.at(-1) >= 50 ? 'up' : 'dn', note: c.r.at(-1) >= 70 ? 'Overbought' : c.r.at(-1) <= 30 ? 'Oversold' : c.r.at(-1) >= 50 ? 'Bullish zone' : 'Bearish zone' },
    { k: 'MACD', v: (c.m.line.at(-1) ?? 0).toFixed(3), tone: c.m.hist.at(-1) >= 0 ? 'up' : 'dn', note: `Histogram ${c.m.hist.at(-1) >= 0 ? '+' : ''}${(c.m.hist.at(-1) ?? 0).toFixed(3)}` },
    { k: 'Stochastic %K', v: c.k.at(-1).toFixed(0), tone: c.k.at(-1) >= 80 ? 'dn' : c.k.at(-1) <= 20 ? 'up' : 'flat', note: c.k.at(-1) >= 80 ? 'Near recent highs' : c.k.at(-1) <= 20 ? 'Near recent lows' : 'Mid-range' },
    { k: 'Bollinger %B', v: c.pctB.toFixed(2), tone: c.pctB > 1 ? 'dn' : c.pctB < 0 ? 'up' : 'flat', note: c.squeeze ? 'Squeeze' : `Width ${c.bwPct}th pct` },
    ...(n - 1 - p.roc >= 0 ? [{ k: `ROC ${p.roc}`, v: level ? f(c.last - x[n - 1 - p.roc]) : `${(((c.last / x[n - 1 - p.roc]) - 1) * 100).toFixed(1)}%`, tone: c.last >= x[n - 1 - p.roc] ? 'up' : 'dn', note: `vs ${p.roc} ${p.unit}s ago` }] : []),
    { k: 'Realised vol', v: level ? `${f(rv.now)}/yr` : `${(rv.now * 100).toFixed(0)}%`, tone: 'flat', note: rv.ratio > 1.15 ? 'Above its 1-year norm' : rv.ratio < 0.85 ? 'Below its 1-year norm' : 'Near its 1-year norm' },
  ]

  // 1-month statistical range: EWMA volatility (lambda 0.94; 0.85 for monthly)
  const chAll = changes(x, level).slice(1)
  const lam = s.freq === 'monthly' ? 0.85 : 0.94
  let v2 = chAll.slice(0, 20).reduce((a, q) => a + q * q, 0) / Math.min(20, chAll.length)
  for (const q of chAll) v2 = lam * v2 + (1 - lam) * q * q
  const band = Math.sqrt(v2) * Math.sqrt(p.step)
  const range = level ? [c.last - band, c.last + band] : [c.last * Math.exp(-band), c.last * Math.exp(band)]

  // support and resistance: swing points of the past year and the 55-period
  // channel, at least a quarter of the 1-month range away from the price
  const gap = (level ? band : c.last * band) * 0.25
  const sw = swings(x, p.swing, p.yr)
  const below = [...sw.lo, c.dL.lo.at(-1)].filter((v) => v != null && v < c.last - gap).sort((a, b) => b - a)
  const above = [...sw.hi, c.dL.hi.at(-1)].filter((v) => v != null && v > c.last + gap).sort((a, b) => a - b)
  const levels = { s1: below[0] ?? null, s2: below.find((v) => v < (below[0] ?? 0) - gap) ?? null, r1: above[0] ?? null, r2: above.find((v) => v > (above[0] ?? 0) + gap) ?? null }

  // consensus. Each family carries a fixed total weight however many rules it
  // has (trend 2, momentum 2, breakout 1, mean reversion 0.5), and a rule whose
  // backtest shows no edge (t below 1) counts a quarter.
  const fam = {}
  for (const st of strategies) fam[st.family] = (fam[st.family] || 0) + 1
  const W = { Trend: 2, Momentum: 2, Breakout: 1, 'Mean reversion': 0.5 }
  let num = 0, den = 0
  for (const st of strategies) {
    // rules with no edge still vote, at a quarter weight, against a full-weight total:
    // if nothing has an edge the score stays near zero
    const w = W[st.family] / fam[st.family]
    // a rule that lost reliably (t at or below -1) gets no vote; one with too few periods to judge counts a quarter
    const k = !st.tested ? 0.25 : st.bt.t >= 1 ? 1 : st.bt.t > -1 ? 0.25 : 0
    num += w * k * st.signal; den += w
  }
  const score = den ? num / den : 0
  const anyEdge = strategies.some((st) => st.edge === 'significant')
  const [, verdict, tone] = VERDICT.find(([t]) => (Number.isFinite(score) ? score : 0) > t) || VERDICT[2]
  const bulls = strategies.filter((x) => x.signal > 0).length, bears = strategies.filter((x) => x.signal < 0).length


  // outlook text: trend, momentum, stretch, levels, range
  const trendUp = strategies.find((x) => x.id === 'cross')?.signal > 0
  const momUp = (c.m.hist.at(-1) ?? 0) >= 0
  const fading = Math.abs(c.m.hist.at(-1) ?? 0) < Math.abs(c.m.hist.at(-4) ?? 0)
  const rNow = c.r.at(-1)
  const stretch = rNow >= 70 ? ' RSI says it is overbought, so a pause or pullback would not be unusual.' : rNow <= 30 ? ' RSI says it is oversold, so a bounce would not be unusual.' : ''
  const trendTxt = trendUp ? (momUp ? 'The long-term trend is up and momentum agrees.' : `The long-term trend is up, but momentum has turned down${fading ? ' and is fading' : ''}.`)
    : (momUp ? `The long-term trend is down, but momentum has turned up${fading ? ', though it is fading' : ''}.` : 'The long-term trend is down and momentum agrees.')
  const lvlTxt = [levels.s1 != null && `support near ${f(levels.s1)}`, levels.r1 != null && `resistance near ${f(levels.r1)}`].filter(Boolean).join(' and ')
  const summary = `${bulls} of ${strategies.length} rules point long and ${bears} short: the signals are ${LEAN[verdict]}. ${trendTxt}${stretch}${anyEdge ? '' : ' No rule shows a statistically significant edge on this series (none reaches t of 2.5, the bar for seven rules tried together), so treat the signals as description, not prediction.'}`
  const outlook = `${lvlTxt ? `Watch ${lvlTxt}. ` : ''}A close ${levels.r1 != null ? `above ${f(levels.r1)} would strengthen the bullish case` : 'at a new high would extend the trend'}; ${levels.s1 != null ? `below ${f(levels.s1)}, the bearish case` : 'a new low would extend the decline'}. A one-standard-deviation 1-month range from recent (EWMA) volatility is ${f(range[0])} to ${f(range[1])}; a normal curve puts about 68% of outcomes inside it, and fat tails fewer.${c.squeeze ? ' The Bollinger squeeze points to a larger move ahead, in either direction.' : ''}`

  return {
    id, unit: s.unit, freq: s.freq, p, level, last: c.last, date: dates[n - 1],
    score, verdict, tone, bulls, bears, anyEdge, summary, outlook, range, levels, cost,
    strategies, indicators, rv,
    // series for charts
    chart: {
      dates, x, fast: c.fast, mid: c.mid, slow: c.slow, bbUp: c.b.up, bbLo: c.b.lo, bbMid: c.b.mid,
      rsi: c.r, macd: c.m.line, macdSig: c.m.signal, macdHist: c.m.hist,
    },
  }
}

// One-line reads for the screener
export function screen(series, ids) {
  return ids.map((id) => {
    const a = analyse(series[id], id)
    if (!a) return null
    const tr = a.strategies.find((x) => x.id === 'cross')
    const mo = a.strategies.find((x) => x.id === 'macd')
    return { id, a, trend: tr?.signal ?? 0, mom: mo?.signal ?? 0, rsi: a.chart.rsi.at(-1) }
  }).filter(Boolean)
}
