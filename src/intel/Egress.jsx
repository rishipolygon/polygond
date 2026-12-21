// Egress: a plain read first, then the evidence: pipelines, Mainline cuts and WCS on one time axis,
// spare space by line, where the barrels go, and how fresh and how sure the numbers are. Data: public/data/egress.json, built by
// scripts/egress/build.py (Canada Energy Regulator, EIA, Alberta Treasury Board).
import { useEffect, useMemo, useRef, useState } from 'react'
import TermChart, { fmt } from './TermChart.jsx'
import { Block, Board } from './layout.jsx'
import { useExport } from './exportKit.jsx'
import { mon, readEgress, totals } from './egressRead.js'

const KBD = 'kb/d', USD = 'US$/bbl'
const PIPES = [['all', 'All'], ['Enbridge Mainline', 'Mainline'], ['Trans Mountain', 'Trans Mountain'], ['Keystone', 'Keystone']]
const at = (iso, o) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { ...o, timeZone: 'UTC' })
const day = (iso) => at(iso, { month: 'short', day: 'numeric' })
const n0 = (v) => (v == null ? '—' : Math.round(v).toLocaleString('en-US'))
const p1 = (v) => (v == null ? '—' : `${v.toFixed(1)}%`)
const usd = (v) => (v == null ? '—' : v < 0 ? `−${fmt(-v, USD)}` : fmt(v, USD))
const sg = (v, f = n0) => (v == null ? '—' : `${v > 0 ? '+' : v < 0 ? '−' : ''}${f(Math.abs(v))}`)
const line = (rows, k, f = (v) => v) => rows.filter((r) => r[k] != null).map((r) => [r.date, f(r[k])])

const CER = { name: 'Canada Energy Regulator', url: 'https://www.cer-rec.gc.ca/en/data-analysis/facilities-we-regulate/' }
const ALTA = { name: 'Alberta Treasury Board and Finance', url: 'https://open.alberta.ca/dataset/601d303a-b77b-4cb4-a23e-4f872b9bc96f' }
const EIA = { name: 'EIA', url: 'https://www.eia.gov/petroleum/supply/weekly/' }
const D = { h: 'Date', w: 13, date: true }
const N = (h, num = '#,##0', w = 16) => ({ h, w, num })
const spec = (slug, title, cols, rows, source, extra = {}) => () => ({
  slug, source, ...extra, sheets: [{ name: title.slice(0, 31), title, cols, rows, note: `Source: ${source.name}, ${source.url}` }],
})

function ReadCard({ d, Card }) {
  const list = readEgress(d)
  return (
    <Card title="What the data says" sub={`Pipelines through ${mon(d.latest.month)}, WCS through ${day(d.prices_now.date)}. Written from the figures below by fixed rules.`} className="eg-read"
      exp={() => ({ slug: 'egress-read', source: CER, sheets: [{ name: 'Read', title: 'What the data says', cols: [{ h: 'Question', w: 36 }, { h: 'Answer', w: 50, wrap: true, pw: 2 }, { h: 'Evidence', w: 80, wrap: true, pw: 3 }], rows: list.map((x) => [x.q, x.a, x.why]) }] })}>
      <dl>{list.map((x) => <div key={x.q}><dt>{x.q}</dt><dd><b>{x.a}</b><p>{x.why}</p></dd></div>)}</dl>
    </Card>
  )
}

