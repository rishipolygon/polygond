// Free, keyless market data for the Polygon Intel terminal (/intel).
//
//   npm run data
//
// Writes public/data/dashboard.json (what the page reads) and one CSV per series
// in public/data/ (what readers download). Every source is public and free to
// use; each series carries its source name and URL. If a source fails, the
// series keeps its last good values from the previous dashboard.json, marked stale.
//
// Sources: Yahoo Finance (futures, FX, yields: live quotes and daily history),
// ICE (Brent strip), FRED (St. Louis Fed), EIA (gas storage, weekly petroleum report),
// Alberta Economic Dashboard, Kalshi and Polymarket (scripts/data/predictions.mjs).
// Runs in the deploy workflow before each build.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { spawnSync } from 'node:child_process'

// Node's fetch ignores HTTPS_PROXY unless NODE_USE_ENV_PROXY=1; re-run once with it.
if (process.env.HTTPS_PROXY && !process.env.NODE_USE_ENV_PROXY) {
  const r = spawnSync(process.execPath, ['--no-warnings', ...process.argv.slice(1)], {
    stdio: 'inherit', env: { ...process.env, NODE_USE_ENV_PROXY: '1' },
  })
  process.exit(r.status ?? 1)
}

import { predictions, implied } from './predictions.mjs'
import { cot } from './cme.mjs'
import { news as newsFeeds } from './news.mjs'
import { cmeSettlements } from './cme_settle.mjs'
import { tradingDays as monthTradingDays, nyNow } from '../../src/intel/cme.js'
import { quotes, history, curve, yahooSrc, QUOTES } from './yahoo.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const outDir = join(root, 'public', 'data')
const outPath = join(outDir, 'dashboard.json')
mkdirSync(outDir, { recursive: true })
const UA = 'PolygonDigitalData/1.0 (+https://polygond.com/dashboard)'
async function get(url, type = 'text') {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(60000), redirect: 'follow' })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return type === 'json' ? res.json() : res.text()
}

// The last good data is what the live site serves now, not the copy in git
// (the job never commits its output). Fall back to the checked-in file.
async function loadPrevious() {
  try {
    const res = await fetch('https://polygond.com/data/dashboard.json', { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) })
    if (res.ok) { const j = await res.json(); if (j?.series) { console.log(`previous: live site, generated ${j.generated}`); return j } }
  } catch { /* fall through */ }
  console.log('previous: checked-in public/data/dashboard.json')
  return existsSync(outPath) ? JSON.parse(readFileSync(outPath, 'utf8')) : { series: {} }
}
const previous = await loadPrevious()

// strict number: '' , '.', 'NA', '1,2x' are missing, never 0
const fin = (v) => {
  if (v == null) return null
  const t = String(v).replace(/,/g, '').trim()
  if (t === '' || t === '.' || !/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(t)) return null
  const n = +t
  return Number.isFinite(n) ? n : null
}
const round = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d
const isoDay = (d) => d.slice(0, 10)
const yearsAgo = (n) => { const d = new Date(); d.setFullYear(d.getFullYear() - n); return d.toISOString().slice(0, 10) }

// ——— Yahoo Finance via yfinance (scripts/data/yf_fetch.py writes .cache/yf.json
// just before this job; it gets through where plain HTTP clients get 429) ———
const yfPath = join(root, '.cache', 'yf.json')
const YF = (() => {
  try {
    if (!existsSync(yfPath)) return null
    const j = JSON.parse(readFileSync(yfPath, 'utf8'))
    if (Date.now() - Date.parse(j.generated) > 2 * 36e5) return null // not from this run
    console.log(`yfinance ${j.yfinance}: ${Object.keys(j.quotes || {}).length} quotes, ${Object.keys(j.history || {}).length} histories, ${Object.keys(j.curves || {}).length} curves`)
    return j
  } catch { return null }
})()

