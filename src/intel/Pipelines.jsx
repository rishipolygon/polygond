// Pipelines: an interactive map of the lines a Western Canada desk watches.
// Click a line or a hub for what it carries, where it runs, what it connects to and why it
// moves prices. The base map is pre-projected (scripts/geo/build-basemap.mjs); pipelines are
// projected here with the same projection, so no map library is needed.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { ArrowRight, BookOpen, ChevronDown, Minus, Plus, RotateCcw, X } from 'lucide-react'
import BASE from './pipelines/basemap.json'
import { project } from './pipelines/projection.js'
import { EGRESS, HUBS, KINDS, PIPES, connections, coords, fromHub, hubById, hubsOf, pipeById, pipesAt, toHub } from './pipelines/data.js'

const { w: VW, h: VH } = BASE.view
// Regions a desk jumps between: [lon, lat] corners
const REGIONS = [
  ['all', 'All', null],
  ['wcsb', 'Western Canada', [[-130, 59], [-100, 48.6]]],
  ['east', 'Great Lakes', [[-98, 50.5], [-72, 41]]],
  ['gulf', 'US Midwest–Gulf', [[-108, 47], [-86, 28.6]]],
]
const PHONE_WCSB = [[-125, 56.5], [-108, 49.2]] // the oil sands to the border, for a tall phone screen
const ROLE = { hub: 'Trading hub', supply: 'Supply basin', border: 'Border crossing or exit point', export: 'Export terminal', market: 'Market and refining centre' }
const STATUS = { operating: 'Operating', construction: 'Under construction' }
const SERIES_NAME = { wcs: 'WCS Hardisty', wcs_wti: 'WCS–WTI differential', ab_gas: 'Alberta gas price', hh_ab: 'Henry Hub–Alberta gas', wti_f1: 'WTI crude' }
const width = (p) => (p.kind === 'gas' ? 1.4 + Math.sqrt(p.cap) * 1.25 : 1.4 + Math.sqrt(p.cap / 100) * 0.85)

// shift a polyline sideways by d map units (lines that share a corridor)
function offset(pts, d) {
  if (!d) return pts
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1
    return [p[0] - (dy / l) * d, p[1] + (dx / l) * d]
  })
}
const pathD = (pts) => 'M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')

// asp: the map's height over its width on screen (taller on phones)
function boxOf(corners, asp) {
  if (!corners) return fit({ x: 0, y: 0, w: VW, h: VH }, asp)
  const [[lo0, la0], [lo1, la1]] = corners
  const pts = [[lo0, la0], [lo1, la0], [lo0, la1], [lo1, la1], [(lo0 + lo1) / 2, la0], [(lo0 + lo1) / 2, la1]].map(([lo, la]) => project(lo, la))
  const x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0]))
  const y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1]))
  return fit({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, asp)
}
// match the screen's shape, cap the zoom, and keep the map on screen (centred when it is smaller than the view)
function fit(b, asp) {
  let { x, y, w, h } = b
  const cx = x + w / 2, cy = y + h / 2
  if (h / w > asp) w = h / asp
  w = Math.min(Math.max(VW, VH / asp), Math.max(VW / 14, w)); h = w * asp
  x = cx - w / 2; y = cy - h / 2
  x = w >= VW ? (VW - w) / 2 : Math.min(VW - w, Math.max(0, x))
  y = h >= VH ? (VH - h) / 2 : Math.min(VH - h, Math.max(0, y))
  return { x, y, w, h }
}

