// Wells: every Montney well in Alberta and BC, drawn along its surveyed path underground,
// with the supply read a gas or condensate desk takes from it. Data: public/data/wells/montney.json,
// built monthly by scripts/wells (AER, Petrinex, AGS, BC Energy Regulator).
import { useEffect, useMemo, useRef, useState } from 'react'
import { Deck, MapView, FlyToInterpolator, WebMercatorViewport } from '@deck.gl/core'
import { BitmapLayer, PathLayer, ScatterplotLayer, TextLayer } from '@deck.gl/layers'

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
      <Card title="Montney wells in three dimensions" sub="Each well is drawn along its drilled path, with the lateral coloured; depth exaggerated 6×. Circles are gas plants. Click a well or plant for details, search, filter by operator or bench, or select an area. Drag to pan; right-drag or two fingers to tilt." noExport>
        <WellMap d={d} ops={ops} Seg={Seg} />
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
    w.mid = w.l ? w.l[Math.floor(w.l.length / 2)] : w.b
  }
  j.plants ||= []
  j.plantById = Object.fromEntries(j.plants.map((p) => [p.id, p]))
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

// —— map: basemap, plants, search, filters, click and area selection ——
const BASES = [['dark', 'Dark map'], ['light', 'Light map'], ['off', 'No map']]
// Natural Resources Canada, Canada Base Map – Transportation (Open Government Licence – Canada)
const NRCAN = 'https://maps-cartes.services.geo.ca/server2_serveur2/rest/services/BaseMaps'
const tileUrl = (set, z, x, y) => `${NRCAN}/${set}/MapServer/tile/${z}/${y}/${x}`
const lon2x = (lon, z) => Math.floor(((lon + 180) / 360) * 2 ** z)
const lat2y = (lat, z) => { const r = (lat * Math.PI) / 180; return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z) }
const x2lon = (x, z) => (x / 2 ** z) * 360 - 180
const y2lat = (y, z) => { const n = Math.PI - (2 * Math.PI * y) / 2 ** z; return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))) }
const REGION = [-126, 51, -110, 60.5]
const HOME = { longitude: -119.0, latitude: 55.1, zoom: 6.6, pitch: 48, bearing: -18, maxPitch: 80 }

// tiles covering what the camera sees, at most 40, plus a coarse layer under them so panning never shows gaps
function tilesFor(vs, w, h) {
  if (!w || !h) return []
  const vp = new WebMercatorViewport({ ...vs, width: w, height: h })
  const pts = []
  for (const fx of [0, 0.5, 1]) for (const fy of [0, 0.15, 0.35, 0.6, 1]) { const p = vp.unproject([fx * w, fy * h]); if (p.every(Number.isFinite)) pts.push(p) }
  if (!pts.length) return []
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
  const W = clamp(Math.min(...pts.map((p) => p[0])), REGION[0], REGION[2]), E = clamp(Math.max(...pts.map((p) => p[0])), REGION[0], REGION[2])
  const S = clamp(Math.min(...pts.map((p) => p[1])), REGION[1], REGION[3]), N = clamp(Math.max(...pts.map((p) => p[1])), REGION[1], REGION[3])
  let z = Math.max(5, Math.min(14, Math.round(vs.zoom + 1.2)))
  const range = (zz) => [lon2x(W, zz), lon2x(E, zz), lat2y(N, zz), lat2y(S, zz)]
  let r = range(z)
  while (z > 5 && (r[1] - r[0] + 1) * (r[3] - r[2] + 1) > 56) r = range(--z)
  const out = []
  const add = (zz, [x0, x1, y0, y1]) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) out.push([zz, x, y]) }
  add(5, [lon2x(REGION[0], 5), lon2x(REGION[2], 5), lat2y(REGION[3], 5), lat2y(REGION[1], 5)])
  if (z > 5) add(z, r)
  return out
}