// ——— FRED (fredgraph.csv needs no key) ———
async function fred(id, since = yearsAgo(3)) { // 3 years: enough for 200-day averages and strategy backtests
  const text = await get(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=${since}`)
  return text.trim().split('\n').slice(1)
    .map((l) => l.split(','))
    .map(([d, v]) => [d, fin(v)])
    .filter(([d, v]) => v != null && /^\d{4}-\d{2}-\d{2}$/.test(d))
}
const fredSrc = (id) => ({ name: 'FRED, Federal Reserve Bank of St. Louis', url: `https://fred.stlouisfed.org/series/${id}` })

// join two daily series on date
function zip(a, b, f) {
  const m = new Map(b)
  return a.filter(([d]) => m.has(d)).map(([d, v]) => [d, round(f(v, m.get(d)))])
}

// overlay b on a by date (b wins), sorted
function merge(a, b) {
  const m = new Map(a)
  for (const [d, v] of b) m.set(d, v)
  return [...m.entries()].sort((x, y) => (x[0] < y[0] ? -1 : 1))
}

// ——— US Treasury daily par yield curve: published the same evening, a day
// before FRED's H.15 copy ———
async function treasury() {
  const yr = new Date().getUTCFullYear(), out = {}
  for (const y of [yr - 1, yr]) {
    const rows = parseCsv(await get(`https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/${y}/all?type=daily_treasury_yield_curve&field_tdr_date_value=${y}&page&_format=csv`))
    const h = rows[0].map((x) => x.replace(/"/g, '').trim())
    for (const [k, col] of [['2y', '2 Yr'], ['10y', '10 Yr']]) {
      const i = h.indexOf(col), di = h.indexOf('Date')
      if (i < 0 || di < 0) throw new Error(`treasury ${y}: no "${col}" column`)
      for (const r of rows.slice(1)) {
        const [m, d, yy] = (r[di] || '').split('/')
        const v = fin(r[i])
        if (yy && v != null) (out[k] ||= []).push([`${yy}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`, v])
      }
    }
  }
  for (const k in out) out[k].sort((a, b) => (a[0] < b[0] ? -1 : 1))
  if (!out['10y']?.length) throw new Error('treasury: no rows')
  return out
}
const tsySrc = { name: 'US Treasury, daily par yield curve (history: FRED)', url: 'https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve' }

// ——— ECB euro reference rate (published 16:00 CET each business day) ———
async function ecbUsd(since) {
  const rows = parseCsv(await get(`https://data-api.ecb.europa.eu/service/data/EXR/D.USD.EUR.SP00.A?startPeriod=${since}&format=csvdata`))
  const h = rows[0], di = h.indexOf('TIME_PERIOD'), vi = h.indexOf('OBS_VALUE')
  if (di < 0 || vi < 0) throw new Error('ecb: columns not found')
  return rows.slice(1).map((r) => [r[di], fin(r[vi])]).filter(([d, v]) => v != null && /^\d{4}-\d{2}-\d{2}$/.test(d))
}

// ——— Bank of Canada daily exchange rate (Valet API) ———
async function bocUsdCad(since) {
  const j = await get(`https://www.bankofcanada.ca/valet/observations/FXUSDCAD/json?start_date=${since}`, 'json')
  return j.observations.map((o) => [o.d, fin(o.FXUSDCAD?.v)]).filter(([, v]) => v != null)
}

// ——— Alberta Economic Dashboard (monthly) ———
// One type per request (a request for two types joined by ';' was refused with 403 while single types were served),
// with a pause between calls and up to three tries.
async function albertaRows(table, type) {
  const url = `https://api.economicdata.alberta.ca/data?table=${table}${type ? `&Type=${type}` : ''}`
  let last
  for (let i = 0; i < 3; i++) {
    if (i) await new Promise((r) => setTimeout(r, 4000 * i))
    try { return await get(url, 'json') } catch (e) { last = e }
  }
  throw last
}
async function alberta(table, type) {
  const rows = []
  for (const t of type ? type.split(';') : [null]) {
    rows.push(...(await albertaRows(table, t)))
    await new Promise((r) => setTimeout(r, 1500))
  }
  const byType = {}
  for (const r of rows) {
    const t = (r['Type '] ?? r.Type ?? '').trim()
    const v = fin(r.Value)
    if (v == null) continue
    ;(byType[t] ||= []).push([isoDay(r.Date), v])
  }
  for (const k in byType) byType[k] = byType[k].filter(([d]) => d >= yearsAgo(6))
  return byType
}
const abSrc = (page) => ({ name: 'Alberta Economic Dashboard, Government of Alberta', url: `https://economicdashboard.alberta.ca/${page}` })

// RFC 4180 CSV: quoted fields may contain commas, quotes and line breaks
function parseCsv(text) {
  const rows = []; let row = []; let cur = ''; let q = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++ } else q = false } else cur += ch
    } else if (ch === '"') q = true
    else if (ch === ',') { row.push(cur.trim()); cur = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(cur.trim()); rows.push(row); row = []; cur = ''
    } else cur += ch
  }
  if (cur || row.length) { row.push(cur.trim()); rows.push(row) }
  return rows.filter((r) => r.length > 1)
}

// ——— EIA weekly natural gas storage ———
async function eiaStorage() {
  const j = JSON.parse((await get('https://ir.eia.gov/ngs/wngsr.json')).replace(/^﻿/, ''))
  const total = j.series.find((s) => /total lower 48/i.test(s.name))
  const c = total.calculated
  const week = j.current_week
  return {
    week,
    release: j.release_date,
    stocks: total.data?.[0]?.[1] ?? c.stocks ?? null,
    raw: total,
    net_change: c.net_change,
    five_year_avg: c['5yr-avg'],
    vs_five_year_pct: c['pct-chg_5yr-avg'],
    year_ago: total.data?.[2]?.[1] ?? null,
    vs_year_ago_pct: c['pct-change_yrago'],
  }
}

// ——— EIA Weekly Petroleum Status Report: stocks and trade ———
// ir.eia.gov/wpsr/tableN.csv: label columns, then this week, last week, ...
// The header row names the week columns (m/d/yy); the third date is a year ago.
async function wpsrTable(n) {
  const rows = parseCsv((await get(`https://ir.eia.gov/wpsr/table${n}.csv`)).replace(/^﻿/, ''))
  const head = rows[0]
  const dates = head.map((h, i) => (/^\d{1,2}\/\d{1,2}\/\d{2}$/.test(h.trim()) ? i : -1)).filter((i) => i >= 0)
  const val = (r, i) => { const v = (r[i] || '').replace(/,/g, '').trim(); return v === '' || isNaN(+v) ? null : +v }
  const iso = (h) => { const [m, d, y] = h.trim().split('/'); return `20${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}` }
  return {
    week: iso(head[dates[0]]),
    rows: rows.slice(1).map((r) => ({ label: r.slice(0, dates[0]).map((x) => x.trim()).filter((x) => x && isNaN(+x.replace(/,/g, ''))).pop() || '', cur: val(r, dates[0]), prev: val(r, dates[1]), yearAgo: val(r, dates[2]) })),
  }
}
async function wpsrBalance() {
  const [t4, t7, t8, t9] = await Promise.all([wpsrTable(4), wpsrTable(7), wpsrTable(8), wpsrTable(9)])
  const find = (t, label, from = 0) => { const i = t.rows.findIndex((r, j) => j >= from && r.label === label); if (i < 0) throw new Error(`wpsr: no row "${label}"`); return { ...t.rows[i], i } }
  const crudeNet = find(t7, 'Crude Oil Net Imports (Incl. SPR)')
  const row = (group, label, unit, r) => ({ group, label, unit, cur: r.cur, prev: r.prev, chg: r.cur != null && r.prev != null ? round(r.cur - r.prev, 3) : null, yearAgo: r.yearAgo })
  return {
    week: t4.week,
    rows: [
      row('Stocks', 'Crude oil, commercial', 'MMbbl', find(t4, 'Commercial (Excluding SPR)')),
      row('Stocks', 'Cushing, Oklahoma', 'MMbbl', find(t4, 'Cushing')),
      row('Stocks', 'Strategic Petroleum Reserve', 'MMbbl', find(t4, 'SPR')),
      row('Stocks', 'Motor gasoline', 'MMbbl', find(t4, 'Total Motor Gasoline')),
      row('Stocks', 'Distillate fuel oil', 'MMbbl', find(t4, 'Distillate Fuel Oil')),
      row('Trade', 'Crude imports', 'kb/d', find(t7, 'Commercial', crudeNet.i)),
      row('Trade', 'Crude imports from Canada', 'kb/d', find(t8, 'Canada')),
      row('Trade', 'Crude exports', 'kb/d', find(t7, 'Exports', crudeNet.i)),
      row('Trade', 'Crude net imports', 'kb/d', crudeNet),
      row('Trade', 'Total exports, crude and products', 'kb/d', find(t7, 'Exports')),
      row('Supply', 'US crude production', 'kb/d', find(t9, 'Domestic Production')),
      row('Supply', 'Refinery crude inputs', 'kb/d', find(t9, 'Crude Oil Inputs')),
    ],
  }
}

