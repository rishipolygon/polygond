// CMA History tab: the stored WTI price history. The curve on any date against another date,
// weekly open, high, low and close bars with last week's levels, and a calendar spread through time.
// Red is backwardation (near month above the far month); green is an upward sloping curve.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Block, Board } from './layout.jsx'
import { fmt } from './TermChart.jsx'
import { keyName, keyShort, keyOf, monthPlan } from './cme.js'

const pm = (v, u) => (v == null || !isFinite(v) ? '—' : `${v > 0 ? '+' : ''}${fmt(v, u)}`)
// Charts are drawn at the real width of their box, so text stays readable on a phone
export function useW(start = 1200) {
  const ref = useRef(null)
  const [w, setW] = useState(start)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => { const x = Math.round(el.getBoundingClientRect().width); if (x > 0) setW(x) }
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}
const PRODUCTS = [['wti', 'WTI'], ['brent', 'Brent'], ['ng', 'Henry Hub']]
const dnice = (iso, o = { month: 'short', day: 'numeric', year: 'numeric' }) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { ...o, timeZone: 'UTC' })
const shift = (iso, days) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10) }
const shape = (v) => (v > 0.005 ? 'b' : v < -0.005 ? 'u' : 'f')
const word = (v) => (v > 0.005 ? 'Backwardation' : v < -0.005 ? 'Upward sloping' : 'Flat')
// the last bar on or before a date, no more than six days stale
const barOn = (rows, iso) => {
  let lo = 0, hi = rows.length - 1, hit = null
  while (lo <= hi) { const m = (lo + hi) >> 1; if (rows[m][0] <= iso) { hit = rows[m]; lo = m + 1 } else hi = m - 1 }
  return hit && hit[0] >= shift(iso, -6) ? hit : null
}

