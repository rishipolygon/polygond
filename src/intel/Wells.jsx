// Wells: every Montney well in Alberta and BC, drawn along its surveyed path underground,
// with the supply read a gas or condensate desk takes from it. Data: public/data/wells/montney.json,
// built monthly by scripts/wells (AER, Petrinex, AGS, BC Energy Regulator).
import { useEffect, useMemo, useRef, useState } from 'react'
import { Deck, MapView } from '@deck.gl/core'
import { PathLayer, ScatterplotLayer, TextLayer } from '@deck.gl/layers'

const EX = 6 // vertical exaggeration
const CGR = [
  [10, 'Dry gas, under 10', [91, 127, 163]],
  [40, 'Lean, 10 to 40', [63, 176, 160]],
  [100, 'Rich, 40 to 100', [230, 195, 74]],
  [300, 'Very rich, 100 to 300', [240, 138, 60]],
  [1e9, 'Oil, over 300', [217, 72, 59]],
]
const NONE = [120, 130, 128], UNMEAS = [150, 140, 205]
const BENCH = [
  ['uMo', [240, 138, 60]], ['mMoA', [230, 195, 74]], ['tbd', [214, 120, 190]], ['mMoB', [63, 176, 160]], ['lMo', [91, 140, 210]],
  ['BC_u', [240, 138, 60]], ['BC_m', [63, 176, 160]], ['BC_l', [91, 140, 210]], ['above', [180, 180, 180]], ['below', [110, 90, 150]],
]
const BENCH_C = Object.fromEntries(BENCH)
const OPC = [[240, 138, 60], [63, 176, 160], [230, 195, 74], [150, 120, 200], [91, 160, 220], [217, 72, 59], [120, 200, 120], [200, 160, 120]]
const TOWNS = [['Grande Prairie', -118.8, 55.17], ['Fox Creek', -116.81, 54.4], ['Grande Cache', -119.13, 53.89], ['Valleyview', -117.28, 55.07],
  ['Peace River', -117.29, 56.23], ['Whitecourt', -115.68, 54.14], ['Dawson Creek', -120.24, 55.76], ['Fort St. John', -120.85, 56.25], ['Tumbler Ridge', -120.99, 55.13], ['Chetwynd', -121.63, 55.7]]
const MODES = [['cgr', 'Liquids yield'], ['bench', 'Bench'], ['op', 'Operator'], ['yr', 'Vintage'], ['ip', 'First 90-day gas']]
const PROVS = [['all', 'AB and BC'], ['AB', 'Alberta'], ['BC', 'BC']]
const NEW = '2022-02'

const med = (a) => { a = a.filter((x) => x != null && Number.isFinite(x)).sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] : null }
const ramp = (t, a, b) => a.map((x, i) => Math.round(x + (b[i] - x) * Math.max(0, Math.min(1, t))))
const unmeas = (w) => w.liq_src === 'unmeasured'
const cgrBand = (w) => (w.cgr == null ? -1 : unmeas(w) ? CGR.length : CGR.findIndex((c) => w.cgr < c[0]))
const BANDS = [...CGR, [0, 'BC, liquids not reported at the well', UNMEAS]]
const isNew = (w) => w.first && w.first >= NEW
const num = (v, d = 0) => (v == null ? '—' : v.toLocaleString(undefined, { maximumFractionDigits: d, minimumFractionDigits: d }))