// ——— assemble ———
const series = {}
const errors = []
const warnings = []
// Oldest last observation that still counts as current, in calendar days.
// FRED/EIA spot oil and gas are posted weekly, so they get 12 days.
const MAX_AGE = { daily: 6, weekly: 12, monthly: 95 }
const ageDays = (iso) => (Date.now() - Date.parse(iso + 'T00:00:00Z')) / 864e5
function validate(id, data, meta, prevData) {
  if (!Array.isArray(data) || !data.length) throw new Error('no rows')
  let last = ''
  for (const [d, v] of data) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) throw new Error(`bad date ${d}`)
    if (d <= last) throw new Error(`dates out of order at ${d}`)
    if (!Number.isFinite(v)) throw new Error(`non-number at ${d}`)
    if (meta.range && (v < meta.range[0] || v > meta.range[1])) throw new Error(`${v} on ${d} is outside ${meta.range[0]}..${meta.range[1]}`)
    last = d
  }
  if (prevData?.length) {
    if (last < prevData.at(-1)[0]) throw new Error(`last date ${last} is older than the previous run's ${prevData.at(-1)[0]}`)
    if (data.length < prevData.length * 0.6) throw new Error(`only ${data.length} rows, previous run had ${prevData.length}`)
  }
}
async function add(id, meta, fn) {
  const prev = previous.series?.[id]
  try {
    let data = await fn(), extra = {}
    if (data && !Array.isArray(data)) { extra = data.meta || {}; data = data.data }
    validate(id, data, meta, prev?.data)
    const asOf = data.at(-1)[0]
    const maxAge = meta.maxAge ?? MAX_AGE[meta.freq] ?? 12
    const old = ageDays(asOf) > maxAge
    if (old) warnings.push(`${id}: last observation ${asOf} is older than ${maxAge} days`)
    const { range, ...keep } = meta
    series[id] = { id, ...keep, ...extra, data, asOf, updated: new Date().toISOString(), stale: old, ...(old ? { staleReason: `No new data since ${asOf}` } : {}) }
  } catch (e) {
    errors.push(`${id}: ${e.message}`)
    if (prev) {
      const since = prev.failingSince || new Date().toISOString()
      // a series that has failed for 14 days is dropped, not shown
      if (Date.now() - Date.parse(since) > 14 * 864e5) { errors.push(`${id}: dropped after failing since ${since.slice(0, 10)}`); return }
      series[id] = { ...prev, asOf: prev.data?.at(-1)?.[0], stale: true, staleReason: `Source failed: ${e.message}`, failingSince: since }
    }
  }
}

const cache = {}
const once = (k, fn) => (cache[k] ||= fn())

const OIL = [-50, 300]
await add('wti', { label: 'WTI crude, Cushing spot', unit: 'US$/bbl', freq: 'daily', maxAge: 12, lag: 'EIA posts spot prices weekly, about 5 business days behind', range: OIL, source: fredSrc('DCOILWTICO') }, () => fred('DCOILWTICO'))
await add('brent', { label: 'Brent crude, Europe spot (FOB)', unit: 'US$/bbl', freq: 'daily', maxAge: 12, lag: 'EIA posts spot prices weekly, about 5 business days behind', range: OIL, source: fredSrc('DCOILBRENTEU') }, () => fred('DCOILBRENTEU'))
await add('brent_wti', { label: 'Brent minus WTI, spot', unit: 'US$/bbl', freq: 'daily', maxAge: 12, range: [-30, 40], source: fredSrc('DCOILBRENTEU'), derived: 'Brent Europe spot minus WTI Cushing spot, same day. Spot, not the futures arb' },
  async () => zip(await fred('DCOILBRENTEU'), await fred('DCOILWTICO'), (b, w) => b - w))
await add('crack_321', { label: '3-2-1 crack, NYH spot', unit: 'US$/bbl', freq: 'daily', maxAge: 12, range: [-30, 120], source: fredSrc('DGASNYH'),
  derived: '(2 x NYH conventional gasoline + 1 x NYH ULSD) x 42 / 3, minus WTI Cushing. All spot; not RBOB/HO futures' },
  async () => {
    const [g, u, w] = await Promise.all([fred('DGASNYH'), fred('DDFUELNYH'), fred('DCOILWTICO')])
    const gu = zip(g, u, (gv, uv) => ((2 * gv + uv) * 42) / 3)
    return zip(gu, w, (p, wv) => p - wv)
  })
await add('henry_hub', { label: 'Henry Hub natural gas, spot', unit: 'US$/MMBtu', freq: 'daily', maxAge: 12, lag: 'EIA posts spot prices weekly, about 5 business days behind', range: [0, 60], source: fredSrc('DHHNGSP') }, () => fred('DHHNGSP'))
// USD/CAD: the Bank of Canada daily rate (posted 16:30 ET the same day), which
// Canadian crude contracts usually convert at. FRED's H.10 copy is a week behind;
// it is only the fallback.
const bocSrc = { name: 'Bank of Canada, daily exchange rates', url: 'https://www.bankofcanada.ca/rates/exchange/daily-exchange-rates/' }
await add('cad_usd', { label: 'USD/CAD, Bank of Canada daily rate', unit: 'C$ per US$', freq: 'daily', range: [0.9, 2], source: bocSrc },
  async () => {
    try { return await bocUsdCad(yearsAgo(3)) } catch (e) {
      warnings.push(`cad_usd: Bank of Canada failed (${e.message}); using FRED DEXCAUS`)
      return { data: await fred('DEXCAUS'), meta: { label: 'USD/CAD, Fed H.10 noon rate', source: fredSrc('DEXCAUS') } }
    }
  })

