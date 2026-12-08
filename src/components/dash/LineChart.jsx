import { useMemo, useRef, useState } from 'react'

// Small, honest line chart: one axis, thin lines, the series that matters in ink,
// a reference series (e.g. capacity) in dashed grey, direct end labels, and a
// crosshair that snaps to the nearest date with a readout of every series.
const W = 560
const H = 180
const PAD = { t: 12, r: 64, b: 22, l: 44 }

const fmtNum = (v, unit) => {
  if (v == null || isNaN(v)) return 'n/a'
  const abs = Math.abs(v)
  const d = unit === 'kb/d' || abs >= 1000 ? 0 : abs >= 100 ? 1 : 2
  return v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
}
const fmtDate = (iso, monthly) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-US', monthly ? { month: 'short', year: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' })

export default function LineChart({ lines, unit, monthly = false, zero = false, label, area = false }) {
  const [hover, setHover] = useState(null)
  const ref = useRef(null)

  const geo = useMemo(() => {
    const all = lines.flatMap((l) => l.data)
    if (!all.length) return null
    const dates = [...new Set(all.map(([d]) => d))].sort()
    const t = (d) => new Date(d + 'T00:00:00').getTime()
    const t0 = t(dates[0]), t1 = t(dates[dates.length - 1]) || t0 + 1
    let lo = Math.min(...all.map(([, v]) => v)), hi = Math.max(...all.map(([, v]) => v))
    if (zero) { lo = Math.min(0, lo); hi = Math.max(0, hi) }
    const pad = (hi - lo) * 0.08 || Math.abs(hi) * 0.1 || 1
    if (!zero || lo < 0) lo -= pad
    hi += pad
    const x = (d) => PAD.l + ((t(d) - t0) / (t1 - t0 || 1)) * (W - PAD.l - PAD.r)
    const y = (v) => PAD.t + (1 - (v - lo) / (hi - lo)) * (H - PAD.t - PAD.b)
    return { dates, x, y, lo, hi }
  }, [lines, zero])

  if (!geo) return <div className="dash-empty">No data yet.</div>
  const { dates, x, y, lo, hi } = geo
  const path = (data) => data.map(([d, v], i) => `${i ? 'L' : 'M'}${x(d).toFixed(1)},${y(v).toFixed(1)}`).join('')

  function onMove(e) {
    const r = ref.current.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    let best = dates[0], bd = Infinity
    for (const d of dates) { const dd = Math.abs(x(d) - px); if (dd < bd) { bd = dd; best = d } }
    setHover(best)
  }
  const valueAt = (l, d) => l.data.find(([dd]) => dd === d)?.[1]
  const hx = hover ? x(hover) : null
  const showZero = lo < 0 && hi > 0

  return (
    <div className="dash-chart">
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={label}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {/* recessive frame: min, max, and zero when it is in range */}
        <line x1={PAD.l} x2={W - PAD.r} y1={y(hi)} y2={y(hi)} className="dash-grid" />
        <line x1={PAD.l} x2={W - PAD.r} y1={y(lo)} y2={y(lo)} className="dash-grid" />
        {showZero && <line x1={PAD.l} x2={W - PAD.r} y1={y(0)} y2={y(0)} className="dash-zero" />}
        <text x={PAD.l - 6} y={y(hi) + 4} className="dash-axis" textAnchor="end">{fmtNum(hi, unit)}</text>
        <text x={PAD.l - 6} y={y(lo) + 4} className="dash-axis" textAnchor="end">{fmtNum(lo, unit)}</text>
        <text x={PAD.l} y={H - 4} className="dash-axis">{fmtDate(dates[0], monthly)}</text>
        <text x={W - PAD.r} y={H - 4} className="dash-axis" textAnchor="end">{fmtDate(dates[dates.length - 1], monthly)}</text>

        {/* optional soft fill under the main line (Intel terminal style) */}
        {area && lines.filter((l) => !l.muted).map((l) => l.data.length > 1 && (
          <path
            key={l.key + 'area'}
            d={`${path(l.data)}L${x(l.data[l.data.length - 1][0]).toFixed(1)},${(H - PAD.b).toFixed(1)}L${x(l.data[0][0]).toFixed(1)},${(H - PAD.b).toFixed(1)}Z`}
            className="dash-area"
          />
        ))}
        {lines.map((l) => (
          <path key={l.key} d={path(l.data)} className={l.muted ? 'dash-line dash-line-muted' : 'dash-line'} />
        ))}
        {/* direct end labels for two-line charts */}
        {lines.length > 1 && lines.map((l) => {
          const last = l.data[l.data.length - 1]
          return last && (
            <text key={l.key + 'lab'} x={x(last[0]) + 6} y={y(last[1]) + 4} className="dash-end">{l.short}</text>
          )
        })}
        {lines.map((l) => {
          const last = l.data[l.data.length - 1]
          return last && !l.muted && <circle key={l.key + 'dot'} cx={x(last[0])} cy={y(last[1])} r="3.5" className="dash-dot" />
        })}

        {hover && (
          <g>
            <line x1={hx} x2={hx} y1={PAD.t} y2={H - PAD.b} className="dash-cross" />
            {lines.map((l) => {
              const v = valueAt(l, hover)
              return v != null && <circle key={l.key + 'h'} cx={hx} cy={y(v)} r="4" className={l.muted ? 'dash-hdot dash-hdot-muted' : 'dash-hdot'} />
            })}
          </g>
        )}
        {/* hit area larger than the marks */}
        <rect x={PAD.l} y={0} width={W - PAD.l - PAD.r} height={H} fill="transparent" />
      </svg>
      {hover && (
        <div className="dash-tip" style={{ left: `${(hx / W) * 100}%` }} role="status">
          <span className="dash-tip-date">{fmtDate(hover, monthly)}</span>
          {lines.map((l) => {
            const v = valueAt(l, hover)
            return v != null && (
              <span key={l.key} className="dash-tip-row">
                <i className={l.muted ? 'dash-key dash-key-muted' : 'dash-key'} />
                <strong>{fmtNum(v, unit)}</strong> {lines.length > 1 ? l.short : unit}
              </span>
            )
          })}
        </div>
      )}
    </div>
  )
}

export { fmtNum, fmtDate }
