import { ArrowUpRight } from 'lucide-react'
import TermChart, { fmt } from './TermChart.jsx'
import { CMA, FORECASTS } from './cma.js'
import ExportMenu from './ExportMenu.jsx'
import { outlookExport } from './exports.js'

// Outlook: what markets and institutions project.
// 1. NYMEX futures curves (WTI, Henry Hub), contracts 1-4, from the EIA
// 2. CFTC positioning in CME, NYMEX, COMEX and CBOT futures
// 3. Long-term capital market assumptions (cma.js)

const dfmt = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

export default function Outlook({ data, Card, go }) {
  const fut = data.futures
  const cot = data.cot
  return (
    <div className="iv-stack">
      <div className="ol-top"><ExportMenu what="Outlook" make={() => outlookExport(data)} formats={['xlsx', 'pdf']} /></div>
      <h2 className="iv-sec">Futures curves <small>NYMEX, contracts 1–4</small></h2>
      {!fut ? <Card><p className="iv-empty">Futures curves load with the next data update.</p></Card> : (
        <div className="iv-row iv-row-2">
          {['wti', 'ng'].filter((k) => fut[k]).map((k) => <Curve key={k} k={k} f={fut[k]} s={data.series[k === 'wti' ? 'wti_m1m4' : 'ng_m1m4']} Card={Card} go={go} />)}
        </div>
      )}

      <h2 className="iv-sec">Positioning <small>CFTC Commitments of Traders</small></h2>
      {!cot?.markets?.length ? <Card><p className="iv-empty">Positioning loads with the next data update.</p></Card> : <Positioning cot={cot} Card={Card} />}

      <h2 className="iv-sec">Price forecasts <small>Crude oil and natural gas, annual averages</small></h2>
      <ForecastCard data={data} Card={Card} />

      <h2 className="iv-sec">Long-term projections <small>Capital market assumptions</small></h2>
      <CmaCard Card={Card} />
    </div>
  )
}

function Curve({ k, f, s, Card, go }) {
  const latest = f.curve[0]
  const shape = latest.prices[0] > latest.prices[3] ? 'Backwardation' : 'Contango'
  const m14 = latest.prices[0] - latest.prices[3]
  const W = 420, H = 170, P = { l: 8, r: 54, t: 12, b: 26 }
  const all = f.curve.flatMap((c) => c.prices)
  let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo) * 0.12 || 1; lo -= pad; hi += pad
  const X = (i) => P.l + (i / 3) * (W - P.l - P.r)
  const Y = (v) => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b)
  return (
    <Card title={f.name} sub={`${shape} · M1 minus M4 ${m14 >= 0 ? '+' : ''}${fmt(m14, f.unit)} ${f.unit} · ${dfmt(latest.date)}${f.stale ? ' · not updated' : ''}`}
      action={s && <button type="button" className="iv-link" onClick={() => go({ v: 'technicals', s: k === 'wti' ? 'wti_f1' : 'ng_f1' })}>Technicals</button>}>
      <svg viewBox={`0 0 ${W} ${H}`} className="ol-curve" role="img" aria-label={`${f.name} futures curve: ${latest.prices.map((p) => fmt(p, f.unit)).join(', ')}`}>
        {[0, 1, 2, 3].map((i) => <g key={i}><line x1={X(i)} x2={X(i)} y1={P.t} y2={H - P.b} className="tc-vgrid" /><text x={X(i)} y={H - 8} textAnchor="middle" className="tc-ax">M{i + 1}</text></g>)}
        {[...f.curve].reverse().map((c, j, arr) => {
          const i = arr.length - 1 - j
          return (
            <g key={c.label} className={`ol-c c${i}`}>
              <path d={c.prices.map((p, x) => `${x ? 'L' : 'M'}${X(x)},${Y(p)}`).join('')} />
              {c.prices.map((p, x) => <circle key={x} cx={X(x)} cy={Y(p)} r={i === 0 ? 3.5 : 2.5} />)}
            </g>
          )
        })}
        {latest.prices.map((p, x) => <text key={x} x={x === 3 ? W - P.r + 6 : X(x)} y={x === 3 ? Y(p) + 4 : Y(p) - 8} textAnchor={x === 3 ? 'start' : 'middle'} className="ol-lbl">{fmt(p, f.unit)}</text>)}
      </svg>
      <div className="tc-legend ol-legend">{f.curve.map((c, i) => <span key={c.label}><i className={`ol-k c${i}`} />{c.label} <b>{dfmt(c.date)}</b></span>)}</div>
      {s?.data?.length > 1 && (
        <>
          <p className="ol-sub">M1 minus M4, one year: above zero is backwardation</p>
          <TermChart lines={[{ key: s.id, name: 'M1–M4', data: s.data.slice(-260) }]} unit={s.unit} up={(s.data.at(-1)[1] ?? 0) >= 0} height={140} />
        </>
      )}
      <p className="iv-src-note"><a href={f.source.url} target="_blank" rel="noopener noreferrer">{f.source.name} <ArrowUpRight size={13} /></a> · settlement prices republished by the EIA, a few days behind.</p>
    </Card>
  )
}