// WCS and Mainline cuts on one time axis, one scale each. Months after the last pipeline month are shaded.
function LinkCard({ d, wcs, Card }) {
  const box = useRef(null)
  const [w, setW] = useState(900)
  const [h, setH] = useState(null)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))))
    ro.observe(box.current)
    return () => ro.disconnect()
  }, [])
  const rows = useMemo(() => {
    const by = {}
    for (const r of d.monthly) by[r.date] = { date: r.date, cut: r.cut_pct }
    for (const [k, v] of wcs || []) { const q = `${k.slice(0, 7)}-01`; if (q >= d.monthly[0].date) by[q] = { ...by[q], date: q, diff: v } }
    return Object.values(by).sort((a, b) => (a.date < b.date ? -1 : 1))
  }, [d, wcs])
  const L = 6, R = 52, T1 = 26, H1 = 150, T2 = T1 + H1 + 44, H2 = 110, H = T2 + H2 + 26
  const step = (w - L - R) / rows.length, x = (i) => L + step * (i + 0.5)
  const lo = Math.min(-30, ...rows.map((r) => r.diff ?? 0)), top = Math.max(10, ...rows.map((r) => r.cut ?? 0)) * 1.08
  const y1 = (v) => T1 + (v / lo) * H1, y2 = (v) => T2 + H2 - (v / top) * H2
  const lastPipe = rows.findIndex((r) => r.date === d.latest.month), tmx = rows.findIndex((r) => r.date === '2024-05-01')
  const pts = rows.map((r, i) => [i, r.diff]).filter(([, v]) => v != null)
  const move = (e) => { const b = e.currentTarget.getBoundingClientRect(); setH(Math.max(0, Math.min(rows.length - 1, Math.floor((e.clientX - b.left - L) / step)))) }
  const avg = (f) => { const a = rows.filter((r) => r.diff != null && r.cut != null && f(r.cut)); return a.length ? a.reduce((q, r) => q + r.diff, 0) / a.length : null }
  const hi = avg((c) => c >= 5), lo5 = avg((c) => c < 5)
  const s = rows[h ?? (lastPipe >= 0 ? lastPipe : rows.length - 1)]
  return (
    <Card title={hi != null && lo5 != null && hi < lo5 - 1 ? 'WCS is usually weaker when the Mainline cuts' : 'WCS and Mainline cuts, month by month'}
      sub={hi != null && lo5 != null ? `Since ${mon(rows[0].date)}, WCS averaged ${usd(hi)} to WTI in months with cuts of 5% or more, and ${usd(lo5)} in the rest` : 'By month'}
      exp={spec('wcs-and-mainline-cuts', 'WCS and Mainline cuts', [D, N('WCS less WTI (US$/bbl)', '0.00', 22), N('Mainline cut (%)', '0.0')], rows.map((r) => [r.date, r.diff ?? null, r.cut ?? null]), { name: `${CER.name}; Alberta Economic Dashboard`, url: CER.url })}>
      <p className="eg-readout"><b>{mon(s.date)}</b><span>WCS less WTI <b>{usd(s.diff)}</b></span><span>Mainline cut <b>{s.cut == null ? 'not reported yet' : p1(s.cut)}</b></span></p>
      <div ref={box}>
        <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} className="eg-link" role="img" aria-label="Monthly WCS differential and Mainline cuts since 2023" onPointerMove={move} onPointerDown={move} onPointerLeave={(e) => { if (e.pointerType !== 'touch') setH(null) }}>
          {lastPipe >= 0 && lastPipe < rows.length - 1 && <rect x={x(lastPipe) + step / 2} y={T1 - 8} width={step * (rows.length - 1 - lastPipe)} height={T2 + H2 - T1 + 8} className="eg-wait" />}
          <text x={L} y={12} className="eg-ph">WCS less WTI, US$/bbl (lower is weaker)</text>
          {[0, -10, -20, -30].map((v) => <g key={v}><line x1={L} x2={w - R} y1={y1(v)} y2={y1(v)} className="tc-grid" /><text x={w - R + 8} y={y1(v) + 4} className="tc-ax">{v === 0 ? 0 : `−${-v}`}</text></g>)}
          <text x={L} y={T2 - 14} className="eg-ph">Share of Mainline requests turned away</text>
          {[0, 10, 20].filter((v) => v < top).map((v) => <g key={v}><line x1={L} x2={w - R} y1={y2(v)} y2={y2(v)} className="tc-grid" /><text x={w - R + 8} y={y2(v) + 4} className="tc-ax">{v}%</text></g>)}
          {tmx > 0 && <g><line x1={x(tmx) - step / 2} x2={x(tmx) - step / 2} y1={T1 - 6} y2={T2 + H2} className="eg-mark" /><text x={x(tmx) - step / 2 + 6} y={T1 + 10} className="eg-note">{w < 480 ? 'TMX expansion' : 'Trans Mountain expansion opens'}</text></g>}
          {rows.map((r, i) => r.cut > 0 && <rect key={r.date} x={x(i) - step * 0.36} width={step * 0.72} y={y2(r.cut)} height={T2 + H2 - y2(r.cut)} rx="2" className={`eg-bar${h === i ? ' on' : ''}`} />)}
          <path d={pts.map(([i, v], k) => `${k ? 'L' : 'M'}${x(i).toFixed(1)},${y1(v).toFixed(1)}`).join('')} className="tc-line" />
          {h != null && <g className="tc-cross"><line x1={x(h)} x2={x(h)} y1={T1} y2={T2 + H2} />{s.diff != null && <circle cx={x(h)} cy={y1(s.diff)} r="4" />}</g>}
          {rows.map((r, i) => r.date.slice(5, 7) === '01' && <text key={r.date} x={x(i)} y={H - 6} className="tc-ax" textAnchor={i ? 'middle' : 'start'}>{r.date.slice(0, 4)}</text>)}
        </svg>
      </div>
      <p className="iv-src-note">{lastPipe >= 0 && lastPipe < rows.length - 1 ? 'Shaded: WCS is known but the pipeline data is not out yet. ' : ''}Requests can be padded when shippers expect cuts, so the size of a cut overstates the shortage. This long WCS series is a separate monthly average, so it can differ from the daily chart below.</p>
    </Card>
  )
}

