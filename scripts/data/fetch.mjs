// Free, keyless market data for the /dashboard page.
//
//   npm run data
//
// Writes public/data/dashboard.json (what the page reads) and one CSV per series
// in public/data/ (what readers download). Every source is public and free to
// use; each series carries its source name and URL. If a source fails, the
// series keeps its last good values from the previous dashboard.json, marked stale.
//
// Sources: FRED (St. Louis Fed), EIA, Alberta Economic Dashboard, Canada Energy
// Regulator open data, AESO. Runs in the deploy workflow before each build.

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
async function fred(id, since = yearsAgo(2)) {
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

// ——— CER pipeline throughput and capacity (monthly, kb/d) ———
const M3_TO_KBD = 6.2898 // 1,000 m3/d -> kb/d
// keyPoint: which measurement point represents the line (e.g. the export point)
async function cerPipeline(file, keyPoint) {
  const rows = parseCsv((await get(`https://www.cer-rec.gc.ca/open/energy/throughput-capacity/${file}-throughput-and-capacity.csv`)).replace(/^﻿/, ''))
  const head = rows[0].map((h) => h.toLowerCase())
  const col = (n) => head.findIndex((h) => h.startsWith(n))
  const iDate = col('date'), iKey = col('key point'), iProd = col('product'), iThr = col('throughput')
  const iCom = col('committed'), iUnc = col('uncommitted'), iCap = col('available capacity')
  const num = (c, i) => (i >= 0 && c[i] !== '' && c[i] != null && !isNaN(+c[i]) ? +c[i] : null)
  const byProduct = new Map(), totals = new Map(), cap = new Map()
  for (const c of rows.slice(1)) {
    const d = c[iDate]
    if (!d || d < yearsAgo(4) || !keyPoint.test(c[iKey] || '')) continue
    const prod = (c[iProd] || '').toLowerCase()
    const t = num(c, iThr)
    if (prod === 'total') {
      const tot = t ?? (num(c, iCom) != null ? num(c, iCom) + (num(c, iUnc) || 0) : null)
      if (tot != null) totals.set(d, tot)
    } else if (t != null) {
      byProduct.set(d, (byProduct.get(d) || 0) + t)
    }
    if (num(c, iCap) != null) cap.set(d, Math.max(cap.get(d) || 0, num(c, iCap)))
  }
  // a published total row wins; otherwise the sum of the product rows
  const thr = new Map([...byProduct, ...totals])
  const toSeries = (m) => [...m].sort(([x], [y]) => x.localeCompare(y)).map(([d, v]) => [d, round(v * M3_TO_KBD, 0)])
  return { throughput: toSeries(thr), capacity: toSeries(cap) }
}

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
const cerSrc = (file) => ({ name: 'Canada Energy Regulator, pipeline throughput and capacity', url: `https://www.cer-rec.gc.ca/open/energy/throughput-capacity/${file}-throughput-and-capacity.csv` })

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

// ——— AESO pool price (daily average of hourly prices) ———
async function aesoPool() {
  const end = new Date()
  const start = new Date(end.getTime() - 90 * 864e5)
  const f = (d) => `${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}${d.getFullYear()}`
  const text = await get(`https://ets.aeso.ca/ets_web/ip/Market/Reports/HistoricalPoolPriceReportServlet?beginDate=${f(start)}&endDate=${f(end)}&contentType=csv`)
  const days = new Map()
  for (const l of text.split('\n')) {
    const m = /^"?(\d{2})\/(\d{2})\/(\d{4}) \d{2}"?,"?([\d.]+)"?/.exec(l.trim())
    if (!m) continue
    const d = `${m[3]}-${m[1]}-${m[2]}`
    const a = days.get(d) || []; a.push(+m[4]); days.set(d, a)
  }
  return [...days].sort(([a], [b]) => a.localeCompare(b)).map(([d, a]) => [d, round(a.reduce((s, v) => s + v, 0) / a.length)])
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
await add('cad_usd', { label: 'Canadian dollars per US dollar', unit: 'C$ per US$', freq: 'daily', source: fredSrc('DEXCAUS') }, () => fred('DEXCAUS'))

await add('wcs', { label: 'WCS, Hardisty (monthly average)', unit: 'US$/bbl', freq: 'monthly', source: abSrc('OilPrice') },
  async () => (await once('ab_oil', () => alberta('OilPrices', 'WCS;WTI'))).WCS)
await add('wcs_wti', { label: 'WCS minus WTI (monthly average)', unit: 'US$/bbl', freq: 'monthly', source: abSrc('OilPrice'), derived: 'Monthly WCS minus monthly WTI, both from the Alberta dashboard' },
  async () => { const o = await once('ab_oil', () => alberta('OilPrices', 'WCS;WTI')); return zip(o.WCS, o.WTI, (c, w) => c - w) })
await add('ab_gas', { label: 'Alberta natural gas price (monthly)', unit: 'C$/GJ', freq: 'monthly', source: abSrc('NaturalGasPrice') },
  async () => { const g = await alberta('NaturalGasPrices'); return Object.values(g)[0] })

await add('aeso_pool', { label: 'Alberta pool price (daily average)', unit: 'C$/MWh', freq: 'daily', source: { name: 'AESO, historical pool price report', url: 'https://ets.aeso.ca/' } }, aesoPool)

for (const [id, file, label, point, where] of [
  ['tmx', 'trans-mountain', 'Trans Mountain', /^system$/i, 'system total'],
  ['mainline', 'enbridge-mainline', 'Enbridge Mainline', /^ex-gretna$/i, 'ex-Gretna, the export point'],
  ['keystone', 'keystone', 'Keystone', /haskett/i, 'Haskett, the export point'],
]) {
  let p
  const meta = { unit: 'kb/d', freq: 'monthly', source: cerSrc(file), derived: `Measured at ${where}. Converted from 1,000 m3/d at 6.29 bbl per m3` }
  await add(`${id}_flow`, { ...meta, label: `${label} throughput` }, async () => (p ||= await cerPipeline(file, point)).throughput)
  await add(`${id}_cap`, { ...meta, label: `${label} available capacity` }, async () => (p ||= await cerPipeline(file, point)).capacity)
}

let storage = previous.storage || null
try {
  storage = { ...(await eiaStorage()), stale: false, source: { name: 'EIA, Weekly Natural Gas Storage Report', url: 'https://ir.eia.gov/ngs/ngs.html' } }
  delete storage.raw
} catch (e) {
  errors.push(`eia_storage: ${e.message}`)
  if (storage) storage.stale = true
}

const out = { generated: new Date().toISOString(), series, storage, errors }
writeFileSync(outPath, JSON.stringify(out) + '\n')

// one CSV per series, for download
for (const s of Object.values(series)) {
  const csv = `date,${s.id} (${s.unit})\n` + s.data.map(([d, v]) => `${d},${v}`).join('\n') + '\n'
  writeFileSync(join(outDir, `${s.id}.csv`), csv)
}

console.log(`dashboard.json: ${Object.keys(series).length} series` + (errors.length ? `, ${errors.length} problem(s):\n  ` + errors.join('\n  ') : ''))
