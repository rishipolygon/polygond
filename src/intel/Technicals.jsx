import { Block, Board } from './layout.jsx'
import { useEffect, useMemo, useRef, useState } from 'react'
import ExportMenu from './ExportMenu.jsx'
import { screenerSpec } from './cardExports.js'
import { technicalsExport } from './exports.js'
import { fmt } from './TermChart.jsx'
import { analyse, screen } from './ta.js'

// Technicals view: a screener of every series, then for the selected one a
// summary and outlook, a price chart with moving averages and Bollinger Bands,
// RSI and MACD panels, the strategy signals with their backtests, and the
// indicator readings.

const RANGES = [['3M', 63], ['6M', 126], ['1Y', 252], ['Max', 0]]
const SCALE = { daily: 1, weekly: 1 / 5, monthly: 1 / 21 }

// one card's part of the technicals workbook
const only = (spec, sheet) => ({ ...spec, title: `${spec.title.split(':')[0]}: ${sheet.toLowerCase()}`, slug: `${spec.slug}-${sheet.toLowerCase()}`, chart: null, sheets: spec.sheets.filter((x) => x.name === sheet) })

export default function Technicals({ data, list, sel, go, Card, groups, news }) {
  const ids = list.map((x) => x.id)
  const rows = useMemo(() => screen(data.series, ids), [data.series, ids.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const a = useMemo(() => analyse(data.series[sel.id], sel.id), [data.series, sel.id])
  const meta = Object.fromEntries(list.map((x) => [x.id, x]))
  // Laid out like the Markets list: grouped by sector, or one flat list ranked by score or RSI
  const [sort, setSort] = useState('group')
  const ranked = [...rows].sort((p, q) => (sort === 'score' ? q.a.score - p.a.score : sort === 'rsi' ? q.rsi - p.rsi : 0))
  const sorted = ranked
  const sections = sort === 'group'
    ? (groups || []).map((g) => [g, rows.filter((r) => meta[r.id]?.group === g)]).filter(([, l]) => l.length)
    : [[null, ranked]]
  const row = (r) => (
    <button key={r.id} type="button" className={`iv-li ta-li${sel.id === r.id ? ' on' : ''}`} onClick={() => go({ s: r.id })}>
      <span className="iv-li-n"><b title={meta[r.id]?.name}>{meta[r.id]?.code}{meta[r.id]?.tick && <small className="iv-tick">{meta[r.id].tick}</small>}</b><em>Trend <Arrow v={r.trend} /> · Momentum <Arrow v={r.mom} /> · RSI <i className={`ta-rsi${r.rsi >= 70 ? ' hot' : r.rsi <= 30 ? ' cold' : ''}`}>{r.rsi?.toFixed(0)}</i></em></span>
      <span className={`iv-li-v ta-li-v ${r.a.tone}`}>{r.a.verdict}</span>
      <span className="iv-li-c"><Score a={r.a} small /></span>
    </button>
  )

  return (
    <div className="iv-row iv-row-mk">
      <Card title="Signals" sub="Select to analyse" className="iv-list-card ta-scr"
        exp={() => screenerSpec(sorted.map((r) => [meta[r.id]?.code || r.id, meta[r.id]?.group || '', r.a.verdict, r.a.score, r.trend, r.mom, r.rsi]))}
        action={<div className="iv-seg ta-sort" role="group">{[['group', 'Group'], ['score', 'Score'], ['rsi', 'RSI']].map(([k, l]) => <button key={k} type="button" className={sort === k ? 'on' : ''} onClick={() => setSort(k)}>{l}</button>)}</div>}>
        {sections.map(([g, l]) => (
          <div key={g || 'all'} className="iv-grp">
            {g && <h3>{g}</h3>}
            {l.map(row)}
          </div>
        ))}
      </Card>

      {!a ? <div className="iv-stack"><Card><p className="iv-empty">Not enough history for technical analysis of {sel.name}.</p></Card></div> : (
          <Board view="technicals">
            <Block id="summary" title="Summary" span={12}><Summary a={a} sel={sel} /></Block>
            <Block id="chart" title="Chart" span={12}>
            <Card noExport className="iv-chart-card ta-chart-card" title={`${sel.name}: price, averages and bands`} action={<ExportMenu what={`${sel.name} technical analysis`} formats={['xlsx', 'pdf', 'png', 'snap', 'csv']} hints={{ snap: 'PNG of this card, as shown' }} make={() => ({ ...technicalsExport({ a, sel, s: data.series[sel.id] }), node: () => document.querySelector('.ta-chart-card') })} />} sub={`${a.freq} closes · ${a.p.fast}/${a.p.mid}/${a.p.slow}-${a.p.unit} averages · Bollinger ${a.p.bb}, 2σ`}>
              <TAChart a={a} unit={data.series[sel.id].unit} />
            </Card>
            </Block>
            <Block id="strategies" title="Strategies" span={12}>
            <Strategies a={a} unit={data.series[sel.id].unit} Card={Card} exp={() => only(technicalsExport({ a, sel, s: data.series[sel.id] }), 'Strategies')} />
            </Block>
            <Block id="indicators" title="Indicators" span={12}>
            <Card title="Indicators" sub={`Latest readings · ${a.date}`} exp={() => only(technicalsExport({ a, sel, s: data.series[sel.id] }), 'Indicators')}>
              <div className="ta-ind">
                {a.indicators.map((x) => (
                  <div key={x.k} className={`ta-ind-i ${x.tone}`}>
                    <em>{x.k}</em><b>{x.v}</b><span>{x.note}</span>
                  </div>
                ))}
              </div>
            </Card>
            </Block>
            {news && <Block id="news" title="Energy news" span={12}>{news}</Block>}
          </Board>
      )}
    </div>
  )
}

function Arrow({ v }) {
  return <span className={`ta-arrow ${v > 0 ? 'up' : v < 0 ? 'dn' : 'flat'}`} aria-label={v > 0 ? 'Bullish' : v < 0 ? 'Bearish' : 'Neutral'}>{v > 0 ? '▲' : v < 0 ? '▼' : '■'}</span>
}

// −1 … +1 score as a bar from the middle
function Score({ a, small }) {
  const w = Math.abs(a.score) * 50
  return (
    <span className={`ta-score${small ? ' sm' : ''} ${a.tone}`} title={`${a.verdict} (${a.score.toFixed(2)})`}>
      <span className="ta-score-bar"><i style={a.score >= 0 ? { left: '50%', width: `${w}%` } : { left: `${50 - w}%`, width: `${w}%` }} /></span>
      {!small && <b>{a.verdict}</b>}
    </span>
  )
}

function Summary({ a, sel }) {
  const f = (v) => fmt(v, a.unit)
  return (
    <section className={`au-card iv-card ta-sum ${a.tone}`}>
      <div className="ta-sum-top">
        <div>
          <span className="iv-tag">Technical summary</span>
          <h2>{sel.name}</h2>
          <p className="iv-qsub">{a.bulls} long · {a.strategies.length - a.bulls - a.bears} flat · {a.bears} short, of {a.strategies.length} rules{a.anyEdge ? "" : " · no rule has a significant edge"}</p>
        </div>
        <Gauge score={a.score} verdict={a.verdict} tone={a.tone} />
      </div>
      <div className="ta-sum-body">
        <div>
          <h3>Analysis</h3>
          <p>{a.summary}</p>
        </div>
        <div>
          <h3>Outlook</h3>
          <p>{a.outlook}</p>
        </div>
      </div>
      <div className="iv-bubbles ta-levels">
        <span className="iv-bubble"><em>Support 2</em><b>{f(a.levels.s2)}</b></span>
        <span className="iv-bubble"><em>Support 1</em><b>{f(a.levels.s1)}</b></span>
        <span className="iv-bubble ta-last"><em>Last</em><b>{f(a.last)}</b></span>
        <span className="iv-bubble"><em>Resistance 1</em><b>{f(a.levels.r1)}</b></span>
        <span className="iv-bubble"><em>Resistance 2</em><b>{f(a.levels.r2)}</b></span>
        <span className="iv-bubble"><em>1-month range (1σ)</em><b>{f(a.range[0])} – {f(a.range[1])}</b></span>
      </div>
      <p className="ta-note">Rules applied to past closes, not a forecast and not advice to buy or sell.</p>
    </section>
  )
}

// Half-circle gauge from strongly bearish to strongly bullish
function Gauge({ score, verdict, tone }) {
  const ang = (score * 90 * Math.PI) / 180 // −90° … +90°
  const cx = 70, cy = 66, r = 54
  const nx = cx + Math.sin(ang) * (r - 10), ny = cy - Math.cos(ang) * (r - 10)
  const arc = (a0, a1) => { const p = (a) => [cx + Math.sin(a) * r, cy - Math.cos(a) * r]; const [x0, y0] = p(a0), [x1, y1] = p(a1); return `M${x0},${y0} A${r},${r} 0 0 1 ${x1},${y1}` }
  const seg = [-90, -54, -18, 18, 54, 90].map((d) => (d * Math.PI) / 180)
  return (
    <div className={`ta-gauge ${tone}`}>
      <svg viewBox="0 0 140 76" width="168" height="91" role="img" aria-label={`Technical score: ${verdict}`}>
        {seg.slice(0, -1).map((s, i) => <path key={i} d={arc(s + 0.03, seg[i + 1] - 0.03)} className={`ta-g-seg s${i}`} />)}
        <line x1={cx} y1={cy} x2={nx} y2={ny} className="ta-g-needle" />
        <circle cx={cx} cy={cy} r="5" className="ta-g-hub" />
      </svg>
      <b>{verdict}</b>
      <span>Score {score >= 0 ? '+' : ''}{score.toFixed(2)}</span>
    </div>
  )
}

function Strategies({ a, unit, Card, exp }) {
  const f = (v) => (a.level ? `${v >= 0 ? '+' : ''}${fmt(v, unit)}` : `${v >= 0 ? '+' : ''}${v.toFixed(1)}%`)
  const span = a.strategies[0]?.bt.periods
  const costTxt = a.level ? `${fmt(a.cost, unit)} per trade unit` : '5 bp per trade unit'
  return (
    <Card title="Strategies" exp={exp} sub={`Today's signal and a backtest on this series: all rules over the same ${Math.round(span / (a.p.yr || 252) * 10) / 10} years, cost ${costTxt}${a.level ? `, results in ${unit}` : ''}. t below 2 means the result could be luck.`}>
      <div className="ta-strats">
        {a.strategies.map((s) => (
          <details key={s.id} className={`ta-st ${s.signal > 0 ? 'up' : s.signal < 0 ? 'dn' : 'flat'}`}>
            <summary>
              <span className="ta-st-fam">{s.family}</span>
              <span className="ta-st-n">{s.name}</span>
              <span className={`ta-sig ${s.signal > 0 ? 'up' : s.signal < 0 ? 'dn' : 'flat'}`}>{s.signal > 0 ? '▲' : s.signal < 0 ? '▼' : '■'} {s.label}</span>
              <span className="ta-st-bt" title={`Strategy result vs buy and hold over the same period. Sharpe ${s.bt.sharpe.toFixed(2)}, t-stat ${s.bt.t.toFixed(2)}`}>
                <b className={s.bt.ret >= 0 ? 'up' : 'dn'}>{f(s.bt.ret)}</b><em>vs hold {f(s.bt.hold)} · t {s.bt.t.toFixed(1)}{s.edge === 'short' ? ' · too little history to test' : s.edge === 'none' ? ' · no edge' : s.edge === 'weak' ? ' · weak' : ''}</em>
              </span>
            </summary>
            <p className="ta-st-why">{s.why}</p>
            <div className="ta-st-meta">
              <span><em>Rule</em>{s.rule}</span>
              <span><em>Trades</em>{s.bt.trades}</span>
              <span><em>Winning trades</em>{s.bt.winRate == null ? '—' : `${Math.round(s.bt.winRate * 100)}%`}</span>
              <span><em>Worst drawdown</em>{f(s.bt.maxDD)}</span>
              <span><em>Sharpe (annual)</em>{s.bt.sharpe.toFixed(2)}</span>
              <span><em>t-statistic</em>{s.bt.t.toFixed(2)}</span>
              <span><em>Time in market</em>{Math.round(s.bt.exposure * 100)}%</span>
            </div>
          </details>
        ))}
      </div>
    </Card>
  )
}

// —— chart: price + averages + bands, RSI, MACD; one time axis, one crosshair ——
const PAD = { l: 8, r: 62 }
function TAChart({ a, unit }) {
  const box = useRef(null)
  const [w, setW] = useState(800)
  const [range, setRange] = useState('1Y')
  const [hover, setHover] = useState(null)
  const touched = useRef(false)
  useEffect(() => {
    if (hover == null || !touched.current) return undefined
    const out = (e) => { if (!box.current?.contains(e.target)) { touched.current = false; setHover(null) } }
    document.addEventListener('pointerdown', out)
    return () => document.removeEventListener('pointerdown', out)
  }, [hover])
  const [show, setShow] = useState({ fast: true, mid: true, slow: true, bb: true })
  useEffect(() => {
    const el = box.current; if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))))
    ro.observe(el); return () => ro.disconnect()
  }, [])
  const c = a.chart
  const n = c.x.length
  const want = RANGES.find((r) => r[0] === range)[1]
  const keep = want ? Math.max(12, Math.round(want * (SCALE[a.freq] || 1))) : n
  const i0 = Math.max(0, n - keep)
  const idx = []; for (let i = i0; i < n; i++) idx.push(i)
  const phone = w < 560
  const H1 = phone ? 220 : 300, H2 = phone ? 70 : 90, GAP = 22, AX = 22
  const top2 = H1 + GAP, top3 = top2 + H2 + GAP, H = top3 + H2 + AX
  const X = (k) => PAD.l + (k / Math.max(1, idx.length - 1)) * (w - PAD.l - PAD.r)

  // price pane scale
  const pv = idx.flatMap((i) => [c.x[i], show.bb && c.bbUp[i], show.bb && c.bbLo[i], show.fast && c.fast[i], show.mid && c.mid[i], show.slow && c.slow[i]]).filter((v) => v != null && v !== false)
  let lo = Math.min(...pv), hi = Math.max(...pv); const pad = (hi - lo) * 0.06 || 1; lo -= pad; hi += pad
  const Y1 = (v) => 8 + (1 - (v - lo) / (hi - lo)) * (H1 - 8)
  // macd scale
  const mv = idx.flatMap((i) => [c.macd[i], c.macdSig[i], c.macdHist[i]]).filter((v) => v != null)
  const mAbs = Math.max(1e-9, ...mv.map(Math.abs))
  const Y3 = (v) => top3 + (1 - (v + mAbs) / (2 * mAbs)) * H2
  const Y2 = (v) => top2 + (1 - v / 100) * H2

  const line = (arr, Y) => { let d = '', pen = false; idx.forEach((i, k) => { const v = arr[i]; if (v == null) { pen = false; return } d += `${pen ? 'L' : 'M'}${X(k).toFixed(1)},${Y(v).toFixed(1)}`; pen = true }); return d }
  const band = () => {
    const ks = idx.map((i, k) => [i, k]).filter(([i]) => c.bbUp[i] != null)
    if (ks.length < 2) return ''
    return ks.map(([i, k], j) => `${j ? 'L' : 'M'}${X(k).toFixed(1)},${Y1(c.bbUp[i]).toFixed(1)}`).join('') + [...ks].reverse().map(([i, k]) => `L${X(k).toFixed(1)},${Y1(c.bbLo[i]).toFixed(1)}`).join('') + 'Z'
  }
  const ticks = (() => { const span = hi - lo, raw = span / 5, pow = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw); const out = []; for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) out.push(+v.toFixed(8)); return out })()
  const xt = (() => { const out = []; const step = Math.max(1, Math.round(idx.length / Math.max(3, Math.floor(w / 110)))); for (let k = step; k < idx.length - step / 3; k += step) out.push(k); return out })()
  const dl = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', a.freq === 'monthly' || idx.length > 300 ? { month: 'short', year: '2-digit', timeZone: 'UTC' } : { month: 'short', day: 'numeric', timeZone: 'UTC' })

  const onMove = (e) => {
    touched.current = e.pointerType === 'touch'
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * w
    const k = Math.round(((px - PAD.l) / (w - PAD.l - PAD.r)) * (idx.length - 1))
    setHover(Math.max(0, Math.min(idx.length - 1, k)))
  }
  const hk = hover ?? idx.length - 1, hi_ = idx[hk]
  const f = (v) => (v == null ? '—' : fmt(v, unit))
  const lastUp = c.x[n - 1] >= (c.x[n - 2] ?? c.x[n - 1])
  const legend = [
    ['price', 'Close', f(c.x[hi_]), true],
    ['fast', `SMA ${a.p.fast}`, f(c.fast[hi_]), show.fast],
    ['mid', `SMA ${a.p.mid}`, f(c.mid[hi_]), show.mid],
    ['slow', `SMA ${a.p.slow}`, f(c.slow[hi_]), show.slow],
    ['bb', 'Bollinger', c.bbUp[hi_] == null ? '—' : `${f(c.bbLo[hi_])} – ${f(c.bbUp[hi_])}`, show.bb],
  ]

  return (
    <div className="ta-chart">
      <div className="iv-chart-bar">
        <div className="iv-seg" role="group">{RANGES.map(([r]) => <button key={r} type="button" className={range === r ? 'on' : ''} onClick={() => setRange(r)}>{r}</button>)}</div>
        <div className="ta-legend">
          <span className="ta-lg-date">{dl(c.dates[hi_])}</span>
          {legend.map(([k, l, v, on]) => (
            k === 'price'
              ? <span key={k} className="ta-lg on"><i className="k-price" />{l} <b>{v}</b></span>
              : <button key={k} type="button" className={`ta-lg${on ? ' on' : ''}`} aria-pressed={on} onClick={() => setShow((s) => ({ ...s, [k]: !s[k] }))}><i className={`k-${k}`} />{l} <b>{on ? v : 'off'}</b></button>
          ))}
        </div>
      </div>
      <div ref={box} className="ta-svgbox">
        <svg viewBox={`0 0 ${w} ${H}`} width={w} height={H} onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={(e) => { if (e.pointerType !== 'touch') setHover(null) }} role="img"
          aria-label={`Technical chart. Close ${f(c.x[n - 1])}, RSI ${c.rsi[n - 1]?.toFixed(0)}, MACD ${c.macd[n - 1]?.toFixed(3)}`}>
          {/* price pane */}
          {ticks.map((v) => <g key={v}><line x1={PAD.l} x2={w - PAD.r} y1={Y1(v)} y2={Y1(v)} className="tc-grid" /><text x={w - PAD.r + 8} y={Y1(v) + 3.5} className="tc-ax">{fmt(v, unit)}</text></g>)}
          {show.bb && <path d={band()} className="ta-band" />}
          {show.bb && <path d={line(c.bbMid, Y1)} className="ta-bbmid" />}
          {show.slow && <path d={line(c.slow, Y1)} className="ta-l k-slow" />}
          {show.mid && <path d={line(c.mid, Y1)} className="ta-l k-mid" />}
          {show.fast && <path d={line(c.fast, Y1)} className="ta-l k-fast" />}
          <path d={line(c.x, Y1)} className="ta-l k-price" />
          <g className={`tc-tag ${lastUp ? 'up' : 'dn'}`}>
            <rect x={w - PAD.r + 2} y={Y1(c.x[n - 1]) - 10} width={PAD.r - 4} height="20" rx="10" />
            <text x={w - PAD.r / 2} y={Y1(c.x[n - 1]) + 4} textAnchor="middle">{fmt(c.x[n - 1], unit)}</text>
          </g>

          {/* RSI pane */}
          <text x={PAD.l} y={top2 - 6} className="ta-pane-t">RSI {a.p.rsi} <tspan className={c.rsi[hi_] >= 70 ? 'dn' : c.rsi[hi_] <= 30 ? 'up' : ''}>{c.rsi[hi_]?.toFixed(1) ?? '—'}</tspan></text>
          <rect x={PAD.l} y={Y2(70)} width={w - PAD.l - PAD.r} height={Y2(30) - Y2(70)} className="ta-rsi-zone" />
          {[30, 50, 70].map((v) => <g key={v}><line x1={PAD.l} x2={w - PAD.r} y1={Y2(v)} y2={Y2(v)} className={v === 50 ? 'tc-grid' : 'ta-rsi-l'} /><text x={w - PAD.r + 8} y={Y2(v) + 3.5} className="tc-ax">{v}</text></g>)}
          <path d={line(c.rsi, Y2)} className="ta-l k-rsi" />

          {/* MACD pane */}
          <text x={PAD.l} y={top3 - 6} className="ta-pane-t">MACD {a.p.macd.join(', ')} <tspan>{c.macd[hi_]?.toFixed(3) ?? '—'}</tspan> <tspan className="ta-mut">signal {c.macdSig[hi_]?.toFixed(3) ?? '—'}</tspan></text>
          <line x1={PAD.l} x2={w - PAD.r} y1={Y3(0)} y2={Y3(0)} className="tc-zero" />
          {idx.map((i, k) => c.macdHist[i] == null ? null : (
            <rect key={i} x={X(k) - Math.max(0.5, (w - PAD.l - PAD.r) / idx.length / 2 - 0.5)} width={Math.max(1, (w - PAD.l - PAD.r) / idx.length - 1)}
              y={Math.min(Y3(0), Y3(c.macdHist[i]))} height={Math.max(0.5, Math.abs(Y3(c.macdHist[i]) - Y3(0)))} className={c.macdHist[i] >= 0 ? 'ta-h up' : 'ta-h dn'} />
          ))}
          <path d={line(c.macd, Y3)} className="ta-l k-macd" />
          <path d={line(c.macdSig, Y3)} className="ta-l k-sig" />

          {/* time axis */}
          {xt.map((k) => <g key={k}><line x1={X(k)} x2={X(k)} y1={8} y2={H - AX} className="tc-vgrid" /><text x={X(k)} y={H - 6} textAnchor="middle" className="tc-ax">{dl(c.dates[idx[k]])}</text></g>)}

          {hover != null && (
            <g className="tc-cross">
              <line x1={X(hover)} x2={X(hover)} y1={8} y2={H - AX} />
              <circle cx={X(hover)} cy={Y1(c.x[hi_])} r="3.5" />
              {c.rsi[hi_] != null && <circle cx={X(hover)} cy={Y2(c.rsi[hi_])} r="3" />}
              {c.macd[hi_] != null && <circle cx={X(hover)} cy={Y3(c.macd[hi_])} r="3" />}
            </g>
          )}
        </svg>
      </div>
    </div>
  )
}