function summary(ws) {
  const nz = ws.filter((w) => isNew(w) && w.hz)
  const meas = ws.filter((w) => !unmeas(w))
  const c = {}, b = {}
  for (const w of nz) { c[w.op] = (c[w.op] || 0) + 1; if (w.bench) b[w.bench] = (b[w.bench] || 0) + 1 }
  return {
    n: ws.length, nz: nz.length,
    gas: ws.reduce((a, w) => a + (w.now_gas || 0), 0), liq: meas.reduce((a, w) => a + (w.now_liq || 0), 0),
    un: ws.some((w) => unmeas(w) && w.now_gas > 0),
    ip: med(nz.map((w) => w.ip_gas)), cgr: med(nz.filter((w) => !unmeas(w)).map((w) => (w.cgr === 999 ? null : w.cgr))),
    ops: Object.entries(c).sort((x, y) => y[1] - x[1]).slice(0, 6), benches: Object.entries(b).sort((x, y) => y[1] - x[1]).slice(0, 4),
  }
}

const plantTip = (p) => {
  const r = [`<b>${esc(p.name)}</b>`, `${esc(p.op)} · ${p.prov} gas plant${p.type && p.type !== 'gas plant' ? ', ' + esc(p.type) : ''}`, `Inlet ${num(p.inlet)} MMcf/d, 12-month average`]
  if (p.prov === 'AB') r.push(`Liquids ${num(p.liq)} bbl/d (${num(p.cgr)} bbl/MMcf)`, p.n ? `Montney supply traced: ${num(p.mty)} MMcf/d from ${p.n} wells` : 'No Montney wells traced to it')
  return r.join('<br>')
}
const TIP_STYLE = { background: '#0e1315', color: '#eef2f0', font: '13px system-ui, sans-serif', border: '1px solid #33403f', borderRadius: '8px', padding: '8px 10px', maxWidth: '320px' }

