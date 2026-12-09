// Live futures, FX and rates quotes from Yahoo Finance (chart API), plus the
// ICE Brent futures strip from ICE's delayed-data page. Run server-side by the
// data job (neither allows browser calls). Yahoo futures quotes are delayed
// about 10 minutes; FX and yields about real time.
//
//   quotes()   last price, previous settle, day range and an intraday path
//   history()  daily closes, about 3 years, for charts and technicals
//   curve()    the next 12 listed contracts for WTI, Brent and Henry Hub
//   iceBrent() ICE Brent futures strip (best effort)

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
  { id: 'wti', symbol: 'CL=F', name: 'WTI crude futures', code: 'CL1', unit: 'US$/bbl', d: 2, group: 'Energy' },
  { id: 'brent', symbol: 'BZ=F', name: 'Brent crude futures', code: 'BZ1', unit: 'US$/bbl', d: 2, group: 'Energy' },
  { id: 'ng', symbol: 'NG=F', name: 'Henry Hub natural gas futures', code: 'NG1', unit: 'US$/MMBtu', d: 3, group: 'Energy' },
  { id: 'rb', symbol: 'RB=F', name: 'RBOB gasoline futures', code: 'RB1', unit: 'US$/gal', d: 4, group: 'Energy' },
  { id: 'ho', symbol: 'HO=F', name: 'ULSD (heating oil) futures', code: 'HO1', unit: 'US$/gal', d: 4, group: 'Energy' },
  { id: 'cad', symbol: 'CAD=X', name: 'USD/CAD', code: 'USD/CAD', unit: 'C$ per US$', d: 4, group: 'FX' },
  { id: 'eur', symbol: 'EURUSD=X', name: 'EUR/USD', code: 'EUR/USD', unit: 'US$ per €', d: 4, group: 'FX' },
  { id: 'dxy', symbol: 'DX-Y.NYB', name: 'US dollar index (ICE DXY)', code: 'DXY', unit: 'index', d: 2, group: 'FX' },
  { id: 'us10y', symbol: '^TNX', name: 'US 10-year yield', code: 'UST 10Y', unit: '%', d: 3, group: 'Rates' },
  { id: 'us3m', symbol: '^IRX', name: 'US 13-week bill yield', code: 'UST 3M', unit: '%', d: 3, group: 'Rates' },
  { id: 'gold', symbol: 'GC=F', name: 'Gold futures', code: 'GC1', unit: 'US$/oz', d: 1, group: 'Cross-asset' },
  { id: 'spx', symbol: 'ES=F', name: 'S&P 500 E-mini futures', code: 'ES1', unit: 'index', d: 2, group: 'Cross-asset' },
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
    id: q.id, symbol: q.symbol, name: q.name, code: q.code, unit: q.unit, group: q.group,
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

// —— ICE Brent futures strip (ICE delayed market data) ——
// The page serves JSON for a product/hub; field names vary, so read them loosely.
export async function iceBrent() {
  const url = 'https://www.ice.com/marketdata/DelayedMarkets.shtml?getContractsAsJson=&productId=254&hubId=403'
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json', Referer: 'https://www.ice.com/products/219/Brent-Crude-Futures/data' }, signal: AbortSignal.timeout(30000) })
  if (!res.ok) throw new Error(`ice ${res.status}`)
  const rows = await res.json()
  if (!Array.isArray(rows) || !rows.length) throw new Error('ice: empty')
  const pts = rows.map((r) => ({
    contract: r.marketStrip || r.strip || r.contract || null,
    price: num(r.lastPrice ?? r.last ?? r.settlementPrice),
    chg: num(r.change),
    time: r.lastTime || r.lastTradeTime || null,
    volume: num(r.volume),
  })).filter((r) => r.contract && r.price != null).slice(0, 12)
  if (pts.length < 2) throw new Error('ice: no prices')
  return {
    id: 'brent_ice', name: 'Brent crude (ICE Futures Europe)', unit: 'US$/bbl', points: pts,
    source: { name: 'ICE, delayed market data', url: 'https://www.ice.com/products/219/Brent-Crude-Futures/data' },
  }
}

// —— Stooq: fallback when Yahoo refuses the data job (it blocks many cloud IPs) ——
// Quote CSV: one row per symbol, with a header row. Futures are delayed.
const STQ = { wti: 'cl.f', brent: 'cb.f', ng: 'ng.f', rb: 'rb.f', ho: 'ho.f', cad: 'usdcad', eur: 'eurusd', dxy: 'dx.f', us10y: '10usy.b', gold: 'gc.f', spx: 'es.f' }
export const STOOQ_HIST = { 'CL=F': 'cl.f', 'BZ=F': 'cb.f', 'NG=F': 'ng.f', 'RB=F': 'rb.f', 'HO=F': 'ho.f', 'DX-Y.NYB': 'dx.f', 'GC=F': 'gc.f', 'ES=F': 'es.f' }
async function stooqText(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) })
  if (!res.ok) throw new Error(`stooq ${res.status}`)
  const t = await res.text()
  if (/<html|captcha|apikey/i.test(t.slice(0, 400))) throw new Error('stooq: refused (HTML page)')
  return t.trim().split(/\r?\n/).map((l) => l.split(','))
}
export async function stooqQuotes() {
  const rows = await stooqText(`https://stooq.com/q/l/?s=${Object.values(STQ).join('+')}&f=sd2t2ohlc&h&e=csv`)
  const h = rows[0].map((x) => x.toLowerCase())
  const col = (r, n) => r[h.indexOf(n)]
  const out = {}
  for (const q of QUOTES) {
    const sym = STQ[q.id]
    const r = rows.find((x) => (col(x, 'symbol') || '').toLowerCase() === sym)
    const price = r ? num(col(r, 'close')) : null
    if (price == null) continue
    const d = col(r, 'date'), t = col(r, 'time')
    const k = 10 ** q.d, rd = (v) => (v == null ? null : Math.round(v * k) / k)
    out[q.id] = {
      id: q.id, symbol: q.symbol, name: q.name, code: q.code, unit: q.unit, group: q.group,
      price: rd(price), prev: null, chg: null, chgPct: null,
      high: rd(num(col(r, 'high'))), low: rd(num(col(r, 'low'))), open: rd(num(col(r, 'open'))),
      // Stooq times are Central European
      time: d && t ? new Date(`${d}T${t}+01:00`).toISOString() : null,
      exchange: null, path: [], source: { name: 'Stooq (delayed)', url: `https://stooq.com/q/?s=${sym}` },
    }
  }
  if (!Object.keys(out).length) throw new Error('stooq: no quotes')
  return out
}
export async function stooqHistory(yahooSymbol, since) {
  const sym = STOOQ_HIST[yahooSymbol]
  if (!sym) throw new Error(`stooq: no map for ${yahooSymbol}`)
  const rows = await stooqText(`https://stooq.com/q/d/l/?s=${sym}&i=d&d1=${since.replace(/-/g, '')}`)
  const h = rows[0].map((x) => x.toLowerCase())
  const di = h.indexOf('date'), ci = h.indexOf('close')
  if (di < 0 || ci < 0) throw new Error('stooq: columns not found')
  return rows.slice(1).map((r) => [r[di], num(r[ci])]).filter(([d, v]) => v != null && /^\d{4}-\d{2}-\d{2}$/.test(d))
}