export default function CurveHistory({ Card, Seg }) {
  const [id, setId] = useState('wti')
  const [got, setGot] = useState({})
  useEffect(() => {
    if (got[id] !== undefined) return
    let on = true
    const put = (v) => on && setGot((g) => ({ ...g, [id]: v }))
    fetch(`/data/${id}_history.json`, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((j) => put(j?.front?.length ? j : null)).catch(() => put(null))
    return () => { on = false }
  }, [id, got])
  const h = got[id], u = h?.unit || 'US$/bbl'
  const pick = <div className="ch-ctl ch-prod"><Seg value={id} onChange={setId} items={PRODUCTS} />{h && <span>{h.name} · {h.front.length.toLocaleString('en-US')} days stored, from {dnice(h.front[0][0])}</span>}</div>
  if (h === undefined) return <>{pick}<Card><p className="iv-empty">Loading the price history…</p></Card></>
  if (!h) return <>{pick}<Card title="History"><p className="iv-empty">The stored price history is not here yet. It comes with the next run of the data job.</p></Card></>
  return (
    <>
      {pick}
      <Board view="cme-history" key={id}>
        <Block id="curve" title="Curve on a date" span={12}><CurveOnDate h={h} u={u} Card={Card} /></Block>
        <Block id="weeks" title="Weekly bars" span={12}><WeeklyBars h={h} u={u} Card={Card} Seg={Seg} /></Block>
        <Block id="spread" title="Spread history" span={12}><SpreadHistory h={h} u={u} Card={Card} Seg={Seg} /></Block>
        {id === 'wti' && <Block id="cma" title="Monthly average history" span={12}><CmaHistory h={h} u={u} Card={Card} /></Block>}
        <Block id="season" title="Seasonal" span={12}><Seasonal h={h} u={u} Card={Card} /></Block>
      </Board>
    </>
  )
}

// —— The curve on one date against another ——
// A date picker that looks the same on every phone: the page draws the date as text, and the
// browser's own date input lies invisible on top, so a tap still opens the native calendar.
function DateField({ value, min, max, onChange }) {
  return (
    <span className="ch-date">
      <b>{dnice(value, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</b>
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
      <input type="date" value={value} min={min} max={max} onChange={onChange} onClick={(e) => { try { e.currentTarget.showPicker?.() } catch { /* not allowed here: the native control still works */ } }} />
    </span>
  )
}

function curveOn(h, iso) {
  return h.contracts.filter((c) => !c.expiry || c.expiry >= iso).map((c) => { const b = barOn(c.rows, iso); return b ? { ym: c.ym, v: b[4], d: b[0] } : null }).filter(Boolean)
}
function CurveOnDate({ h, u, Card }) {
  const pmv = (v) => pm(v, u)
  const first = h.contracts.reduce((m, c) => (c.rows[0] && c.rows[0][0] < m ? c.rows[0][0] : m), '9999'), last = h.front.at(-1)[0]
  const [a, setA] = useState(last)
  const [b, setB] = useState(shift(last, -7))
  const A = useMemo(() => curveOn(h, a), [h, a]), B = useMemo(() => curveOn(h, b), [h, b])
  const yms = [...new Set([...A, ...B].map((x) => x.ym))].sort((x, y) => x - y)
  const head = A.length > 1 ? A[0].v - A.at(-1).v : null
  const [box, W] = useW(), nar = W < 640, H = nar ? 250 : 340, L = nar ? 8 : 30, R = nar ? 50 : 70, T = 26, Bm = 34
  const all = [...A, ...B].map((x) => x.v), lo0 = Math.min(...all), hi0 = Math.max(...all), pad = Math.max(0.2, (hi0 - lo0) * 0.12), lo = lo0 - pad, hi = hi0 + pad
  const X = (ym) => L + (yms.length > 1 ? (yms.indexOf(ym) * (W - L - R)) / (yms.length - 1) : 0), Y = (v) => T + ((hi - v) / (hi - lo)) * (H - T - Bm)
  const mapB = new Map(B.map((x) => [x.ym, x.v]))
  const every = Math.max(1, Math.ceil(yms.length / (W / 100)))
  const pick = (set, v) => { if (v && v >= first && v <= last) set(v) }
  return (
    <Card noExport title={<>{h.name} curve on {dnice(a)}{head != null && <>: {word(head).toLowerCase()}</>}</>}
      sub="Pick any date in the stored history and a second date to compare. Each point is that contract's close on the date. Red legs fall to the next month (backwardation); green legs rise (upward sloping).">
      <div className="ch-ctl">
        <label><span>Date</span><DateField value={a} min={first} max={last} onChange={(e) => pick(setA, e.target.value)} /></label>
        <label><span>Compare with</span><DateField value={b} min={first} max={last} onChange={(e) => pick(setB, e.target.value)} /></label>
        <div className="ch-chips">
          {[['1 day', -1], ['1 week', -7], ['1 month', -30], ['3 months', -91], ['1 year', -365]].map(([l, n]) => {
            const t = shift(a, n) < first ? null : (n === -1 ? (barOn(h.front, shift(a, -1))?.[0] || shift(a, -1)) : shift(a, n))
            return <button key={l} type="button" disabled={!t} className={t === b ? 'on' : ''} onClick={() => setB(t)}>{l} before</button>
          })}
          {a !== last && <button type="button" onClick={() => setA(last)}>Latest</button>}
        </div>
      </div>
      {A.length < 2 ? <p className="iv-empty">No contract prices are stored for {dnice(a)}. The history starts on {dnice(first)}.</p> : (
        <>
          <div className="cme-strips">
            {[[`${keyShort(A[0].ym)} – ${keyShort(A[1].ym)}`, A[0].v - A[1].v], [`${keyShort(A[0].ym)} – ${keyShort(A.at(-1).ym)}`, head]].map(([k, v]) => (
              <div key={k} className="cme-strip"><em>{k}</em><b>{pmv(v)}</b><span className={`iv-pill sm cme-shape-${shape(v)}`}>{word(v)}</span></div>
            ))}
            {mapB.has(A[0].ym) && <div className="cme-strip"><em>{keyShort(A[0].ym)} since {dnice(b, { month: 'short', day: 'numeric' })}</em><b>{pmv(A[0].v - mapB.get(A[0].ym))}</b></div>}
          </div>
          <svg ref={box} className="cme-curve" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${h.name} futures curve on ${dnice(a)} against ${dnice(b)}`}>
            {[0, 1, 2, 3].map((k) => { const v = lo0 + ((hi0 - lo0) * k) / 3; return <g key={k}><line className="cme-curve-g" x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} /><text className="cme-curve-t" x={W - R + 10} y={Y(v) + 4}>{fmt(v, u)}</text></g> })}
            {B.length > 1 && <path className="cme-curve-s" d={B.map((x, i) => `${i ? 'L' : 'M'}${X(x.ym)},${Y(x.v)}`).join(' ')} />}
            {B.map((x) => <circle key={x.ym} className="ch-dot-b" cx={X(x.ym)} cy={Y(x.v)} r="3.5"><title>{`${keyName(x.ym)} on ${dnice(x.d)}: ${fmt(x.v, u)}`}</title></circle>)}
            {A.slice(0, -1).map((x, i) => <line key={x.ym} className={`cme-curve-l ${shape(x.v - A[i + 1].v)}`} x1={X(x.ym)} y1={Y(x.v)} x2={X(A[i + 1].ym)} y2={Y(A[i + 1].v)} />)}
            {A.map((x, i) => (
              <g key={x.ym}>
                <circle className={`cme-curve-d ${shape((A[i - 1] || x).v - (A[i - 1] ? x : A[i + 1]).v)}`} cx={X(x.ym)} cy={Y(x.v)} r="5"><title>{`${keyName(x.ym)} on ${dnice(x.d)}: ${fmt(x.v, u)}${mapB.has(x.ym) ? ` (${pmv(x.v - mapB.get(x.ym))} since ${dnice(b)})` : ''}`}</title></circle>
                {(i === 0 || i === A.length - 1) && <text className="cme-curve-v" x={X(x.ym)} y={Y(x.v) - 12} textAnchor={i === 0 ? 'start' : 'end'}>{fmt(x.v, u)}</text>}
              </g>
            ))}
            {yms.map((ym, i) => i % every === 0 && <text key={ym} className="cme-curve-t" x={X(ym)} y={H - 12} textAnchor="middle">{keyShort(ym)}</text>)}
          </svg>
          <p className="cme-hnote"><i className="cme-shape-k b" /> Red: backwardation <i className="cme-shape-k u" /> Green: upward sloping <i className="cme-shape-k s" /> Dashed: {dnice(b)}{B.length < 2 ? ' (no prices stored for that date)' : ''}</p>
          <details className="cme-fold">
            <summary>Contract-by-contract table</summary>
            <div className="cme-scroll"><table className="iv-tbl">
              <thead><tr><th>Contract</th><th>{dnice(a)}</th><th>{dnice(b)}</th><th>Change</th><th>To next month</th></tr></thead>
              <tbody>{A.map((x, i) => { const pb = mapB.get(x.ym), sp = A[i + 1] ? x.v - A[i + 1].v : null; return (
                <tr key={x.ym}><td>{keyName(x.ym)}</td><td>{fmt(x.v, u)}</td><td className="mut">{pb == null ? '—' : fmt(pb, u)}</td><td>{pb == null ? '—' : pmv(x.v - pb)}</td><td>{sp == null ? '—' : <span className={`iv-pill sm cme-shape-${shape(sp)}`}>{pmv(sp)}</span>}</td></tr>) })}</tbody>
            </table></div>
          </details>
        </>
      )}
      <p className="iv-src-note">Stored history: {dnice(first)} to {dnice(last)}, daily bars for {h.contracts.length} contracts. A contract stays in the store after it expires, so the history gets longer every day. Dates before a contract was stored show only the months that are still listed.</p>
    </Card>
  )
}

// —— Weekly open, high, low, close for the front month, with last week's levels ——
const monday = (iso) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10) }
function WeeklyBars({ h, u, Card, Seg }) {
  const pmv = (v) => pm(v, u)
  const [n, setN] = useState('26')
  const weeks = useMemo(() => {
    const m = new Map()
    for (const [d, o, hi, lo, c] of h.front) { const k = monday(d), w = m.get(k); if (!w) m.set(k, { k, o, h: hi, l: lo, c, n: 1, last: d }); else { w.h = Math.max(w.h, hi); w.l = Math.min(w.l, lo); w.c = c; w.n++; w.last = d } }
    return [...m.values()]
  }, [h])
  const ws = weeks.slice(-n), cur = ws.at(-1), prev = ws.at(-2)
  if (!prev) return null
  const [box, W] = useW(), nar = W < 640, H = nar ? 270 : 360, L = nar ? 4 : 30, R = nar ? 6 : 150, T = 16, B = 34
  const lo0 = Math.min(...ws.map((w) => w.l)), hi0 = Math.max(...ws.map((w) => w.h)), pad = (hi0 - lo0) * 0.06 || 1, lo = lo0 - pad, hi = hi0 + pad
  const step = (W - L - R) / ws.length, bw = Math.max(3, Math.min(22, step * 0.62))
  const X = (i) => L + step * (i + 0.5), Y = (v) => T + ((hi - v) / (hi - lo)) * (H - T - B)
  const every = Math.max(1, Math.ceil(ws.length / (W / 90)))
  const levels = [['Last week high', prev.h], ['Last week close', prev.c], ['Last week low', prev.l]]
  return (
    <Card noExport title={`${h.name} front month, week by week`} sub="Each bar is one week: the body runs from the open to the close, the thin line from the low to the high. Green weeks closed above their open; red weeks below. The dashed lines are last week's high, close and low."
      action={<Seg value={n} onChange={setN} items={[['13', '3M'], ['26', '6M'], ['52', '1Y'], ['104', '2Y']]} />}>
      <div className="cme-strips">
        {[['Last week open', prev.o], ['Last week high', prev.h], ['Last week low', prev.l], ['Last week close', prev.c]].map(([k, v]) => <div key={k} className="cme-strip"><em>{k}</em><b>{fmt(v, u)}</b></div>)}
        <div className="cme-strip"><em>Last week, open to close</em><b>{pmv(prev.c - prev.o)}</b></div>
        <div className="cme-strip"><em>This week so far</em><b>{fmt(cur.c, u)}</b><span className={`iv-pill sm ch-wide ${cur.c - prev.c > 0 ? 'up' : cur.c - prev.c < 0 ? 'dn' : 'fl'}`}>{pmv(cur.c - prev.c)} vs last close</span></div>
      </div>
      <svg ref={box} className="cme-curve" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Weekly open, high, low and close for the front month of ${h.name}, ${ws.length} weeks`}>
        {[0, 1, 2, 3].map((k) => { const v = lo0 + ((hi0 - lo0) * k) / 3; return <g key={k}><line className="cme-curve-g" x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} /><text className="cme-curve-t" x={nar ? W - R : L} y={Y(v) - 5} textAnchor={nar ? 'end' : 'start'}>{fmt(v, u)}</text></g> })}
        {levels.map(([k, v], i) => { const y = Y(v), ty = y + (i === 0 ? -6 : i === 2 ? 15 : 4); return <g key={k}><line className="ch-level" x1={L} x2={W - R + 6} y1={y} y2={y} />{!nar && <text className="ch-level-t" x={W - R + 12} y={Math.abs(Y(prev.c) - y) < 14 && i !== 1 ? ty + (i === 0 ? -8 : 8) : ty}>{k} {fmt(v, u)}</text>}</g> })}
        {ws.map((w, i) => {
          const up = w.c >= w.o, top = Y(Math.max(w.o, w.c)), bot = Y(Math.min(w.o, w.c))
          return (
            <g key={w.k} className={`ch-candle ${up ? 'up' : 'dn'}${w === cur ? ' cur' : ''}`}>
              <title>{`Week of ${dnice(w.k)}${w === cur ? ' (so far)' : ''}: open ${fmt(w.o, u)}, high ${fmt(w.h, u)}, low ${fmt(w.l, u)}, close ${fmt(w.c, u)} (${pmv(w.c - w.o)})`}</title>
              <rect className="ch-hit" x={X(i) - step / 2} y={T} width={step} height={H - T - B} />
              <line x1={X(i)} x2={X(i)} y1={Y(w.h)} y2={Y(w.l)} />
              <rect x={X(i) - bw / 2} y={top} width={bw} height={Math.max(2, bot - top)} rx="2" />
            </g>
          )
        })}
        {ws.map((w, i) => i % every === 0 && <text key={w.k} className="cme-curve-t" x={X(i)} y={H - 10} textAnchor="middle">{dnice(w.k, { month: 'short', day: 'numeric' })}</text>)}
      </svg>
      <details className="cme-fold">
        <summary>Week-by-week table</summary>
        <div className="cme-scroll"><table className="iv-tbl">
          <thead><tr><th>Week of</th><th>Open</th><th>High</th><th>Low</th><th>Close</th><th>Open to close</th><th>Range</th><th>vs prior close</th></tr></thead>
          <tbody>{[...ws].reverse().map((w, i, arr) => { const p = arr[i + 1]; return (
            <tr key={w.k}><td>{dnice(w.k)}{w === cur && <em>so far, {w.n} {w.n === 1 ? 'day' : 'days'}</em>}</td><td>{fmt(w.o, u)}</td><td>{fmt(w.h, u)}</td><td>{fmt(w.l, u)}</td><td>{fmt(w.c, u)}</td>
              <td><span className={`iv-pill sm ${w.c > w.o ? 'up' : w.c < w.o ? 'dn' : 'fl'}`}>{pmv(w.c - w.o)}</span></td><td className="mut">{fmt(w.h - w.l, u)}</td><td className="mut">{p ? pmv(w.c - p.c) : '—'}</td></tr>) })}</tbody>
        </table></div>
      </details>
      <p className="iv-src-note">The front month as Yahoo Finance carries it (the continuous contract, which rolls to the next month at expiry). Weeks run Monday to Friday; the latest week is not finished.</p>
    </Card>
  )
}

// —— One calendar spread through time ——
function SpreadHistory({ h, u, Card, Seg }) {
  const pmv = (v) => pm(v, u)
  const last = h.front.at(-1)[0]
  const live = h.contracts.filter((c) => (!c.expiry || c.expiry >= last) && c.rows.at(-1)?.[0] >= shift(last, -6))
  const [far, setFar] = useState('1')
  const [rng, setRng] = useState('365')
  const near = live[0], other = live[Math.min(+far, live.length - 1)]
  const pts = useMemo(() => {
    if (!near || !other || near === other) return []
    const m = new Map(other.rows.map((r) => [r[0], r[4]])), from = shift(last, -rng)
    return near.rows.filter((r) => r[0] >= from && m.has(r[0])).map((r) => [r[0], Math.round((r[4] - m.get(r[0])) * 100) / 100])
  }, [near, other, rng, last])
  if (pts.length < 5) return null
  const [box, W] = useW(), nar = W < 640, H = nar ? 230 : 300, L = nar ? 4 : 30, R = nar ? 46 : 70, T = 24, B = 34
  const vs = pts.map((p) => p[1]), lo0 = Math.min(0, ...vs), hi0 = Math.max(0, ...vs), pad = (hi0 - lo0) * 0.1 || 0.2, lo = lo0 - pad, hi = hi0 + pad
  const X = (i) => L + (i * (W - L - R)) / (pts.length - 1), Y = (v) => T + ((hi - v) / (hi - lo)) * (H - T - B)
  const every = Math.max(1, Math.ceil(pts.length / (W / 110))), cur = pts.at(-1)[1]
  const days = (k) => pts.filter((p) => shape(p[1]) === k).length
  const flips = []; { let was = null; for (const p of pts) { const k = shape(p[1]); if (k === 'f') continue; if (was && k !== was) flips.push(p); was = k } }
  return (
    <Card noExport title={`${keyShort(near.ym)} minus ${keyShort(other.ym)} through time`} sub="One calendar spread, day by day, on the two contracts' closes. Above zero is backwardation (red); below zero the curve slopes upward (green)."
      action={<Seg value={far} onChange={setFar} items={[['1', 'M1–M2'], ['2', 'M1–M3'], ['5', 'M1–M6'], ['11', 'M1–M12']].filter(([k]) => +k < live.length)} />}>
      <div className="ch-ctl"><Seg value={rng} onChange={setRng} items={[['91', '3M'], ['182', '6M'], ['365', '1Y'], ['730', '2Y']]} /></div>
      <div className="cme-strips">
        <div className="cme-strip"><em>Latest, {dnice(pts.at(-1)[0], { month: 'short', day: 'numeric' })}</em><b>{pmv(cur)}</b><span className={`iv-pill sm cme-shape-${shape(cur)}`}>{word(cur)}</span></div>
        <div className="cme-strip"><em>High</em><b>{pmv(Math.max(...vs))}</b></div>
        <div className="cme-strip"><em>Low</em><b>{pmv(Math.min(...vs))}</b></div>
        <div className="cme-strip"><em>Days in backwardation</em><b>{days('b')} of {pts.length}</b></div>
        <div className="cme-strip"><em>Last change of shape</em><b>{flips.length ? dnice(flips.at(-1)[0], { month: 'short', day: 'numeric', year: 'numeric' }) : 'None in range'}</b></div>
      </div>
      <svg ref={box} className="cme-curve" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${keyShort(near.ym)} minus ${keyShort(other.ym)}, ${pts.length} days, latest ${pmv(cur)}`}>
        {[lo0, hi0].filter((v) => Math.abs(v) > 0.005).map((v) => <g key={v}><line className="cme-curve-g" x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} /><text className="cme-curve-t" x={W - R + 10} y={Y(v) + 4}>{pmv(v)}</text></g>)}
        {pts.slice(0, -1).map((p, i) => { const q = pts[i + 1], k = shape((p[1] + q[1]) / 2); return <polygon key={p[0]} className={`ch-fill ${k}`} points={`${X(i)},${Y(0)} ${X(i)},${Y(p[1])} ${X(i + 1)},${Y(q[1])} ${X(i + 1)},${Y(0)}`} /> })}
        <line className="ch-zero" x1={L} x2={W - R} y1={Y(0)} y2={Y(0)} /><text className="cme-curve-t" x={W - R + 10} y={Y(0) + 4}>0.00</text>
        {pts.slice(0, -1).map((p, i) => <line key={p[0]} className={`ch-seg ${shape((p[1] + pts[i + 1][1]) / 2)}`} x1={X(i)} y1={Y(p[1])} x2={X(i + 1)} y2={Y(pts[i + 1][1])}><title>{`${dnice(p[0])}: ${pmv(p[1])}`}</title></line>)}
        <circle className={`cme-curve-d ${shape(cur)}`} cx={X(pts.length - 1)} cy={Y(cur)} r="5" /><text className="cme-curve-v" x={X(pts.length - 1)} y={Y(cur) + (cur >= 0 ? -12 : 22)} textAnchor="end">{pmv(cur)}</text>
        {pts.map((p, i) => i % every === 0 && <text key={p[0]} className="cme-curve-t" x={X(i)} y={H - 10} textAnchor={i ? 'middle' : 'start'}>{dnice(p[0], { month: 'short', year: '2-digit' })}</text>)}
      </svg>
      <p className="cme-hnote"><i className="cme-shape-k b" /> Red: backwardation, the near month is above <i className="cme-shape-k u" /> Green: upward sloping, the near month is below</p>
    </Card>
  )
}

// —— Calendar-month averages: what each past month averaged, and what the curve priced ahead ——
// Realised: the mean of the front month's daily closes in the month (each day prices on the prompt
// contract). Priced on a date: each later month's two prompt contracts at that date's closes,
// blended by trading days.
function pricedOn(h, iso, fromKey, n) {
  const by = new Map(h.contracts.map((c) => [c.ym, c])), out = []
  for (let k = fromKey; k < fromKey + n; k++) {
    const p = monthPlan(Math.floor(k / 12), (k % 12) + 1)
    const a = by.get(p.near) && barOn(by.get(p.near).rows, iso)?.[4], b = by.get(p.next) && barOn(by.get(p.next).rows, iso)?.[4]
    const v = a != null && b != null ? (a * p.nNear + b * p.nNext) / (p.nNear + p.nNext) : a != null && !p.nNext ? a : b != null && !p.nNear ? b : null
    if (v != null) out.push([k, Math.round(v * 100) / 100])
  }
  return out
}
function CmaHistory({ h, u, Card }) {
  const pmv = (v) => pm(v, u)
  const last = h.front.at(-1)[0], first = h.contracts.reduce((m, c) => (c.rows[0] && c.rows[0][0] < m ? c.rows[0][0] : m), '9999')
  const [b, setB] = useState(shift(last, -30))
  const cur = keyOf(+last.slice(0, 4), +last.slice(5, 7))
  const real = useMemo(() => {
    const m = new Map()
    for (const r of h.front) { const k = keyOf(+r[0].slice(0, 4), +r[0].slice(5, 7)), x = m.get(k) || [0, 0]; x[0] += r[4]; x[1]++; m.set(k, x) }
    return [...m].map(([k, [sum, n]]) => [k, Math.round((sum / n) * 100) / 100, n]).filter(([k]) => k >= cur - 12 && k <= cur)
  }, [h, cur])
  const A = useMemo(() => pricedOn(h, last, cur + 1, 12), [h, last, cur])
  const bKey = keyOf(+b.slice(0, 4), +b.slice(5, 7))
  const B = useMemo(() => pricedOn(h, b, bKey + 1, cur + 12 - bKey), [h, b, bKey, cur])
  const keys = []; for (let k = cur - 12; k <= cur + 12; k++) keys.push(k)
  const [box, W] = useW(), nar = W < 640, H = nar ? 260 : 340, L = nar ? 4 : 30, R = nar ? 50 : 70, T = 26, Bm = 34
  const all = [...real, ...A, ...B].map((x) => x[1]), lo0 = Math.min(...all), hi0 = Math.max(...all), pad = (hi0 - lo0) * 0.12 || 1, lo = lo0 - pad, hi = hi0 + pad
  const step = (W - L - R) / keys.length, X = (k) => L + step * (k - (cur - 12) + 0.5), Y = (v) => T + ((hi - v) / (hi - lo)) * (H - T - Bm)
  const mapB = new Map(B), done = real.filter(([k]) => k < cur), prevM = done.at(-1), thisM = real.find(([k]) => k === cur)
  const hits = done.filter(([k]) => mapB.has(k))
  return (
    <Card noExport title="WTI calendar-month averages: realised and priced ahead" sub="Bars are what each month averaged (the front month's daily closes). The solid line is what the curve prices for the months ahead at the latest close; the dashed line is what it priced on the date you pick.">
      <div className="ch-ctl">
        <label><span>Priced on</span><DateField value={b} min={first} max={last} onChange={(e) => { const v = e.target.value; if (v && v >= first && v <= last) setB(v) }} /></label>
        <div className="ch-chips">{[['1 week', -7], ['1 month', -30], ['3 months', -91], ['6 months', -182]].map(([l, n]) => <button key={l} type="button" className={shift(last, n) === b ? 'on' : ''} onClick={() => setB(shift(last, n))}>{l} ago</button>)}</div>
      </div>
      <div className="cme-strips">
        {prevM && <div className="cme-strip"><em>{keyName(prevM[0])}, realised</em><b>{fmt(prevM[1], u)}</b></div>}
        {thisM && <div className="cme-strip"><em>{keyName(cur)} so far, {thisM[2]} days</em><b>{fmt(thisM[1], u)}</b></div>}
        {A[0] && <div className="cme-strip"><em>{keyName(A[0][0])}, priced now</em><b>{fmt(A[0][1], u)}</b>{mapB.has(A[0][0]) && <span className={`iv-pill sm ch-wide ${A[0][1] > mapB.get(A[0][0]) ? 'up' : A[0][1] < mapB.get(A[0][0]) ? 'dn' : 'fl'}`}>{pmv(A[0][1] - mapB.get(A[0][0]))} since {dnice(b, { month: 'short', day: 'numeric' })}</span>}</div>}
        {hits.at(-1) && <div className="cme-strip"><em>{keyName(hits.at(-1)[0])}: realised vs priced on {dnice(b, { month: 'short', day: 'numeric' })}</em><b>{pmv(hits.at(-1)[1] - mapB.get(hits.at(-1)[0]))}</b></div>}
      </div>
      <svg ref={box} className="cme-curve" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Realised WTI calendar-month averages for the last year and the averages the curve prices for the next year">
        {[0, 1, 2, 3].map((k) => { const v = lo0 + ((hi0 - lo0) * k) / 3; return <g key={k}><line className="cme-curve-g" x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} /><text className="cme-curve-t" x={W - R + 10} y={Y(v) + 4}>{fmt(v, u)}</text></g> })}
        {real.map(([k, v, n]) => <rect key={k} className={`ch-real${k === cur ? ' cur' : ''}`} x={X(k) - step * 0.31} width={step * 0.62} y={Y(v)} height={Math.max(2, H - Bm - Y(v))} rx="4"><title>{`${keyName(k)}${k === cur ? ' so far' : ''}: ${fmt(v, u)} over ${n} days`}</title></rect>)}
        {prevM && <text className="cme-curve-v" x={X(prevM[0])} y={Y(prevM[1]) - 8} textAnchor="middle">{fmt(prevM[1], u)}</text>}
        {B.length > 1 && <path className="cme-curve-s" d={B.map(([k, v], i) => `${i ? 'L' : 'M'}${X(k)},${Y(v)}`).join(' ')} />}
        {B.map(([k, v]) => <circle key={k} className="ch-dot-b" cx={X(k)} cy={Y(v)} r="3.5"><title>{`${keyName(k)} as priced on ${dnice(b)}: ${fmt(v, u)}`}</title></circle>)}
        {A.slice(0, -1).map(([k, v], i) => <line key={k} className={`cme-curve-l ${shape(v - A[i + 1][1])}`} x1={X(k)} y1={Y(v)} x2={X(A[i + 1][0])} y2={Y(A[i + 1][1])} />)}
        {A.map(([k, v], i) => <circle key={k} className={`cme-curve-d ${shape((A[i - 1] || A[i])[1] - (A[i - 1] ? A[i] : A[i + 1] || A[i])[1])}`} cx={X(k)} cy={Y(v)} r={nar ? 3.5 : 5}><title>{`${keyName(k)} as priced now: ${fmt(v, u)}${mapB.has(k) ? ` (${pmv(v - mapB.get(k))} since ${dnice(b)})` : ''}`}</title></circle>)}
        {A.at(-1) && <text className="cme-curve-v" x={X(A.at(-1)[0])} y={Y(A.at(-1)[1]) - 12} textAnchor="middle">{fmt(A.at(-1)[1], u)}</text>}
        <line className="ch-now" x1={X(cur) + step / 2} x2={X(cur) + step / 2} y1={T - 8} y2={H - Bm} /><text className="cme-curve-t" x={X(cur) + step / 2 + 6} y={T}>priced ahead →</text>
        {keys.map((k, i) => i % (nar ? 6 : 3) === 0 && <text key={k} className="cme-curve-t" x={X(k)} y={H - 12} textAnchor="middle">{keyShort(k)}</text>)}
      </svg>
      <p className="cme-hnote"><i className="ch-k-real" /> Realised monthly average <i className="cme-shape-k b" /> Priced now, backwardation <i className="cme-shape-k u" /> Priced now, upward sloping <i className="cme-shape-k s" /> Priced on {dnice(b)}</p>
      <p className="iv-src-note">Where the dashed line crosses a bar you see what the curve priced for a month against what it then averaged. That overlap needs contracts that have since expired, so it fills in as the stored history grows. The price axis does not start at zero, so the bars show differences between months, not proportions.</p>
    </Card>
  )
}

// —— Seasonal: the front month through each calendar year ——
function Seasonal({ h, u, Card }) {
  const years = useMemo(() => {
    const m = new Map()
    for (const r of h.front) { const y = r[0].slice(0, 4), doy = Math.floor((Date.parse(r[0]) - Date.parse(`${y}-01-01`)) / 864e5); if (!m.has(y)) m.set(y, []); m.get(y).push([doy, r[4], r[0]]) }
    return [...m].filter(([, l]) => l.length > 10).slice(-4)
  }, [h])
  if (years.length < 2) return null
  const [box, W] = useW(), nar = W < 640, H = nar ? 250 : 320, L = nar ? 4 : 30, R = nar ? 42 : 80, T = 16, B = 34
  const all = years.flatMap(([, l]) => l.map((p) => p[1])), lo0 = Math.min(...all), hi0 = Math.max(...all), pad = (hi0 - lo0) * 0.06 || 1, lo = lo0 - pad, hi = hi0 + pad
  const X = (d) => L + (d / 365) * (W - L - R), Y = (v) => T + ((hi - v) / (hi - lo)) * (H - T - B)
  const [cy, cl] = years.at(-1), now = cl.at(-1)
  const same = years.slice(0, -1).map(([y, l]) => { let hit = null; for (const p of l) { if (p[0] <= now[0]) hit = p; else break } return [y, hit] }).filter(([, p]) => p)
  const ends = years.map(([y, l], i) => ({ y, i, yy: Y(l.at(-1)[1]), x: X(l.at(-1)[0]) })).sort((a, b) => a.yy - b.yy)
  for (let i = 1; i < ends.length; i++) if (ends[i].yy - ends[i - 1].yy < 15) ends[i].yy = ends[i - 1].yy + 15
  return (
    <Card noExport title={`${h.name} front month, year over year`} sub="Each line is one calendar year of the front month's daily closes, January to December. The current year is the heavy line.">
      <div className="cme-strips">
        <div className="cme-strip"><em>{cy}, latest</em><b>{fmt(now[1], u)}</b></div>
        <div className="cme-strip"><em>{cy} so far</em><b>{pm(now[1] - cl[0][1], u)}</b></div>
        {same.reverse().map(([y, p]) => <div key={y} className="cme-strip"><em>Same date, {y}</em><b>{fmt(p[1], u)}</b><span className={`iv-pill sm ch-wide ${now[1] > p[1] ? 'up' : now[1] < p[1] ? 'dn' : 'fl'}`}>{pm(now[1] - p[1], u)} now vs then</span></div>)}
      </div>
      <svg ref={box} className="cme-curve" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${h.name} front-month closes by calendar year, ${years.map(([y]) => y).join(', ')}`}>
        {[0, 1, 2, 3].map((k) => { const v = lo0 + ((hi0 - lo0) * k) / 3; return <g key={k}><line className="cme-curve-g" x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} /><text className="cme-curve-t" x={L} y={Y(v) - 5}>{fmt(v, u)}</text></g> })}
        {years.map(([y, l], i) => <path key={y} className={`ch-yr ${i === years.length - 1 ? 'cur' : `p${years.length - 1 - i}`}`} d={l.map((p, j) => `${j ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ')}><title>{y}</title></path>)}
        {ends.map((e) => <text key={e.y} className={`ch-yr-t${e.i === years.length - 1 ? ' cur' : ''}`} x={Math.min(e.x + 8, W - R + 8)} y={e.yy + 4}>{e.y}</text>)}
        <circle className="ch-yr-dot" cx={X(now[0])} cy={Y(now[1])} r="5" />
        {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((mn, i) => (!nar || i % 2 === 0) && <text key={mn} className="cme-curve-t" x={X(i * 30.42 + 15)} y={H - 10} textAnchor="middle">{mn}</text>)}
      </svg>
      <p className="iv-src-note">The front month is the continuous contract, so each line includes the rolls. A seasonal view of the spreads needs the expired contracts, which the store keeps from now on.</p>
    </Card>
  )
}
