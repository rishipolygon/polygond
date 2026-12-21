// Egress: how full the pipelines out of Western Canada are, what the Mainline turned away,
// and what that did to the WCS differential. Data: public/data/egress.json, built by
// scripts/egress/build.py (Canada Energy Regulator, EIA, Alberta Treasury Board).
import { useEffect, useMemo, useRef, useState } from 'react'
import TermChart, { fmt } from './TermChart.jsx'
import { Block, Board } from './layout.jsx'
import { useExport } from './exportKit.jsx'

const KBD = 'kb/d', USD = 'US$/bbl'
const PIPES = [['all', 'All three'], ['Enbridge Mainline', 'Mainline'], ['Trans Mountain', 'Trans Mountain'], ['Keystone', 'Keystone']]
const at = (iso, o) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { ...o, timeZone: 'UTC' })
const mon = (iso) => at(iso, { month: 'short', year: 'numeric' })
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

function Tile({ name, when, value, unit, foot }) {
  return (
    <div className="au-card iv-kpi eg-kpi">
      <span className="iv-kpi-top"><b>{name}</b><em>{when}</em></span>
      <span className="iv-kpi-v">{value}<small>{unit}</small></span>
      <span className="eg-foot">{foot}</span>
    </div>
  )
}

function Tiles({ d }) {
  const box = useRef(null)
  const { latest: l, prices_now: p } = d
  const list = [
    { name: 'Pipeline use', when: mon(l.month), value: p1(l.utilization), unit: 'of available', foot: `${n0(l.unfilled)} kb/d left unfilled` },
    { name: 'Mainline cut', when: mon(l.month), value: p1(l.cut_pct), unit: 'of nominations', foot: `12-month peak ${p1(l.peak_cut_pct)}, ${mon(l.peak_month)}` },
    { name: 'Crude by rail', when: mon(l.month), value: n0(l.rail), unit: KBD, foot: `${sg(l.rail_change)} kb/d on a year earlier` },
    { name: 'WCS less WTI', when: day(p.date), value: usd(-p.discount), unit: USD, foot: `Widest in 12 months ${usd(-p.peak)}, ${day(p.peak_date)}` },
  ]
  const make = () => ({ title: 'Egress summary', slug: 'egress-summary', source: CER, sheets: [{
    name: 'Summary', title: 'Egress summary', cols: [{ h: 'Measure', w: 20 }, { h: 'As of', w: 14 }, { h: 'Value', w: 12 }, { h: 'Unit', w: 16 }, { h: 'Note', w: 44 }],
    rows: list.map((x) => [x.name, x.when, x.value, x.unit, x.foot]), note: `Sources: ${CER.name}; ${ALTA.name}` }] })
  useExport(true, { node: () => box.current, name: () => 'Egress summary', make })
  return <div className="iv-kpis" ref={box} style={{ '--n': 4 }}>{list.map((x) => <Tile key={x.name} {...x} />)}</div>
}

function PipeCard({ d, Card, Seg }) {
  const [sel, setSel] = useState('all')
  const rows = useMemo(() => {
    if (sel !== 'all') return d.pipes.filter((r) => r.pipe === sel)
    const by = {}
    for (const r of d.pipes) { const x = (by[r.date] ||= { date: r.date, throughput: 0, capacity: 0, n: 0 }); x.throughput += r.throughput; x.capacity += r.capacity; x.n += 1 }
    return Object.values(by).filter((x) => x.n === 3).sort((a, b) => (a.date < b.date ? -1 : 1))
  }, [d, sel])
  const e = rows.at(-1), name = PIPES.find(([k]) => k === sel)[1]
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
  const rows = [...d.pipes_now].sort((a, b) => b.capacity - a.capacity)
  return (
    <Card title="Where the room is" sub={`${mon(d.latest.month)}, kb/d`}
      exp={spec('spare-capacity', 'Spare pipeline capacity', [{ h: 'Pipeline', w: 20 }, N('Throughput (kb/d)'), N('Available capacity (kb/d)', '#,##0', 22), N('Used (%)', '0.0'), N('Used, 12 months (%)', '0.0', 18), N('Unfilled (kb/d)')],
        rows.map((r) => [r.pipe, r.throughput, r.capacity, r.utilization, r.utilization_12m, r.unfilled]), CER)}>
      <table className="iv-tbl">
        <thead><tr><th>Pipeline</th><th>Used</th><th>12 months</th><th>Unfilled</th></tr></thead>
        <tbody>
          {rows.map((r) => <tr key={r.pipe}><td>{r.pipe}<em>{n0(r.throughput)} of {n0(r.capacity)}</em></td><td>{p1(r.utilization)}</td><td>{p1(r.utilization_12m)}</td><td>{n0(r.unfilled)}</td></tr>)}
          <tr><td>All three<em>{n0(d.latest.throughput)} of {n0(d.latest.capacity)}</em></td><td>{p1(d.latest.utilization)}</td><td /><td>{n0(d.latest.unfilled)}</td></tr>
        </tbody>
      </table>
      <p className="iv-src-note">Unfilled space on one line is not always usable: grade, contract terms and destination limit what can move across.</p>
    </Card>
  )
}

