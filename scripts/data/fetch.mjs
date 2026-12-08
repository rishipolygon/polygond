// Free, keyless market data for the Polygon Intel terminal (/intel).
//
//   npm run data
//
// Writes public/data/dashboard.json (what the page reads) and one CSV per series
// in public/data/ (what readers download). Every source is public and free to
// use; each series carries its source name and URL. If a source fails, the
// series keeps its last good values from the previous dashboard.json, marked stale.
//
// Sources: FRED (St. Louis Fed), EIA (gas storage, weekly petroleum report),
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

import { predictions } from './predictions.mjs'
import { futures, cot } from './cme.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const outDir = join(root, 'public', 'data')
const outPath = join(outDir, 'dashboard.json')
mkdirSync(outDir, { recursive: true })
const previous = existsSync(outPath) ? JSON.parse(readFileSync(outPath, 'utf8')) : { series: {} }

const UA = 'PolygonDigitalData/1.0 (+https://polygond.com/dashboard)'
async function get(url, type = 'text') {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(60000), redirect: 'follow' })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return type === 'json' ? res.json() : res.text()
}

const round = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d
const isoDay = (d) => d.slice(0, 10)
const yearsAgo = (n) => { const d = new Date(); d.setFullYear(d.getFullYear() - n); return d.toISOString().slice(0, 10) }