function PipeCard({ d, Card, Seg }) {
  const [sel, setSel] = useState('all')
  const rows = useMemo(() => {
    if (sel !== 'all') return d.pipes.filter((r) => r.pipe === sel)
    return totals(d)
  }, [d, sel])
  const e = rows.at(-1), name = sel === 'all' ? 'All three' : PIPES.find(([k]) => k === sel)[1]
  const lines = [{ key: 't', name: 'Throughput', data: line(rows, 'throughput') }, { key: 'c', name: 'Available capacity', ref: true, data: line(rows, 'capacity') }]
  return (
    <Card title="Throughput against available capacity" sub={`${name}, kb/d · ${p1((e.throughput / e.capacity) * 100)} used in ${mon(e.date)}`}
      action={<Seg value={sel} onChange={setSel} items={PIPES} />}
      exp={spec('pipeline-throughput', 'Pipeline throughput', [D, { h: 'Pipeline', w: 20 }, N('Throughput (kb/d)'), N('Available capacity (kb/d)', '#,##0', 22), N('Used (%)', '0.0'), N('Unfilled (kb/d)')],
        d.pipes.map((r) => [r.date, r.pipe, r.throughput, r.capacity, r.utilization, r.unfilled]), CER, { monthly: true, chart: { unit: KBD, lines: lines.map(({ name: nm, data }) => ({ name: nm, data })) } })}>
      <TermChart lines={lines} unit={KBD} monthly up height={300} area={false} />
      <p className="iv-src-note">Available capacity is what the operator could move that month, not nameplate. Mainline is ex-Gretna, all products.</p>
    </Card>
  )
}

function NowCard({ d, Card }) {
  const rows = [...d.pipes_now].sort((a, b) => b.capacity - a.capacity), max = rows[0].capacity, big = [...rows].sort((a, b) => b.unfilled - a.unfilled)[0]
  return (
    <Card title={`Most of the spare space is on ${big.pipe === 'Enbridge Mainline' ? 'the Mainline' : big.pipe}`} sub={`${mon(d.latest.month)}, kb/d`}
      exp={spec('spare-capacity', 'Spare pipeline capacity', [{ h: 'Pipeline', w: 20 }, N('Throughput (kb/d)'), N('Available capacity (kb/d)', '#,##0', 22), N('Used (%)', '0.0'), N('Used, 12 months (%)', '0.0', 18), N('Unfilled (kb/d)')],
        rows.map((r) => [r.pipe, r.throughput, r.capacity, r.utilization, r.utilization_12m, r.unfilled]), CER)}>
      <div className="eg-caps">
        {rows.map((r) => (
          <div key={r.pipe}>
            <p><b>{r.pipe}</b><span>{n0(r.unfilled)} spare</span></p>
            <div className="eg-cap" style={{ width: `${(r.capacity / max) * 100}%` }}><i style={{ width: `${(r.throughput / r.capacity) * 100}%` }} /></div>
            <small>{n0(r.throughput)} of {n0(r.capacity)} moved, {p1(r.utilization)}. 12-month average {p1(r.utilization_12m)}.</small>
          </div>
        ))}
      </div>
      <p className="iv-src-note">Filled is crude moved, outline is space the operator had. Spare space is not always usable: grade, contracts and destination limit it.</p>
    </Card>
  )
}