await add('wcs', { label: 'WCS, Hardisty (monthly average)', unit: 'US$/bbl', freq: 'monthly', range: OIL, source: abSrc('OilPrice') },
  async () => (await once('ab_oil', () => alberta('OilPrices', 'WCS;WTI'))).WCS)
await add('wcs_wti', { label: 'WCS minus WTI (monthly average)', unit: 'US$/bbl', freq: 'monthly', source: abSrc('OilPrice'), range: [-80, 20], derived: 'Monthly average WCS Hardisty minus monthly average WTI, both from the Alberta dashboard. Not the trade-cycle index differential' },
  async () => { const o = await once('ab_oil', () => alberta('OilPrices', 'WCS;WTI')); return zip(o.WCS, o.WTI, (c, w) => c - w) })
await add('ab_gas', { label: 'Alberta natural gas price, monthly (government)', unit: 'C$/GJ', freq: 'monthly', range: [-5, 50], note: 'Alberta government monthly gas price. Not AECO 5A daily', source: abSrc('NaturalGasPrice') },
  async () => { const g = await alberta('NaturalGasPrices'); if (!g.NatGas) throw new Error(`no "NatGas" type, got ${Object.keys(g).join(', ')}`); return g.NatGas })

// FX
await add('eur_usd', { label: 'EUR/USD, ECB reference rate', unit: 'US$ per €', freq: 'daily', range: [0.6, 2], source: { name: 'European Central Bank, euro reference rates', url: 'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/eurofxref-graph-usd.en.html' } },
  async () => {
    try { return await ecbUsd(yearsAgo(3)) } catch (e) {
      warnings.push(`eur_usd: ECB failed (${e.message}); using FRED DEXUSEU`)
      return { data: await fred('DEXUSEU'), meta: { label: 'EUR/USD, Fed H.10 noon rate', source: fredSrc('DEXUSEU') } }
    }
  })
await add('usd_broad', { label: 'Broad US dollar index (Fed, nominal)', unit: 'index', freq: 'daily', maxAge: 12, lag: 'The Fed posts it weekly', source: fredSrc('DTWEXBGS') }, () => fred('DTWEXBGS'))

// interest rates
// DFF is published for every calendar day (weekends repeat Friday): keep business days only
await add('fed_funds', { label: 'Effective federal funds rate', unit: '%', freq: 'daily', policy: true, range: [-1, 25], source: fredSrc('DFF') },
  async () => (await fred('DFF')).filter(([d]) => { const w = new Date(d + 'T00:00:00Z').getUTCDay(); return w !== 0 && w !== 6 }))
// Treasury yields: FRED history, with the Treasury's same-day prints on top
let tsy = null
try { tsy = await treasury() } catch (e) { warnings.push(`treasury: ${e.message}; FRED only`) }
const YLD = [-2, 25]
const withTsy = async (fid, k) => { const f = await fred(fid); return tsy?.[k] ? merge(f, tsy[k].filter(([d]) => d >= f[0]?.[0])) : f }
await add('ust_2y', { label: 'US Treasury 2-year yield', unit: '%', freq: 'daily', range: YLD, source: tsy ? tsySrc : fredSrc('DGS2') }, () => withTsy('DGS2', '2y'))
await add('ust_10y', { label: 'US Treasury 10-year yield', unit: '%', freq: 'daily', range: YLD, source: tsy ? tsySrc : fredSrc('DGS10') }, () => withTsy('DGS10', '10y'))
await add('curve_2s10s', { label: 'US 10-year minus 2-year', unit: 'pp', freq: 'daily', range: [-5, 5], source: tsy ? tsySrc : fredSrc('T10Y2Y'), derived: '10-year minus 2-year yield, same day' },
  async () => zip(await withTsy('DGS10', '10y'), await withTsy('DGS2', '2y'), (a, b) => a - b))
await add('can_10y', { label: 'Canada 10-year government bond yield (monthly average)', unit: '%', freq: 'monthly', range: YLD, source: fredSrc('IRLTLT01CAM156N') },
  async () => (await fred('IRLTLT01CAM156N', yearsAgo(6))).map(([d, v]) => [d, round(v, 3)]))

// consumer sentiment and expectations (monthly, longer history)
await add('umcsent', { label: 'University of Michigan consumer sentiment', unit: 'index', freq: 'monthly', lag: 'FRED posts it about a month after release', source: fredSrc('UMCSENT') }, () => fred('UMCSENT', yearsAgo(6)))
await add('mich_infl', { label: 'UMich 1-year inflation expectations', unit: '%', freq: 'monthly', lag: 'FRED posts it about a month after release', source: fredSrc('MICH') }, () => fred('MICH', yearsAgo(6)))
await add('us_gasoline', { label: 'US regular gasoline, retail', unit: 'US$/gal', freq: 'weekly', source: fredSrc('GASREGW') }, () => fred('GASREGW', yearsAgo(3)))

// —— Futures, FX and yields from Yahoo Finance (scripts/data/yahoo.mjs) ——
// Daily closes (front-month continuous contracts) for charts and technicals.
const yh = {}
// yfinance output first; the direct Yahoo call only as a fallback
const yhist = (sym) => (yh[sym] ||= (YF?.history?.[sym]?.length ? Promise.resolve(YF.history[sym]) : history(sym)))
const FUT = [-50, 400]
await add('wti_f1', { label: 'WTI crude futures, front month (NYMEX CL)', unit: 'US$/bbl', freq: 'daily', range: FUT, source: yahooSrc('CL=F') }, () => yhist('CL=F'))
await add('brent_f1', { label: 'Brent crude futures, front month (NYMEX BZ)', unit: 'US$/bbl', freq: 'daily', range: FUT, source: yahooSrc('BZ=F') }, () => yhist('BZ=F'))
await add('ng_f1', { label: 'Henry Hub natural gas futures, front month (NYMEX NG)', unit: 'US$/MMBtu', freq: 'daily', range: [0, 60], source: yahooSrc('NG=F') }, () => yhist('NG=F'))
await add('rb_f1', { label: 'RBOB gasoline futures, front month (NYMEX RB)', unit: 'US$/gal', freq: 'daily', range: [0, 10], source: yahooSrc('RB=F') }, () => yhist('RB=F'))
await add('ho_f1', { label: 'ULSD futures, front month (NYMEX HO)', unit: 'US$/gal', freq: 'daily', range: [0, 10], source: yahooSrc('HO=F') }, () => yhist('HO=F'))
await add('brent_wti_f', { label: 'Brent minus WTI, futures (front months, as listed)', unit: 'US$/bbl', freq: 'daily', range: [-30, 40], source: yahooSrc('BZ=F'), derived: 'NYMEX Brent (BZ) minus NYMEX WTI (CL), each at its front month on the same day. The two are different delivery months (Brent is one month later), so the figure is the quoted front-to-front spread, not a same-month spread. Both continuous series jump when a contract rolls.' },
  async () => zip(await yhist('BZ=F'), await yhist('CL=F'), (b, w) => b - w))