function Positioning({ cot, Card }) {
  return (
    <Card title="Who is long, who is short" sub={`Net futures position of speculators · week to ${dfmt(cot.markets[0].date)}${cot.stale ? ' · not updated' : ''}`}>
      <div className="ol-cot">
        <div className="ol-cot-h"><span>Market</span><span>Net position</span><span>w/w</span><span>% of open interest</span><span>3-year range</span></div>
        {cot.markets.map((m) => (
          <div key={m.id} className="ol-cot-r">
            <span className="ol-cot-n"><b>{m.name}</b><em>{m.venue} · {m.who}</em></span>
            <span className={m.net >= 0 ? 'up' : 'dn'}>{m.net >= 0 ? 'Net long ' : 'Net short '}{Math.abs(m.net).toLocaleString('en-US')}</span>
            <span className={m.chg >= 0 ? 'up' : 'dn'}>{m.chg == null ? '—' : `${m.chg >= 0 ? '+' : ''}${m.chg.toLocaleString('en-US')}`}</span>
            <span>{m.netPctOi >= 0 ? '+' : ''}{m.netPctOi}%</span>
            <span className="ol-pct" title={`${m.pctile}th percentile of the last three years (0 = most short, 100 = most long)`}>
              <span className="iv-range"><i style={{ left: `${m.pctile}%` }} /></span>
              <em className={m.pctile >= 85 ? 'hot' : m.pctile <= 15 ? 'cold' : ''}>{m.pctile >= 85 ? 'Crowded long' : m.pctile <= 15 ? 'Crowded short' : `${m.pctile}th pct`}</em>
            </span>
          </div>
        ))}
      </div>
      <p className="iv-src-note">Contracts. Commodities show managed money (hedge funds and CTAs); financial futures show leveraged funds. Extremes in either direction often come before a turn, as crowded positions unwind.
        {' '}<a href={cot.source.url} target="_blank" rel="noopener noreferrer">{cot.source.name} <ArrowUpRight size={13} /></a></p>
    </Card>
  )
}

const lastOf = (data, id) => data.series[id]?.data?.at(-1)?.[1]
const money = (v, unit) => (v == null ? '—' : unit === 'US$/MMBtu' ? `$${v.toFixed(2)}` : `$${v.toFixed(2)}`)