export default function Wells({ Card, Seg }) {
  const [d, setD] = useState(null)
  const [err, setErr] = useState(null)
  const [mode, setMode] = useState('cgr')
  const [prov, setProv] = useState('all')
  const [onlyNew, setOnlyNew] = useState(false)
  useEffect(() => {
    let off = false
    fetch('/data/wells/montney.json').then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((j) => { if (!off) setD(prep(j)) }).catch((e) => !off && setErr(e.message))
    return () => { off = true }
  }, [])
  const ops = useMemo(() => (d ? topOps(d.wells) : []), [d])
  if (err) return <p className="iv-empty">The well data did not load ({err}).</p>
  if (!d) return <p className="iv-empty">Loading the Montney well map…</p>
  const ab = d.totals.ab, bc = d.totals.bc, n = ab.month.length - 1, nb = bc.month.length - 1
  const newHz = d.wells.filter((w) => isNew(w) && w.hz)
  const top4 = ops.slice(0, 4), share = newHz.filter((w) => top4.includes(w.op)).length / newHz.length
  return (
    <div className="iv-wells">
      <Card title={`${top4.slice(0, 3).join(', ')} and ${top4[3]} brought on ${Math.round(share * 100)}% of new Montney wells since 2022`}
        sub={`${newHz.length.toLocaleString()} horizontal wells first on production since February 2022, Alberta and BC · Alberta to ${ab.month[n]}, BC to ${bc.month[nb]}`} noExport>
        <div className="iv-wfigs">
          {[[ab.gas_bcfd[n].toFixed(2), `Bcf/d Alberta Montney gas, ${ab.month[n]}`],
            [num(ab.liq_kbd[n] + ab.plant_kbd[n]), `thousand bbl/d Alberta liquids, of which ${num(ab.plant_kbd[n])} estimated at plants`],
            [bc.gas_bcfd[nb].toFixed(2), `Bcf/d BC Montney gas, ${bc.month[nb]}`],
            [num(bc.liq_kbd[nb]), 'thousand bbl/d BC liquids measured at the well (plant liquids not published)'],
            [d.wells.length.toLocaleString(), `wells mapped, ${Math.round(d.wells.filter((w) => w.src === 'S').length / d.wells.length * 100)}% on surveyed paths`]]
            .map(([b, s]) => <div key={s}><b>{b}</b><span>{s}</span></div>)}
        </div>
      </Card>
      <Card title="Montney wells in three dimensions" sub="Each well is drawn along its drilled path; the lateral is coloured. Depth exaggerated 6×. Drag to pan, right-drag or two fingers to tilt and rotate." noExport>
        <div className="iv-wctl">
          <Seg value={mode} onChange={setMode} items={MODES} />
          <Seg value={prov} onChange={setProv} items={PROVS} />
          <button type="button" className={`iv-wtoggle${onlyNew ? ' on' : ''}`} aria-pressed={onlyNew} onClick={() => setOnlyNew((v) => !v)}>Since 2022 only</button>
        </div>
        <WellMap d={d} mode={mode} prov={prov} onlyNew={onlyNew} ops={ops} />
      </Card>
      <div className="iv-wgrid">
        <Card title="New wells by liquids yield" sub="Horizontal wells by first-production year. Condensate and oil per MMcf of gas over the first six months; for wells whose liquids are measured at the plant, the plant's yield." noExport>
          <Mix wells={d.wells} />
        </Card>
        <Card title="Montney production, monthly" sub="Gas in Bcf/d (left) and liquids in thousand bbl/d (right). Alberta liquids include the estimate for plant-measured condensate; BC liquids are only those measured at the well. The newest months understate: confidential wells are withheld." noExport>
          <Totals d={d} />
        </Card>
      </div>
      <Card title="Which bench new wells target" sub="Horizontal wells first on production since February 2022. Alberta: AGS Geological Framework v4 units. BC: position between the Montney and Belloy tops picked in BC wells." noExport>
        <Benches d={d} />
      </Card>
      <Card title="Who is drilling it" sub="Horizontal wells first on production since February 2022, by operator (Alberta licensee, BC operator), rolled up through name changes and mergers. Medians; first 90 days use producing hours or days." noExport>
        <Ops wells={newHz} ops={ops} />
      </Card>
      <Card title="How a desk uses it" noExport>
        <div className="iv-wuses">
          <div><b>Condensate balance</b><p>The monthly mix of liquids-rich and dry-gas wells is the supply side of the Edmonton C5 differential and the diluent import call.</p></div>
          <div><b>AECO and Station 2 supply</b><p>Spuds lead production by a few months. Rolling them through the first-90-day rates gives a read on WCSB gas additions before the monthly data shows them.</p></div>
          <div><b>Operator and bench screens</b><p>Compare an operator's wells, or a bench, with the rest of the play on rate, lateral and liquids yield.</p></div>
        </div>
      </Card>
    </div>
  )
}

