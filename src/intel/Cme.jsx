import { Block, Board } from './layout.jsx'
import CurveHistory, { useW } from './CurveHistory.jsx'
import { useMemo, useState } from 'react'
import useNarrow from './useNarrow.js'
import { BookOpen, ChevronDown, Download, Lock } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { deskFor } from '../lib/links.js'
import { fmt } from './TermChart.jsx'
import { cmaForwardSpec, cmaMonthSpec, cmaPathSpec, cmaStripsSpec, settlementsSpec } from './cardExports.js'
import { wtiBook, bookAt, monthDays, forwardMonths, strips, settleTable, contractCode, keyOf, keyName, keyShort, nyNow } from './cme.js'

// CMA view: WTI calendar-month averages (this month day by day, forward months, strips),
// daily settlements and every monthly contract.
// Every figure is live: the front month moves every 3 seconds (Yahoo price moved by Hyperliquid) and
// every other month follows it through the live curve (cme.js liveCurve), so each calendar-month
// average, strip and spread re-prices on every tick.

const M3 = 6.2898 // barrels per cubic metre
const PRODUCTS = [['wti', 'WTI'], ['brent', 'Brent'], ['ng', 'Natural gas']]
const PRODUCTS_ROOT = { wti: 'CL', brent: 'BZ', ng: 'NG' }
const sg = (v) => (v > 0 ? 'up' : v < 0 ? 'dn' : 'fl')
const pmv = (v, u) => (v == null || !isFinite(v) ? '—' : `${v > 0 ? '+' : ''}${fmt(v, u)}`)
const day = (ymd) => new Date(ymd + 'T00:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })
const dshort = (ymd) => new Date(ymd + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const freshQ = (q) => q && !q.stale && q.price != null && q.time && Date.now() - Date.parse(q.time) < 4 * 864e5
const ago = (iso) => { const m = Math.round((Date.now() - Date.parse(iso)) / 6e4); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago` }
const ET = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' })
// how a price was arrived at (cme.js liveCurve)
const BASIS = { live: ['Live', 'On the 3-second feed'], quoted: ['Traded', 'Traded today: its Yahoo price, moved with the front month since'], model: ['Settle + front', 'No trade today: its prior settle, moved with the front month'], interp: ['Interpolated', 'Not a listed month in the data: a straight line between the listed contracts either side'] }
const LiveTag = ({ on }) => (on ? <em className="iv-hl iv-hl-t"><i />Live</em> : null)

export default function Cme({ data, Card, Seg }) {
  const curve = data.futures?.wti, lc = data.curves?.wti
  const live = data.live || {}
  const cad = freshQ(live.cad) ? live.cad.price : data.series.cad_usd?.data?.at(-1)?.[1] ?? null
  const now = nyNow()
  const [y, m] = [+now.ymd.slice(0, 4), +now.ymd.slice(5, 7)]
  const cur = keyOf(y, m)
  const [params, setParams] = useSearchParams()
  const tab = ['month', 'forward', 'settle', 'history'].includes(params.get('tab')) ? params.get('tab') : 'month'
  const setTab = (t) => setParams({ ...Object.fromEntries(params), tab: t }, { replace: true })
  // the explainers for this tab, the most specific (latest written) first
  const learn = deskFor({ view: 'cme', tab }).filter((e) => e.intel === `cme:${tab}` || (tab === 'month' && e.intel === 'cme')).sort((a, b) => b.order - a.order).slice(0, 2)

  const view = useMemo(() => {
    if (!curve?.points?.length || !curve.points[0].hist || !lc) return null
    const book = wtiBook(curve, lc, data.settlements?.wti)
    const fb = data.series.wti_f1?.data
    const thisM = monthDays(book, y, m, fb)
    const pk = cur - 1, prevM = monthDays(book, Math.floor(pk / 12), (pk % 12) + 1, fb)
    const fwd = forwardMonths(book, cur + 1)
    const months = [...(thisM.proj != null ? [{ key: cur, live: thisM.proj, settle: thisM.projSettle, plan: thisM.plan, current: true, basis: lc.hl ? 'live' : 'quoted' }] : []), ...fwd]
    // The projected average is a straight line in the front-month price (every unsettled day is a + b × front),
    // so today's path of the front month gives today's path of the projected average.
    const up = monthDays(bookAt(book, lc.front + 1), y, m, fb).proj
    const slope = thisM.proj != null && up != null ? up - thisM.proj : null
    const src = lc.frontLive?.path || []
    const path = slope == null ? [] : src.filter(([, v]) => v != null).map(([t, v]) => [t, thisM.proj + slope * (lc.toFront(v) - lc.front)])
    return { book, thisM, prevM, fwd, months, strips: strips(months, cur), slope, path }
  }, [curve, lc, data.series.wti_f1, data.settlements, y, m, cur])

  if (!view) return <Card><p className="iv-empty">The WTI contract curve did not load. It comes with the next run of the data job.</p></Card>
  const { thisM, prevM, months } = view
  const u = 'US$/bbl'
  const cadOf = (v) => (v == null || cad == null ? null : v * cad)
  const front = view.book.by.get(view.book.front)

  const TABS = [['month', 'This month'], ['forward', 'Forward'], ['settle', 'Settlements'], ['history', 'History']]
  const split = thisM.rows.findIndex((r) => r.kind !== 'settled' && r.kind !== 'missing')
  const qStrips = view.strips.filter((x) => x.id.startsWith('Q')), yStrips = view.strips.filter((x) => !x.id.startsWith('Q'))
  const lastKey = months.at(-1)?.key
  const firstInterp = months.find((x) => x.basis === 'interp')
  const feed = lc.hl ? 'every month re-prices off the live front, every 3 seconds' : lc.frontLive ? `front month from Yahoo, ${ago(lc.frontLive.time)}; every month re-prices with it` : 'at the last prices read'

  return (
    <div className="iv-stack cme">
      <div className="cme-bar">
        <Seg value={tab} onChange={setTab} items={TABS} />
        <span>{learn.map((e) => <Link key={e.slug} className="cme-learn" to={`/desk/${e.slug}`}><BookOpen size={13} /> {e.title}</Link>)}<LiveTag on={lc.hl} /> USD/CAD {cad?.toFixed(4) ?? '—'} · {feed}</span>
      </div>

      {tab === 'month' && <Board view="cme-month">
        <Block id="tiles" title="Key numbers" span={12}>
        <div className="iv-livegrid iv-livegrid-4">
          <Tile live={lc.hl} label={`${keyName(cur)} average, projected`} v={thisM.proj} u={u} sub={<>C$ {fmt(cadOf(thisM.proj), u)} · {pmv(thisM.proj - thisM.projSettle, u)} vs settle</>} />
          <Tile label="Settled so far" v={thisM.settledAvg} u={u} sub={`${thisM.nSettled} of ${thisM.rows.length} trading days, locked`} />
          <Tile live={lc.hl} label={`Front · ${keyShort(view.book.front)}`} v={front?.live} u={u} sub={<>{pmv(front?.live - front?.settle, u)} vs settle {fmt(front?.settle, u)}</>} />
          <Tile label={`${keyShort(thisM.plan.near)} expires`} v={null} text={day(thisM.plan.expiry)} sub={`${thisM.plan.nNear} days on ${keyShort(thisM.plan.near)}, ${thisM.plan.nNext} on ${keyShort(thisM.plan.next)}`} />
        </div>
        </Block>
        <Block id="month" title="This month" span={12}>
        <Card exp={() => cmaMonthSpec({ cur, thisM, prevM, cad, u })} title={<>WTI calendar-month average, {keyName(cur)} <LiveTag on={lc.hl} /></>} sub="Settled days are locked. Today is the live price. The days still to come are priced at the live curve, so the projected average moves with the market.">
          <MonthChart m={thisM} lc={lc} front={front} today={now.ymd} u={u} />
          <Fold label="Day-by-day table">
            <DayTable rows={thisM.rows} cad={cad} u={u} />
          </Fold>
          <Fold label={`Last month: ${keyName(cur - 1)}${prevM.settledAvg != null ? `, average ${fmt(prevM.settledAvg, u)}` : ''}`}>
            <DayTable rows={prevM.rows.filter((r) => r.kind === 'settled')} cad={cad} u={u} compact />
          </Fold>
        </Card>
        </Block>
        {months.length > 2 && (
          <Block id="shape" title="Curve shape" span={12}>
            <CurveShape months={months} u={u} Card={Card} live={lc.hl} />
          </Block>
        )}
        {view.path.length > 2 && (
          <Block id="path" title="Average today" span={12}>
          <Card title={<>{keyName(cur)} average today <LiveTag on={lc.hl} /></>} exp={() => cmaPathSpec({ cur, path: view.path, projSettle: thisM.projSettle, slope: view.slope, u })}
            sub={`Where the month's projected average has been since midnight New York time, as the front month traded. A US$1.00 move in the front month moves it US$${view.slope.toFixed(2)} now (${thisM.rows.length - thisM.nSettled} of ${thisM.rows.length} days still open).`}>
            <LineChart unit={u} h={240} labels={view.path.map(([t]) => ET.format(new Date(t)))} mark={view.path.length - 1}
              series={[{ name: 'Projected average', cls: 'a', values: view.path.map(([, v]) => v) }, { name: 'At the prior settlements', cls: 'b', dash: true, values: view.path.map(() => thisM.projSettle) }]} />
          </Card>
          </Block>
        )}
      </Board>}

      {tab === 'forward' && <Board view="cme-forward">
        <Block id="forward" title="Forward averages" span={12}>
        <Card exp={() => cmaForwardSpec({ months, cad, u })} title={<>Forward calendar-month averages <LiveTag on={lc.hl} /></>} sub={`${months.length} months, to ${lastKey != null ? keyName(lastKey) : '—'} · each month blends its two prompt contracts by trading days, at live prices`}>
          <LineChart unit={u} labels={months.map((x) => keyShort(x.key))}
            series={[{ name: 'Live', cls: 'a', values: months.map((x) => x.live) }, { name: 'Prior settle', cls: 'b', dash: true, values: months.map((x) => x.settle) }]} />
          <Fold label={`Month-by-month table, ${months.length} months`}>
            <div className="cme-scroll cme-days">
              <table className="iv-tbl cme-fwd">
                <thead><tr><th>Month</th><th>Prices off</th><th>Settle</th><th>Live</th><th>Δ</th><th>Priced</th><th>C$/bbl</th><th>C$/m³</th></tr></thead>
                <tbody>
                  {months.map((x) => (
                    <tr key={x.key} className={x.current ? 'cur' : ''}>
                      <td>{keyName(x.key)}{x.current && <em>this month, settled days included</em>}<small className="cme-mix-s">{keyShort(x.plan.near)} × {x.plan.nNear} · {keyShort(x.plan.next)} × {x.plan.nNext}</small></td>
                      <td className="mut cme-mix">{keyShort(x.plan.near)} × {x.plan.nNear} · {keyShort(x.plan.next)} × {x.plan.nNext}</td>
                      <td className="mut">{fmt(x.settle, u)}</td>
                      <td>{fmt(x.live, u)}</td>
                      <td><span className={`iv-pill ${sg(Math.round((x.live - x.settle) * 100))}`}>{pmv(x.live - x.settle, u)}</span></td>
                      <td><span className={`iv-pill sm cme-b-${x.basis}`} title={BASIS[x.basis]?.[1]}>{BASIS[x.basis]?.[0]}</span></td>
                      <td className="mut">{fmt(cadOf(x.live), u)}</td>
                      <td className="mut">{fmt(cadOf(x.live) == null ? null : cadOf(x.live) * M3, u)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Fold>
          <p className="iv-src-note">Traded: both contracts traded today. Settle + front: a contract with no trade today is its prior settle moved by its own sensitivity to the front month (the slope of its daily settle changes on the front month's, about three months).{firstInterp ? ` From ${keyName(firstInterp.key)} only some months are listed in the data; the months between them are a straight line between the listed contracts.` : ''}</p>
        </Card>
        </Block>
        <Block id="strips" title="Strip averages" span={12}>
        <Card exp={() => cmaStripsSpec({ strips: [...yStrips, ...qStrips], cad, u })} title={<>Strip averages <LiveTag on={lc.hl} /></>} sub="The one price a strip locks in for a block of months · live against the prior settlements">
          <div className="cme-strips">
            {[...yStrips, ...qStrips].map((x) => {
              const d = x.live - x.settle
              return (
                <div key={x.id} className="cme-strip">
                  <em>{x.id}</em>
                  <b>{fmt(x.live, u)}</b>
                  <span className={`iv-pill sm ${sg(Math.round(d * 100))}`}>{pmv(d, u)}</span>
                  <small>C$ {fmt(cadOf(x.live), u)}</small>
                </div>
              )
            })}
          </div>
          <StripBars rows={qStrips.slice(0, 8)} u={u} />
        </Card>
        </Block>
      </Board>}

      {tab === 'history' && <CurveHistory Card={Card} Seg={Seg} />}
      {tab === 'settle' && <Settlements data={data} Card={Card} Seg={Seg} book={view.book} />}
    </div>
  )
}

// The month in one chart: locked settles, today live (with the session's range and the prior settle),
// the days still to come at live prices, and the average so far running into the projected average.
function MonthChart({ m, lc, front, today, u }) {
  const [hov, setHov] = useState(null)
  const narrow = useNarrow()
  const rows = m.rows, n = rows.length
  const ti = rows.findIndex((r) => r.kind !== 'settled' && r.kind !== 'missing') // first open day: today, or the next session
  const priced = rows.filter((r) => r.v != null)
  if (priced.length < 2) return <p className="iv-empty">Not enough prices to draw.</p>
  const t = ti >= 0 ? rows[ti] : null
  const isToday = t?.d === today
  // today's range and prior settle, when the live quote is the contract that prices today
  const q = lc.frontLive, onFront = t && lc.anchor && lc.anchor.ym === t.key
  const hi = isToday && onFront && q?.high != null ? Math.max(q.high, t.v) : null, lo = isToday && onFront && q?.low != null ? Math.min(q.low, t.v) : null
  const prevSettle = t ? (t.key === front?.ym ? front.settle : lc.by.get(t.key)?.settle) ?? null : null
  const roll = rows.findIndex((r) => r.key !== m.plan.near)
  const tiny = narrow && window.innerWidth < 360
  const W = narrow ? (tiny ? 500 : 600) : 1100, H = narrow ? (tiny ? 360 : 380) : 400, P = { l: 14, r: narrow ? 120 : 150, t: 34, b: 40 }
  const all = [...priced.flatMap((r) => [r.v, r.avg]), hi, lo, prevSettle, m.settledAvg, m.proj].filter((v) => v != null)
  const mn = Math.min(...all), mx = Math.max(...all), pad = (mx - mn) * 0.12 || 1
  const step = (W - P.l - P.r) / n
  const x = (i) => P.l + step * (i + 0.5)
  const y = (v) => P.t + (1 - (v - mn + pad) / (mx - mn + 2 * pad)) * (H - P.t - P.b)
  const line = (f, from, to) => { let d = '', pen = false; for (let i = Math.max(0, from); i < Math.min(n, to); i++) { const v = f(rows[i]); if (v == null) { pen = false; continue } d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`; pen = true } return d }
  const end = ti < 0 ? n : ti
  const last = rows[n - 1]
  // labels at the right edge, kept apart
  const tags = [
    { k: 'avg', cls: 'b', top: ti < 0 ? (narrow ? 'Month avg' : 'Month average') : (narrow ? 'Proj. avg' : 'Projected average'), v: last.avg },
    ...(ti >= 0 && last.v != null ? [{ k: 'px', cls: 'a', top: `${last.contract} live`, v: last.v }] : []),
  ].map((g) => ({ ...g, y: y(g.v) })).sort((p, q2) => p.y - q2.y)
  const gap = narrow ? 48 : 34
  if (tags[1] && tags[1].y - tags[0].y < gap) { const mid = (tags[0].y + tags[1].y) / 2; tags[0].y = mid - gap / 2; tags[1].y = mid + gap / 2 }
  const move = (e) => { const r = e.currentTarget.getBoundingClientRect(); const fx = ((e.clientX - r.left) / r.width) * W; setHov(Math.max(0, Math.min(n - 1, Math.floor((fx - P.l) / step)))) }
  const dnum = (d) => +d.slice(8)
  const h = hov != null ? rows[hov] : null
  const KINDS = { settled: 'Settled, locked', 'live front': hov === ti && isToday ? 'Today, live' : 'Projected at the live price', 'next contract': 'Projected at the live price', missing: 'No close in the data' }
  return (
    <div className="cme-chart cme-month">
      <div className="cme-legend">
        <span><i className="a" /><b className="cme-k-dot" />Settled, locked</span>
        <span><b className="cme-k-live" />{isToday ? 'Today, live' : 'Next session, live'}</span>
        <span><i className="a dash" />Days to come, at live prices</span>
        <span><i className="b" />Average so far</span>
        <span><i className="b dash" />Projected average</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Calendar-month average: settled days, today's live price and the projected days" onMouseMove={move} onMouseLeave={() => setHov(null)} onTouchStart={(e) => e.touches[0] && move({ currentTarget: e.currentTarget, clientX: e.touches[0].clientX })}>
        {ti >= 0 && <rect x={P.l + step * (ti + 1)} y={P.t} width={Math.max(0, step * (n - ti - 1))} height={H - P.t - P.b} className="zone-proj" />}
        {ti >= 0 && <rect x={P.l + step * ti} y={P.t} width={step} height={H - P.t - P.b} className="zone-today" />}
        {[0, 1 / 3, 2 / 3, 1].map((f) => { const v = mn - pad + f * (mx - mn + 2 * pad); return <g key={f}><line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} className="grid" /><text x={P.l + 4} y={f === 1 ? y(v) + 18 : y(v) - 5} className="ax">{fmt(v, u)}</text></g> })}
        {end > 0 && <text x={P.l + (step * end) / 2} y={P.t - 12} className="zone-l" textAnchor="middle">{end} settled</text>}
        {ti >= 0 && <text x={x(ti)} y={P.t - 12} className="zone-l on" textAnchor="middle">{isToday ? 'Today' : 'Next'}</text>}
        {ti >= 0 && n - ti - 1 > 1 && <text x={P.l + step * (ti + 1) + (step * (n - ti - 1)) / 2} y={P.t - 12} className="zone-l" textAnchor="middle">{n - ti - 1} to come, projected</text>}
        {roll > 0 && roll > ti && <g><line x1={P.l + step * roll} x2={P.l + step * roll} y1={P.t} y2={H - P.b} className="split" /><text x={P.l + step * roll + 6} y={P.t + 18} className="ax">{keyShort(m.plan.next)} from here</text></g>}
        {m.settledAvg != null && end > 1 && <g><line x1={P.l} x2={P.l + step * end} y1={y(m.settledAvg)} y2={y(m.settledAvg)} className="ref" /></g>}
        {/* average: solid through the settled days, dashed into the projection */}
        <path d={line((r) => r.avg, 0, end)} className="ln b" />
        {ti >= 0 && <path d={line((r) => r.avg, Math.max(0, ti - 1), n)} className="ln b dash" />}
        {/* daily price: solid settles, dashed from the last settle through today and the days to come */}
        <path d={line((r) => r.v, 0, end)} className="ln a" />
        {ti >= 0 && <path d={line((r) => r.v, Math.max(0, ti - 1), n)} className="ln a dash thin" />}
        {rows.map((r, i) => (i < end && r.v != null ? <circle key={r.d} cx={x(i)} cy={y(r.v)} r="4.5" className="dot a" /> : null))}
        {rows.map((r, i) => (i > ti && ti >= 0 && r.v != null ? <circle key={r.d} cx={x(i)} cy={y(r.v)} r="3" className="dot-o" /> : null))}
        {hi != null && lo != null && <g className="rng"><line x1={x(ti)} x2={x(ti)} y1={y(hi)} y2={y(lo)} /><line x1={x(ti) - 7} x2={x(ti) + 7} y1={y(hi)} y2={y(hi)} /><line x1={x(ti) - 7} x2={x(ti) + 7} y1={y(lo)} y2={y(lo)} /></g>}
        {isToday && prevSettle != null && <line x1={x(ti) - step * 0.4} x2={x(ti) + step * 0.4} y1={y(prevSettle)} y2={y(prevSettle)} className="prev" />}
        {t?.v != null && <g className="cme-mark"><circle cx={x(ti)} cy={y(t.v)} r="11" className="halo" /><circle cx={x(ti)} cy={y(t.v)} r="6" className="dot live" /></g>}
        {tags.map((g) => <g key={g.k}><line x1={x(n - 1) + 6} x2={W - P.r + 10} y1={y(g.v)} y2={g.y} className={`lead ${g.cls}`} /><text x={W - P.r + 14} y={g.y - 3} className="tag-t">{g.top}</text><text x={W - P.r + 14} y={g.y + 14} className={`tag-v ${g.cls}`}>{fmt(g.v, u)}</text></g>)}
        {rows.map((r, i) => (narrow && i !== ti && (i % 2 || Math.abs(i - ti) === 1)) ? null : <text key={r.d} x={x(i)} y={H - 16} className={`ax${i === ti ? ' on' : ''}`} textAnchor="middle">{dnum(r.d)}</text>)}
        {hov != null && <line x1={x(hov)} x2={x(hov)} y1={P.t} y2={H - P.b} className="cross" />}
      </svg>
      <div className="cme-month-key">
        {t?.v != null && <span className="live"><em>{isToday ? 'Today, live' : 'Next session, live'} · {t.contract}</em><b>{fmt(t.v, u)}</b>{prevSettle != null && <small className={sg(Math.round((t.v - prevSettle) * 100))}>{pmv(t.v - prevSettle, u)} vs settle {fmt(prevSettle, u)}</small>}</span>}
        {hi != null && lo != null && <span><em>Today's range</em><b>{fmt(lo, u)} – {fmt(hi, u)}</b></span>}
        <span><em>Settled average, {m.nSettled} {m.nSettled === 1 ? 'day' : 'days'}</em><b>{fmt(m.settledAvg, u)}</b></span>
        <span><em>Projected month average</em><b>{fmt(m.proj, u)}</b>{m.projSettle != null && <small className={sg(Math.round((m.proj - m.projSettle) * 100))}>{pmv(m.proj - m.projSettle, u)} vs settles</small>}</span>
      </div>
      {h && (
        <div className="cme-tip" style={{ left: `${Math.min(74, Math.max(2, (x(hov) / W) * 100))}%` }}>
          <b>{day(h.d)}</b>
          <span>{KINDS[h.kind]}<em>{h.contract}</em></span>
          <span><i className="a" />Price<em>{fmt(h.v, u)}</em></span>
          <span><i className="b" />{h.kind === 'settled' ? 'Average so far' : 'Average, projected'}<em>{fmt(h.avg, u)}</em></span>
        </div>
      )}
    </div>
  )
}

// A table tucked behind a toggle
// The shape of the forward calendar-month averages: each month minus the month after it.
// Above zero the near month is dearer (backwardation); below zero the curve slopes upward.
function CurveShape({ months, u, Card, live }) {
  const ms = months.slice(0, 13)
  const bars = ms.slice(0, -1).map((x, i) => ({ id: `${keyShort(x.key)} – ${keyShort(ms[i + 1].key)}`, lab: keyShort(x.key), v: x.live - ms[i + 1].live, s: x.settle - ms[i + 1].settle }))
  const max = Math.max(0.05, ...bars.map((b) => Math.abs(b.v)))
  const gap = (n) => (ms[n] ? ms[0].live - ms[n].live : null)
  const total = gap(ms.length - 1)
  const word = (v) => (v > 0.005 ? 'Backwardation' : v < -0.005 ? 'Upward sloping' : 'Flat')
  const tiles = [['M1 – M2', gap(1)], ['M1 – M6', gap(5)], [`M1 – M${ms.length}`, total]].filter(([, v]) => v != null)
  return (
    <Card title={<>Curve shape: {word(total).toLowerCase()} <LiveTag on={live} /></>} noExport
      sub={`Each calendar-month average minus the month after it, ${keyShort(ms[0].key)} to ${keyShort(ms.at(-1).key)}. Above the line the near month is dearer (backwardation); below it the curve slopes upward.`}>
      <div className="cme-strips">
        {tiles.map(([k, v]) => (
          <div key={k} className="cme-strip"><em>{k}</em><b>{pmv(v, u)}</b><span className={`iv-pill sm cme-shape-${v > 0.005 ? 'b' : v < -0.005 ? 'u' : 'f'}`}>{word(v)}</span></div>
        ))}
      </div>
      <ShapeCurve ms={ms} u={u} />
      <h4 className="cme-shape-h">Month-on-month spread</h4>
      <div className={`cme-shape${bars.some((b) => b.v < 0) ? '' : ' no-dn'}${bars.some((b) => b.v > 0) ? '' : ' no-up'}`} role="img" aria-label={`Month-on-month spreads of the WTI calendar-month average. ${word(total)}: ${keyShort(ms[0].key)} is ${fmt(Math.abs(total), u)} ${total >= 0 ? 'above' : 'below'} ${keyShort(ms.at(-1).key)}.`}>
        {bars.map((b) => (
          <div key={b.id} className="cme-shape-c" title={`${b.id}: ${pmv(b.v, u)} (${word(b.v)}); at the prior settlements ${pmv(b.s, u)}`}>
            <div className="cme-shape-up">{b.v > 0 && <><small>{pmv(b.v, u)}</small><i style={{ height: `${(b.v / max) * 100}%` }} /></>}</div>
            <div className="cme-shape-dn">{b.v < 0 && <><i style={{ height: `${(-b.v / max) * 100}%` }} /><small>{pmv(b.v, u)}</small></>}</div>
            <span>{b.lab}</span>
          </div>
        ))}
      </div>
      <p className="cme-hnote"><i className="cme-shape-k b" /> Red, backwardation: the near month is above the next <i className="cme-shape-k u" /> Green, upward sloping: the near month is below the next <i className="cme-shape-k s" /> Dashed: the curve at the prior settlements</p>
    </Card>
  )
}

// The curve itself: each leg red where it falls to the next month (backwardation), green where it rises.
function ShapeCurve({ ms, u }) {
  const [box, W] = useW(), nar = W < 640, H = nar ? 240 : 300, L = nar ? 8 : 30, R = nar ? 50 : 70, T = 34, B = 34
  const all = ms.flatMap((x) => [x.live, x.settle]).filter((v) => v != null)
  const lo0 = Math.min(...all), hi0 = Math.max(...all), pad = Math.max(0.2, (hi0 - lo0) * 0.12), lo = lo0 - pad, hi = hi0 + pad
  const X = (i) => L + (i * (W - L - R)) / (ms.length - 1), Y = (v) => T + ((hi - v) / (hi - lo)) * (H - T - B)
  const ticks = [0, 1, 2, 3].map((k) => lo0 + ((hi0 - lo0) * k) / 3)
  const cls = (a, b) => (a - b > 0.005 ? 'b' : a - b < -0.005 ? 'u' : 'f')
  const total = ms[0].live - ms.at(-1).live
  return (
    <svg ref={box} className="cme-curve" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Forward calendar-month averages, ${keyShort(ms[0].key)} ${fmt(ms[0].live, u)} to ${keyShort(ms.at(-1).key)} ${fmt(ms.at(-1).live, u)}`}>
      {ticks.map((v) => <g key={v}><line className="cme-curve-g" x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} /><text className="cme-curve-t" x={W - R + 10} y={Y(v) + 4}>{fmt(v, u)}</text></g>)}
      <path className={`cme-curve-a ${cls(ms[0].live, ms.at(-1).live)}`} d={`M${X(0)},${H - B} ${ms.map((x, i) => `L${X(i)},${Y(x.live)}`).join(' ')} L${X(ms.length - 1)},${H - B} Z`} />
      <path className="cme-curve-s" d={ms.map((x, i) => `${i ? 'L' : 'M'}${X(i)},${Y(x.settle)}`).join(' ')} />
      {ms.slice(0, -1).map((x, i) => <line key={x.key} className={`cme-curve-l ${cls(x.live, ms[i + 1].live)}`} x1={X(i)} y1={Y(x.live)} x2={X(i + 1)} y2={Y(ms[i + 1].live)} />)}
      {ms.map((x, i) => (
        <g key={x.key}>
          <circle className={`cme-curve-d ${cls(ms[Math.max(0, i - 1)].live, ms[Math.min(ms.length - 1, Math.max(1, i))].live)}`} cx={X(i)} cy={Y(x.live)} r={nar ? 3.5 : 5}><title>{`${keyName(x.key)}: ${fmt(x.live, u)} (prior settle ${fmt(x.settle, u)})`}</title></circle>
          {(i === 0 || i === ms.length - 1 || (i === 6 && !nar)) && <text className="cme-curve-v" x={X(i)} y={Y(x.live) - 12} textAnchor="middle">{fmt(x.live, u)}</text>}
          {i % (nar ? 3 : 2) === 0 && <text className="cme-curve-t" x={X(i)} y={H - 12} textAnchor="middle">{keyShort(x.key)}</text>}
        </g>
      ))}
      <text className="cme-curve-n" x={L} y={16}>{nar ? '' : total > 0.005 ? `Backwardated: ${keyShort(ms[0].key)} is ${fmt(total, u)} above ${keyShort(ms.at(-1).key)}` : total < -0.005 ? `Upward sloping: ${keyShort(ms[0].key)} is ${fmt(-total, u)} below ${keyShort(ms.at(-1).key)}` : 'Flat curve'}</text>
    </svg>
  )
}

function Fold({ label, children }) {
  return <details className="cme-fold"><summary>{label}<ChevronDown size={16} /></summary>{children}</details>
}

// Line chart on one axis: up to two series, hover for values. split: index where projected days start.
// mark: index of the live point (a pulsing dot on the first series).
function LineChart({ labels, series, unit, split, splitLabel, mark, h = 300 }) {
  const [hov, setHov] = useState(null)
  const narrow = useNarrow()
  const W = narrow ? 560 : 1100, P = { l: 12, r: 64, t: 16, b: 30 }
  const vals = series.flatMap((x) => x.values).filter((v) => v != null)
  if (vals.length < 2) return <p className="iv-empty">Not enough prices to draw.</p>
  const lo = Math.min(...vals), hi = Math.max(...vals), pad = (hi - lo) * 0.15 || 1
  const n = labels.length
  const x = (i) => P.l + (n > 1 ? i / (n - 1) : 0.5) * (W - P.l - P.r)
  const y = (v) => P.t + (1 - (v - lo + pad) / (hi - lo + 2 * pad)) * (h - P.t - P.b)
  const path = (vs, from = 0, to = n) => { let d = '', pen = false; for (let i = from; i < to; i++) { if (vs[i] == null) { pen = false; continue } d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(vs[i]).toFixed(1)}`; pen = true } return d }
  const step = Math.max(1, Math.ceil(n / (narrow ? 4 : 8)))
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
        {labels.map((l, i) => (i % step === 0 ? <text key={i} x={x(i)} y={h - 8} className="ax" textAnchor={i === 0 ? 'start' : i + step >= n ? 'end' : 'middle'}>{narrow ? String(l).replace(':00 ', ' ') : l}</text> : null))}
        {mark != null && series[0].values[mark] != null && <g className="cme-mark"><circle cx={x(mark)} cy={y(series[0].values[mark])} r="9" className="halo" /><circle cx={x(mark)} cy={y(series[0].values[mark])} r="4.5" className={`dot ${series[0].cls}`} /></g>}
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

function Tile({ label, v, u, text, sub, live }) {
  return (
    <div className="au-card iv-livecard cme-tile">
      <span className="iv-kpi-top"><b>{label}</b>{live && <em className="iv-hl"><i />Live</em>}</span>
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
        <thead><tr><th>Day</th><th>Contract</th><th>Price</th>{!compact && <th className="ph-x">Basis</th>}<th>Running avg</th><th>C$</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.d} className={r.kind === 'settled' ? 'set' : 'proj'}>
              <td>{r.kind === 'settled' && <Lock size={11} className="cme-lock" aria-label="Settled" />}{day(r.d)}</td>
              <td className="mut">{r.contract}</td>
              <td>{fmt(r.v, u)}</td>
              {!compact && <td className="ph-x"><span className={`iv-pill sm ${r.kind === 'settled' ? 'fl' : 'cme-proj'}`}>{KIND[r.kind]}</span></td>}
              <td>{fmt(r.avg, u)}</td>
              <td className="mut">{fmt(r.v == null || cad == null ? null : r.v * cad, u)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// Daily settlements for every listed month: NYMEX's settlement prices, with the days before and the live price.
// CME's own settlement feed is used when the data job has it (it needs a licence); otherwise the settlement
// prices are the contracts' daily closes as Yahoo Finance carries them.
// One product's settlement table: CME's file when the data job has it, else the Yahoo closes
function settleData(data, id) {
  const c = data.futures?.[id], u = c?.unit || (id === 'ng' ? 'US$/MMBtu' : 'US$/bbl')
  const st = data.settlements?.[id], lc = data.curves?.[id]
  const cme = Boolean(st?.rows?.length && !st.stale)
  const tbl = settleTable(c, 6)
  const liveOf = (ym) => lc?.by.get(ym)?.live ?? null
  const basisOf = (ym) => lc?.by.get(ym)?.basis ?? null
  const rows = cme
    ? st.rows.map((r) => ({ ...r, contract: keyName(r.ym), by: tbl.rows.find((x) => x.ym === r.ym)?.by, expiry: c?.points?.find((p) => p.ym === r.ym)?.expiry }))
    : tbl.rows
  const tradeDate = cme ? st.tradeDate : tbl.tradeDate
  const prior = tbl.days.filter((d) => d < tradeDate).slice(-4).reverse()
  return { id, c, u, st, lc, cme, rows, tradeDate, prior, liveOf, basisOf, name: PRODUCTS.find(([k]) => k === id)?.[1] || id }
}

function Settlements({ data, Card, Seg, book }) {
  const keys = PRODUCTS.filter(([k]) => data.futures?.[k]?.points?.length || data.settlements?.[k]?.rows?.length)
  const [k, setK] = useState('wti')
  const id = keys.some(([x]) => x === k) ? k : keys[0]?.[0]
  if (!id) return null
  const { c, u, st, lc, cme, rows, tradeDate, prior, liveOf } = settleData(data, id)
  if (!rows.length || !tradeDate) return <Card title="Settlements"><p className="iv-empty">No settlement prices yet. They come with the next run of the data job.</p></Card>
  // the workbook carries every product, the one on screen first
  const exp = () => settlementsSpec([id, ...keys.map(([x]) => x).filter((x) => x !== id)].map((x) => settleData(data, x)).filter((x) => x.rows.length && x.tradeDate))
  const csv = () => {
    const head = ['Contract', 'Code', `Settle ${tradeDate}`, 'Change', ...prior.map((d) => `Settle ${d}`), 'Open', 'High', 'Low', 'Volume', ...(cme ? ['Open interest'] : []), 'Last trading day']
    const lines = rows.map((r) => [r.contract, contractCode(PRODUCTS_ROOT[id], r.ym), r.settle, r.change == null ? '' : +r.change.toFixed(4), ...prior.map((d) => r.by?.get(d) ?? ''), r.open ?? '', r.high ?? '', r.low ?? '', r.volume ?? '', ...(cme ? [r.oi ?? ''] : []), r.expiry ?? ''].join(','))
    const url = URL.createObjectURL(new Blob([[head.join(','), ...lines].join('\n')], { type: 'text/csv' }))
    const a = document.createElement('a'); a.href = url; a.download = `${PRODUCTS_ROOT[id]}-settlements-${tradeDate}.csv`; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <Card title={<>Daily settlements <LiveTag on={lc?.hl} /></>} exp={exp}
      sub={`${c?.name || st?.name || ''} · settlement for ${day(tradeDate)} · ${rows.length} months`}
      action={<Seg value={id} onChange={setK} items={keys} />}>
      <LineChart unit={u} h={260} labels={rows.map((r) => keyShort(r.ym))}
        series={[{ name: 'Live', cls: 'a', values: rows.map((r) => liveOf(r.ym) ?? r.settle) }, { name: `Settle, ${dshort(tradeDate)}`, cls: 'b', dash: true, values: rows.map((r) => r.settle) }]} />
      <div className="cme-scroll cme-days">
        <table className="iv-tbl cme-set">
          <thead><tr><th>Month</th><th className="nw">Settle<em>{dshort(tradeDate)}</em></th><th>Change</th><th>Live</th><th>Δ vs settle</th>{prior.map((d) => <th key={d} className="mut ph-x">{dshort(d)}</th>)}<th className="ph-x">Open</th><th className="ph-x">High</th><th className="ph-x">Low</th><th className="ph-x">Volume</th>{cme && <th className="ph-x">Open int.</th>}<th className="ph-x">Last trading day</th></tr></thead>
          <tbody>
            {rows.map((r) => {
              const lv = liveOf(r.ym), d = lv != null && r.settle != null ? lv - r.settle : null, basis = lc?.by.get(r.ym)?.basis
              return (
                <tr key={r.ym}>
                  <td>{r.contract}<em>{contractCode(PRODUCTS_ROOT[id], r.ym)}</em></td>
                  <td><b>{fmt(r.settle, u)}</b></td>
                  <td>{r.change == null ? <span className="mut">—</span> : <span className={`iv-pill ${sg(Math.round(r.change * 1e4))}`}>{pmv(r.change, u)}</span>}</td>
                  <td title={BASIS[basis]?.[1]}>{fmt(lv, u)}</td>
                  <td>{d == null ? <span className="mut">—</span> : <span className={`iv-pill ${sg(Math.round(d * 1e4))}`}>{pmv(d, u)}</span>}</td>
                  {prior.map((dd) => <td key={dd} className="mut ph-x">{fmt(r.by?.get(dd) ?? null, u)}</td>)}
                  <td className="mut ph-x">{fmt(r.open, u)}</td>
                  <td className="mut ph-x">{fmt(r.high, u)}</td>
                  <td className="mut ph-x">{fmt(r.low, u)}</td>
                  <td className="mut ph-x">{r.volume != null ? r.volume.toLocaleString('en-US') : '—'}</td>
                  {cme && <td className="mut ph-x">{r.oi != null ? r.oi.toLocaleString('en-US') : '—'}</td>}
                  <td className="mut ph-x">{r.expiry ? day(r.expiry) : '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="cme-setfoot">
        <p className="iv-src-note">{cme
          ? <>Official CME Group settlements for {day(tradeDate)}.</>
          : <>End-of-day NYMEX contract prices from Yahoo Finance, which track the official CME settlement and can differ from it by a cent or two. A day is added once its session has closed (5 p.m. New York). Open, high, low and volume are that session's, where the month traded. Open interest is not in this feed.</>}</p>
        <button type="button" className="iv-link" data-noexport onClick={csv}><Download size={14} /> Download CSV</button>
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
