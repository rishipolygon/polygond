import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, Lock } from 'lucide-react'
import { fmt } from './TermChart.jsx'
import { rollDay } from './hl.js'
import { wtiBook, monthDays, forwardMonths, strips, keyOf, keyName, keyShort, nyNow } from './cme.js'

// CME view: WTI calendar-month averages (this month day by day, forward months, strips),
// settlements and every monthly contract, and a netback and unit converter.
// Prices: Yahoo Finance contract quotes (about 10 minutes delayed, read every 15 minutes);
// the front WTI month follows the live front-month price (Hyperliquid every 3 seconds when on).

const M3 = 6.2898 // barrels per cubic metre
const GJ = 1.055056 // GJ per MMBtu
const MWH = 3.412142 // MMBtu per MWh
const PRODUCTS = [['wti', 'WTI'], ['brent', 'Brent'], ['ng', 'Natural gas']]
const PRODUCTS_ROOT = { wti: 'CL', brent: 'BZ', ng: 'NG' }
const sg = (v) => (v > 0 ? 'up' : v < 0 ? 'dn' : 'fl')
const pmv = (v, u) => (v == null || !isFinite(v) ? '—' : `${v > 0 ? '+' : ''}${fmt(v, u)}`)
const pc = (v) => (v == null || !isFinite(v) ? '—' : `${v > 0 ? '+' : ''}${v.toFixed(2)}%`)
const day = (ymd) => new Date(ymd + 'T00:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })
const freshQ = (q) => q && !q.stale && q.price != null && q.time && Date.now() - Date.parse(q.time) < 4 * 864e5
const ago = (iso) => { const m = Math.round((Date.now() - Date.parse(iso)) / 6e4); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago` }

function useStored(key, init) {
  const [v, setV] = useState(() => { try { const s = localStorage.getItem(key); return s == null ? init : s } catch { return init } })
  useEffect(() => { try { localStorage.setItem(key, v) } catch { /* private mode */ } }, [key, v])
  return [v, setV]
}

export default function Cme({ data, Card, Seg }) {
  const curve = data.futures?.wti
  const live = data.live || {}
  const cad = freshQ(live.cad) ? live.cad.price : data.series.cad_usd?.data?.at(-1)?.[1] ?? null
  const now = nyNow()
  const [y, m] = [+now.ymd.slice(0, 4), +now.ymd.slice(5, 7)]
  const cur = keyOf(y, m)
  const [tab, setTab] = useState('month')

  const view = useMemo(() => {
    if (!curve?.points?.length || !curve.points[0].hist) return null
    // the live front-month price stands in for the front contract, unless it may be quoting another month
    const q = live.wti, f0 = curve.points[0]
    const ok = freshQ(q) && !rollDay('xyz:CL', now.ymd) && f0.live != null && Math.abs(q.price / f0.live - 1) < 0.03
    const book = wtiBook(curve, ok ? { price: q.price, time: q.time, hl: q.hl } : null, data.settlements?.wti)
    const fb = data.series.wti_f1?.data
    const thisM = monthDays(book, y, m, fb)
    const pk = cur - 1, prevM = monthDays(book, Math.floor(pk / 12), (pk % 12) + 1, fb)
    const fwd = forwardMonths(book, cur + 1)
    const months = [...(thisM.proj != null ? [{ key: cur, live: thisM.proj, settle: thisM.projSettle, plan: thisM.plan, current: true }] : []), ...fwd]
    return { book, thisM, prevM, fwd, months, strips: strips(months, cur), frontLive: ok ? q : null }
  }, [curve, live.wti, data.series.wti_f1, data.settlements, y, m, cur, now.ymd])

  if (!view) return <Card><p className="iv-empty">The WTI contract curve did not load. It comes with the next run of the data job.</p></Card>
  const { thisM, prevM, fwd, months } = view
  const u = 'US$/bbl'
  const cadOf = (v) => (v == null || cad == null ? null : v * cad)
  const front = view.book.by.get(view.book.front)

  const TABS = [['month', 'This month'], ['forward', 'Forward'], ['settle', 'Settlements'], ['netback', 'Netback']]
  const split = thisM.rows.findIndex((r) => r.kind !== 'settled' && r.kind !== 'missing')
  const qStrips = view.strips.filter((x) => x.id.startsWith('Q')), yStrips = view.strips.filter((x) => !x.id.startsWith('Q'))

  return (
    <div className="iv-stack cme">
      <div className="cme-bar">
        <Seg value={tab} onChange={setTab} items={TABS} />
        <span>USD/CAD {cad?.toFixed(4) ?? '—'} · front {view.frontLive ? (view.frontLive.hl ? 'live every 3 seconds' : `Yahoo, ${ago(view.frontLive.time)}`) : 'at the last close'}</span>
      </div>

      {tab === 'month' && <>
        <div className="iv-livegrid iv-livegrid-4">
          <Tile label={`${keyName(cur)} average, projected`} v={thisM.proj} u={u} sub={<>C$ {fmt(cadOf(thisM.proj), u)} · {pmv(thisM.proj - thisM.projSettle, u)} vs settle</>} />
          <Tile label="Settled so far" v={thisM.settledAvg} u={u} sub={`${thisM.nSettled} of ${thisM.rows.length} trading days, locked`} />
          <Tile label={`Front · ${keyShort(view.book.front)}`} v={front?.live} u={u} sub={<>{pmv(front?.live - front?.settle, u)} vs settle {fmt(front?.settle, u)}</>} />
          <Tile label={`${keyShort(thisM.plan.near)} expires`} v={null} text={day(thisM.plan.expiry)} sub={`${thisM.plan.nNear} days on ${keyShort(thisM.plan.near)}, ${thisM.plan.nNext} on ${keyShort(thisM.plan.next)}`} />
        </div>
        <Card title={`WTI calendar-month average, ${keyName(cur)}`} sub="Each day's price and the average so far. Days to the right of the line are projected at today's prices.">
          <LineChart unit={u} labels={thisM.rows.map((r) => day(r.d).replace(/^\w+, /, ''))} split={split > 0 ? split : null} splitLabel="projected"
            series={[{ name: 'Daily price', cls: 'a', values: thisM.rows.map((r) => r.v) }, { name: 'Average so far', cls: 'b', values: thisM.rows.map((r) => r.avg) }]} />
          <Fold label="Day-by-day table">
            <DayTable rows={thisM.rows} cad={cad} u={u} />
          </Fold>
          <Fold label={`Last month: ${keyName(cur - 1)}${prevM.settledAvg != null ? `, average ${fmt(prevM.settledAvg, u)}` : ''}`}>
            <DayTable rows={prevM.rows.filter((r) => r.kind === 'settled')} cad={cad} u={u} compact />
          </Fold>
        </Card>
      </>}

      {tab === 'forward' && <>
        <Card title="Forward calendar-month averages" sub={`${months.length} months · each month blends its two prompt contracts by trading days`}>
          <LineChart unit={u} labels={months.map((x) => keyShort(x.key))}
            series={[{ name: 'Live', cls: 'a', values: months.map((x) => x.live) }, { name: 'Prior settle', cls: 'b', dash: true, values: months.map((x) => x.settle) }]} />
          <Fold label="Month-by-month table">
            <div className="cme-scroll cme-days">
              <table className="iv-tbl cme-fwd">
                <thead><tr><th>Month</th><th>Prices off</th><th>Settle</th><th>Live</th><th>Δ</th><th>C$/bbl</th><th>C$/m³</th></tr></thead>
                <tbody>
                  {months.map((x) => (
                    <tr key={x.key} className={x.current ? 'cur' : ''}>
                      <td>{keyName(x.key)}{x.current && <em>this month, settled days included</em>}</td>
                      <td className="mut cme-mix">{keyShort(x.plan.near)} × {x.plan.nNear} · {keyShort(x.plan.next)} × {x.plan.nNext}</td>
                      <td className="mut">{fmt(x.settle, u)}</td>
                      <td>{fmt(x.live, u)}</td>
                      <td><span className={`iv-pill ${sg(x.live - x.settle)}`}>{pmv(x.live - x.settle, u)}</span></td>
                      <td className="mut">{fmt(cadOf(x.live), u)}</td>
                      <td className="mut">{fmt(cadOf(x.live) == null ? null : cadOf(x.live) * M3, u)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Fold>
        </Card>
        <Card title="Strip averages" sub="The one price a strip locks in for a block of months · live against the prior settlements">
          <div className="cme-strips">
            {[...yStrips, ...qStrips].map((x) => {
              const d = x.live - x.settle
              return (
                <div key={x.id} className="cme-strip">
                  <em>{x.id}</em>
                  <b>{fmt(x.live, u)}</b>
                  <span className={`iv-pill sm ${sg(d)}`}>{pmv(d, u)}</span>
                  <small>C$ {fmt(cadOf(x.live), u)}</small>
                </div>
              )
            })}
          </div>
          <StripBars rows={qStrips} u={u} />
        </Card>
      </>}

      {tab === 'settle' && <Settlements data={data} Card={Card} Seg={Seg} book={view.book} />}

      {tab === 'netback' && <div className="cme-narrow"><Netback data={data} cad={cad} months={months} front={front} /></div>}
    </div>
  )
}

// A table tucked behind a toggle
function Fold({ label, children }) {
  return <details className="cme-fold"><summary>{label}<ChevronDown size={16} /></summary>{children}</details>
}

// Line chart on one axis: up to two series, hover for values. split: index where projected days start.
function LineChart({ labels, series, unit, split, splitLabel, h = 300 }) {
  const [hov, setHov] = useState(null)
  const W = 1100, P = { l: 12, r: 64, t: 16, b: 30 }
  const vals = series.flatMap((x) => x.values).filter((v) => v != null)
  if (vals.length < 2) return <p className="iv-empty">Not enough prices to draw.</p>
  const lo = Math.min(...vals), hi = Math.max(...vals), pad = (hi - lo) * 0.15 || 1
  const n = labels.length
  const x = (i) => P.l + (n > 1 ? i / (n - 1) : 0.5) * (W - P.l - P.r)
  const y = (v) => P.t + (1 - (v - lo + pad) / (hi - lo + 2 * pad)) * (h - P.t - P.b)
  const path = (vs, from = 0, to = n) => { let d = '', pen = false; for (let i = from; i < to; i++) { if (vs[i] == null) { pen = false; continue } d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(vs[i]).toFixed(1)}`; pen = true } return d }
  const step = Math.max(1, Math.ceil(n / 8))
  const move = (e) => { const r = e.currentTarget.getBoundingClientRect(); const fx = ((e.clientX - r.left) / r.width) * W; setHov(Math.max(0, Math.min(n - 1, Math.round(((fx - P.l) / (W - P.l - P.r)) * (n - 1))))) }
  return (
    <div className="cme-chart">
      <div className="cme-legend">{series.map((x) => <span key={x.name}><i className={`${x.cls}${x.dash ? ' dash' : ''}`} />{x.name}</span>)}</div>
      <svg viewBox={`0 0 ${W} ${h}`} role="img" aria-label={series.map((x) => x.name).join(' and ')} onMouseMove={move} onMouseLeave={() => setHov(null)} onTouchStart={(e) => move(e.touches[0] ? { currentTarget: e.currentTarget, clientX: e.touches[0].clientX } : e)}>
        {[0, 0.5, 1].map((f) => { const v = lo - pad + f * (hi - lo + 2 * pad); return <g key={f}><line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} className="grid" /><text x={W - P.r + 8} y={y(v) + 4} className="ax">{fmt(v, unit)}</text></g> })}
        {split != null && <g><line x1={x(split) - (x(1) - x(0)) / 2} x2={x(split) - (x(1) - x(0)) / 2} y1={P.t} y2={h - P.b} className="split" /><text x={x(split) - (x(1) - x(0)) / 2 + 6} y={P.t + 10} className="ax">{splitLabel} →</text></g>}
        {series.map((sr) => (split != null
          ? <g key={sr.name}><path d={path(sr.values, 0, split)} className={`ln ${sr.cls}`} /><path d={path(sr.values, Math.max(0, split - 1), n)} className={`ln ${sr.cls} dash`} /></g>
          : <path key={sr.name} d={path(sr.values)} className={`ln ${sr.cls}${sr.dash ? ' dash' : ''}`} />))}
        {labels.map((l, i) => (i % step === 0 ? <text key={i} x={x(i)} y={h - 8} className="ax" textAnchor={i === 0 ? 'start' : 'middle'}>{l}</text> : null))}
        {hov != null && <g><line x1={x(hov)} x2={x(hov)} y1={P.t} y2={h - P.b} className="cross" />{series.map((sr) => (sr.values[hov] == null ? null : <circle key={sr.name} cx={x(hov)} cy={y(sr.values[hov])} r="5" className={`dot ${sr.cls}`} />))}</g>}
      </svg>
      {hov != null && (
        <div className="cme-tip" style={{ left: `${Math.min(78, Math.max(2, (x(hov) / W) * 100))}%` }}>
          <b>{labels[hov]}{split != null && hov >= split ? ' · projected' : ''}</b>
          {series.map((sr) => <span key={sr.name}><i className={sr.cls} />{sr.name}<em>{fmt(sr.values[hov], unit)}</em></span>)}
        </div>
      )}
    </div>
  )
}