function prep(j) {
  const far = (a, b) => Math.hypot((a[0] - b[0]) * 63, (a[1] - b[1]) * 111) > 8
  j.wells = j.wells.filter((w) => w.path?.length && !w.path.some((p, i) => i && far(p, w.path[i - 1])))
  for (const w of j.wells) {
    const zmin = Math.min(...w.path.map((p) => p[2]))
    w.p = w.path.map((p) => [p[0], p[1], p[2] * EX])
    const l = w.path.filter((p) => p[2] <= zmin + 150)
    w.hz = w.lat_m >= 300 && l.length > 1
    w.l = w.hz ? l.map((p) => [p[0], p[1], p[2] * EX]) : null
    w.b = w.p[w.p.length - 1]
  }
  return j
}

function topOps(wells) {
  const c = {}
  for (const w of wells) if (isNew(w) && w.hz) c[w.op] = (c[w.op] || 0) + 1
  return Object.entries(c).sort((a, b) => b[1] - a[1]).map((x) => x[0])
}

function colorOf(w, mode, ops) {
  if (mode === 'cgr') { const i = cgrBand(w); return i < 0 ? NONE : BANDS[i][2] }
  if (mode === 'bench') return BENCH_C[w.bench] || NONE
  if (mode === 'op') { const i = ops.indexOf(w.op); return i >= 0 && i < OPC.length ? OPC[i] : [80, 92, 90] }
  if (mode === 'yr') return w.spud ? ramp((w.spud - 2008) / 18, [55, 75, 95], [240, 138, 60]) : NONE
  return w.ip_gas == null ? [60, 70, 70] : ramp(w.ip_gas / 15, [40, 70, 110], [120, 230, 255])
}

function keyOf(mode, ops, d) {
  if (mode === 'cgr') return [['Liquids yield, bbl/MMcf', null], ...BANDS.map((c) => [c[1], c[2]]), ['No production since 2016', NONE]]
  if (mode === 'bench') return [['Bench', null], ...BENCH.map(([k, c]) => [d.benches[k], c]), ['Not tagged', NONE]]
  if (mode === 'op') return [['Operator, most new wells', null], ...ops.slice(0, OPC.length).map((o, i) => [o, OPC[i]]), ['Others', [80, 92, 90]]]
  if (mode === 'yr') return [['Spud year', null], ...[2010, 2014, 2018, 2022, 2026].map((y) => [String(y), ramp((y - 2008) / 18, [55, 75, 95], [240, 138, 60])])]
  return [['Gas, first 90 days, MMcf/d', null], ...[0, 5, 10, 15].map((v) => [v === 15 ? '15 and up' : String(v), ramp(v / 15, [40, 70, 110], [120, 230, 255])]), ['Started before 2016 or too new', [60, 70, 70]]]
}

