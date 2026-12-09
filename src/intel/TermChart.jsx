import { useEffect, useId, useMemo, useRef, useState } from 'react'

// Main terminal chart. Fills its container, price axis on the right (trading
// convention), "nice" gridlines, month/quarter/year ticks, a crosshair with
// date and value tags on the axes, and a tag for the last value.
// lines: [{ key, data: [[iso, v]], ref?: true, name }]

const PAD = { t: 14, r: 64, b: 26, l: 10 }

function niceTicks(lo, hi, n = 5) {
  const span = hi - lo || Math.abs(hi) || 1
  const raw = span / n
  const pow = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) || raw
  const out = []
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(10))
  return { ticks: out, step }
}

export const fmt = (v, unit) => {
  if (v == null || Number.isNaN(v)) return '—'
  const a = Math.abs(v)
  // prices keep cents at any level ($100.25, not 100.3); flows, Bcf and big numbers are whole
  const d = unit === 'kb/d' || unit === 'Bcf' || a >= 1000 ? 0 : /per/.test(unit || '') ? 4 : unit === 'index' ? 1 : unit === 'US$/MMBtu' || unit === 'US$/gal' ? 3 : 2
  return v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
}

const ts = (iso) => Date.parse(iso + 'T00:00:00Z')
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function timeTicks(t0, t1, maxN = 8) {
  const months = (t1 - t0) / (864e5 * 30.4)
  const stepM = [1, 2, 3, 6, 12, 24, 60].find((s) => months / s <= maxN) || 120
  const d = new Date(t0); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + 1)
  while (d.getUTCMonth() % stepM) d.setUTCMonth(d.getUTCMonth() + 1)
  const out = []
  while (d.getTime() <= t1) {
    const m = d.getUTCMonth()
    out.push({ t: d.getTime(), label: m === 0 || stepM >= 12 ? String(d.getUTCFullYear()) : MON[m] })
    d.setUTCMonth(m + stepM)
  }
  return out
}