// ——— FRED (fredgraph.csv needs no key) ———
async function fred(id, since = yearsAgo(3)) { // 3 years: enough for 200-day averages and strategy backtests
  const text = await get(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=${since}`)
  return text.trim().split('\n').slice(1)
    .map((l) => l.split(','))
    .filter(([, v]) => v && v !== '.' && !isNaN(+v))
    .map(([d, v]) => [d, +v])
}
const fredSrc = (id) => ({ name: 'FRED, Federal Reserve Bank of St. Louis', url: `https://fred.stlouisfed.org/series/${id}` })

// join two daily series on date
function zip(a, b, f) {
  const m = new Map(b)
  return a.filter(([d]) => m.has(d)).map(([d, v]) => [d, round(f(v, m.get(d)))])
}

// ——— Alberta Economic Dashboard (monthly) ———
async function alberta(table, type) {
  const rows = await get(`https://api.economicdata.alberta.ca/data?table=${table}${type ? `&Type=${type}` : ''}`, 'json')
  const byType = {}
  for (const r of rows) {
    const t = (r['Type '] ?? r.Type ?? '').trim()
    if (r.Value == null) continue
    ;(byType[t] ||= []).push([isoDay(r.Date), +r.Value])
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
async function add(id, meta, fn) {
  try {
    const data = await fn()
    if (!data?.length) throw new Error('no rows')
    series[id] = { id, ...meta, data, updated: new Date().toISOString(), stale: false }
  } catch (e) {
    errors.push(`${id}: ${e.message}`)
    if (previous.series?.[id]) series[id] = { ...previous.series[id], stale: true }
  }
}

const cache = {}
const once = (k, fn) => (cache[k] ||= fn())

await add('wti', { label: 'WTI crude, Cushing', unit: 'US$/bbl', freq: 'daily', source: fredSrc('DCOILWTICO') }, () => fred('DCOILWTICO'))
await add('brent', { label: 'Brent crude', unit: 'US$/bbl', freq: 'daily', source: fredSrc('DCOILBRENTEU') }, () => fred('DCOILBRENTEU'))
await add('brent_wti', { label: 'Brent minus WTI', unit: 'US$/bbl', freq: 'daily', source: fredSrc('DCOILBRENTEU'), derived: 'Brent minus WTI, same day' },
  async () => zip(await fred('DCOILBRENTEU'), await fred('DCOILWTICO'), (b, w) => b - w))
await add('crack_321', { label: '3-2-1 crack, New York Harbor', unit: 'US$/bbl', freq: 'daily', source: fredSrc('DGASNYH'),
  derived: '(2 x NYH gasoline + 1 x NYH ULSD) x 42 / 3, minus WTI. Spot prices, not futures' },
  async () => {
    const [g, u, w] = await Promise.all([fred('DGASNYH'), fred('DDFUELNYH'), fred('DCOILWTICO')])
    const gu = zip(g, u, (gv, uv) => ((2 * gv + uv) * 42) / 3)
    return zip(gu, w, (p, wv) => p - wv)
  })
await add('henry_hub', { label: 'Henry Hub natural gas, spot', unit: 'US$/MMBtu', freq: 'daily', source: fredSrc('DHHNGSP') }, () => fred('DHHNGSP'))
// Bank of Canada daily average exchange rate (Valet API, no key). Canadian
// crude contracts usually convert at this rate, not the New York noon rate.
await add('usdcad_boc', { label: 'USD/CAD, Bank of Canada daily rate', unit: 'C$ per US$', freq: 'daily',
  source: { name: 'Bank of Canada, daily exchange rates', url: 'https://www.bankofcanada.ca/rates/exchange/daily-exchange-rates/' } },
  async () => {
    const j = await get(`https://www.bankofcanada.ca/valet/observations/FXUSDCAD/json?start_date=${yearsAgo(3)}`, 'json')
    return j.observations.map((o) => [o.d, Number(o.FXUSDCAD?.v)]).filter(([, v]) => Number.isFinite(v))
  })
await add('cad_usd', { label: 'Canadian dollars per US dollar', unit: 'C$ per US$', freq: 'daily', source: fredSrc('DEXCAUS') }, () => fred('DEXCAUS'))

await add('wcs', { label: 'WCS, Hardisty (monthly average)', unit: 'US$/bbl', freq: 'monthly', source: abSrc('OilPrice') },
  async () => (await once('ab_oil', () => alberta('OilPrices', 'WCS;WTI'))).WCS)
await add('wcs_wti', { label: 'WCS minus WTI (monthly average)', unit: 'US$/bbl', freq: 'monthly', source: abSrc('OilPrice'), derived: 'Monthly WCS minus monthly WTI, both from the Alberta dashboard' },
  async () => { const o = await once('ab_oil', () => alberta('OilPrices', 'WCS;WTI')); return zip(o.WCS, o.WTI, (c, w) => c - w) })
await add('ab_gas', { label: 'Alberta natural gas price (monthly)', unit: 'C$/GJ', freq: 'monthly', source: abSrc('NaturalGasPrice') },
  async () => { const g = await alberta('NaturalGasPrices'); return Object.values(g)[0] })

// FX
await add('eur_usd', { label: 'US dollars per euro', unit: 'US$ per €', freq: 'daily', source: fredSrc('DEXUSEU') }, () => fred('DEXUSEU'))
await add('usd_broad', { label: 'Broad US dollar index (Fed, nominal)', unit: 'index', freq: 'daily', source: fredSrc('DTWEXBGS') }, () => fred('DTWEXBGS'))

// interest rates
await add('fed_funds', { label: 'Effective federal funds rate', unit: '%', freq: 'daily', source: fredSrc('DFF') }, () => fred('DFF'))
await add('ust_2y', { label: 'US Treasury 2-year yield', unit: '%', freq: 'daily', source: fredSrc('DGS2') }, () => fred('DGS2'))
await add('ust_10y', { label: 'US Treasury 10-year yield', unit: '%', freq: 'daily', source: fredSrc('DGS10') }, () => fred('DGS10'))
await add('curve_2s10s', { label: 'US 10-year minus 2-year', unit: 'pp', freq: 'daily', source: fredSrc('T10Y2Y') }, () => fred('T10Y2Y'))
await add('can_10y', { label: 'Canada 10-year government bond yield', unit: '%', freq: 'monthly', source: fredSrc('IRLTLT01CAM156N') }, () => fred('IRLTLT01CAM156N', yearsAgo(6)))

// consumer sentiment and expectations (monthly, longer history)
await add('umcsent', { label: 'University of Michigan consumer sentiment', unit: 'index', freq: 'monthly', source: fredSrc('UMCSENT') }, () => fred('UMCSENT', yearsAgo(6)))
await add('mich_infl', { label: 'UMich 1-year inflation expectations', unit: '%', freq: 'monthly', source: fredSrc('MICH') }, () => fred('MICH', yearsAgo(6)))
await add('us_gasoline', { label: 'US regular gasoline, retail', unit: 'US$/gal', freq: 'weekly', source: fredSrc('GASREGW') }, () => fred('GASREGW', yearsAgo(3)))

// NYMEX futures (EIA) and CFTC positioning: scripts/data/cme.mjs
let fut = null
try {
  fut = await futures(yearsAgo(3))
  for (const e of fut.errors || []) errors.push(`futures ${e}`)
  delete fut.errors
} catch (e) {
  errors.push(`futures: ${e.message}`)
}
const futSrc = (k) => fut?.[k]?.source || previous.futures?.[k]?.source || { name: 'EIA, NYMEX futures prices', url: 'https://www.eia.gov/dnav/pet/pet_pri_fut_s1_d.htm' }
await add('wti_f1', { label: 'WTI crude futures, front month (NYMEX)', unit: 'US$/bbl', freq: 'daily', source: futSrc('wti') }, async () => fut.wti.m1)
await add('ng_f1', { label: 'Henry Hub futures, front month (NYMEX)', unit: 'US$/MMBtu', freq: 'daily', source: futSrc('ng') }, async () => fut.ng.m1)
await add('wti_m1m4', { label: 'WTI futures, month 1 minus month 4', unit: 'US$/bbl', freq: 'daily', source: futSrc('wti'), derived: 'Contract 1 minus contract 4. Above zero: backwardation (near barrels cost more)' }, async () => fut.wti.spread14)
await add('ng_m1m4', { label: 'Henry Hub futures, month 1 minus month 4', unit: 'US$/MMBtu', freq: 'daily', source: futSrc('ng'), derived: 'Contract 1 minus contract 4. Above zero: backwardation' }, async () => fut.ng.spread14)
let futures_ = previous.futures || null
if (fut) futures_ = { ...Object.fromEntries(Object.entries(futures_ || {}).map(([k, v]) => [k, { ...v, stale: true }])),
  ...Object.fromEntries(Object.entries(fut).map(([k, v]) => [k, { name: v.name, unit: v.unit, source: v.source, curve: v.curve, stale: false }])) }
else if (futures_) for (const k in futures_) futures_[k].stale = true

let positioning = previous.cot || null
try {
  positioning = { ...(await cot()), stale: false }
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

const out = { generated: new Date().toISOString(), series, storage, balance, futures: futures_, cot: positioning, predictions: markets, errors }
writeFileSync(outPath, JSON.stringify(out) + '\n')

// one CSV per series, for download
for (const s of Object.values(series)) {
  const csv = `date,${s.id} (${s.unit})\n` + s.data.map(([d, v]) => `${d},${v}`).join('\n') + '\n'
  writeFileSync(join(outDir, `${s.id}.csv`), csv)
}

console.log(`dashboard.json: ${Object.keys(series).length} series` + (errors.length ? `, ${errors.length} problem(s):\n  ` + errors.join('\n  ') : ''))