function tipOf(w, d) {
  if (!w) return null
  const r = [`<b>${esc(w.op)}</b> · ${w.prov}`, `${w.prov === 'BC' ? 'WA ' + esc(w.id.slice(2)) : 'Licence ' + esc(w.id)} · spud ${w.spud ?? '—'}`,
    `Vertical depth ${num(w.tvd)} m · lateral ${num(w.lat_m)} m`]
  if (w.bench) r.push(`Bench: ${esc(d.benches[w.bench] || w.bench)}`)
  if (w.ip_gas != null) r.push(`First 90 days: ${w.ip_gas} MMcf/d gas${unmeas(w) ? '' : `, ${num(w.ip_liq)} bbl/d liquids${w.liq_src === 'plant' ? ' (plant estimate)' : ''}`}`)
  if (unmeas(w)) r.push('Liquids not reported at the well (BC reports plant liquids separately)')
  else if (w.cgr != null) r.push(`Liquids yield ${w.cgr === 999 ? 'oil, no gas' : num(w.cgr) + ' bbl/MMcf'}${w.liq_src === 'plant' ? ', estimated from its gas plant' : ''}`)
  return { html: r.join('<br>'), style: { background: '#0e1315', color: '#eef2f0', font: '13px system-ui, sans-serif', border: '1px solid #33403f', borderRadius: '8px', padding: '8px 10px' } }
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

function WellMap({ d, mode, prov, onlyNew, ops }) {
  const box = useRef(null), deck = useRef(null)
  useEffect(() => {
    let gl = true
    try { const c = document.createElement('canvas'); gl = !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { gl = false }
    if (!gl) { box.current.textContent = 'This browser cannot draw the 3D map (WebGL is off).'; return }
    deck.current = new Deck({
      parent: box.current, views: new MapView({ farZMultiplier: 4 }), controller: true,
      initialViewState: { longitude: -119.0, latitude: 55.1, zoom: 6.6, pitch: 48, bearing: -18, maxPitch: 80 },
      getTooltip: ({ object }) => tipOf(object, d), layers: [],
    })
    return () => { deck.current?.finalize(); deck.current = null }
  }, [d])
  useEffect(() => {
    if (!deck.current) return
    const ws = d.wells.filter((w) => (prov === 'all' || w.prov === prov) && (!onlyNew || isNew(w)))
    const hz = ws.filter((w) => w.hz), vt = ws.filter((w) => !w.hz)
    const grid = []
    for (let lon = -124; lon <= -114; lon += 0.5) grid.push([[lon, 53, 0], [lon, 58, 0]])
    for (let lat = 53; lat <= 58; lat += 0.5) grid.push([[-124, lat, 0], [-114, lat, 0]])
    const c = (w) => colorOf(w, mode, ops)
    deck.current.setProps({
      layers: [
        new PathLayer({ id: 'grid', data: grid, getPath: (x) => x, getColor: [255, 255, 255, 14], widthUnits: 'pixels', getWidth: 1 }),
        new PathLayer({ id: 'border', data: [[[-120, 53.8, 0], [-120, 58, 0]]], getPath: (x) => x, getColor: [255, 255, 255, 80], widthUnits: 'pixels', getWidth: 1.5 }),
        new TextLayer({ id: 'prov', data: [['BC', -120.12, 57.6, 'end'], ['Alberta', -119.88, 57.6, 'start']], getPosition: (x) => [x[1], x[2], 0], getText: (x) => x[0], getTextAnchor: (x) => x[3], getSize: 12, fontFamily: 'system-ui, sans-serif', getColor: [255, 255, 255, 120] }),
        new PathLayer({ id: 'vert', data: ws, getPath: (w) => w.p, getColor: [255, 255, 255, 9], widthUnits: 'pixels', getWidth: 1 }),
        new ScatterplotLayer({ id: 'bh', data: vt, getPosition: (w) => w.b, getFillColor: c, getRadius: 1.6, radiusUnits: 'pixels', pickable: true, updateTriggers: { getFillColor: [mode, ops] } }),
        new PathLayer({ id: 'lat', data: hz, getPath: (w) => w.l, getColor: c, widthUnits: 'pixels', getWidth: 2.2, widthMinPixels: 1.5, pickable: true, autoHighlight: true, highlightColor: [255, 255, 255, 255], updateTriggers: { getColor: [mode, ops] } }),
        new TextLayer({ id: 'towns', data: TOWNS, getPosition: (x) => [x[1], x[2], 0], getText: (x) => x[0], getSize: 13, fontFamily: 'system-ui, sans-serif', getColor: [238, 242, 240, 210], getPixelOffset: [0, -10] }),
        new ScatterplotLayer({ id: 'tdot', data: TOWNS, getPosition: (x) => [x[1], x[2], 0], getRadius: 3, radiusUnits: 'pixels', getFillColor: [238, 242, 240, 200] }),
      ],
    })
  }, [d, mode, prov, onlyNew, ops])
  return (
    <div className="iv-wmap">
      <div ref={box} className="iv-wcanvas" />
      <div className="iv-wkey">{keyOf(mode, ops, d).map(([t, c]) => <div key={t}>{c && <i style={{ background: `rgb(${c})` }} />}{c ? t : <b>{t}</b>}</div>)}</div>
    </div>
  )
}

function Mix({ wells }) {
  const by = {}
  for (const w of wells) {
    if (!isNew(w) || !w.hz || w.cgr == null) continue
    const y = w.first.slice(0, 4)
    ;(by[y] ||= BANDS.map(() => 0))[cgrBand(w)]++
  }
  const ys = Object.keys(by).sort(), max = Math.max(...ys.map((y) => by[y].reduce((a, b) => a + b)))
  return (
    <div className="iv-wbars">
      {ys.map((y) => {
        const a = by[y], n = a.reduce((x, z) => x + z)
        return (
          <div key={y} className="iv-wbar"><span>{y}</span>
            <span className="t" style={{ width: `${(n / max) * 100}%` }}>{a.map((v, i) => <i key={i} title={`${BANDS[i][1]}: ${v}`} style={{ width: `${(v / n) * 100}%`, background: `rgb(${BANDS[i][2]})` }} />)}</span>
            <em>{n}</em></div>
        )
      })}
      <div className="iv-wkey iv-wkey-flat">{BANDS.map((c) => <div key={c[1]}><i style={{ background: `rgb(${c[2]})` }} />{c[1]}</div>)}</div>
    </div>
  )
}

function Totals({ d }) {
  const svg = useRef(null)
  const [w, setW] = useState(600)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width || 600))
    ro.observe(svg.current)
    return () => ro.disconnect()
  }, [])
  const ab = d.totals.ab, bc = d.totals.bc
  const months = [...new Set([...ab.month, ...bc.month])].filter((m) => m >= '2022-01').sort()
  const at = (s, k) => { const m = Object.fromEntries(s.month.map((x, i) => [x, k(i)])); return months.map((x) => m[x] ?? null) }
  const lines = [
    ['Alberta gas', at(ab, (i) => ab.gas_bcfd[i]), '#5b9fd6', 'g'],
    ['BC gas', at(bc, (i) => bc.gas_bcfd[i]), '#9db9e0', 'g'],
    ['Alberta liquids', at(ab, (i) => ab.liq_kbd[i] + ab.plant_kbd[i]), '#f08a3c', 'l'],
    ['BC liquids at the well', at(bc, (i) => bc.liq_kbd[i]), '#f2c28e', 'l'],
  ]
  const H = 240, L = 34, R = 40, T = 10, B = 24, n = months.length
  const gm = Math.ceil(Math.max(...lines.filter((x) => x[3] === 'g').flatMap((x) => x[1]).filter(Number.isFinite))) || 1
  const lm = Math.ceil(Math.max(...lines.filter((x) => x[3] === 'l').flatMap((x) => x[1]).filter(Number.isFinite)) / 50) * 50 || 50
  const x = (i) => L + (i / Math.max(1, n - 1)) * (w - L - R)
  const y = (v, k) => T + (1 - v / (k === 'g' ? gm : lm)) * (H - T - B)
  const path = (a, k) => a.map((v, i) => (v == null ? '' : `${i && a[i - 1] != null ? 'L' : 'M'}${x(i).toFixed(1)},${y(v, k).toFixed(1)}`)).join('')
  return (
    <div>
      <svg ref={svg} width="100%" height={H} className="iv-wtot" role="img" aria-label="Monthly Montney gas and liquids production, Alberta and BC">
        {[0, 1, 2, 3, 4].map((k) => { const yy = T + (k / 4) * (H - T - B); return <g key={k}><line x1={L} x2={w - R} y1={yy} y2={yy} /><text x={L - 6} y={yy + 4} textAnchor="end">{(gm * (1 - k / 4)).toFixed(1)}</text><text x={w - R + 6} y={yy + 4}>{Math.round(lm * (1 - k / 4))}</text></g> })}
        {months.map((m, i) => (m.endsWith('-01') ? <text key={m} x={x(i)} y={H - 6} textAnchor="middle">{m.slice(0, 4)}</text> : null))}
        {lines.map(([k, a, c, s]) => <path key={k} d={path(a, s)} fill="none" stroke={c} strokeWidth="2" />)}
      </svg>
      <div className="iv-wkey iv-wkey-flat">{lines.map(([k, , c]) => <div key={k}><i style={{ background: c }} />{k}</div>)}</div>
    </div>
  )
}