export default function TermChart({ lines, unit, monthly, height: tall = 380, up, area = true }) {
  const gid = useId().replace(/:/g, '')
  const box = useRef(null)
  const [w, setW] = useState(800)
  const [hover, setHover] = useState(null)
  const height = w < 560 ? Math.min(240, tall) : tall
  // touch: a tap or a sideways drag reads the chart; the value stays until a tap elsewhere
  const touched = useRef(false)
  useEffect(() => {
    if (!hover || !touched.current) return undefined
    const out = (e) => { if (!box.current?.contains(e.target)) { touched.current = false; setHover(null) } }
    document.addEventListener('pointerdown', out)
    return () => document.removeEventListener('pointerdown', out)
  }, [hover])

  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const g = useMemo(() => {
    const all = lines.flatMap((l) => l.data)
    if (all.length < 2) return null
    const t0 = Math.min(...all.map((p) => ts(p[0])))
    const t1 = Math.max(...all.map((p) => ts(p[0])))
    let lo = Math.min(...all.map((p) => p[1]))
    let hi = Math.max(...all.map((p) => p[1]))
    const pad = (hi - lo) * 0.08 || 1
    lo -= pad; hi += pad
    const { ticks, step } = niceTicks(lo, hi, height > 260 ? 6 : 4)
    const dec = step >= 1 ? 0 : step >= 0.1 ? 1 : step >= 0.01 ? 2 : 3
    const x = (t) => PAD.l + ((t - t0) / (t1 - t0 || 1)) * (w - PAD.l - PAD.r)
    const y = (v) => PAD.t + (1 - (v - lo) / (hi - lo)) * (height - PAD.t - PAD.b)
    const main = lines.find((l) => !l.ref) || lines[0]
    const dates = main.data.map((p) => p[0])
    return { t0, t1, lo, hi, ticks, dec, x, y, main, dates, xt: timeTicks(t0, t1, Math.max(3, Math.floor(w / 90))) }
  }, [lines, w, height])

  if (!g) return <div ref={box} className="tc-empty">No data in this range.</div>

  const path = (data) => data.map((p, i) => `${i ? 'L' : 'M'}${g.x(ts(p[0])).toFixed(1)},${g.y(p[1]).toFixed(1)}`).join('')
  const last = g.main.data[g.main.data.length - 1]

  function move(e) {
    touched.current = e.pointerType === 'touch'
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * w
    const t = g.t0 + ((px - PAD.l) / (w - PAD.l - PAD.r)) * (g.t1 - g.t0)
    let best = 0
    for (let i = 1; i < g.dates.length; i++) if (Math.abs(ts(g.dates[i]) - t) < Math.abs(ts(g.dates[best]) - t)) best = i
    setHover(g.dates[best])
  }
  const hv = hover && lines.map((l) => ({ l, v: l.data.find((p) => p[0] === hover)?.[1] }))
  const hx = hover && g.x(ts(hover))
  const hMain = hv?.find((h) => !h.l.ref)?.v
  const dlabel = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', monthly ? { month: 'short', year: 'numeric', timeZone: 'UTC' } : { day: '2-digit', month: 'short', year: '2-digit', timeZone: 'UTC' })

  return (
    <div ref={box} className="tc">
      <svg viewBox={`0 0 ${w} ${height}`} width={w} height={height} onPointerMove={move} onPointerDown={move} onPointerLeave={(e) => { if (e.pointerType !== 'touch') setHover(null) }} role="img"
        aria-label={`${g.main.name}: latest ${fmt(last[1], unit)} ${unit} on ${last[0]}`}>
        {g.ticks.map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={w - PAD.r} y1={g.y(v)} y2={g.y(v)} className={v === 0 ? 'tc-zero' : 'tc-grid'} />
            {Math.abs(g.y(v) - g.y(last[1])) > 13 && <text x={w - PAD.r + 8} y={g.y(v) + 3.5} className="tc-ax">{v.toLocaleString('en-US', { minimumFractionDigits: g.dec, maximumFractionDigits: g.dec })}</text>}
          </g>
        ))}
        {g.xt.map((k) => (
          <g key={k.t}>
            <line x1={g.x(k.t)} x2={g.x(k.t)} y1={PAD.t} y2={height - PAD.b} className="tc-vgrid" />
            <text x={g.x(k.t)} y={height - 8} className="tc-ax" textAnchor="middle">{k.label}</text>
          </g>
        ))}
        <line x1={w - PAD.r} x2={w - PAD.r} y1={PAD.t} y2={height - PAD.b} className="tc-axis" />
        <line x1={PAD.l} x2={w - PAD.r} y1={height - PAD.b} y2={height - PAD.b} className="tc-axis" />

        <defs>
          <linearGradient id={`tcg${gid}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" className="tc-g0" />
            <stop offset="100%" className="tc-g1" />
          </linearGradient>
        </defs>
        {area && (() => {
          const d = g.main.data
          if (d.length < 2) return null
          const base = height - PAD.b
          return <path d={`${path(d)}L${g.x(ts(d[d.length - 1][0])).toFixed(1)},${base}L${g.x(ts(d[0][0])).toFixed(1)},${base}Z`} fill={`url(#tcg${gid})`} className="tc-area" />
        })()}
        {lines.map((l) => <path key={l.key} d={path(l.data)} className={`tc-line${l.ref ? ' tc-ref' : ''}${l.cls ? ' ' + l.cls : ''}`} />)}

        {/* last value */}
        <line x1={PAD.l} x2={w - PAD.r} y1={g.y(last[1])} y2={g.y(last[1])} className={`tc-lastline ${up ? 'up' : 'dn'}`} />
        <g className={`tc-tag ${up ? 'up' : 'dn'}`}>
          <rect x={w - PAD.r + 2} y={g.y(last[1]) - 10} width={PAD.r - 4} height="20" rx="10" />
          <text x={w - PAD.r / 2} y={g.y(last[1]) + 4} textAnchor="middle">{fmt(last[1], unit)}</text>
        </g>

        {hover && (
          <g className="tc-cross">
            <line x1={hx} x2={hx} y1={PAD.t} y2={height - PAD.b} />
            {hMain != null && <line x1={PAD.l} x2={w - PAD.r} y1={g.y(hMain)} y2={g.y(hMain)} />}
            {hv.map(({ l, v }) => v != null && <circle key={l.key} cx={hx} cy={g.y(v)} r="3" className={l.ref ? 'ref' : l.cls || ''} />)}
            {hMain != null && (
              <g className="tc-htag">
                <rect x={w - PAD.r + 2} y={g.y(hMain) - 10} width={PAD.r - 4} height="20" rx="10" />
                <text x={w - PAD.r / 2} y={g.y(hMain) + 4} textAnchor="middle">{fmt(hMain, unit)}</text>
              </g>
            )}
            <g className="tc-htag">
              <rect x={Math.min(Math.max(hx - 38, PAD.l), w - PAD.r - 76)} y={height - PAD.b + 2} width="76" height="20" rx="10" />
              <text x={Math.min(Math.max(hx, PAD.l + 38), w - PAD.r - 38)} y={height - PAD.b + 15} textAnchor="middle">{dlabel(hover)}</text>
            </g>
          </g>
        )}
      </svg>
      {hover && hv.length > 1 && (
        <div className="tc-legend">
          {hv.map(({ l, v }) => <span key={l.key}><i className={l.ref ? 'ref' : l.cls || ''} />{l.name} <b>{fmt(v, unit)}</b></span>)}
        </div>
      )}
      {!hover && lines.length > 1 && (
        <div className="tc-legend">
          {lines.map((l) => <span key={l.key}><i className={l.ref ? 'ref' : l.cls || ''} />{l.name}</span>)}
        </div>
      )}
    </div>
  )
}

export function Spark({ data, up, w = 64, h = 20 }) {
  if (!data || data.length < 2) return <svg width={w} height={h} aria-hidden="true" />
  const vs = data.map((p) => p[1])
  const lo = Math.min(...vs), hi = Math.max(...vs)
  const d = vs.map((v, i) => `${i ? 'L' : 'M'}${((i / (vs.length - 1)) * (w - 2) + 1).toFixed(1)},${(h - 2 - ((v - lo) / (hi - lo || 1)) * (h - 4)).toFixed(1)}`).join('')
  return <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className={`spark ${up ? 'up' : 'dn'}`} aria-hidden="true"><path d={d} vectorEffect="non-scaling-stroke" /></svg>
}