function WellMap({ d, ops, Seg }) {
  const [mode, setMode] = useState('cgr')
  const [prov, setProv] = useState('all')
  const [onlyNew, setOnlyNew] = useState(false)
  const [base, setBase] = useState('dark')
  const [flat, setFlat] = useState(false)
  const [showPlants, setShowPlants] = useState(true)
  const [op, setOp] = useState('')
  const [bench, setBench] = useState('')
  const [sel, setSel] = useState(null) // {kind: 'well'|'plant'|'area', ...}
  const [areaMode, setAreaMode] = useState(false)
  const [rect, setRect] = useState(null)
  const [q, setQ] = useState('')
  const [tiles, setTiles] = useState([])
  const [zl, setZl] = useState(HOME.zoom)
  const [wide] = useState(() => typeof window === 'undefined' || window.matchMedia('(min-width: 600px)').matches)
  const box = useRef(null), deck = useRef(null), vs = useRef(HOME), timer = useRef(0), drag = useRef(null)

  const refreshTiles = () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      const el = box.current
      if (!el) return
      setTiles(tilesFor(vs.current, el.clientWidth, el.clientHeight))
      setZl(vs.current.zoom)
    }, 120)
  }
  const fly = (v) => {
    const next = { ...vs.current, ...v, transitionDuration: 900, transitionInterpolator: new FlyToInterpolator({ speed: 2 }) }
    deck.current?.setProps({ initialViewState: next })
  }

  useEffect(() => {
    let gl = true
    try { const c = document.createElement('canvas'); gl = !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { gl = false }
    if (!gl) { box.current.textContent = 'This browser cannot draw the 3D map (WebGL is off).'; return }
    deck.current = new Deck({
      parent: box.current, views: new MapView({ farZMultiplier: 4 }), controller: true, initialViewState: HOME,
      onViewStateChange: ({ viewState }) => { vs.current = viewState; refreshTiles() }, layers: [],
    })
    const ro = new ResizeObserver(refreshTiles)
    ro.observe(box.current)
    refreshTiles()
    return () => { ro.disconnect(); clearTimeout(timer.current); deck.current?.finalize(); deck.current = null }
  }, [d])

  useEffect(() => { deck.current?.setProps({ controller: areaMode ? { dragPan: false, dragRotate: false } : true }) }, [areaMode])

  const base0 = useMemo(() => d.wells.filter((w) => (prov === 'all' || w.prov === prov) && (!onlyNew || isNew(w))), [d, prov, onlyNew])
  const plants = useMemo(() => d.plants.filter((p) => prov === 'all' || p.prov === prov), [d, prov])
  // the wells that are lit: everything matches the filters and the selection; the rest is dimmed for context
  const lit = useMemo(() => {
    if (!op && !bench && (!sel || sel.kind === 'well')) return null
    let ws = base0
    if (op) ws = ws.filter((w) => w.op === op)
    if (bench) ws = ws.filter((w) => w.bench === bench)
    if (sel?.kind === 'plant') ws = ws.filter((w) => w.plant === sel.p.id)
    if (sel?.kind === 'area') ws = ws.filter((w) => sel.ids.has(w.id))
    return new Set(ws)
  }, [base0, op, bench, sel])
  const litList = useMemo(() => (lit ? [...lit] : null), [lit])

  useEffect(() => {
    if (!deck.current) return
    const hz = base0.filter((w) => w.hz), vt = base0.filter((w) => !w.hz)
    const col = (w) => { const c = colorOf(w, mode, ops); return lit && !lit.has(w) ? [c[0], c[1], c[2], 26] : c }
    const trig = [mode, ops, lit]
    const sw = sel?.kind === 'well' ? sel.w : null
    const sp = sel?.kind === 'plant' ? sel.p : sw?.plant ? d.plantById[sw.plant] : null
    const light = base === 'light'
    const flatDepth = { depthWriteEnabled: false, depthCompare: 'always' }
    const layers = []
    if (base !== 'off') {
      for (const set of ['CBMT_CBCT_GEOM_3857', 'CBMT_TXT_3857']) {
        if (set === 'CBMT_TXT_3857' && !light) continue
        for (const [z, x, y] of tiles) {
          if (set === 'CBMT_TXT_3857' && z === 5 && tiles.some((t) => t[0] > 5)) continue
          layers.push(new BitmapLayer({
            id: `t-${set}-${z}-${x}-${y}`, image: tileUrl(set, z, x, y), bounds: [x2lon(x, z), y2lat(y + 1, z), x2lon(x + 1, z), y2lat(y, z)],
            parameters: flatDepth, tintColor: light ? [255, 255, 255] : [62, 74, 76], desaturate: light ? 0.15 : 0.6, opacity: light ? 0.95 : 1,
            updateTriggers: { tintColor: [light] },
          }))
        }
      }
      if (!light) layers.push(
        new TextLayer({ id: 'towns', data: TOWNS, getPosition: (x) => [x[1], x[2], 0], getText: (x) => x[0], getSize: 13, fontFamily: 'system-ui, sans-serif', getColor: [238, 242, 240, 210], getPixelOffset: [0, -10], parameters: flatDepth }),
        new ScatterplotLayer({ id: 'tdot', data: TOWNS, getPosition: (x) => [x[1], x[2], 0], getRadius: 3, radiusUnits: 'pixels', getFillColor: [238, 242, 240, 200], parameters: flatDepth }),
      )
    } else {
      const grid = []
      for (let lon = -124; lon <= -114; lon += 0.5) grid.push([[lon, 53, 0], [lon, 58, 0]])
      for (let lat = 53; lat <= 58; lat += 0.5) grid.push([[-124, lat, 0], [-114, lat, 0]])
      layers.push(
        new PathLayer({ id: 'grid', data: grid, getPath: (x) => x, getColor: [255, 255, 255, 14], widthUnits: 'pixels', getWidth: 1 }),
        new PathLayer({ id: 'border', data: [[[-120, 53.8, 0], [-120, 58, 0]]], getPath: (x) => x, getColor: [255, 255, 255, 80], widthUnits: 'pixels', getWidth: 1.5 }),
        new TextLayer({ id: 'prov', data: [['BC', -120.12, 57.6, 'end'], ['Alberta', -119.88, 57.6, 'start']], getPosition: (x) => [x[1], x[2], 0], getText: (x) => x[0], getTextAnchor: (x) => x[3], getSize: 12, fontFamily: 'system-ui, sans-serif', getColor: [255, 255, 255, 120] }),
        new TextLayer({ id: 'towns', data: TOWNS, getPosition: (x) => [x[1], x[2], 0], getText: (x) => x[0], getSize: 13, fontFamily: 'system-ui, sans-serif', getColor: [238, 242, 240, 210], getPixelOffset: [0, -10] }),
        new ScatterplotLayer({ id: 'tdot', data: TOWNS, getPosition: (x) => [x[1], x[2], 0], getRadius: 3, radiusUnits: 'pixels', getFillColor: [238, 242, 240, 200] }),
      )
    }
    const ink = light ? [30, 40, 40] : [255, 255, 255]
    layers.push(
      new PathLayer({ id: 'vert', data: lit ? litList : base0, getPath: (w) => w.p, getColor: [...ink, light ? 40 : 12], widthUnits: 'pixels', getWidth: 1, updateTriggers: { getColor: [light] } }),
      new ScatterplotLayer({ id: 'bh', data: vt, getPosition: (w) => w.b, getFillColor: col, getRadius: 1.8, radiusUnits: 'pixels', pickable: true, updateTriggers: { getFillColor: trig } }),
      new PathLayer({ id: 'lat', data: hz, getPath: (w) => w.l, getColor: col, widthUnits: 'pixels', getWidth: (w) => (lit && lit.has(w) ? 3.2 : 2.2), widthMinPixels: 1.5, pickable: true, autoHighlight: true, highlightColor: [...ink, 255], updateTriggers: { getColor: trig, getWidth: [lit] } }),
    )
    if (sw) layers.push(new PathLayer({ id: 'selw', data: [sw], getPath: (w) => w.p, getColor: [...ink, 255], widthUnits: 'pixels', getWidth: 4 }))
    if (showPlants) {
      const px = (512 * 2 ** zl) / 360, big = []
      for (const p of [...plants].sort((x, y) => y.inlet - x.inlet)) {
        if (p.inlet < 15 || big.length >= 36) break
        const k = 1 / Math.cos((p.lat * Math.PI) / 180)
        if (big.every((o) => Math.abs(o.lon - p.lon) * px > 110 || Math.abs(o.lat - p.lat) * px * k > 26)) big.push(p)
      }
      layers.push(
        new ScatterplotLayer({
          id: 'plants', data: plants, getPosition: (p) => [p.lon, p.lat, 0], getRadius: (p) => Math.sqrt(p.inlet) * 160, radiusMinPixels: 3.5,
          stroked: true, lineWidthUnits: 'pixels', getLineWidth: (p) => (p === sp ? 3 : 1.3), parameters: flatDepth, pickable: true, autoHighlight: true,
          getFillColor: (p) => (p === sp ? [255, 214, 90, 120] : p.prov === 'BC' || p.n ? [...ink, 50] : [...ink, 22]),
          getLineColor: (p) => (p === sp ? [255, 214, 90, 255] : [...ink, 200]), updateTriggers: { getFillColor: [sp, light], getLineColor: [sp, light], getLineWidth: [sp] },
        }),
        new TextLayer({
          id: 'plabels', data: big, getPosition: (p) => [p.lon, p.lat, 0], getText: (p) => short(p.name), getSize: 11.5, fontFamily: 'system-ui, sans-serif',
          getColor: light ? [20, 30, 30, 230] : [238, 242, 240, 225], getPixelOffset: [0, 14], parameters: flatDepth,
          outlineWidth: 3, outlineColor: light ? [255, 255, 255, 200] : [10, 14, 16, 220], fontSettings: { sdf: true }, characterSet: 'auto',
        }),
      )
    }
    deck.current.setProps({
      layers,
      getTooltip: ({ object, layer }) => (!object || areaMode ? null : { html: layer.id === 'plants' ? plantTip(object) : tipOf(object, d)?.html, style: TIP_STYLE }),
      onClick: ({ object, layer }) => {
        if (areaMode || !object) return
        if (layer.id === 'plants') setSel({ kind: 'plant', p: object })
        else if (layer.id === 'lat' || layer.id === 'bh') setSel({ kind: 'well', w: object })
      },
      getCursor: ({ isHovering, isDragging }) => (areaMode ? 'crosshair' : isDragging ? 'grabbing' : isHovering ? 'pointer' : 'grab'),
    })
  }, [d, base0, plants, mode, ops, lit, litList, sel, base, tiles, zl, showPlants, areaMode])

  // drag a box in area mode; wells whose lateral midpoint lands inside it, as drawn, are selected
  const down = (e) => { const r = box.current.getBoundingClientRect(); drag.current = [e.clientX - r.left, e.clientY - r.top]; e.currentTarget.setPointerCapture(e.pointerId) }
  const move = (e) => {
    if (!drag.current) return
    const r = box.current.getBoundingClientRect(), [x0, y0] = drag.current, x = e.clientX - r.left, y = e.clientY - r.top
    setRect([Math.min(x0, x), Math.min(y0, y), Math.abs(x - x0), Math.abs(y - y0)])
  }
  const up = () => {
    const rc = rect
    drag.current = null
    setRect(null)
    if (!rc || rc[2] < 8 || rc[3] < 8 || !deck.current) return
    const vp = deck.current.getViewports()[0]
    const inside = (p) => { const [x, y] = vp.project(p); return x >= rc[0] && x <= rc[0] + rc[2] && y >= rc[1] && y <= rc[1] + rc[3] }
    const ids = new Set(base0.filter((w) => inside(w.mid)).map((w) => w.id))
    const ps = plants.filter((p) => inside([p.lon, p.lat, 0]))
    setSel({ kind: 'area', ids, plants: ps })
    setAreaMode(false)
  }

  const hits = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (s.length < 2) return []
    const out = []
    for (const o of ops) if (o.toLowerCase().includes(s)) out.push({ t: 'op', o, label: o, sub: 'Operator' })
    for (const p of d.plants) if (p.name.toLowerCase().includes(s) || p.op.toLowerCase().includes(s)) out.push({ t: 'plant', p, label: short(p.name), sub: `${p.op} · gas plant, ${num(p.inlet)} MMcf/d` })
    const id = s.replace(/[^0-9a-z]/g, '')
    if (id.length >= 3) for (const w of d.wells) if (w.id.toLowerCase().replace(/^bc/, '').startsWith(id) || w.id.toLowerCase().startsWith(id)) out.push({ t: 'well', w, label: w.prov === 'BC' ? `WA ${w.id.slice(2)}` : `Licence ${w.id}`, sub: `${w.op} · ${w.prov}` })
    return out.slice(0, 8)
  }, [q, d, ops])
  const pick = (h) => {
    setQ('')
    if (h.t === 'op') { setOp(h.o); setSel(null) }
    if (h.t === 'plant') { setSel({ kind: 'plant', p: h.p }); fly({ longitude: h.p.lon, latitude: h.p.lat, zoom: 9 }) }
    if (h.t === 'well') { setSel({ kind: 'well', w: h.w }); fly({ longitude: h.w.mid[0], latitude: h.w.mid[1], zoom: 10.5 }) }
  }
  const benchOpts = BENCH.filter(([k]) => d.wells.some((w) => w.bench === k))
  const any = op || bench || sel

  return (
    <>
      <div className="iv-wctl">
        <Seg value={mode} onChange={setMode} items={MODES} />
        <Seg value={prov} onChange={setProv} items={PROVS} />
        <button type="button" className={`iv-wtoggle${onlyNew ? ' on' : ''}`} aria-pressed={onlyNew} onClick={() => setOnlyNew((v) => !v)}>Since 2022 only</button>
      </div>
      <div className="iv-wctl">
        <div className="iv-wsearch">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a plant, operator, licence or WA number" aria-label="Search the map"
            onKeyDown={(e) => { if (e.key === 'Enter' && hits[0]) pick(hits[0]); if (e.key === 'Escape') setQ('') }} />
          {hits.length > 0 && <div className="iv-wres" role="listbox">{hits.map((h, i) => <button type="button" role="option" aria-selected={i === 0} key={h.t + h.label + i} onClick={() => pick(h)}><b>{h.label}</b><span>{h.sub}</span></button>)}</div>}
        </div>
        <select className="iv-wsel" value={op} onChange={(e) => setOp(e.target.value)} aria-label="Operator">
          <option value="">All operators</option>
          {ops.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
        <select className="iv-wsel" value={bench} onChange={(e) => setBench(e.target.value)} aria-label="Bench">
          <option value="">All benches</option>
          {benchOpts.map(([k]) => <option key={k} value={k}>{d.benches[k]}</option>)}
        </select>
        <button type="button" className={`iv-wtoggle${areaMode ? ' on' : ''}`} aria-pressed={areaMode} onClick={() => setAreaMode((v) => !v)}>{areaMode ? 'Drag a box on the map' : 'Select an area'}</button>
        {any && <button type="button" className="iv-wtoggle" onClick={() => { setOp(''); setBench(''); setSel(null) }}>Clear</button>}
      </div>
      <div className="iv-wmapwrap">
      <div className="iv-wmap" data-base={base}>
        <div ref={box} className="iv-wcanvas" />
        {areaMode && <div className="iv-warea" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; setRect(null) }}>
          {rect && <i style={{ left: rect[0], top: rect[1], width: rect[2], height: rect[3] }} />}
        </div>}
        <div className="iv-wtools">
          <Seg value={base} onChange={setBase} items={BASES} />
          <button type="button" className="iv-wtool" aria-pressed={showPlants} onClick={() => setShowPlants((v) => !v)}>{showPlants ? 'Hide plants' : 'Show plants'}</button>
          <button type="button" className="iv-wtool" onClick={() => { setFlat((f) => !f); fly(flat ? { pitch: 48, bearing: -18 } : { pitch: 0, bearing: 0 }) }}>{flat ? '3D' : 'Top-down'}</button>
          <button type="button" className="iv-wtool" onClick={() => { setFlat(false); fly(HOME) }}>Reset view</button>
        </div>
        <details className="iv-wkey" open={wide}>
          <summary>{keyOf(mode, ops, d)[0][0]}</summary>
          {keyOf(mode, ops, d).slice(1).map(([t, c]) => <div key={t}><i style={{ background: `rgb(${c})` }} />{t}</div>)}
          {showPlants && <div><i className="ring" />Gas plant, sized by inlet</div>}
        </details>
        {base !== 'off' && <div className="iv-wattr">Base map © <a href="https://natural-resources.canada.ca/maps-tools-and-publications/maps/canada-base-map" target="_blank" rel="noreferrer">Natural Resources Canada</a>, <a href="https://open.canada.ca/en/open-government-licence-canada" target="_blank" rel="noreferrer">OGL–Canada</a></div>}
      </div>
      {any && <Panel d={d} sel={sel} lit={litList} op={op} bench={bench} setSel={setSel} setOp={setOp} fly={fly} />}
      </div>
    </>
  )
}