function Benches({ d }) {
  const rows = BENCH.map(([k, c]) => {
    const ws = d.wells.filter((w) => isNew(w) && w.hz && w.bench === k)
    const lw = ws.filter((w) => !unmeas(w))
    return { k, c, n: ws.length, ip: med(ws.map((w) => w.ip_gas)), liq: lw.length * 2 >= ws.length ? med(lw.map((w) => w.ip_liq)) : null, cgr: lw.length * 2 >= ws.length ? med(lw.map((w) => (w.cgr === 999 ? null : w.cgr))) : null }
  }).filter((r) => r.n > 0)
  const tagged = d.wells.filter((w) => isNew(w) && w.hz)
  const max = Math.max(...rows.map((r) => r.n))
  return (
    <div className="iv-scroll">
      <table className="iv-wtable">
        <thead><tr><th>Bench</th><th>Wells</th><th /><th>Gas IP90, MMcf/d</th><th>Liquids IP90, bbl/d</th><th>Liquids yield, bbl/MMcf</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.k}><td><i className="iv-wdot" style={{ background: `rgb(${r.c})` }} />{d.benches[r.k]}</td><td>{r.n}</td>
            <td className="bar"><span style={{ width: `${(r.n / max) * 100}%`, background: `rgb(${r.c})` }} /></td>
            <td>{num(r.ip, 1)}</td><td>{num(r.liq)}</td><td>{num(r.cgr)}</td></tr>
        ))}</tbody>
      </table>
      <p className="iv-wnote">{Math.round((rows.reduce((a, r) => a + r.n, 0) / tagged.length) * 100)}% of new horizontal wells are tagged; the rest fall outside the mapped surfaces or the BC tops.</p>
    </div>
  )
}

