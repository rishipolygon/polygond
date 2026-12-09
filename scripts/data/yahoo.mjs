// Live futures, FX and rates quotes from Yahoo Finance (chart API). The data
// job prefers yf_fetch.py (yfinance); this direct client is the fallback. Yahoo futures quotes are delayed
// about 10 minutes; FX and yields about real time.
//
//   quotes()   last price, previous settle, day range and an intraday path
//   history()  daily closes, about 3 years, for charts and technicals
//   curve()    the next 12 listed contracts for WTI, Brent and Henry Hub

const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
const HOSTS = ['https://query1.finance.yahoo.com', 'https://query2.finance.yahoo.com']
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// circuit breaker: after 4 symbols in a row fail outright, Yahoo is down or
// blocking us; stop calling it for the rest of the run
let failsInRow = 0
async function chart(symbol, range, interval) {
  if (failsInRow >= 4) throw new Error(`yahoo ${symbol}: skipped, Yahoo unreachable this run`)
  try { const r = await chart1(symbol, range, interval); failsInRow = 0; return r } catch (e) { if (!/\b404\b/.test(e.message)) failsInRow++; throw e }
}
// Yahoo answers 429 to calls without a session: get the consent cookie from
// fc.yahoo.com, then a crumb, and send both (as yfinance does).
let session = null
async function getSession() {
  if (session) return session
  const r1 = await fetch('https://fc.yahoo.com/', { headers: { 'User-Agent': UA }, redirect: 'manual', signal: AbortSignal.timeout(20000) })
  const set = typeof r1.headers.getSetCookie === 'function' ? r1.headers.getSetCookie() : [r1.headers.get('set-cookie') || '']
  const cookie = set.map((c) => c.split(';')[0]).filter(Boolean).join('; ')
  let crumb = ''
  for (const host of HOSTS) {
    try {
      const r2 = await fetch(`${host}/v1/test/getcrumb`, { headers: { 'User-Agent': UA, Cookie: cookie }, signal: AbortSignal.timeout(20000) })
      const t = (await r2.text()).trim()
      if (r2.ok && t && !t.includes('<') && t.length < 40) { crumb = t; break }
    } catch { /* next host */ }
  }
  session = { cookie, crumb }
  console.log(`yahoo session: cookie ${cookie ? 'yes' : 'no'}, crumb ${crumb ? 'yes' : 'no'}`)
  return session
}

async function chart1(symbol, range, interval) {
  const ses = await getSession().catch(() => ({ cookie: '', crumb: '' }))
  let last = null
  for (let attempt = 0; attempt < 3; attempt++) {
    const host = HOSTS[attempt % 2]
    try {
      const res = await fetch(`${host}/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}&includePrePost=false${ses.crumb ? `&crumb=${encodeURIComponent(ses.crumb)}` : ''}`, {
        headers: { 'User-Agent': UA, Accept: 'application/json', ...(ses.cookie ? { Cookie: ses.cookie } : {}) }, signal: AbortSignal.timeout(30000),
      })
      if (res.status === 429 || res.status >= 500) { last = new Error(`${res.status}`); await sleep(2500 * (attempt + 1)); continue }
      if (!res.ok) throw new Error(`${res.status}`)
      const j = await res.json()
      const r = j?.chart?.result?.[0]
      if (!r) throw new Error(j?.chart?.error?.description || 'no result')
      await sleep(120) // be polite
      return r
    } catch (e) { last = e; await sleep(800) }
  }
  throw new Error(`yahoo ${symbol}: ${last?.message || 'failed'}`)
}

const num = (v) => (v == null || !Number.isFinite(+v) ? null : +v)
const iso = (t) => new Date(t * 1000).toISOString()
// trading date in the exchange's own time zone
const day = (t, off) => new Date((t + (off || 0)) * 1000).toISOString().slice(0, 10)