function RailCard({ d, Card }) {
  const lines = [{ key: 'r', name: 'Crude by rail', data: line(d.monthly, 'rail') }]
  return (
    <Card title="Crude exports by rail" sub={`kb/d · ${n0(d.latest.rail)} in ${mon(d.latest.month)}`}
      exp={spec('crude-by-rail', 'Crude exports by rail', [D, N('Rail exports (kb/d)', '#,##0', 20)], line(d.monthly, 'rail'), CER, { monthly: true, chart: { unit: KBD, lines: lines.map(({ name, data }) => ({ name, data })) } })}>
      <TermChart lines={lines} unit={KBD} monthly up height={240} area={false} />
      <p className="iv-src-note">Total Canadian crude exports by rail, all grades and terminals.</p>
    </Card>
  )
}

function DiffCard({ d, Card, go }) {
  const p = d.prices_now
  const lines = [{ key: 'd', name: 'WCS less WTI', data: line(d.prices_daily, 'discount', (v) => -v) }]
  return (
    <Card title="WCS differential at Hardisty" sub={`WCS less WTI, daily, US$/bbl · through ${day(p.date)}`}
      action={<button type="button" className="iv-link" onClick={() => go({ v: 'markets', s: 'wcs_wti' })}>Longer history</button>}
      exp={spec('wcs-daily', 'WCS and WTI, daily', [D, N('WTI (US$/bbl)', '0.00'), N('WCS (US$/bbl)', '0.00'), N('WCS less WTI (US$/bbl)', '0.00', 22)],
        d.prices_daily.map((r) => [r.date, r.wti, r.wcs, -r.discount]), ALTA, { chart: { unit: USD, lines: lines.map(({ name, data }) => ({ name, data })) } })}>
      <TermChart lines={lines} unit={USD} up={lines[0].data.at(-1)[1] >= lines[0].data.at(-2)[1]} height={280} area={false} />
      <p className="iv-src-note">12-month average {usd(-p.average)}. Alberta works this out from traded futures and posts it once a week, so the last day can be more than a week old.</p>
    </Card>
  )
}

function DestCard({ d, Card }) {
  const m = d.destinations_monthly, rows = d.destinations
  const lines = [{ key: 'o', name: 'Outside the US', data: line(m, 'Outside the US') }, { key: 'g', name: 'US Gulf Coast', ref: true, data: line(m, 'PADD 3 Gulf Coast') }]
  const keys = rows.map((r) => r.destination)
  return (
    <Card title="Overseas buyers against the Gulf Coast" sub="Canadian crude exports, kb/d by month"
      exp={spec('exports-by-destination', 'Exports by destination', [D, ...keys.map((k) => N(`${k} (kb/d)`, '#,##0', 22))], m.map((r) => [r.date, ...keys.map((k) => r[k])]), CER, { monthly: true, chart: { unit: KBD, lines: lines.map(({ name, data }) => ({ name, data })) } })}>
      <TermChart lines={lines} unit={KBD} monthly up height={250} area={false} />
      <table className="iv-tbl">
        <thead><tr><th>{mon(rows[0].month)}</th><th>Volume</th><th>Year earlier</th><th>Change</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.destination}><td>{r.destination}</td><td>{n0(r.volume)}</td><td>{n0(r.year_ago)}</td><td>{sg(r.change)}</td></tr>)}</tbody>
      </table>
      {rows.some((r) => r.volume == null) && <p className="iv-src-note">A dash is a volume the regulator withholds as confidential.</p>}
    </Card>
  )
}