await add('crack_321f', { label: '3-2-1 crack, NYMEX futures', unit: 'US$/bbl', freq: 'daily', range: [-30, 150], source: yahooSrc('RB=F'),
  derived: '(2 x RBOB + 1 x ULSD) x 42 / 3, minus WTI. NYMEX front months, same day' },
  async () => zip(zip(await yhist('RB=F'), await yhist('HO=F'), (r, h) => ((2 * r + h) * 42) / 3), await yhist('CL=F'), (p, w) => p - w))
await add('dxy', { label: 'US dollar index (ICE DXY)', unit: 'index', freq: 'daily', range: [50, 200], source: yahooSrc('DX-Y.NYB') }, () => yhist('DX-Y.NYB'))
await add('gold_f1', { label: 'Gold futures, front month (COMEX GC)', unit: 'US$/oz', freq: 'daily', range: [100, 20000], source: yahooSrc('GC=F') }, () => yhist('GC=F'))
await add('spx_f1', { label: 'S&P 500 E-mini futures, front month (CME ES)', unit: 'index', freq: 'daily', range: [500, 50000], source: yahooSrc('ES=F') }, () => yhist('ES=F'))
await add('ttf_f1', { label: 'Dutch TTF natural gas futures, front month (ICE Endex)', unit: '€/MWh', freq: 'daily', range: [0, 500], source: yahooSrc('TTF=F') }, () => yhist('TTF=F'))
await add('vix', { label: 'Cboe volatility index (VIX)', unit: 'index', freq: 'daily', range: [5, 150], source: yahooSrc('^VIX') }, () => yhist('^VIX'))
await add('vix3m', { label: 'Cboe 3-month volatility index (VIX3M)', unit: 'index', freq: 'daily', range: [5, 150], source: yahooSrc('^VIX3M') }, () => yhist('^VIX3M'))
await add('vvix', { label: 'Cboe VIX of VIX (VVIX)', unit: 'index', freq: 'daily', range: [30, 400], source: yahooSrc('^VVIX') }, () => yhist('^VVIX'))
// Canadian energy stocks (TSX, C$). Prices are not adjusted for dividends.
for (const r of JSON.parse(readFileSync(join(root, 'src', 'intel', 'caEnergy.json'), 'utf8'))) {
  await add(`eq_${r.id}`, { label: `${r.name} (TSX)`, unit: 'C$', freq: 'daily', range: [0.2, 5000], source: yahooSrc(r.symbol) }, () => yhist(r.symbol))
}

// —— Unit and currency conversions for Canadian desks ——
// 1 MMBtu = 1.055056 GJ; 1 MWh = 3.412142 MMBtu.
const GJ_PER_MMBTU = 1.055056, MMBTU_PER_MWH = 3.412142
const need = (id) => { const s = series[id]; if (!s?.data?.length) throw new Error(`needs ${id}`); return s.data }
// calendar-month average of a daily series, dated the first of the month (as the Alberta series are)
const monthAvg = (data) => {
  const m = new Map()
  for (const [d, v] of data) { const k = `${d.slice(0, 7)}-01`; const a = m.get(k) || [0, 0]; a[0] += v; a[1]++; m.set(k, a) }
  return [...m].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, [sum, n]]) => [k, round(sum / n)])
}
await add('wcs_cad', { label: 'WCS, Hardisty, in Canadian dollars (monthly average)', unit: 'C$/bbl', freq: 'monthly', range: [-50, 400], source: abSrc('OilPrice'),
  derived: 'Monthly average WCS (US$/bbl, Alberta dashboard) times the monthly average Bank of Canada USD/CAD rate. 1 bbl = 0.158987 m³, so C$/m³ = C$/bbl × 6.2898' },
  async () => zip(need('wcs'), monthAvg(need('cad_usd')), (w, fx) => w * fx))
await add('ab_gas_usd', { label: 'Alberta gas price in US$/MMBtu (monthly)', unit: 'US$/MMBtu', freq: 'monthly', range: [-5, 50], source: abSrc('NaturalGasPrice'),
  derived: 'Alberta government monthly gas price (C$/GJ) times 1.055056 GJ per MMBtu, divided by the monthly average Bank of Canada USD/CAD rate' },
  async () => zip(need('ab_gas'), monthAvg(need('cad_usd')), (g, fx) => (g * GJ_PER_MMBTU) / fx))
await add('hh_ab', { label: 'Henry Hub minus Alberta gas (monthly)', unit: 'US$/MMBtu', freq: 'monthly', range: [-20, 40], source: fredSrc('DHHNGSP'),
  derived: 'Monthly average Henry Hub spot (EIA) minus the Alberta government monthly gas price converted to US$/MMBtu. A proxy for the AECO basis, not the traded AECO basis swap' },
  async () => zip(monthAvg(need('henry_hub')), series.ab_gas_usd ? need('ab_gas_usd') : [], (h, a) => h - a))