export default function Pipelines({ data, Card, go }) {
  const [params, setParams] = useSearchParams()
  const sel = params.get('pl') ? { t: 'pipe', id: params.get('pl') } : params.get('hub') ? { t: 'hub', id: params.get('hub') } : null
  const select = (t, id) => {
    const next = Object.fromEntries(params); delete next.pl; delete next.hub
    if (id) next[t === 'pipe' ? 'pl' : 'hub'] = id
    setParams(next, { replace: true })
  }
  const [kinds, setKinds] = useState({ crude: true, gas: true, dil: true })
  const [hover, setHover] = useState(null) // { kind: 'pipe'|'hub', id, x, y }
  // phones get a taller map that opens on Western Canada
  const phone = typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches
  // touch screens: one finger scrolls the page and taps; two fingers move and zoom the map
  const touch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  const asp = phone ? 1.05 : VH / VW
  const [vb, setVb] = useState(() => boxOf(phone ? PHONE_WCSB : null, asp))
  const [region, setRegion] = useState(phone ? 'wcsb' : 'all')
  const wrap = useRef(null), svg = useRef(null)
  const [px, setPx] = useState(800) // the map's width on screen, in CSS px
  useEffect(() => {
    const el = wrap.current; if (!el) return undefined
    const ro = new ResizeObserver(([e]) => setPx(e.contentRect.width || 800)); ro.observe(el)
    return () => ro.disconnect()
  }, [])
  // zoom to a line: from a table row, or a link that names one
  const focusPipe = (id) => {
    const p = pipeById[id]; if (!p) return
    const xy = coords(p).map(([lo, la]) => project(lo, la))
    const x0 = Math.min(...xy.map((q) => q[0])), x1 = Math.max(...xy.map((q) => q[0])), y0 = Math.min(...xy.map((q) => q[1])), y1 = Math.max(...xy.map((q) => q[1]))
    const pad = Math.max(40, (x1 - x0) * 0.15)
    setVb(fit({ x: x0 - pad, y: y0 - pad, w: x1 - x0 + 2 * pad, h: y1 - y0 + 2 * pad }, asp)); setRegion(null)
  }
  useEffect(() => { if (params.get('pl')) focusPipe(params.get('pl')) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const u = vb.w / px // map units per screen pixel: keeps strokes, dots and labels a fixed size
  const zoom = Math.max(VW, VH / asp) / vb.w

  const lines = useMemo(() => PIPES.map((p) => {
    const pts = offset(coords(p).map(([lo, la]) => project(lo, la)), p.off || 0)
    return { p, d: pathD(pts), mid: pts[Math.floor(pts.length / 2)] }
  }), [])
  const hubs = useMemo(() => HUBS.map((h) => ({ h, xy: project(h.lon, h.lat) })), [])

  // what is lit: the selected line and its hubs, or the selected hub and its lines
  const selPipe = sel?.t === 'pipe' ? pipeById[sel.id] : null
  const selHub = sel?.t === 'hub' ? hubById[sel.id] : null
  const litPipes = new Set(selPipe ? [selPipe.id, ...connections(selPipe).map((c) => c.pipe.id)] : selHub ? pipesAt(selHub.id).map((p) => p.id) : [])
  const litHubs = new Set(selPipe ? hubsOf(selPipe).map((h) => h.id) : selHub ? [selHub.id] : [])
  const focus = Boolean(sel)

  // —— pan and zoom ——
  const drag = useRef(null), pts = useRef(new Map())
  const toMap = (cx, cy) => { const r = svg.current.getBoundingClientRect(); return [vb.x + ((cx - r.left) / r.width) * vb.w, vb.y + ((cy - r.top) / r.height) * vb.h] }
  const zoomAt = (f, cx, cy) => setVb((b) => {
    const r = svg.current.getBoundingClientRect()
    const mx = b.x + ((cx - r.left) / r.width) * b.w, my = b.y + ((cy - r.top) / r.height) * b.h
    const w = Math.min(Math.max(VW, VH / asp), Math.max(VW / 14, b.w / f)), h = w * asp
    return fit({ x: mx - ((mx - b.x) * w) / b.w, y: my - ((my - b.y) * h) / b.h, w, h }, asp)
  })
  useEffect(() => {
    const el = svg.current; if (!el) return undefined
    const wheel = (e) => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * 0.0022), e.clientX, e.clientY); setRegion(null) }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const onDown = (e) => {
    pts.current.set(e.pointerId, [e.clientX, e.clientY])
    if (pts.current.size === 1) drag.current = { x: e.clientX, y: e.clientY, b: vb, moved: false }
    if (pts.current.size === 2) { const [a, b] = [...pts.current.values()]; drag.current = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]), b: vb, moved: true } }
  }
  const onMove = (e) => {
    if (!pts.current.has(e.pointerId) || !drag.current) return
    pts.current.set(e.pointerId, [e.clientX, e.clientY])
    const r = svg.current.getBoundingClientRect(), d = drag.current
    if (pts.current.size === 2 && d.pinch) {
      const [a, b] = [...pts.current.values()], dist = Math.hypot(a[0] - b[0], a[1] - b[1])
      const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2
      const w = Math.min(Math.max(VW, VH / asp), Math.max(VW / 14, d.b.w * (d.pinch / dist))), h = w * asp
      const mx = d.b.x + ((cx - r.left) / r.width) * d.b.w, my = d.b.y + ((cy - r.top) / r.height) * d.b.h
      setVb(fit({ x: mx - ((cx - r.left) / r.width) * w, y: my - ((cy - r.top) / r.height) * h, w, h }, asp)); setRegion(null)
      return
    }
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    if (e.pointerType === 'touch') { if (Math.hypot(dx, dy) >= 8) d.moved = true; return } // one finger on a phone: leave it to the page
    if (!d.moved && Math.hypot(dx, dy) < 4) return
    if (!d.moved) { d.moved = true; svg.current.setPointerCapture?.(e.pointerId) }
    setVb(fit({ ...d.b, x: d.b.x - (dx / r.width) * d.b.w, y: d.b.y - (dy / r.height) * d.b.h }, asp)); setRegion(null); setHover(null)
  }
  const onUp = (e) => {
    pts.current.delete(e.pointerId)
    if (!pts.current.size) setTimeout(() => { drag.current = null }, 0)
  }
  const clicked = (t, id) => {
    if (drag.current?.moved) return
    const off = sel?.t === t && sel.id === id
    select(t, off ? null : id)
    // phones: line the map up under the top bar so the details start just below it
    if (phone && !off) { const top = wrap.current.getBoundingClientRect().top; if (Math.abs(top - 80) > 24) window.scrollTo({ top: top + window.scrollY - 80, behavior: 'smooth' }) }
  }
  const goRegion = (k) => { setRegion(k); setVb(boxOf(phone && k === 'wcsb' ? PHONE_WCSB : REGIONS.find((r) => r[0] === k)[2], asp)) }
  const tip = (kind, id, e) => { const r = wrap.current.getBoundingClientRect(); setHover({ kind, id, x: e.clientX - r.left, y: e.clientY - r.top }) }

  const shown = PIPES.filter((p) => kinds[p.kind])
  const labelFs = 11.5 * u
  // Place hub labels without overlaps: lit hubs first, then tier 1, then tier 2 once zoomed.
  // Each tries the right of its dot, then the left; a label that fits nowhere waits for more zoom.
  const labels = useMemo(() => {
    const out = new Map(), boxes = []
    const fs = 11.5, cw = fs * 0.56
    const order = hubs.filter(({ h }) => litHubs.has(h.id) || h.tier === 1 || zoom >= 2.2)
      .sort((a, b) => (litHubs.has(b.h.id) - litHubs.has(a.h.id)) || (a.h.tier - b.h.tier))
    for (const { h, xy: [mx, my] } of order) {
      const x = (mx - vb.x) / u, y = (my - vb.y) / u
      if (x < -20 || y < -20 || x > px + 20 || y > (vb.h / u) + 20) continue
      const w = h.name.length * cw, r = h.tier === 1 ? 6 : 5
      const tries = [[x + r + 3, 'start'], [x - r - 3 - w, 'end']]
      for (const [bx, anchor] of tries) {
        const b = [bx - 2, y - fs * 0.75, bx + w + 2, y + fs * 0.45]
        if (b[0] < 2 || b[2] > px - 2) continue // keep labels inside the map
        if (boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) continue
        boxes.push(b); out.set(h.id, anchor); break
      }
    }
    return out
  }, [hubs, vb, u, px, zoom, litHubs.size, sel?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="iv-stack pl">
      <div className="pl-row">
        <Card className="pl-map-card" title="Canadian pipelines" sub="The lines that take Western Canadian oil and gas to market. Line width is capacity. Tap or click a line or a hub."
          exp={() => pipelinesSpec()}
          action={<div className="pl-acts">
            <div className="iv-seg pl-regions" role="group" aria-label="Region">
              {REGIONS.map(([k, l]) => <button key={k} type="button" className={region === k ? 'on' : ''} onClick={() => goRegion(k)}>{l}</button>)}
            </div>
          </div>}>
          <div className="pl-filters" role="group" aria-label="Show">
            {Object.entries(KINDS).map(([k, x]) => (
              <button key={k} type="button" className={`pl-chip pl-k-${k}${kinds[k] ? ' on' : ''}`} aria-pressed={kinds[k]} onClick={() => setKinds((s) => ({ ...s, [k]: !s[k] }))}>
                <i />{x.label}
              </button>
            ))}
            <span className="pl-hint">{touch ? 'Two fingers to move or zoom the map' : 'Drag to pan · scroll or pinch to zoom'}</span>
          </div>
          <div className={`pl-map${zoom > 1.01 ? ' zoomed' : ''}`} ref={wrap}>
            <svg ref={svg} viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} style={{ aspectRatio: `1 / ${asp}` }} role="img" aria-label="Map of Canadian oil and gas pipelines"
              onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onPointerLeave={() => setHover(null)}
              onClick={(e) => { if (e.target === svg.current || e.target.dataset.bg != null) { if (!drag.current?.moved) select(null) } }}>
              <rect data-bg x="-600" y="-600" width={VW + 1200} height={VH + 1200} className="pl-sea" />
              <path data-bg d={BASE.other} className="pl-land other" />
              {BASE.prov.map((p) => <path data-bg key={p.code + p.name} d={p.d} className={`pl-land ${p.country === 'CA' ? 'ca' : 'us'}`} strokeWidth={0.7 * u} />)}
              <path data-bg d={BASE.lakes} className="pl-lake" strokeWidth={0.5 * u} />
              {BASE.prov.filter((p) => p.country === 'CA' || zoom >= 2.2).map((p) => (
                <text key={`l${p.code}`} x={p.lx} y={p.ly} className={`pl-prov ${p.country === 'CA' ? 'ca' : 'us'}`} fontSize={(p.country === 'CA' ? 12 : 10) * u} textAnchor="middle">{p.code}</text>
              ))}
              {/* lines: a wide invisible stroke for pointing, the drawn line on top */}
              {lines.filter(({ p }) => kinds[p.kind]).map(({ p, d }) => {
                const lit = litPipes.has(p.id), on = sel?.id === p.id, dim = focus && !lit
                return (
                  <g key={p.id} className={`pl-line pl-k-${p.kind}${dim ? ' dim' : ''}${on ? ' sel' : ''}${hover?.id === p.id ? ' hov' : ''}${p.status === 'construction' ? ' build' : ''}`}>
                    {on && <path d={d} className="pl-glow" strokeWidth={(width(p) + 7) * u} />}
                    <path d={d} className="pl-stroke" strokeWidth={width(p) * u} strokeDasharray={p.status === 'construction' ? `${4 * u} ${3 * u}` : undefined} />
                    <path d={d} className="pl-hit" strokeWidth={Math.max(touch ? 22 : 14, width(p) + 10) * u}
                      onPointerEnter={(e) => tip('pipe', p.id, e)} onPointerMove={(e) => tip('pipe', p.id, e)} onPointerLeave={() => setHover(null)}
                      onClick={() => clicked('pipe', p.id)} />
                  </g>
                )
              })}
              {hubs.map(({ h, xy: [x, y] }) => {
                const lit = litHubs.has(h.id), dim = focus && !lit && !(selHub && pipesAt(selHub.id).some((p) => p.path.includes(h.id)))
                const r = (h.tier === 1 ? 4.2 : 3.2) * u * (lit ? 1.3 : 1)
                return (
                  <g key={h.id} className={`pl-hub pl-r-${h.role}${dim ? ' dim' : ''}${sel?.id === h.id ? ' sel' : ''}`}
                    onPointerEnter={(e) => tip('hub', h.id, e)} onPointerLeave={() => setHover(null)} onClick={() => clicked('hub', h.id)}>
                    <circle cx={x} cy={y} r={Math.max(r, (touch ? 16 : 9) * u)} className="pl-hub-hit" />
                    {h.role === 'border' ? <rect x={x - r} y={y - r} width={2 * r} height={2 * r} transform={`rotate(45 ${x} ${y})`} strokeWidth={1.4 * u} /> : <circle cx={x} cy={y} r={r} strokeWidth={1.4 * u} />}
                    {labels.has(h.id) && (labels.get(h.id) === 'start'
                      ? <text x={x + r + 3 * u} y={y + labelFs * 0.35} fontSize={labelFs} strokeWidth={3 * u}>{h.name}</text>
                      : <text x={x - r - 3 * u} y={y + labelFs * 0.35} fontSize={labelFs} strokeWidth={3 * u} textAnchor="end">{h.name}</text>)}
                  </g>
                )
              })}
            </svg>
            <div className="pl-zoom" data-noexport>
              <button type="button" aria-label="Zoom in" onClick={() => { const r = svg.current.getBoundingClientRect(); zoomAt(1.6, r.left + r.width / 2, r.top + r.height / 2); setRegion(null) }}><Plus size={16} /></button>
              <button type="button" aria-label="Zoom out" onClick={() => { const r = svg.current.getBoundingClientRect(); zoomAt(1 / 1.6, r.left + r.width / 2, r.top + r.height / 2); setRegion(null) }}><Minus size={16} /></button>
              <button type="button" aria-label="Show the whole map" onClick={() => goRegion('all')}><RotateCcw size={15} /></button>
            </div>
            {hover && <Tip hover={hover} />}
            <Legend />
          </div>
        </Card>

        <Detail sel={sel} selPipe={selPipe} selHub={selHub} select={select} go={go} data={data} Card={Card} />
      </div>

      <Card title="Every line on the map" sub={`${shown.length} of ${PIPES.length} lines shown · tap a row to find it on the map`} exp={() => pipelinesSpec()}>
        <details className="cme-fold pl-fold">
          <summary>Show the list of {shown.length} lines<ChevronDown size={16} /></summary>
        <div className="pl-tbl-wrap">
          <table className="iv-tbl pl-tbl">
            <thead><tr><th>Pipeline</th><th>Carries</th><th>From</th><th>To</th><th>Capacity</th><th>Operator</th></tr></thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.id} className={sel?.id === p.id ? 'on' : ''} onClick={() => { select('pipe', p.id); focusPipe(p.id); document.querySelector('.pl-map-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>
                  <td><span className="pl-nm"><i className={`pl-sw pl-k-${p.kind}`} /><span><b>{p.short}</b>{p.status !== 'operating' && <em>{STATUS[p.status]}</em>}</span></span></td>
                  <td className="mut">{p.carries}</td>
                  <td>{p.from || fromHub(p)?.name || '—'}</td>
                  <td>{p.to || toHub(p)?.name || '—'}</td>
                  <td><span className="pl-cap-l">{p.capacity}</span><span className="pl-cap-s">{fmtCap(p)}</span></td>
                  <td className="mut">{p.operator}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </details>
      </Card>
    </div>
  )
}

function Tip({ hover }) {
  const p = hover.kind === 'pipe' ? pipeById[hover.id] : null, h = hover.kind === 'hub' ? hubById[hover.id] : null
  return (
    <div className="pl-tip" style={{ left: hover.x, top: hover.y }} role="tooltip">
      {p && <><b>{p.name}</b><span>{KINDS[p.kind].label} · {p.capacity}</span><span>{p.from || fromHub(p)?.name} → {p.to || toHub(p)?.name}</span></>}
      {h && <><b>{h.name}</b><span>{ROLE[h.role]}{h.price ? ` · prices ${h.price}` : ''}</span><span>{pipesAt(h.id).length} lines</span></>}
    </div>
  )
}

function Legend() {
  return (
    <div className="pl-legend" aria-hidden="true">
      <span><i className="pl-sw pl-k-crude" />Crude</span>
      <span><i className="pl-sw pl-k-gas" />Gas</span>
      <span><i className="pl-sw pl-k-dil" />Diluent, NGL</span>
      <span><i className="pl-dot hub" />Hub</span>
      <span><i className="pl-dot border" />Border</span>
      <span><i className="pl-dot export" />Export</span>
    </div>
  )
}

// Short capacity for the phone table: 3,000 kb/d -> 3.0 MMb/d, gas in Bcf/d
const fmtCap = (p) => p.kind === 'gas' ? `${p.cap} Bcf/d` : p.cap >= 1000 ? `${(p.cap / 1000).toFixed(1)} MMb/d` : `${p.cap} kb/d`

// The side panel: a line, a hub, or the egress summary
function Detail({ selPipe, selHub, select, go, data, Card }) {
  if (selPipe) {
    const p = selPipe, from = fromHub(p), to = toHub(p), conn = connections(p)
    return (
      <Card className="pl-detail" title={p.name} sub={`${KINDS[p.kind].label} · ${p.operator}`}
        action={<button type="button" className="iv-icon-btn" aria-label="Close" onClick={() => select(null)}><X size={16} /></button>}>
        <div className="pl-tags"><span className={`pl-tag pl-k-${p.kind}`}>{KINDS[p.kind].label}</span><span className={`pl-tag ${p.status}`}>{STATUS[p.status]}</span></div>
        <dl className="pl-facts">
          <div><dt>Route</dt><dd>{p.from ? p.from : from ? <button type="button" className="pl-a" onClick={() => select('hub', from.id)}>{from.name}</button> : '—'} → {p.to ? p.to : to ? <button type="button" className="pl-a" onClick={() => select('hub', to.id)}>{to.name}</button> : '—'}</dd></div>
          <div><dt>Carries</dt><dd>{p.carries}</dd></div>
          <div><dt>Capacity</dt><dd>{p.capacity}</dd></div>
          {p.km && <div><dt>Length</dt><dd>{p.km}</dd></div>}
          {p.since && <div><dt>In service since</dt><dd>{p.since}</dd></div>}
        </dl>
        <h3 className="pl-h">Why the desk watches it</h3>
        <ul className="pl-why">{p.desk.map((t) => <li key={t}>{t}</li>)}</ul>
        <h3 className="pl-h">Passes through</h3>
        <p className="pl-chain">{hubsOf(p).map((h, i) => <span key={h.id}>{i > 0 && <i>›</i>}<button type="button" className="pl-a" onClick={() => select('hub', h.id)}>{h.name}</button></span>)}</p>
        {conn.length > 0 && <>
          <h3 className="pl-h">Connects with</h3>
          <ul className="pl-conn">
            {conn.map(({ pipe, at }) => (
              <li key={pipe.id}><button type="button" className="pl-a" onClick={() => select('pipe', pipe.id)}><i className={`pl-sw pl-k-${pipe.kind}`} />{pipe.short}</button><span>at {at.map((h) => h.name).join(', ')}</span></li>
            ))}
          </ul>
        </>}
        <Prices ids={p.series} data={data} go={go} />
      </Card>
    )
  }
  if (selHub) {
    const h = selHub, list = pipesAt(h.id)
    return (
      <Card className="pl-detail" title={h.name} sub={ROLE[h.role]}
        action={<button type="button" className="iv-icon-btn" aria-label="Close" onClick={() => select(null)}><X size={16} /></button>}>
        {h.price && <p className="pl-price">Prices here: <b>{h.price}</b></p>}
        <p className="pl-about">{h.about}</p>
        {list.length > 0 && <>
          <h3 className="pl-h">Lines through {h.name}</h3>
          <ul className="pl-conn">
            {list.map((p) => {
              const hs = hubsOf(p), i = hs.findIndex((x) => x.id === h.id)
              const dir = i === 0 ? `starts here, to ${hs.at(-1).name}` : i === hs.length - 1 ? `ends here, from ${hs[0].name}` : `${hs[0].name} → ${hs.at(-1).name}`
              return <li key={p.id}><button type="button" className="pl-a" onClick={() => select('pipe', p.id)}><i className={`pl-sw pl-k-${p.kind}`} />{p.short}</button><span>{dir}</span></li>
            })}
          </ul>
        </>}
        <Prices ids={h.series ? [h.series] : null} data={data} go={go} />
      </Card>
    )
  }
  // nothing picked: crude takeaway out of the basin
  const eg = EGRESS.map((id) => pipeById[id])
  const total = eg.reduce((s, p) => s + p.cap, 0)
  return (
    <Card className="pl-detail" title="Crude takeaway from Western Canada" sub="The export lines, approximate capacity">
      <ul className="pl-egress">
        {eg.map((p) => (
          <li key={p.id}>
            <button type="button" className="pl-a" onClick={() => select('pipe', p.id)}>{p.short}</button>
            <span className="pl-bar"><i style={{ width: `${(p.cap / eg[0].cap) * 100}%` }} /></span>
            <b>{(p.cap / 1000).toFixed(2)}</b>
          </li>
        ))}
        <li className="tot"><span>Total pipeline</span><span /><b>{(total / 1000).toFixed(2)}</b></li>
      </ul>
      <p className="pl-note">Million barrels a day. When supply runs above this, the extra barrels go by rail or wait in tanks, and the WCS discount to WTI widens to pay for the costlier route. Mainline apportionment is the first sign.</p>
      <Prices ids={['wcs_wti', 'hh_ab']} data={data} go={go} />
      <p className="pl-note"><BookOpen size={13} aria-hidden="true" /> <Link to="/desk/western-canada-egress">Western Canada egress</Link>, on the Desk</p>
    </Card>
  )
}

const DAY = new Intl.DateTimeFormat('en-CA', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

// Live prices tied to a line or a hub, from the dashboard data
function Prices({ ids, data, go }) {
  const list = (ids || []).map((id) => [id, data?.series?.[id]]).filter(([, s]) => s?.data?.length)
  if (!list.length) return null
  return (
    <div className="pl-prices">
      {list.map(([id, s]) => {
        const [d, v] = s.data.at(-1), prev = s.data.at(-2)?.[1], chg = prev == null ? null : v - prev
        return (
          <button key={id} type="button" className="pl-pq" onClick={() => go({ v: 'markets', s: id })}>
            <em>{SERIES_NAME[id] || s.label}</em>
            <b>{v.toFixed(2)} <small>{s.unit}</small></b>
            <span><i className={chg > 0 ? 'up' : chg < 0 ? 'dn' : ''}>{chg == null ? '' : `${chg > 0 ? '+' : ''}${chg.toFixed(2)}`}</i> · {DAY.format(new Date(`${d}T12:00:00Z`))}</span>
            <ArrowRight size={14} />
          </button>
        )
      })}
    </div>
  )
}

// Excel: every line and every hub
function pipelinesSpec() {
  return {
    slug: 'canadian-pipelines', sub: 'Lines a Western Canada desk watches. Capacities approximate.',
    sheets: [{
      name: 'Pipelines', title: 'Canadian oil and gas pipelines',
      note: 'Capacities are approximate nameplate figures from operator and Canada Energy Regulator material.',
      cols: [{ h: 'Pipeline', w: 34 }, { h: 'Type', w: 14 }, { h: 'Status', w: 16 }, { h: 'Operator', w: 34, wrap: true }, { h: 'From', w: 18 }, { h: 'To', w: 18 }, { h: 'Passes through', w: 44, wrap: true, pw: 2 }, { h: 'Carries', w: 40, wrap: true, pw: 2 }, { h: 'Capacity', w: 28, wrap: true }, { h: 'Length', w: 18 }, { h: 'Connects with', w: 40, wrap: true, pdf: false }, { h: 'Why it matters', w: 70, wrap: true, pw: 3 }],
      rows: PIPES.map((p) => [p.name, KINDS[p.kind].label, STATUS[p.status], p.operator, p.from || fromHub(p)?.name || '', p.to || toHub(p)?.name || '', hubsOf(p).map((h) => h.name).join(' › '), p.carries, p.capacity, p.km || '', connections(p).map((c) => `${c.pipe.short} (at ${c.at.map((h) => h.name).join(', ')})`).join('; '), p.desk.join(' ')]),
    }, {
      name: 'Hubs', title: 'Hubs, border points and terminals',
      cols: [{ h: 'Place', w: 24 }, { h: 'Role', w: 26 }, { h: 'Prices', w: 30 }, { h: 'Latitude', w: 10, num: '0.00' }, { h: 'Longitude', w: 11, num: '0.00' }, { h: 'Lines', w: 40, wrap: true }, { h: 'About', w: 80, wrap: true, pw: 3 }],
      rows: HUBS.map((h) => [h.name, ROLE[h.role], h.price || '', h.lat, h.lon, pipesAt(h.id).map((p) => p.short).join(', '), h.about]),
    }],
  }
}