function TrustCard({ d, Card, wcs }) {
  const x = d.crosscheck, today = Date.now(), old = (iso) => Math.max(0, Math.round((today - Date.parse(iso)) / 864e5))
  const W = Object.fromEntries((wcs || []).map(([k, v]) => [`${k.slice(0, 7)}-01`, v]))
  const gap = d.prices_monthly.filter((r) => W[r.date] != null).map((r) => ({ date: r.date, v: Math.abs(-r.discount - W[r.date]) })).sort((a, b) => b.v - a.v)[0]
  return (
    <Card title="How fresh, and how sure" sub="Nothing on this view is live. Each source has its own schedule."
      exp={spec('egress-data-freshness', 'Data freshness', [{ h: 'Data', w: 30 }, { h: 'Source', w: 34 }, { h: 'Covers through', w: 15, date: true }, { h: 'Published', w: 13, date: true }, { h: 'Schedule', w: 34 }], d.sources.map((r) => [r.what, r.who, r.through, r.posted, r.cadence]), CER)}>
      <div className="eg-scroll">
        <table className="iv-tbl">
          <thead><tr><th>Data</th><th>Covers through</th><th>Published</th><th>Schedule</th></tr></thead>
          <tbody>{d.sources.map((r) => <tr key={r.what}><td>{r.what}<em>{r.who}</em></td><td>{r.monthly ? mon(r.through) : day(r.through)}</td><td>{r.posted ? <>{day(r.posted)}<em>{old(r.posted)} days ago</em></> : '—'}</td><td>{r.cadence}</td></tr>)}</tbody>
        </table>
      </div>
      <ul className="eg-checks">
        <li><b>Volumes hold up.</b> Canadian exports to the US average {n0(x.cer)} kb/d over the 12 months to {mon(x.to)}. The EIA, counting separately at the US end, gets {n0(x.eia)}: a gap of {Math.abs(x.diff_pct).toFixed(1)}%.</li>
        <li><b>WCS is an estimate.</b> The daily figure is implied from futures, not a price report.{gap ? ` Alberta's monthly WCS series differs from it by as much as US$${gap.v.toFixed(2)}, in ${mon(gap.date)}. The likely reason is delivery timing: the daily WTI price tracks a later delivery month, not the spot price. Trust the direction more than the cents.` : ''}</li>
        <li><b>Total use can mislead.</b> A line can turn barrels away while the system shows spare space, because space is tied to grade and route.</li>
      </ul>
    </Card>
  )
}

function UsCard({ d, Card }) {
  const f = (v) => fmt(v, USD)
  return (
    <Card title="US stocks, runs and imports" sub={`EIA weekly, week to ${day(d.us[0].week)}`}
      exp={spec('us-heavy-demand', 'US stocks, runs and imports', [{ h: 'Measure', w: 26 }, { h: 'Unit', w: 14 }, D, N('Latest', '0.00'), N('Week change', '0.00'), N('5-year average', '0.00'), N('Against average (%)', '0.0', 18)], d.us.map((r) => [r.measure, r.unit, r.week, r.latest, r.week_change, r.avg5, r.vs_avg5_pct]), EIA)}>
      <table className="iv-tbl">
        <thead><tr><th>Measure</th><th>Latest</th><th>Week</th><th>vs 5-year avg</th></tr></thead>
        <tbody>{d.us.map((r) => <tr key={r.measure}><td>{r.measure}<em>{r.unit}</em></td><td>{f(r.latest)}</td><td>{sg(r.week_change, f)}</td><td>{sg(r.vs_avg5_pct, p1)}</td></tr>)}</tbody>
      </table>
    </Card>
  )
}

export default function Egress({ data, Card, Seg, go }) {
  const [d, setD] = useState(null)
  const [err, setErr] = useState(null)
  useEffect(() => {
    let off = false
    fetch('/data/egress.json').then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((j) => { if (!off) setD(j) }).catch((e) => !off && setErr(e.message))
    return () => { off = true }
  }, [])
  if (err) return <p className="iv-empty">The egress data did not load ({err}).</p>
  if (!d) return <p className="iv-empty">Loading egress…</p>
  const wcs = data?.series?.wcs_wti?.data
  return (
    <div className="iv-stack eg">
      <Board view="egress">
        <Block id="read" title="What the data says" span={12}><ReadCard d={d} Card={Card} /></Block>
        <Block id="link" title="WCS and Mainline cuts" span={8}><LinkCard d={d} wcs={wcs} Card={Card} /></Block>
        <Block id="room" title="Spare space by pipeline" span={4}><NowCard d={d} Card={Card} /></Block>
        <Block id="diff" title="WCS by day" span={12}><DiffCard d={d} Card={Card} go={go} /></Block>
        <Block id="dest" title="Where the barrels go" span={6}><DestCard d={d} Card={Card} /></Block>
        <Block id="us" title="US stocks, runs and imports" span={6}><UsCard d={d} Card={Card} /></Block>
        <Block id="pipes" title="Throughput against capacity" span={6}><PipeCard d={d} Card={Card} Seg={Seg} /></Block>
        <Block id="rail" title="Crude exports by rail" span={6}><RailCard d={d} Card={Card} /></Block>
        <Block id="trust" title="How fresh, and how sure" span={12}><TrustCard d={d} Card={Card} wcs={wcs} /></Block>
      </Board>
    </div>
  )
}