function Ops({ wells, ops }) {
  const rows = ops.slice(0, 15).map((o) => {
    const a = wells.filter((w) => w.op === o), plant = a.filter((w) => w.liq_src === 'plant').length, lw = a.filter((w) => !unmeas(w))
    const ok = lw.length * 2 >= a.length
    return { o, n: a.length, prov: [...new Set(a.map((w) => w.prov))].sort().join(', '), ip: med(a.map((w) => w.ip_gas)), liq: ok ? med(lw.map((w) => w.ip_liq)) : null, cgr: ok ? med(lw.map((w) => (w.cgr === 999 ? null : w.cgr))) : null, lat: med(a.map((w) => w.lat_m)), plant: plant / a.length, un: !ok }
  })
  return (
    <div className="iv-scroll">
      <table className="iv-wtable">
        <thead><tr><th>Operator</th><th>Province</th><th>Wells</th><th>Gas IP90, MMcf/d</th><th>Liquids IP90, bbl/d</th><th>Liquids yield, bbl/MMcf</th><th>Lateral, m</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.o}><td>{r.o}</td><td>{r.prov}</td><td>{r.n}</td><td>{num(r.ip, 1)}</td><td>{r.un ? 'not at well' : num(r.liq)}{r.plant > 0.5 ? '*' : ''}</td><td>{r.un ? 'not at well' : num(r.cgr)}{r.plant > 0.5 ? '*' : ''}</td><td>{num(r.lat)}</td></tr>
        ))}</tbody>
      </table>
      <p className="iv-wnote">* Most of this operator's Alberta wells send their condensate to the gas plant unmeasured; the figure uses each plant's yield, carried back through the gathering systems. "Not at well": most of the operator's BC wells report no liquids at the well, and BC does not publish plant volumes to allocate back.</p>
    </div>
  )
}
