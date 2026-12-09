// CME Group markets from free public sources (scripts/data/fetch.mjs runs this).
//
// 1. NYMEX futures, contracts 1-4, for WTI crude and Henry Hub natural gas, as
//    the EIA republishes them (daily, a few days' lag). From these: the front
//    month, the M1-M4 calendar spread and the shape of the curve.
// 2. CFTC Commitments of Traders, weekly: who holds the CME, NYMEX and COMEX
//    futures. Commodities use the disaggregated report (managed money);
//    financial futures use Traders in Financial Futures (leveraged funds).
//
// CME's own quote feeds need a licence, so they are not used.

const UA = 'PolygonDigitalData/1.0 (+https://polygond.com/dashboard)'
async function get(url, type = 'text') {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: type === 'json' ? 'application/json' : '*/*' }, signal: AbortSignal.timeout(60000), redirect: 'follow' })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return type === 'json' ? res.json() : res.text()
}
const round = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d
const MON = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 }

// —— EIA history pages: one row per week, "2026 Nov-30 to Dec- 4", then Mon..Fri ——
export async function eiaDaily(url, since) {
  const html = await get(url)
  const out = []
  const row = /<tr[^>]*>([\s\S]*?)<\/tr>/gi
  let m
  while ((m = row.exec(html))) {
    const cells = [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((c) => c[1].replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim())
    if (cells.length < 6) continue
    const w = /(\d{4})\s+([A-Z][a-z]{2})-\s*(\d{1,2})\s+to/.exec(cells[0])
    if (!w || !(w[2] in MON)) continue
    const start = Date.UTC(+w[1], MON[w[2]], +w[3])
    for (let i = 0; i < 5; i++) {
      const v = (cells[1 + i] || '').replace(/,/g, '')
      if (v === '' || isNaN(+v)) continue
      const d = new Date(start + i * 864e5).toISOString().slice(0, 10)
      if (d >= since) out.push([d, +v])
    }
  }
  if (out.length < 20) throw new Error(`eia: too few rows from ${url}`)
  return out.sort((a, b) => (a[0] < b[0] ? -1 : 1))
}

const FUT = {
  // Each series has two public addresses: the static history page and the LeafHandler view. Try both.
  wti: { name: 'WTI crude (NYMEX CL)', unit: 'US$/bbl', page: 'https://www.eia.gov/dnav/pet/pet_pri_fut_s1_d.htm',
    urls: (n) => [`https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=RCLC${n}&f=D`, `https://www.eia.gov/dnav/pet/hist/rclc${n}d.htm`] },
  ng: { name: 'Henry Hub natural gas (NYMEX NG)', unit: 'US$/MMBtu', page: 'https://www.eia.gov/dnav/ng/ng_pri_fut_s1_d.htm',
    urls: (n) => [`https://www.eia.gov/dnav/ng/hist/rngc${n}d.htm`, `https://www.eia.gov/dnav/ng/hist/LeafHandler.ashx?n=NG&s=RNGC${n}&f=D`, `https://www.eia.gov/dnav/ng/hist/LeafHandler.ashx?n=ng&s=rngc${n}&f=d`] },
}

async function firstOk(urls, since) {
  const errs = []
  for (const u of urls) { try { return await eiaDaily(u, since) } catch (e) { errs.push(e.message) } }
  throw new Error(errs.join(' | '))
}

// The four contracts, joined by date; plus snapshots of the curve.
// Each product stands alone: a failure in one does not stop the other.
export async function futures(since) {
  const out = {}, errors = []
  for (const [k, f] of Object.entries(FUT)) {
   try {
    const cs = []
    for (let n = 1; n <= 4; n++) cs.push(await firstOk(f.urls(n), since))
    const maps = cs.map((c) => new Map(c))
    const dates = cs[0].map(([d]) => d).filter((d) => maps.every((mp) => mp.has(d)))
    const curveAt = (d) => maps.map((mp) => mp.get(d))
    const last = dates.at(-1)
    // EIA stopped republishing NYMEX futures after 2024-04-05. Never ship old prices as current.
    if (!last || Date.now() - Date.parse(last) > 6 * 864e5) throw new Error(`EIA futures stop at ${last}; no current data`)
    const ago = (days) => { const t = Date.parse(last) - days * 864e5; return [...dates].reverse().find((d) => Date.parse(d) <= t) }
    const snaps = [['Latest', last], ['1 week ago', ago(7)], ['1 month ago', ago(30)], ['1 year ago', ago(365)]]
      .filter(([, d]) => d).map(([label, d]) => ({ label, date: d, prices: curveAt(d) }))
    out[k] = {
      name: f.name, unit: f.unit,
      source: { name: 'EIA, NYMEX futures prices (contracts 1-4)', url: f.page },
      m1: cs[0],
      spread14: dates.map((d) => [d, round(maps[0].get(d) - maps[3].get(d))]),
      spread12: dates.map((d) => [d, round(maps[0].get(d) - maps[1].get(d))]),
      curve: snaps,
    }
   } catch (e) { errors.push(`${k}: ${e.message}`) }
  }
  if (!Object.keys(out).length) throw new Error(errors.join('; '))
  if (errors.length) out.errors = errors
  return out
}

// —— CFTC Commitments of Traders (Socrata, no key) ——
const DISAGG = '72hh-3qpy' // Disaggregated, futures only
const TFF = 'gpe5-46if' // Traders in Financial Futures, futures only
export const COT = [
  { id: 'wti', name: 'WTI crude', venue: 'NYMEX', code: '067651', ds: DISAGG, who: 'Managed money' },
  { id: 'ng', name: 'Henry Hub natural gas', venue: 'NYMEX', code: '023651', ds: DISAGG, who: 'Managed money' },
  { id: 'rbob', name: 'RBOB gasoline', venue: 'NYMEX', code: '111659', ds: DISAGG, who: 'Managed money' },
  { id: 'ulsd', name: 'ULSD (heating oil)', venue: 'NYMEX', code: '022651', ds: DISAGG, who: 'Managed money' },
  { id: 'gold', name: 'Gold', venue: 'COMEX', code: '088691', ds: DISAGG, who: 'Managed money' },
  { id: 'copper', name: 'Copper', venue: 'COMEX', code: '085692', ds: DISAGG, who: 'Managed money' },
  { id: 'cad', name: 'Canadian dollar', venue: 'CME', code: '090741', ds: TFF, who: 'Leveraged funds' },
  { id: 'ust10', name: '10-year Treasury note', venue: 'CBOT', code: '043602', ds: TFF, who: 'Leveraged funds' },
  { id: 'es', name: 'E-mini S&P 500', venue: 'CME', code: '13874A', ds: TFF, who: 'Leveraged funds' },
]

// Field names differ by report; find them by pattern.
const pick = (row, re) => {
  const k = Object.keys(row).find((x) => re.test(x))
  const v = k == null || row[k] == null || String(row[k]).trim() === '' ? null : +row[k]
  return Number.isFinite(v) ? v : null
}

export async function cot() {
  const out = [], errors = []
  for (const c of COT) {
   try {
    const url = `https://publicreporting.cftc.gov/resource/${c.ds}.json?$where=${encodeURIComponent(`cftc_contract_market_code='${c.code}'`)}&$order=report_date_as_yyyy_mm_dd%20DESC&$limit=160`
    const rows = await get(url, 'json')
    if (!rows?.length) throw new Error(`cot ${c.id}: no rows`)
    const longRe = c.ds === DISAGG ? /^m_money_positions_long/ : /^lev_money_positions_long/
    const shortRe = c.ds === DISAGG ? /^m_money_positions_short/ : /^lev_money_positions_short/
    const hist = rows.map((r) => {
      const L = pick(r, longRe), S = pick(r, shortRe), oi = pick(r, /^open_interest_all$/)
      return { date: String(r.report_date_as_yyyy_mm_dd).slice(0, 10), long: L, short: S, net: L - S, oi }
    }).filter((r) => r.long != null && r.short != null && r.oi).reverse()
    if (hist.length < 10) throw new Error(`cot ${c.id}: fields not found`)
    const nets = hist.map((r) => r.net)
    const last = hist.at(-1), prev = hist.at(-2)
    const lo = Math.min(...nets), hi = Math.max(...nets)
    out.push({
      ...c,
      date: last.date,
      long: last.long, short: last.short, net: last.net, oi: last.oi,
      netPctOi: round((last.net / last.oi) * 100, 1),
      chg: prev ? last.net - prev.net : null,
      // percentile rank of today's net among the last ~3 years of weeks
      // (0 = most short of the period, 100 = most long)
      pctile: Math.round((nets.filter((v) => v < last.net).length + 0.5 * (nets.filter((v) => v === last.net).length - 1)) / Math.max(1, nets.length - 1) * 100),
      // where it sits between the period's low and high
      rangePos: hi > lo ? Math.round(((last.net - lo) / (hi - lo)) * 100) : 50,
      weeks: hist.length,
      lo, hi,
      hist: hist.map((r) => [r.date, r.net]),
    })
   } catch (e) { errors.push(`${c.id}: ${e.message}`) }
  }
  if (!out.length) throw new Error(errors.join('; '))
  return {
    errors,
    source: { name: 'CFTC, Commitments of Traders', url: 'https://www.cftc.gov/MarketReports/CommitmentsofTraders/index.htm' },
    markets: out,
  }
}
