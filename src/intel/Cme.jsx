import { useEffect, useMemo, useState } from 'react'
import { Lock } from 'lucide-react'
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
  const st = data.settlements, cmeOk = st?.wti?.rows?.length && !st.wti.stale

  return (
    <div className="iv-stack cme">
      <section className="iv-livestrip" aria-label="WTI calendar-month average">
        <header><b><i />WTI calendar-month average · {keyName(cur)}</b>
          <span>{thisM.nSettled} of {thisM.rows.length} trading days settled · front {view.frontLive ? (view.frontLive.hl ? 'live every 3 seconds' : `Yahoo, ${ago(view.frontLive.time)}`) : `Yahoo, ${front?.date ? day(front.date) : ''}`} · USD/CAD {cad?.toFixed(4) ?? '—'}</span></header>
        <div className="iv-livegrid iv-livegrid-4">
          <Tile label="Projected average" v={thisM.proj} u={u} sub={<>C$ {fmt(cadOf(thisM.proj), u)} · {pmv(thisM.proj - thisM.projSettle, u)} vs settle</>} />
          <Tile label="Settled so far" v={thisM.settledAvg} u={u} sub={`${thisM.nSettled} days, locked`} />
          <Tile label={`Front · ${keyShort(view.book.front)}`} v={front?.live} u={u} sub={<>{pmv(front?.live - front?.settle, u)} vs {front?.settleDate ? `CME settle ${day(front.settleDate)}` : 'prior close'} {fmt(front?.settle, u)}</>} />
          <Tile label={`${keyShort(thisM.plan.near)} expires`} v={null} text={day(thisM.plan.expiry)} sub={`${thisM.plan.nNear} days on ${keyShort(thisM.plan.near)}, ${thisM.plan.nNext} on ${keyShort(thisM.plan.next)}`} />
        </div>
      </section>

      <div className="iv-row iv-row-2">
        <Card title={`${keyName(cur)}, day by day`} sub={`Settled days are locked. Until ${day(thisM.plan.expiry)} each day prices on ${keyShort(thisM.plan.near)}, then on ${keyShort(thisM.plan.next)}.`}>
          <DayTable rows={thisM.rows} cad={cad} u={u} />
          {thisM.missing > 0 && <p className="iv-src-note">{thisM.missing} settled day{thisM.missing > 1 ? 's have' : ' has'} no close in the source and {thisM.missing > 1 ? 'are' : 'is'} left out of the average.</p>}
        </Card>
        <div className="iv-stack">
          <Card title="Strip averages" sub="Average of the monthly calendar-month averages · Δ is live against the prior settlements">
            <table className="iv-tbl">
              <thead><tr><th>Strip</th><th>Settle</th><th>Live</th><th>Δ</th><th>%</th><th>C$</th></tr></thead>
              <tbody>
                {view.strips.map((s) => (
                  <tr key={s.id}>
                    <td>{s.id}<em>{s.label}</em></td>
                    <td className="mut">{fmt(s.settle, u)}</td>
                    <td>{fmt(s.live, u)}</td>
                    <td><span className={`iv-pill ${sg(s.live - s.settle)}`}>{pmv(s.live - s.settle, u)}</span></td>
                    <td className="mut">{pc((s.live / s.settle - 1) * 100)}</td>
                    <td className="mut">{fmt(cadOf(s.live), u)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Netback data={data} cad={cad} months={months} front={front} />
        </div>
      </div>

      <Card title="Forward months" sub="Each month blends its two prompt contracts by the trading days each one covers, on the NYMEX holiday calendar">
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
        <p className="iv-src-note">{fwd.length} forward months, to the end of the listed curve. C$ at USD/CAD {cad?.toFixed(4) ?? '—'}; one cubic metre is {M3} barrels.</p>
      </Card>

      <Settlements data={data} Card={Card} Seg={Seg} />

      <div className="iv-row iv-row-2">
        <Card title={`Daily settles, ${keyName(cur)}`} sub="Prompt-contract close each settled day, with the running average">
          <DayTable rows={thisM.rows.filter((r) => r.kind === 'settled')} cad={cad} u={u} compact />
        </Card>
        <Card title={`Daily settles, ${keyName(cur - 1)}`} sub={prevM.settledAvg != null ? `Month average ${fmt(prevM.settledAvg, u)} · C$ ${fmt(cadOf(prevM.settledAvg), u)} at today's USD/CAD` : 'Closes for last month are not in the source'}>
          <DayTable rows={prevM.rows.filter((r) => r.kind === 'settled')} cad={cad} u={u} compact />
        </Card>
      </div>

      <Quarters curve={curve} front={view.book} Card={Card} />

      <p className="iv-src-note cme-foot">{cmeOk ? <>Settled days and prior settlements: CME Group official settlements, to {day(st.wti.tradeDate)}. </> : <>CME settlements did not load: settled days use Yahoo&apos;s end-of-day prices, which can differ from the official settlement by a cent or two. </>}
        Live prices: Yahoo Finance contract quotes (NYMEX, about 10 minutes delayed), read every 15 minutes; the front month moves every 3 seconds when the Hyperliquid feed is on.
        Expiry dates follow CME rules and US exchange holidays; a one-off exchange closure is not included. Not investment advice.</p>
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

function Settlements({ data, Card, Seg }) {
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
      sub={cme ? `${st.name} · CME settlement for ${day(st.tradeDate)} · live is Yahoo, about 10 minutes delayed` : `${c?.name || ''} · CME settlements did not load; Yahoo prior closes shown`}
      action={<Seg value={id} onChange={setK} items={keys} />}>
      <div className="cme-scroll cme-days">
        <table className="iv-tbl cme-set">
          <thead><tr><th>Month</th><th>Settle</th><th>Change</th><th>Open</th><th>High</th><th>Low</th><th>Volume</th><th>Open int.</th><th>Live</th><th>Δ vs settle</th><th>Expires</th></tr></thead>
          <tbody>
            {rows.map((r) => {
              const d = r.live != null && r.settle != null ? r.live - r.settle : null
              return (
                <tr key={r.ym}>
                  <td>{r.contract}<em>{r.sym}</em></td>
                  <td>{fmt(r.settle, u)}</td>
                  <td>{r.change == null ? <span className="mut">—</span> : <span className={`iv-pill ${sg(r.change)}`}>{pmv(r.change, u)}</span>}</td>
                  <td className="mut">{fmt(r.open, u)}</td>
                  <td className="mut">{fmt(r.high, u)}</td>
                  <td className="mut">{fmt(r.low, u)}</td>
                  <td className="mut">{r.volume != null ? r.volume.toLocaleString('en-US') : '—'}</td>
                  <td className="mut">{r.oi != null ? r.oi.toLocaleString('en-US') : '—'}</td>
                  <td>{fmt(r.live, u)}</td>
                  <td>{d == null ? <span className="mut">—</span> : <span className={`iv-pill ${sg(d)}`}>{pmv(d, u)}</span>}</td>
                  <td className="mut">{r.expiry ? day(r.expiry) : '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="iv-src-note">{cme ? <>Settle, change, range, volume and open interest: <a href={st.source?.url || data.settlements?.source?.url} target="_blank" rel="noopener noreferrer">CME Group settlements</a>, end of day. </> : 'Open interest needs the CME settlements. '}Live: Yahoo Finance contract quotes.</p>
    </Card>
  )
}

// Every listed WTI month, grouped by quarter
function Quarters({ curve, front, Card }) {
  const u = 'US$/bbl'
  const qs = new Map()
  for (const p of curve.points) {
    const q = Math.floor(p.ym / 3)
    if (!qs.has(q)) qs.set(q, [])
    const c = front.by.get(p.ym)
    qs.get(q).push({ ...p, last: c?.live ?? p.live ?? p.price })
  }
  return (
    <Card title="WTI monthly contracts" sub={`${curve.points.length} listed months, by quarter · last price and change against the prior settlement`}>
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
    </Card>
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
      <header className="iv-card-h"><div><h2>Netback and converter</h2><p>WTI plus the differential, less tolls · kept in this browser</p></div></header>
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
      {wcs && <p className="iv-src-note">The differential starts at the latest monthly WCS–WTI ({wcs[1].toFixed(2)}, {new Date(wcs[0] + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })}). Type your own.</p>}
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
      <p className="iv-src-note">1 MMBtu = {GJ} GJ · 1 MWh = {MWH} MMBtu · 1 m³ = {M3} bbl. FX is live USD/CAD and EUR/USD.</p>
    </section>
  )
}