// Agency price forecasts next to the market: last price and the NYMEX 4th month.
function ForecastCard({ data, Card }) {
  const F = FORECASTS, E = F.sources.eia, B = F.sources.wb, [y1, y2] = F.years
  const qMax = Math.max(...F.path.q.map((q) => q[1]))
  return (
    <Card title="What the agencies forecast" sub={`${E.full}, ${E.edition} · ${B.full}, ${B.edition}`}>
      <div className="ol-fc" role="table" aria-label="Price forecasts">
        <div className="ol-fc-h" role="row">
          <span role="columnheader">Price</span><span role="columnheader">Last</span><span role="columnheader">NYMEX M4</span>
          <span role="columnheader">EIA {y1}</span><span role="columnheader">EIA {y2}</span><span role="columnheader">World Bank {y2}</span><span role="columnheader">EIA {y2} vs last</span>
        </div>
        {F.rows.map((r) => {
          const last = lastOf(data, r.id)
          const m4 = r.fut ? data.futures?.[r.fut]?.curve?.[0]?.prices?.[3] : null
          const e2 = r.eia[y2]
          const d = last && e2 ? (e2 / last - 1) * 100 : null
          return (
            <div key={r.id} className="ol-fc-r" role="row">
              <span className="ol-cot-n" role="cell"><b>{r.name}</b><em>{r.unit}</em></span>
              <span role="cell" data-k="Last">{money(last, r.unit)}</span>
              <span role="cell" data-k="NYMEX M4">{money(m4, r.unit)}</span>
              <span role="cell" data-k={`EIA ${y1}`}>{money(r.eia[y1], r.unit)}</span>
              <span role="cell" data-k={`EIA ${y2}`}><b>{money(e2, r.unit)}</b>{r.prior?.eia2027 && <em className="ol-fc-was">was {money(r.prior.eia2027)}</em>}</span>
              <span role="cell" data-k={`World Bank ${y2}`}>{money(r.wb?.[y2], r.unit)}{r.adverse?.wb2027 && <em className="ol-fc-was">adverse {money(r.adverse.wb2027)}</em>}</span>
              <span role="cell" data-k="vs last" className={d == null ? '' : d >= 0 ? 'up' : 'dn'}>{d == null ? '—' : `${d >= 0 ? '+' : ''}${d.toFixed(0)}%`}</span>
            </div>
          )
        })}
      </div>
      <div className="ol-path">
        <p className="ol-sub">{F.path.name}</p>
        <div className="ol-path-bars">
          {F.path.q.map(([q, v]) => (
            <div key={q} className="ol-path-b">
              <span className="ol-path-col"><i style={{ height: `${(v / qMax) * 100}%` }} /></span>
              <b>${v.toFixed(0)}</b><em>{q}</em>
            </div>
          ))}
        </div>
      </div>
      <p className="iv-src-note">Forecasts, not our view. EIA sees inventories building in 2027 as supply recovers, so prices ease through the year. J.P. Morgan's CMAs below give a return for commodities as a group, not a WTI price. NYMEX M4 is the fourth futures contract, the market's price for delivery about four months out.
        {' '}<a href={E.url} target="_blank" rel="noopener noreferrer">EIA STEO <ArrowUpRight size={13} /></a> · <a href={B.url} target="_blank" rel="noopener noreferrer">World Bank CMO <ArrowUpRight size={13} /></a></p>
    </Card>
  )
}

function CmaCard({ Card }) {
  const max = Math.max(...CMA.rows.map((r) => r.ret))
  const groups = [...new Set(CMA.rows.map((r) => r.group))]
  return (
    <Card title={`${CMA.provider}`} sub={`${CMA.edition} · ${CMA.horizon} · released ${dfmt(CMA.released)}`}>
      <div className="ol-cma">
        {groups.map((g) => (
          <div key={g} className="ol-cma-g">
            <h3>{g}</h3>
            {CMA.rows.filter((r) => r.group === g).map((r) => (
              <div key={r.name} className="ol-cma-r">
                <span className="ol-cma-n">{r.name}{r.note && <em>{r.note}</em>}</span>
                <span className="ol-cma-bar"><i style={{ width: `${(r.ret / max) * 100}%` }} /></span>
                <b>{r.ret.toFixed(1)}%</b>
                <span className={`ol-cma-d ${r.prior == null ? '' : r.ret > r.prior ? 'up' : r.ret < r.prior ? 'dn' : 'flat'}`}>
                  {r.prior == null ? '' : r.ret === r.prior ? 'unch.' : `${r.ret > r.prior ? '+' : ''}${(r.ret - r.prior).toFixed(1)} vs ${r.prior.toFixed(1)}`}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
      <p className="iv-src-note">Long-run averages, not a forecast for any one year. Figures as stated in J.P. Morgan's release; the full report lists more asset classes.
        {' '}<a href={CMA.url} target="_blank" rel="noopener noreferrer">Release <ArrowUpRight size={13} /></a> · <a href={CMA.report} target="_blank" rel="noopener noreferrer">Full report <ArrowUpRight size={13} /></a></p>
    </Card>
  )
}