// Quarter strips as bars from a shared floor, value at the end of each bar
function StripBars({ rows, u }) {
  if (rows.length < 2) return null
  const vs = rows.map((r) => r.live), lo = Math.min(...vs), hi = Math.max(...vs), floor = Math.floor((lo - (hi - lo) * 0.5) / 5) * 5
  return (
    <div className="cme-hbars" role="img" aria-label="Quarterly strip averages">
      {rows.map((r) => (
        <div key={r.id} className="cme-hbar" title={`${r.id}: ${fmt(r.live, u)} (settle ${fmt(r.settle, u)})`}>
          <span>{r.id}</span>
          <div><i style={{ width: `${((r.live - floor) / (hi - floor)) * 100}%` }} /></div>
          <b>{fmt(r.live, u)}</b>
        </div>
      ))}
      <p className="cme-hnote">Bars start at US${floor}, not zero, so the slope of the curve shows.</p>
    </div>
  )
}

function Tile({ label, v, u, text, sub }) {
  return (
    <div className="au-card iv-livecard cme-tile">
      <span className="iv-kpi-top"><b>{label}</b></span>
      <span className="iv-kpi-v">{text ?? fmt(v, u)}{!text && <small>US$/bbl</small>}</span>
      {sub && <span className="iv-live-meta mut"><span>{sub}</span></span>}
    </div>
  )
}