await add('ttf_usd', { label: 'Dutch TTF gas in US$/MMBtu, front month', unit: 'US$/MMBtu', freq: 'daily', range: [0, 200], source: yahooSrc('TTF=F'),
  derived: 'ICE Endex TTF front month (€/MWh) times the ECB EUR/USD reference rate, divided by 3.412142 MMBtu per MWh. Same-day values' },
  async () => zip(need('ttf_f1'), need('eur_usd'), (t, fx) => (t * fx) / MMBTU_PER_MWH))
await add('ttf_hh', { label: 'TTF minus Henry Hub, front months', unit: 'US$/MMBtu', freq: 'daily', range: [-20, 200], source: yahooSrc('TTF=F'),
  derived: 'TTF in US$/MMBtu minus NYMEX Henry Hub front month, same day. The gross transatlantic gas spread before liquefaction, shipping and regas costs' },
  async () => zip(series.ttf_usd ? need('ttf_usd') : [], need('ng_f1'), (t, h) => t - h))

// —— Polygon fear gauge (0 = calm, 100 = extreme fear) ——
// Four parts, each a percentile rank against its own trailing 252 trading days, averaged:
// VIX level; VIX / VIX3M (above 1 means near-term protection costs more than 3-month: stress);
// VVIX (the price of hedging VIX itself); and the S&P 500 E-mini against its 125-day average
// (further below ranks as more fear). A part with no data that day is left out; two or more must count.
const FEAR_WIN = 252, FEAR_MA = 125, FEAR_MIN = 60
const fearBand = (v) => (v >= 80 ? 'Extreme fear' : v >= 60 ? 'Fear' : v > 40 ? 'Neutral' : v > 20 ? 'Calm' : 'Complacent')
function pctRank(a, i) {
  if (a[i] == null) return null
  let below = 0, n = 0
  for (let j = Math.max(0, i - FEAR_WIN + 1); j <= i; j++) {
    if (a[j] == null) continue
    n++
    if (a[j] < a[i]) below++
    else if (a[j] === a[i]) below += 0.5
  }
  return n >= FEAR_MIN ? below / n : null
}
await add('fear', { label: 'Polygon fear gauge', unit: 'index', freq: 'daily', range: [0, 100],
  source: { name: 'Polygon Digital, from Cboe VIX, VIX3M and VVIX and CME S&P 500 futures via Yahoo Finance', url: 'https://polygond.com/intel' },
  derived: '0 = calm, 100 = extreme fear. Average of four percentile ranks against the trailing 252 trading days: VIX level, VIX / VIX3M, VVIX, and the S&P 500 E-mini against its 125-day average (further below = more fear)' },
  async () => {
    const vix = new Map(need('vix')), v3 = new Map(series.vix3m?.data || []), vv = new Map(series.vvix?.data || [])
    const spx = need('spx_f1').filter(([d]) => vix.has(d))
    const dates = spx.map(([d]) => d), px = spx.map(([, v]) => v)
    const lv = dates.map((d) => vix.get(d))
    const term = dates.map((d) => (v3.get(d) ? vix.get(d) / v3.get(d) : null))
    const vvx = dates.map((d) => vv.get(d) ?? null)
    let sum = 0
    const gap = px.map((v, i) => { sum += v; if (i >= FEAR_MA) sum -= px[i - FEAR_MA]; return i >= FEAR_MA - 1 ? -(v / (sum / FEAR_MA) - 1) : null })
    const parts = [['vix', 'VIX level', lv], ['term', 'VIX / VIX3M', term], ['vvix', 'VVIX', vvx], ['spx_ma', 'S&P 500 below its 125-day average', gap]]
    const data = []
    let last = null
    for (let i = 0; i < dates.length; i++) {
      const r = parts.map(([, , a]) => pctRank(a, i))
      const ok = r.filter((x) => x != null)
      if (ok.length < 2) continue
      data.push([dates[i], round((100 * ok.reduce((a, b) => a + b, 0)) / ok.length, 1)])
      last = i
    }
    if (!data.length) throw new Error('not enough history for the fear gauge')
    const now = data.at(-1)[1]
    return { data, meta: { band: fearBand(now), parts: parts.map(([id, name, a]) => {
      const p = pctRank(a, last), v = a[last]
      return { id, name, value: v == null ? null : id === 'spx_ma' ? round(-v * 100, 2) : round(v, id === 'term' ? 3 : 2), unit: id === 'spx_ma' ? '%' : '', pct: p == null ? null : Math.round(p * 100) }
    }) } }
  })

// Live quotes (last, previous settle, day range, intraday path), refreshed every run
const META = Object.fromEntries(QUOTES.map((q) => [q.id, q]))
// only symbols we name in QUOTES ship
let live = null
if (YF?.quotes && Object.keys(YF.quotes).length) {
  live = Object.fromEntries(Object.entries(YF.quotes).map(([k, v]) => {
    const m = META[k] || {}
    return [k, { ...v, name: m.name, code: m.code, tick: m.tick, unit: m.unit, group: m.group, source: yahooSrc(v.symbol) }]
  }))
  for (const e of YF.errors || []) errors.push(`yfinance ${e}`)
} else {
  try {
    const q = await quotes()
    for (const e of q.errors) errors.push(`live ${e}`)
    live = Object.keys(q.quotes).length ? q.quotes : null
  } catch (e) { errors.push(`live: ${e.message}`) }
}
if (!live && previous.live && previous.live.wti?.symbol) live = Object.fromEntries(Object.entries(previous.live).map(([k, v]) => [k, { ...v, stale: true }]))