// What we quote. unit is the display unit; d the decimals.
export const QUOTES = [
  { id: 'wti', symbol: 'CL=F', name: 'WTI crude oil futures (NYMEX)', code: 'WTI crude', tick: 'CL', unit: 'US$/bbl', d: 2, group: 'Energy' },
  { id: 'brent', symbol: 'BZ=F', name: 'Brent crude oil futures (NYMEX)', code: 'Brent crude', tick: 'BZ', unit: 'US$/bbl', d: 2, group: 'Energy' },
  { id: 'ng', symbol: 'NG=F', name: 'Henry Hub natural gas futures (NYMEX)', code: 'Natural gas', tick: 'Henry Hub', unit: 'US$/MMBtu', d: 3, group: 'Energy' },
  { id: 'rb', symbol: 'RB=F', name: 'RBOB gasoline futures (NYMEX)', code: 'Gasoline', tick: 'RBOB', unit: 'US$/gal', d: 4, group: 'Energy' },
  { id: 'ho', symbol: 'HO=F', name: 'ULSD diesel futures (NYMEX)', code: 'Diesel', tick: 'ULSD', unit: 'US$/gal', d: 4, group: 'Energy' },
  { id: 'ttf', symbol: 'TTF=F', name: 'Dutch TTF natural gas futures (ICE Endex)', code: 'European gas', tick: 'TTF', unit: '€/MWh', d: 2, group: 'Energy' },
  { id: 'cad', symbol: 'CAD=X', name: 'Canadian dollars per US dollar', code: 'US dollar in C$', tick: 'USD/CAD', unit: 'C$ per US$', d: 4, group: 'FX' },
  { id: 'eur', symbol: 'EURUSD=X', name: 'US dollars per euro', code: 'Euro in US$', tick: 'EUR/USD', unit: 'US$ per €', d: 4, group: 'FX' },
  { id: 'dxy', symbol: 'DX-Y.NYB', name: 'US dollar index (ICE)', code: 'US dollar index', tick: 'DXY', unit: 'index', d: 2, group: 'FX' },
  { id: 'us10y', symbol: '^TNX', name: 'US Treasury 10-year yield', code: 'US 10-year yield', unit: '%', d: 3, group: 'Rates' },
  { id: 'us5y', symbol: '^FVX', name: 'US Treasury 5-year yield', code: 'US 5-year yield', unit: '%', d: 3, group: 'Rates' },
  { id: 'us30y', symbol: '^TYX', name: 'US Treasury 30-year yield', code: 'US 30-year yield', unit: '%', d: 3, group: 'Rates' },
  { id: 'us3m', symbol: '^IRX', name: 'US Treasury 13-week bill yield', code: 'US 3-month bill', unit: '%', d: 3, group: 'Rates' },
  { id: 'gold', symbol: 'GC=F', name: 'Gold futures (COMEX)', code: 'Gold', tick: 'GC', unit: 'US$/oz', d: 1, group: 'Markets' },
  { id: 'spx', symbol: 'ES=F', name: 'S&P 500 E-mini futures (CME)', code: 'S&P 500', tick: 'ES', unit: 'index', d: 2, group: 'Markets' },
  { id: 'vix', symbol: '^VIX', name: 'Cboe volatility index', code: 'Volatility index', tick: 'VIX', unit: 'index', d: 2, group: 'Markets' },
  { id: 'xeg', symbol: 'XEG.TO', name: 'iShares S&P/TSX Capped Energy ETF', code: 'TSX energy', tick: 'XEG', unit: 'C$', d: 2, group: 'Stocks' },
  { id: 'cnq', symbol: 'CNQ.TO', name: 'Canadian Natural Resources', code: 'Canadian Natural', tick: 'CNQ', unit: 'C$', d: 2, group: 'Stocks' },
  { id: 'su', symbol: 'SU.TO', name: 'Suncor Energy', code: 'Suncor', tick: 'SU', unit: 'C$', d: 2, group: 'Stocks' },
  { id: 'cve', symbol: 'CVE.TO', name: 'Cenovus Energy', code: 'Cenovus', tick: 'CVE', unit: 'C$', d: 2, group: 'Stocks' },
  { id: 'imo', symbol: 'IMO.TO', name: 'Imperial Oil', code: 'Imperial Oil', tick: 'IMO', unit: 'C$', d: 2, group: 'Stocks' },
  { id: 'enb', symbol: 'ENB.TO', name: 'Enbridge', code: 'Enbridge', tick: 'ENB', unit: 'C$', d: 2, group: 'Stocks' },
  { id: 'trp', symbol: 'TRP.TO', name: 'TC Energy', code: 'TC Energy', tick: 'TRP', unit: 'C$', d: 2, group: 'Stocks' },
]
const src = (s) => ({ name: 'Yahoo Finance (exchange data, futures delayed about 10 minutes)', url: `https://finance.yahoo.com/quote/${encodeURIComponent(s)}` })