const STOP = /^(gas|gp|abgp|plt|plant|sweet|sulphur|-|–)$/i
const short = (s) => {
  const t = String(s).replace(/_/g, ' ').split(/\s+/), out = []
  for (const w of t) { if (out.length && (/\d/.test(w) || STOP.test(w))) break; out.push(w) }
  return out.join(' ').slice(0, 34) || String(s).slice(0, 34)
}

const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
function firstOf(w, d) {
  if (!w.first) return 'none reported'
  const start = w.prov === 'AB' ? d.totals.ab.month[0] : '2016-01', m = `${MON[+w.first.slice(5, 7) - 1]} ${w.first.slice(0, 4)}`
  return w.first <= start ? `${m} or earlier` : m
}

function Panel({ d, sel, lit, op, bench, setSel, setOp, fly }) {
  if (sel?.kind === 'well') {
    const w = sel.w, p = w.plant ? d.plantById[w.plant] : null
    return (
      <div className="iv-wpanel">
        <div className="iv-wph"><b>{w.prov === 'BC' ? `BC well, WA ${w.id.slice(2)}` : `Alberta well, licence ${w.id}`}</b><button type="button" onClick={() => setSel(null)} aria-label="Close">×</button></div>
        <dl className="iv-wdl">
          <div><dt>Operator</dt><dd><button type="button" className="iv-wlink" onClick={() => { setOp(w.op); setSel(null) }}>{w.op}</button></dd></div>
          <div><dt>Spud</dt><dd>{w.spud ?? '—'}</dd></div>
          <div><dt>First production</dt><dd>{firstOf(w, d)}</dd></div>
          <div><dt>Bench</dt><dd>{w.bench ? d.benches[w.bench] : 'Not tagged'}</dd></div>
          <div><dt>Vertical depth</dt><dd>{num(w.tvd)} m</dd></div>
          <div><dt>Lateral</dt><dd>{num(w.lat_m)} m</dd></div>
          <div><dt>Gas, first 90 days</dt><dd>{w.ip_gas != null ? `${w.ip_gas} MMcf/d` : firstOf(w, d).endsWith('earlier') ? 'before the data starts' : '—'}</dd></div>
          <div><dt>Liquids, first 90 days</dt><dd>{unmeas(w) ? 'not reported at the well' : w.ip_liq != null ? `${num(w.ip_liq)} bbl/d${w.liq_src === 'plant' ? ' (plant estimate)' : ''}` : '—'}</dd></div>
          <div><dt>Liquids yield</dt><dd>{unmeas(w) ? '—' : w.cgr == null ? '—' : w.cgr === 999 ? 'oil, no gas' : `${num(w.cgr)} bbl/MMcf`}</dd></div>
          <div><dt>Latest month</dt><dd>{w.now_gas != null ? `${num(w.now_gas, 2)} MMcf/d${!unmeas(w) && w.now_liq != null ? `, ${num(w.now_liq)} bbl/d` : ''}` : 'not producing'}</dd></div>
          <div><dt>Path</dt><dd>{w.src === 'S' ? 'Surveyed' : 'Calculated from the bottom hole'}</dd></div>
          {p && <><div><dt>Gas goes to</dt><dd><button type="button" className="iv-wlink" onClick={() => { setSel({ kind: 'plant', p }); fly({ longitude: p.lon, latitude: p.lat, zoom: 9 }) }}>{short(p.name)}</button></dd></div></>}
        </dl>
      </div>
    )
  }
  const s = summary(lit || [])
  let title = 'Selection', sub = ''
  if (sel?.kind === 'plant') { title = sel.p.name; sub = `${sel.p.op} · ${sel.p.prov} gas plant · inlet ${num(sel.p.inlet)} MMcf/d${sel.p.prov === 'AB' ? `, liquids ${num(sel.p.liq)} bbl/d (${num(sel.p.cgr)} bbl/MMcf)${sel.p.n ? `. Montney gas reaching it ${num(sel.p.mty)} MMcf/d; lit wells send most of their gas here` : ''}` : ''}` }
  else if (sel?.kind === 'area') { title = 'Selected area'; sub = `${sel.plants.length} gas plants inside, ${num(sel.plants.reduce((a, p) => a + p.inlet, 0))} MMcf/d inlet` }
  const filt = [op, bench && d.benches[bench]].filter(Boolean).join(' · ')
  if (filt) { title = sel ? `${title} · ${filt}` : filt }
  return (
    <div className="iv-wpanel">
      <div className="iv-wph"><div><b>{title}</b>{sub && <span>{sub}</span>}</div><button type="button" onClick={() => setSel(null)} aria-label="Close selection">×</button></div>
      {sel?.kind === 'plant' && sel.p.prov === 'BC' ? <p className="iv-wnote">BC does not link wells to plants in its public data, so the wells feeding this plant cannot be traced.</p>
        : sel?.kind === 'plant' && !s.n ? <p className="iv-wnote">No Montney wells are traced to this plant; its inlet comes from other zones.</p> : (
        <>
          <div className="iv-wfigs iv-wfigs-sm">
            <div><b>{s.n.toLocaleString()}</b><span>wells, {s.nz.toLocaleString()} new horizontals since 2022</span></div>
            <div><b>{num(s.gas)}</b><span>MMcf/d gas from these wells, latest month</span></div>
            <div><b>{num(s.liq / 1000, 1)}</b><span>thousand bbl/d liquids, latest month{s.un ? ', where measured' : ''}</span></div>
            <div><b>{num(s.ip, 1)}</b><span>MMcf/d median first-90-day gas, new wells</span></div>
            <div><b>{num(s.cgr)}</b><span>bbl/MMcf median liquids yield, new wells</span></div>
          </div>
          {s.ops.length > 0 && <div className="iv-wlist"><span>Most new wells</span>{s.ops.map(([o, n]) => <button key={o} type="button" className="iv-wchip" onClick={() => setOp(o === op ? '' : o)}>{o} <em>{n}</em></button>)}</div>}
          {s.benches.length > 0 && <div className="iv-wlist"><span>Benches</span>{s.benches.map(([k, n]) => <em key={k} className="iv-wchip"><i className="iv-wdot" style={{ background: `rgb(${BENCH_C[k]})` }} />{d.benches[k]} <em>{n}</em></em>)}</div>}
        </>
      )}
      {sel?.kind === 'area' && sel.plants.length > 0 && <div className="iv-wlist"><span>Plants</span>{[...sel.plants].sort((a, b) => b.inlet - a.inlet).slice(0, 8).map((p) => <button key={p.id} type="button" className="iv-wchip" onClick={() => setSel({ kind: 'plant', p })}>{short(p.name)} <em>{num(p.inlet)}</em></button>)}</div>}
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