// Forward curves: the next 12 NYMEX contracts
const CURVE_META = {
  wti: { name: 'WTI crude (NYMEX CL)', unit: 'US$/bbl', root: 'CL' },
  brent: { name: 'Brent crude (NYMEX BZ, Brent last-day financial)', unit: 'US$/bbl', root: 'BZ' },
  ng: { name: 'Henry Hub natural gas (NYMEX NG)', unit: 'US$/MMBtu', root: 'NG' },
}
let futures_ = null
if (YF?.curves && Object.keys(YF.curves).length) {
  futures_ = Object.fromEntries(Object.entries(YF.curves).map(([k, c]) => [k, {
    id: k, ...CURVE_META[k], ...c, asOf: c.points[0]?.date,
    source: { name: 'Yahoo Finance, NYMEX contracts (delayed about 10 minutes)', url: `https://finance.yahoo.com/quote/${CURVE_META[k].root}=F/futures` },
  }]))
} else {
  try {
    const c = await curve(12)
    for (const e of c.errors) errors.push(`curve ${e}`)
    futures_ = Object.keys(c.curves).length ? c.curves : null
  } catch (e) { errors.push(`curve: ${e.message}`) }
}
if (!futures_ && previous.futures) futures_ = Object.fromEntries(Object.entries(previous.futures).map(([k, v]) => [k, { ...v, stale: true }]))
// A curve that did not load this run, or came back much shorter than the one the site has (Yahoo
// throttling returns empty months), keeps the previous curve, marked stale: the page re-prices
// every month off the live front month either way, and a cut-off curve would cut the forward months.
if (futures_ && previous.futures) {
  for (const [k, old] of Object.entries(previous.futures)) {
    const cur = futures_[k]
    if (!old?.points?.length || old.points[0].ym == null) continue
    if (!cur?.points?.length || cur.points.length < 0.7 * old.points.length) {
      warnings.push(`curve ${k}: ${cur?.points?.length || 0} months this run against ${old.points.length} before; kept the previous curve`)
      futures_[k] = { ...old, stale: true }
    }
  }
}

// Daily settlements. The page builds its settlement table from each contract's daily closes in the
// curves above (NYMEX settlement prices as Yahoo carries them): every listed month, last 12 days.
// CME Group's own settlement feed (switched off, see below) overrides those when it is on: latest day
// for WTI, Brent and gas; WTI daily from the first of last month. A failure here is a warning.
let settlements = previous.settlements || null
// Off unless CME_SETTLEMENTS=1: cmegroup.com refuses automated requests (its terms of use bar
// scripted access to the website; the licensed route is a CME market data subscription)
if (process.env.CME_SETTLEMENTS === '1') try {
  const today = nyNow().ymd, y = +today.slice(0, 4), m = +today.slice(5, 7)
  const py = m === 1 ? y - 1 : y, pm = m === 1 ? 12 : m - 1
  const days = [...monthTradingDays(py, pm), ...monthTradingDays(y, m)].filter((d) => d <= today)
  const st = await cmeSettlements({ ua: UA, tradingDays: days, previous: previous.settlements })
  for (const e of st.errors) warnings.push(`cme settlements ${e}`)
  delete st.errors
  settlements = ['wti', 'brent', 'ng'].some((k) => st[k]) ? st : settlements && { ...settlements, stale: true }
  if (st.wti) console.log(`cme settlements: wti ${st.wti.tradeDate}${st.wti.stale ? ' (stale)' : ''}, ${st.wti.rows.length} months, ${Object.keys(st.wti.history || {}).length} days of history`)
} catch (e) {
  warnings.push(`cme settlements: ${e.message}`)
  if (settlements) settlements.stale = true
}

let positioning = previous.cot || null
try {
  positioning = { ...(await cot()), stale: false }
  for (const e of positioning.errors || []) errors.push(`cot ${e}`)
  delete positioning.errors
} catch (e) {
  errors.push(`cot: ${e.message}`)
  if (positioning) positioning.stale = true
}

// EIA weekly petroleum balance: stocks, imports, exports
let balance = previous.balance || null
try {
  balance = { ...(await wpsrBalance()), stale: false, source: { name: 'EIA, Weekly Petroleum Status Report', url: 'https://www.eia.gov/petroleum/supply/weekly/' } }
} catch (e) {
  errors.push(`eia_wpsr: ${e.message}`)
  if (balance) balance.stale = true
}

let storage = previous.storage || null
try {
  storage = { ...(await eiaStorage()), stale: false, source: { name: 'EIA, Weekly Natural Gas Storage Report', url: 'https://ir.eia.gov/ngs/ngs.html' } }
  delete storage.raw
} catch (e) {
  errors.push(`eia_storage: ${e.message}`)
  if (storage) storage.stale = true
}

// market-implied prices from Kalshi ladders: a cross-check on the futures
let impl = previous.implied || null
try {
  impl = await implied(previous.implied)
  for (const v of Object.values(impl)) if (v.error) warnings.push(`implied ${v.id}: ${v.error}`)
} catch (e) {
  warnings.push(`implied: ${e.message}`)
}

// prediction markets (Kalshi, Polymarket)
let markets = previous.predictions || null
try {
  const fresh = await predictions()
  for (const m of fresh.markets) if (m.error) errors.push(`${m.id}: ${m.error}`)
  fresh.markets = fresh.markets.filter((m) => !m.error)
  markets = fresh.markets.length ? fresh : previous.predictions ? { ...previous.predictions, stale: true } : fresh
} catch (e) {
  errors.push(`predictions: ${e.message}`)
  if (markets) markets.stale = true
}

// weekly open, high, low, close from daily bars: the last finished week and the week so far
const weekBars = {}
function weeksOf(rows) {
  const mon = (iso) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10) }
  const m = new Map()
  for (const [d, o, h, l, c] of rows.slice(-15)) { const k = mon(d), w = m.get(k); if (!w) m.set(k, { weekOf: k, open: o, high: h, low: l, close: c, days: 1, lastDay: d }); else { w.high = Math.max(w.high, h); w.low = Math.min(w.low, l); w.close = c; w.days++; w.lastDay = d } }
  const ws = [...m.values()]
  return { thisWeek: ws.at(-1) || null, lastWeek: ws.at(-2) || null }
}