function CutCard({ d, Card }) {
  const m = d.monthly, l = d.latest
  const lines = [{ key: 'c', name: 'System', data: line(m, 'cut_pct') }, { key: 'w', name: 'Worst single line', ref: true, data: line(m, 'worst_line_pct') }]
  return (
    <Card title="Mainline apportionment" sub={`Share of nominations not accepted, % · peak month ${mon(l.peak_month)}, ${n0(l.peak_cut)} kb/d cut`}
      exp={spec('mainline-apportionment', 'Mainline apportionment', [D, N('Nominated (kb/d)'), N('Accepted (kb/d)'), N('Cut (kb/d)'), N('Cut (%)', '0.0'), N('Worst single line (%)', '0.0', 20)],
        m.map((r) => [r.date, r.nominated, r.accepted, r.cut, r.cut_pct, r.worst_line_pct]), CER, { monthly: true, chart: { unit: '%', lines: lines.map(({ name, data }) => ({ name, data })) } })}>
      <TermChart lines={lines} unit="%" monthly up height={240} area={false} />
      <p className="iv-src-note">Nominations can be padded when shippers expect cuts, so read the direction before the level.</p>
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
      <p className="iv-src-note">12-month average {usd(-p.average)}. Alberta implies WCS from traded WTI and WCS futures and updates the file weekly, so the last day can be more than a week old.</p>
    </Card>
  )
}

function TieCard({ d, Card }) {
  const rows = [...d.prices_monthly].reverse()
  return (
    <Card title="Did egress move the differential?" sub="Monthly averages, US$/bbl unless marked"
      exp={spec('egress-and-wcs', 'Egress and WCS by month', [D, N('WCS less WTI', '0.00'), N('Mainline cut (%)', '0.0'), N('Rail (kb/d)'), N('Landed heavy, US', '0.00', 18), N('Landed heavy less WCS', '0.00', 22)],
        [...rows].reverse().map((r) => [r.date, -r.discount, r.cut_pct, r.rail, r.landed_heavy, r.heavy_gap]), { name: `${ALTA.name}; ${CER.name}; ${EIA.name}`, url: ALTA.url })}>
      <div className="eg-scroll">
        <table className="iv-tbl">
          <thead><tr><th>Month</th><th>WCS less WTI</th><th>Mainline cut</th><th>Rail, kb/d</th><th>Heavy gap</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.date}><td>{r.month}</td><td>{usd(-r.discount)}</td><td>{p1(r.cut_pct)}</td><td>{n0(r.rail)}</td><td>{usd(r.heavy_gap)}</td></tr>)}</tbody>
        </table>
      </div>
      <p className="iv-src-note">Heavy gap: what US refiners paid, landed, for crude of 20° API or less (EIA), minus WCS at Hardisty. It stands in for the Hardisty to Gulf arb. It is a mix of grades and ports, not a quoted Gulf WCS price. A dash means the source has not reported that month yet.</p>
    </Card>
  )
}

function DestCard({ d, Card }) {
  const rows = d.destinations
  return (
    <Card title="Where the barrels went" sub={`Canadian crude exports, ${mon(rows[0].month)}, kb/d`}
      exp={spec('exports-by-destination', 'Exports by destination', [{ h: 'Destination', w: 22 }, N('Volume (kb/d)'), N('Year earlier (kb/d)', '#,##0', 18), N('Change (kb/d)')], rows.map((r) => [r.destination, r.volume, r.year_ago, r.change]), CER)}>
      <table className="iv-tbl">
        <thead><tr><th>Destination</th><th>Volume</th><th>Year earlier</th><th>Change</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.destination}><td>{r.destination}</td><td>{n0(r.volume)}</td><td>{n0(r.year_ago)}</td><td>{sg(r.change)}</td></tr>)}</tbody>
      </table>
      {rows.some((r) => r.volume == null) && <p className="iv-src-note">A dash is a volume the regulator withholds as confidential.</p>}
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

export default function Egress({ Card, Seg, go }) {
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
  return (
    <div className="iv-stack eg">
      <Tiles d={d} />
      <Board view="egress">
        <Block id="pipes" title="Throughput against capacity" span={8}><PipeCard d={d} Card={Card} Seg={Seg} /></Block>
        <Block id="room" title="Where the room is" span={4}><NowCard d={d} Card={Card} /></Block>
        <Block id="cuts" title="Mainline apportionment" span={6}><CutCard d={d} Card={Card} /></Block>
        <Block id="rail" title="Crude exports by rail" span={6}><RailCard d={d} Card={Card} /></Block>
        <Block id="diff" title="WCS differential" span={12}><DiffCard d={d} Card={Card} go={go} /></Block>
        <Block id="tie" title="Egress and the differential" span={12}><TieCard d={d} Card={Card} /></Block>
        <Block id="dest" title="Where the barrels went" span={6}><DestCard d={d} Card={Card} /></Block>
        <Block id="us" title="US stocks, runs and imports" span={6}><UsCard d={d} Card={Card} /></Block>
      </Board>
    </div>
  )
}