const KIND = { settled: 'Settled', 'live front': 'Live front', 'next contract': 'Next contract', missing: 'No close' }
function DayTable({ rows, cad, u, compact }) {
  if (!rows.length) return <p className="iv-empty">No settled days yet this month.</p>
  return (
    <div className="cme-scroll cme-days">
      <table className="iv-tbl">
        <thead><tr><th>Day</th><th>Contract</th><th>Price</th>{!compact && <th>Basis</th>}<th>Running avg</th><th>C$</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.d} className={r.kind === 'settled' ? 'set' : 'proj'}>
              <td>{r.kind === 'settled' && <Lock size={11} className="cme-lock" aria-label="Settled" />}{day(r.d)}</td>
              <td className="mut">{r.contract}</td>
              <td>{fmt(r.v, u)}</td>
              {!compact && <td><span className={`iv-pill sm ${r.kind === 'settled' ? 'fl' : 'cme-proj'}`}>{KIND[r.kind]}</span></td>}
              <td>{fmt(r.avg, u)}</td>
              <td className="mut">{fmt(r.v == null || cad == null ? null : r.v * cad, u)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Settlements({ data, Card, Seg, book }) {
  const keys = PRODUCTS.filter(([k]) => data.futures?.[k]?.points?.length || data.settlements?.[k]?.rows?.length)
  const [k, setK] = useState('wti')
  const id = keys.some(([x]) => x === k) ? k : keys[0]?.[0]
  if (!id) return null
  const c = data.futures?.[id], u = c?.unit || (id === 'ng' ? 'US$/MMBtu' : 'US$/bbl')
  const st = data.settlements?.[id]
  const yb = new Map((c?.points || []).map((p) => [p.ym, p]))
  // CME's official rows when they loaded; Yahoo's contract quotes otherwise
  const rows = st?.rows?.length
    ? st.rows.map((r) => ({ ...r, contract: keyName(r.ym), sym: `${PRODUCTS_ROOT[id]}${'FGHJKMNQUVXZ'[r.ym % 12]}${String(Math.floor(r.ym / 12)).slice(2)}`, live: yb.get(r.ym)?.live ?? null, expiry: yb.get(r.ym)?.expiry }))
    : (c?.points || []).map((p) => ({ ym: p.ym, contract: p.contract, sym: p.symbol?.replace('.NYM', ''), settle: p.settle, change: null, open: p.open, high: p.high, low: p.low, volume: p.volume, oi: null, live: p.live ?? p.price, expiry: p.expiry }))
  const cme = Boolean(st?.rows?.length)
  return (
    <Card title={<>Settlements{st?.stale && <span className="iv-stale">not updated</span>}</>}
      sub={cme ? `${st.name} · CME settlement for ${day(st.tradeDate)}` : `${c?.name || ''} · live price against the prior close`}
      action={<Seg value={id} onChange={setK} items={keys} />}>
      <LineChart unit={u} h={260} labels={rows.map((r) => keyShort(r.ym))}
        series={[{ name: 'Live', cls: 'a', values: rows.map((r) => r.live ?? r.settle) }, { name: 'Prior settle', cls: 'b', dash: true, values: rows.map((r) => r.settle) }]} />
      <div className="cme-scroll cme-days">
        <table className="iv-tbl cme-set">
          <thead><tr><th>Month</th><th>Settle</th>{cme && <th>Change</th>}<th>Live</th><th>Δ vs settle</th><th>Open</th><th>High</th><th>Low</th><th>Volume</th>{cme && <th>Open int.</th>}<th>Expires</th></tr></thead>
          <tbody>
            {rows.map((r) => {
              const d = r.live != null && r.settle != null ? r.live - r.settle : null
              return (
                <tr key={r.ym}>
                  <td>{r.contract}<em>{r.sym}</em></td>
                  <td>{fmt(r.settle, u)}</td>
                  {cme && <td>{r.change == null ? <span className="mut">—</span> : <span className={`iv-pill ${sg(r.change)}`}>{pmv(r.change, u)}</span>}</td>}
                  <td>{fmt(r.live, u)}</td>
                  <td>{d == null ? <span className="mut">—</span> : <span className={`iv-pill ${sg(d)}`}>{pmv(d, u)}</span>}</td>
                  <td className="mut">{fmt(r.open, u)}</td>
                  <td className="mut">{fmt(r.high, u)}</td>
                  <td className="mut">{fmt(r.low, u)}</td>
                  <td className="mut">{r.volume != null ? r.volume.toLocaleString('en-US') : '—'}</td>
                  {cme && <td className="mut">{r.oi != null ? r.oi.toLocaleString('en-US') : '—'}</td>}
                  <td className="mut">{r.expiry ? day(r.expiry) : '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {id === 'wti' && c?.points?.length > 0 && <Fold label="WTI contracts by quarter"><Quarters curve={c} front={book} /></Fold>}
    </Card>
  )
}

// Every listed WTI month, grouped by quarter
function Quarters({ curve, front }) {
  const u = 'US$/bbl'
  const qs = new Map()
  for (const p of curve.points) {
    const q = Math.floor(p.ym / 3)
    if (!qs.has(q)) qs.set(q, [])
    const c = front.by.get(p.ym)
    qs.get(q).push({ ...p, last: c?.live ?? p.live ?? p.price })
  }
  return (
    <>
      <div className="cme-qgrid">
        {[...qs.entries()].map(([q, ps]) => {
          const avg = ps.reduce((s, p) => s + p.last, 0) / ps.length
          return (
            <div key={q} className="cme-q">
              <header><b>Q{(q % 4) + 1} {Math.floor(q / 4)}</b><span>{ps.length === 3 ? `avg ${fmt(avg, u)}` : ''}</span></header>
              {ps.map((p) => {
                const chg = p.settle != null ? p.last - p.settle : null
                return <div key={p.ym} className="cme-q-r"><span>{keyShort(p.ym)}</span><b>{fmt(p.last, u)}</b><em className={sg(chg)}>{pmv(chg, u)}</em></div>
              })}
            </div>
          )
        })}
      </div>
    </>
  )
}

// Netback and unit converter. Inputs are kept in this browser.
function Netback({ data, cad, months, front }) {
  const wcs = data.series.wcs_wti?.data?.at(-1)
  const [basis, setBasis] = useStored('pi-nb-basis', 'cur')
  const [diff, setDiff] = useStored('pi-nb-diff', wcs ? wcs[1].toFixed(2) : '-12.00')
  const [toll, setToll] = useStored('pi-nb-toll', '0.00')
  const [gj, setGj] = useStored('pi-nb-gj', '2.00')
  const opts = [['cur', 'This month avg'], ['next', 'Next month avg'], ['front', 'Front live']]
  const wti = basis === 'front' ? front?.live : basis === 'next' ? months.find((x) => !x.current)?.live : months.find((x) => x.current)?.live ?? months[0]?.live
  const nb = wti == null ? null : wti + (+diff || 0) - (+toll || 0)
  const L = data.live || {}
  const hh = freshQ(L.ng) ? L.ng.price : null
  const ttf = freshQ(L.ttf) ? L.ttf.price : null, eur = freshQ(L.eur) ? L.eur.price : null
  const ab = data.series.hh_ab?.data?.at(-1)
  const gjUsd = cad ? ((+gj || 0) * GJ) / cad : null
  const u = 'US$/bbl', g = 'US$/MMBtu'
  return (
    <section className="au-card iv-card cme-nb">
      <header className="iv-card-h"><div><h2>Netback and converter</h2><p>WTI plus the differential, less tolls{wcs ? ` · differential starts at the latest monthly WCS–WTI, ${wcs[1].toFixed(2)}` : ''}</p></div></header>
      <div className="cme-seg-row">{opts.map(([k, l]) => <button key={k} type="button" className={basis === k ? 'on' : ''} onClick={() => setBasis(k)}>{l}</button>)}</div>
      <div className="cme-form">
        <label><span>WTI</span><output>{fmt(wti, u)}</output></label>
        <label><span>Differential, US$/bbl</span><input inputMode="decimal" value={diff} onChange={(e) => setDiff(e.target.value)} /></label>
        <label><span>Tolls and costs, US$/bbl</span><input inputMode="decimal" value={toll} onChange={(e) => setToll(e.target.value)} /></label>
      </div>
      <div className="iv-bubbles">
        <span className="iv-bubble"><em>Netback</em><b>{fmt(nb, u)}<small>US$/bbl</small></b></span>
        <span className="iv-bubble"><em>In C$</em><b>{fmt(nb == null || cad == null ? null : nb * cad, u)}<small>C$/bbl</small></b></span>
        <span className="iv-bubble"><em>Per m³</em><b>{fmt(nb == null || cad == null ? null : nb * cad * M3, u)}<small>C$/m³</small></b></span>
      </div>
      <div className="cme-form cme-gas">
        <label><span>Gas, C$/GJ</span><input inputMode="decimal" value={gj} onChange={(e) => setGj(e.target.value)} /></label>
        <label><span>= US$/MMBtu</span><output>{fmt(gjUsd, g)}</output></label>
      </div>
      <div className="iv-bubbles">
        <span className="iv-bubble"><em>Henry Hub live in C$/GJ</em><b>{fmt(hh == null || cad == null ? null : (hh * cad) / GJ, u)}</b></span>
        <span className="iv-bubble"><em>Henry Hub minus your gas</em><b>{fmt(hh == null || gjUsd == null ? null : hh - gjUsd, g)}<small>US$/MMBtu</small></b></span>
        <span className="iv-bubble"><em>TTF in US$/MMBtu</em><b>{fmt(ttf == null || eur == null ? null : (ttf * eur) / MWH, g)}</b></span>
        {ab && <span className="iv-bubble"><em>Henry Hub–Alberta, {new Date(ab[0] + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })} avg</em><b>{fmt(ab[1], g)}</b></span>}
      </div>
    </section>
  )
}