// —— Price history for the CMA History tab: daily bars for the front month and each of the nearest
// contracts, for WTI, Brent and Henry Hub. The job keeps no state, so each run merges the new bars
// with two earlier copies: the file the live site serves now, and the copy on the intel-archive
// branch (written once a day by the deploy workflow). A contract that has expired stays in the
// file, and the history grows every run.
try {
  const hp = join(root, '.cache', 'yf_history.json')
  const cur = existsSync(hp) ? JSON.parse(readFileSync(hp, 'utf8')) : null
  const fresh = cur && Date.now() - Date.parse(cur.generated) < 2 * 36e5 ? cur.products : null
  const read = async (url) => { try { const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) }); return res.ok ? await res.json() : null } catch { return null } }
  const mergeRows = (...lists) => [...new Map(lists.flatMap((l) => l || []).filter((r) => Array.isArray(r) && r[4] > 0).map((r) => [r[0], r])).values()].sort((x, y) => x[0].localeCompare(y[0]))
  const META = { wti: ['WTI crude', 'US$/bbl', 'CL=F'], brent: ['Brent crude', 'US$/bbl', 'BZ=F'], ng: ['Henry Hub natural gas', 'US$/MMBtu', 'NG=F'] }
  for (const [id, [name, unit, sym]] of Object.entries(META)) {
    const f = `${id}_history.json`
    const olds = [await read(`https://polygond.com/data/${f}`), await read(`https://raw.githubusercontent.com/rishipolygon/polygond/intel-archive/${f}`)].filter((x) => x?.front)
    const by = new Map()
    for (const o of olds) for (const c of o.contracts || []) by.set(c.ym, { ...c, rows: mergeRows(by.get(c.ym)?.rows, c.rows) })
    for (const c of fresh?.[id]?.contracts || []) by.set(c.ym, { ...c, rows: mergeRows(by.get(c.ym)?.rows, c.rows) })
    const hist = { schema: 1, id, name, unit, generated: new Date().toISOString(), source: yahooSrc(sym),
      front: mergeRows(...olds.map((o) => o.front), fresh?.[id]?.front), contracts: [...by.values()].sort((a, b) => a.ym - b.ym) }
    if (!hist.front.length && !hist.contracts.length) continue
    writeFileSync(join(outDir, f), JSON.stringify(hist) + '\n')
    weekBars[id] = weeksOf(hist.front)
    console.log(`${id} history: ${hist.front.length} front-month days from ${hist.front[0]?.[0]}, ${hist.contracts.length} contracts, ${olds.length} earlier ${olds.length === 1 ? 'copy' : 'copies'} merged`)
    if (!fresh?.[id]?.front?.length) warnings.push(`${id} history: no new bars this run`)
  }
} catch (e) { warnings.push(`price history: ${e.message}`) }

// Headlines: optional. A failed feed is a warning, never an error.
let headlines = previous.news || null
try {
  const n = await newsFeeds({ ua: UA, previous: previous.news })
  warnings.push(...n.errors)
  headlines = n.news
  console.log(`news: ${headlines?.items?.length || 0} headlines from ${headlines?.sources?.join(', ') || 'no source'}${headlines?.stale ? ' (stale)' : ''}`)
} catch (e) { warnings.push(`news: ${e.message}`) }

// —— What the Energy TLDR routine reads: a compact copy of the numbers a brief may quote.
// A brief may only use figures that appear in this file (scripts/tldr/check.mjs enforces it).
try {
  const back = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10) }
  const snap = (x) => {
    const d = x?.data; if (!d?.length) return null
    const [asOf, last] = d.at(-1), prev = d.at(-2)?.[1] ?? null, wk = d.filter(([t]) => t <= back(asOf, 7)).at(-1)?.[1] ?? null, mo = d.filter(([t]) => t <= back(asOf, 30)).at(-1)?.[1] ?? null
    const r4 = (v) => (v == null ? null : round(v, 4))
    return { label: x.label, unit: x.unit, freq: x.freq, asOf, last, prev, change: prev == null ? null : r4(last - prev), weekAgo: wk, changeWeek: wk == null ? null : r4(last - wk), monthAgo: mo, changeMonth: mo == null ? null : r4(last - mo), stale: !!x.stale }
  }
  const input = {
    generated: new Date().toISOString(),
    readme: 'Figures a brief may quote. Daily series: last is the latest close; live quotes are about 10 minutes delayed.',
    live: Object.fromEntries(Object.entries(live || {}).filter(([, v]) => v?.price != null).map(([k, v]) => [k, { name: v.name, unit: v.unit, price: v.price, prevSettle: v.prev, change: v.chg, changePct: v.chgPct, dayHigh: v.high, dayLow: v.low, time: v.time, stale: !!v.stale }])),
    series: Object.fromEntries(Object.entries(series).map(([k, v]) => [k, snap(v)]).filter(([, v]) => v)),
    curves: Object.fromEntries(Object.entries(futures_ || {}).map(([k, c]) => [k, { name: c.name, unit: c.unit, structure: c.structure === 'backwardation' ? 'backwardation' : c.structure === 'flat' ? 'flat' : 'upward sloping', spreads: c.spreads,
      months: (c.points || []).slice(0, 13).map((p) => ({ contract: p.contract, settle: p.price, date: p.date, prevSettle: p.prevClose, weekAgo: p.weekAgo })) }])),
    weeks: weekBars,
    storage, balance,
    odds: (markets?.markets || []).map((m) => ({ title: m.title, venue: m.venue, closes: m.closes, implied: m.median ?? null, rows: (m.rows || []).slice(0, 4).map((x) => ({ label: x.label, probabilityPct: Math.round(x.p * 1000) / 10 })) })),
    news: (headlines?.items || []).slice(0, 25),
  }
  writeFileSync(join(outDir, 'brief_input.json'), JSON.stringify(input, null, 1) + '\n')
  console.log(`brief input: ${Object.keys(input.series).length} series, ${Object.keys(input.live).length} live quotes, ${input.news.length} headlines`)
} catch (e) { warnings.push(`brief input: ${e.message}`) }

const out = { schema: 3, generated: new Date().toISOString(), series, live, implied: impl, storage, balance, futures: futures_, settlements, cot: positioning, predictions: markets, news: headlines, errors, warnings }
writeFileSync(outPath, JSON.stringify(out) + '\n')

// one CSV per series, for download
for (const s of Object.values(series)) {
  const csv = `date,${s.id} (${s.unit})\n` + s.data.map(([d, v]) => `${d},${v}`).join('\n') + '\n'
  writeFileSync(join(outDir, `${s.id}.csv`), csv)
}

console.log(`dashboard.json: ${Object.keys(series).length} series` + (errors.length ? `, ${errors.length} problem(s):\n  ` + errors.join('\n  ') : '') + (warnings.length ? `\nwarnings:\n  ` + warnings.join('\n  ') : ''))