function fromChart(q, r) {
  const m = r.meta || {}
  const price = num(m.regularMarketPrice)
  const prev = num(m.chartPreviousClose ?? m.previousClose)
  if (price == null) throw new Error(`${q.symbol}: no price`)
  const ts = r.timestamp || [], cl = r.indicators?.quote?.[0]?.close || []
  const path = ts.map((t, i) => [iso(t), num(cl[i])]).filter(([, v]) => v != null)
  const k = 10 ** q.d, rd = (v) => (v == null ? null : Math.round(v * k) / k)
  return {
    id: q.id, symbol: q.symbol, name: q.name, code: q.code, tick: q.tick, unit: q.unit, group: q.group,
    price: rd(price), prev: rd(prev), chg: prev != null ? rd(price - prev) : null,
    chgPct: prev ? Math.round(((price - prev) / Math.abs(prev)) * 10000) / 100 : null,
    high: rd(num(m.regularMarketDayHigh)), low: rd(num(m.regularMarketDayLow)),
    time: m.regularMarketTime ? iso(m.regularMarketTime) : null,
    exchange: m.fullExchangeName || m.exchangeName || null, tz: m.exchangeTimezoneName || null,
    path: path.map(([t, v]) => [t, rd(v)]),
    source: src(q.symbol),
  }
}

export async function quotes() {
  const out = {}, errors = []
  for (const q of QUOTES) {
    try { out[q.id] = fromChart(q, await chart(q.symbol, '1d', '5m')) } catch (e) { errors.push(e.message) }
  }
  return { quotes: out, errors }
}

// daily closes for a symbol, [[yyyy-mm-dd, close]]
export async function history(symbol, range = '3y') {
  const r = await chart(symbol, range, '1d')
  const off = r.meta?.gmtoffset || 0
  const ts = r.timestamp || [], cl = r.indicators?.quote?.[0]?.close || []
  const m = new Map()
  ts.forEach((t, i) => { const v = num(cl[i]); if (v != null) m.set(day(t, off), v) })
  return [...m.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))
}
export const yahooSrc = src

// —— forward curves from individual contracts (e.g. CLF27.NYM) ——
const MCODE = 'FGHJKMNQUVXZ'
const MNAME = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const CURVES = [
  { id: 'wti', root: 'CL', name: 'WTI crude (NYMEX)', unit: 'US$/bbl', d: 2 },
  { id: 'brent', root: 'BZ', name: 'Brent crude (NYMEX Brent financial)', unit: 'US$/bbl', d: 2 },
  { id: 'ng', root: 'NG', name: 'Henry Hub natural gas (NYMEX)', unit: 'US$/MMBtu', d: 3 },
]
export async function curve(n = 12) {
  const out = {}, errors = []
  const now = new Date()
  for (const c of CURVES) {
    const pts = []
    for (let k = 0; k < n + 4 && pts.length < n; k++) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + k, 1))
      const sym = `${c.root}${MCODE[d.getUTCMonth()]}${String(d.getUTCFullYear()).slice(2)}.NYM`
      try {
        const r = await chart(sym, '1mo', '1d')
        const m = r.meta || {}
        const t = m.regularMarketTime
        // expired or not trading: skip
        if (!t || Date.now() / 1000 - t > 5 * 86400 || num(m.regularMarketPrice) == null) continue
        const off = m.gmtoffset || 0
        const ts = r.timestamp || [], cl = r.indicators?.quote?.[0]?.close || []
        const closes = ts.map((x, i) => [day(x, off), num(cl[i])]).filter(([, v]) => v != null)
        const weekAgo = closes.filter(([dd]) => dd <= day(t - 7 * 86400, off)).at(-1)
        const k2 = 10 ** c.d, rd = (v) => (v == null ? null : Math.round(v * k2) / k2)
        pts.push({ contract: `${MNAME[d.getUTCMonth()]} ${d.getUTCFullYear()}`, symbol: sym, price: rd(num(m.regularMarketPrice)), weekAgo: rd(weekAgo?.[1] ?? null), time: iso(t) })
      } catch (e) { if (pts.length) errors.push(`${sym}: ${e.message}`) }
    }
    if (pts.length < 3) { errors.push(`curve ${c.id}: only ${pts.length} contracts`); continue }
    const p = pts.map((x) => x.price)
    const k2 = 10 ** c.d, rd = (v) => Math.round(v * k2) / k2
    out[c.id] = {
      id: c.id, name: c.name, unit: c.unit, points: pts, asOf: pts[0].time,
      spreads: {
        m1m2: rd(p[0] - p[1]),
        m1m6: p.length >= 6 ? rd(p[0] - p[5]) : null,
        m1m12: p.length >= 12 ? rd(p[0] - p[11]) : null,
      },
      structure: p[0] > p[Math.min(5, p.length - 1)] ? 'backwardation' : 'contango',
      source: { name: 'Yahoo Finance, NYMEX contracts (delayed about 10 minutes)', url: `https://finance.yahoo.com/quote/${c.root}=F/futures` },
    }
  }
  return { curves: out, errors }
}
