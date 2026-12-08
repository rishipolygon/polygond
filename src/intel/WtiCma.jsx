import { useMemo, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { buildWtiCma } from './wticma.js'
import ExportMenu from './ExportMenu.jsx'
import { cmaExport } from './exports.js'

// WTI Calendar Month Average: month to date, projected month, forward
// production months, strips (with a full curve) and history, in US$ and C$.

const dfmt = (iso, o = { month: 'short', day: 'numeric' }) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { ...o, timeZone: 'UTC' })
const usd = (v) => (v == null ? '—' : v.toFixed(2))
const cad = (v, fx) => (v == null || fx == null ? '—' : (v * fx).toFixed(2))

export default function WtiCma({ data, Card }) {
  const m = useMemo(() => buildWtiCma(data), [data])
  const [table, setTable] = useState(false)
  if (!m) return <Card><p className="iv-empty">The CMA loads with the next data update.</p></Card>
  const c = m.current, fx = m.fx
  const prior = m.history.at(-1)
  const wcs = m.wcs && c.projected != null ? c.projected + m.wcs.diff : null
  const lo = Math.min(...c.rows.map((r) => r.usd)), hi = Math.max(...c.rows.map((r) => r.usd))
  const pad = (hi - lo) * 0.25 || 1
  const H = (v) => 18 + ((v - (lo - pad)) / (hi - lo + 2 * pad)) * 82

  return (
    <div className="iv-stack">
      <div className="ol-top"><ExportMenu what="WTI CMA" make={() => cmaExport(m)} formats={['xlsx', 'pdf', 'csv']} /></div>
      {m.estimate && (
        <p className="cma-note" role="status">Estimate from the WTI Cushing spot price (EIA, daily). It tracks the prompt CL settle closely but is not the settle, and can differ most around the roll. Exact NYMEX settles need a licensed CME feed: the EIA stopped republishing them after April 5, 2024.</p>
      )}

      <Card title={`WTI CMA, ${c.label}`} sub={`NYMEX calendar month average · ${c.settledDays} of ${c.days} trading days settled · data to ${dfmt(m.asOf, { month: 'short', day: 'numeric', year: 'numeric' })}`}>
        <div className="iv-bubbles cma-head">
          <span className="iv-bubble cma-main"><em>Projected {c.label} CMA</em><b>US${usd(c.projected)}</b><small>C${cad(c.projected, fx)}</small></span>
          <span className="iv-bubble"><em>Month to date</em><b>US${usd(c.mtd)}</b><small>{c.settledDays} settle{c.settledDays === 1 ? '' : 's'}</small></span>
          {prior && <span className="iv-bubble"><em>{prior.label} final</em><b>US${usd(prior.usd)}</b><small>C${prior.cad?.toFixed(2) ?? '—'}</small></span>}
          <span className="iv-bubble"><em>Prompt roll</em><b>{c.leg1} → {c.leg2}</b><small>after {dfmt(c.roll)} · {c.n1}:{c.n2} days</small></span>
          {wcs != null && <span className="iv-bubble"><em>WCS Hardisty, est.</em><b>US${wcs.toFixed(2)}</b><small>CMA {m.wcs.diff.toFixed(2)} ({dfmt(m.wcs.month + '-01', { month: 'short', year: 'numeric' })} diff)</small></span>}
          {fx != null && <span className="iv-bubble" title={m.fxSource}><em>USD/CAD</em><b>{fx.toFixed(4)}</b><small>{m.fxDate ? dfmt(m.fxDate) : ''}</small></span>}
        </div>

        <div className="cma-days" role="img" aria-label={`Daily prices for ${c.label}: ${c.settledDays} settled, ${c.days - c.settledDays} projected. Roll after ${dfmt(c.roll)}.`}>
          {c.rows.map((r, i) => (
            <div key={r.date} className={`cma-d l${r.leg}${r.actual ? ' act' : ''}${r.date === c.roll ? ' roll' : ''}`} title={`${dfmt(r.date)} · ${r.leg === 1 ? c.leg1 : c.leg2} · US$${usd(r.usd)} · ${r.actual ? 'settled' : 'projected'}`}>
              <span className="cma-col"><i style={{ height: `${H(r.usd)}%` }} /></span>
              <em>{i + 1}</em>
            </div>
          ))}
        </div>
        <div className="cma-key">
          <span><i className="k-act" />Settled</span>
          <span><i className="k-l1" />Projected, {c.leg1} {c.leg1Price != null ? `@ ${usd(c.leg1Price)}` : ''}</span>
          <span><i className="k-l2" />Projected, {c.leg2} {c.leg2Price != null ? `@ ${usd(c.leg2Price)}` : '(flat)'}</span>
          <span><i className="k-roll" />Roll</span>
          <button type="button" className="iv-link" onClick={() => setTable((t) => !t)} aria-expanded={table}>{table ? 'Hide' : 'Show'} daily table</button>
        </div>
        {table && (
          <div className="cma-tbl" role="table">
            <div className="cma-tr cma-th" role="row"><span>Day</span><span>Date</span><span>Contract</span><span>US$</span><span>C$</span><span>Status</span></div>
            {c.rows.map((r, i) => (
              <div key={r.date} className={`cma-tr${r.actual ? '' : ' proj'}`} role="row">
                <span>{i + 1}</span><span>{dfmt(r.date, { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                <span>{r.leg === 1 ? c.leg1 : c.leg2}</span><span>{usd(r.usd)}</span><span>{cad(r.usd, fx)}</span>
                <span>{r.actual ? 'Settled' : r.flat ? 'Projected (flat)' : 'Projected'}</span>
              </div>
            ))}
          </div>
        )}
        <p className="iv-src-note">Equal weight per NYMEX trading day. Settled days use the prompt settle; days left before the roll use the {c.leg1} contract, days after it the {c.leg2} contract. Weekends and NYMEX holidays do not count.</p>
      </Card>

      <div className="iv-row iv-row-2">
        <Card title="Forward CMA by production month" sub={m.forward.length ? `From the ${m.full ? 'full' : 'NYMEX contract 1-4'} curve, ${m.curveDate ? dfmt(m.curveDate, { month: 'short', day: 'numeric', year: 'numeric' }) : ''}` : 'Needs the futures curve'}>
          {m.forward.length ? (
            <div className="cma-tbl cma-fwd" role="table">
              <div className="cma-tr cma-th" role="row"><span>Month</span><span>Leg 1</span><span>Leg 2</span><span>Days</span><span>US$</span><span>C$</span></div>
              {m.forward.map((f) => (
                <div key={f.label} className="cma-tr" role="row">
                  <span><b>{f.label}</b></span>
                  <span>{f.leg1} <em>{usd(f.p1)}</em></span><span>{f.leg2} <em>{usd(f.p2)}</em></span>
                  <span>{f.n1}:{f.n2}</span><span><b>{usd(f.usd)}</b></span><span>{cad(f.usd, fx)}</span>
                </div>
              ))}
            </div>
          ) : <p className="iv-empty">Forward months need the NYMEX futures curve, which needs a licensed CME feed.</p>}
          <p className="iv-src-note">CMA(M) = (CL[M+1] × n1 + CL[M+2] × n2) / (n1 + n2), with n1 and n2 the trading days before and after the roll.{!m.full && ' The public feed carries four contracts, so about three production months; a full curve adds quarters and calendar strips.'}</p>
        </Card>

        <Card title="CMA history" sub="Final calendar month averages">
          <div className="cma-tbl cma-hist" role="table">
            <div className="cma-tr cma-th" role="row"><span>Month</span><span>US$</span><span>C$</span><span>USD/CAD</span><span>Days</span></div>
            {[...m.history].reverse().slice(0, 12).map((h) => (
              <div key={h.label} className="cma-tr" role="row">
                <span><b>{h.label}</b></span><span>{usd(h.usd)}</span><span>{h.cad?.toFixed(2) ?? '—'}</span><span>{h.fx?.toFixed(4) ?? '—'}</span><span>{h.days}</span>
              </div>
            ))}
          </div>
          <p className="iv-src-note">C$ = CMA × the month's average {m.fxSource}.</p>
        </Card>
      </div>

      {m.strips.length > 0 && (
        <Card title="Strips" sub="Average of the monthly settles in each period">
          <div className="iv-bubbles">
            {m.strips.map((s) => <span key={s.period} className="iv-bubble"><em>{s.period}</em><b>{usd(s.usd)}</b><small>C${cad(s.usd, fx)}</small></span>)}
          </div>
        </Card>
      )}

      <p className="iv-src-note">{m.source ? <>Prices: <a href={m.source.url} target="_blank" rel="noopener noreferrer">{m.source.name} <ArrowUpRight size={13} /></a>. </> : null}
        A calculation from public settles, not an official index. Check the CMA your contract names before you invoice.</p>
    </div>
  )
}
