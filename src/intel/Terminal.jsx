import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download, LogOut, Search } from 'lucide-react'
import { useAuth } from './auth.jsx'
import IntelMark from './IntelMark.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'
import TermChart, { Spark, fmt } from './TermChart.jsx'

// Polygon Intel terminal: a quote monitor (left), one working chart with its
// statistics and history (centre), and the physical balance — egress and
// storage — on the right. Data: public/data/dashboard.json (npm run data).

const MONITOR = [
  { group: 'Crude', rows: [
    { id: 'wti', code: 'WTI', name: 'WTI Cushing', note: 'Spot' },
    { id: 'brent', code: 'BRENT', name: 'Brent', note: 'Spot' },
    { id: 'wcs', code: 'WCS', name: 'WCS Hardisty', note: 'Monthly avg' },
  ] },
  { group: 'Spreads', rows: [
    { id: 'wcs_wti', code: 'WCS-WTI', name: 'WCS – WTI', note: 'Heavy diff, monthly' },
    { id: 'brent_wti', code: 'BRT-WTI', name: 'Brent – WTI', note: 'Export arb' },
    { id: 'crack_321', code: '3-2-1', name: '3-2-1 crack', note: 'NYH vs WTI' },
  ] },
  { group: 'Gas', rows: [
    { id: 'henry_hub', code: 'HH', name: 'Henry Hub', note: 'Spot' },
    { id: 'ab_gas', code: 'AB GAS', name: 'Alberta gas', note: 'Ref price, monthly' },
  ] },
  { group: 'Power and FX', rows: [
    { id: 'aeso_pool', code: 'AESO', name: 'AB pool price', note: 'Daily avg' },
    { id: 'cad_usd', code: 'USDCAD', name: 'USD/CAD', note: 'Noon' },
  ] },
]
const PIPES = [
  { id: 'tmx', code: 'TMX', name: 'Trans Mountain', note: 'Westridge, system' },
  { id: 'mainline', code: 'MAINLINE', name: 'Enbridge Mainline', note: 'Ex-Gretna' },
  { id: 'keystone', code: 'KEYSTONE', name: 'Keystone', note: 'Haskett' },
]
const ALL = [...MONITOR.flatMap((g) => g.rows), ...PIPES.map((p) => ({ ...p, pipe: true }))]

const RANGES = [['1M', 1], ['3M', 3], ['6M', 6], ['1Y', 12], ['2Y', 24], ['MAX', 0]]

const back = (iso, months) => {
  const d = new Date(iso + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() - months)
  return d.toISOString().slice(0, 10)
}
const cut = (data, months, monthly) => {
  if (!data?.length || !months) return data || []
  const m = monthly ? Math.max(months, 12) : months
  const from = back(data[data.length - 1][0], m)
  return data.filter(([d]) => d >= from)
}
const at = (data, iso) => { let v = null; for (const p of data) { if (p[0] <= iso) v = p[1]; else break } return v }
const sign = (v) => (v > 0 ? 'up' : v < 0 ? 'dn' : 'fl')
const pm = (v, unit) => (v == null ? '—' : `${v > 0 ? '+' : ''}${fmt(v, unit)}`)
const pct = (v) => (v == null || !isFinite(v) ? '—' : `${v > 0 ? '+' : ''}${v.toFixed(2)}%`)
const dfmt = (iso, monthly) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', monthly ? { month: 'short', year: 'numeric', timeZone: 'UTC' } : { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })

function quote(s) {
  if (!s?.data?.length) return null
  const d = s.data
  const last = d[d.length - 1]
  const prev = d.length > 1 ? d[d.length - 2] : null
  const chg = prev ? last[1] - prev[1] : null
  return { last, chg, chgPct: prev && prev[1] ? (chg / Math.abs(prev[1])) * 100 : null, monthly: s.freq === 'monthly' }
}

export default function Terminal() {
  const { user, signOut } = useAuth()
  const [params, setParams] = useSearchParams()
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)
  const [range, setRange] = useState('1Y')
  const [q, setQ] = useState('')
  const [qOpen, setQOpen] = useState(false)
  const qRef = useRef(null)
  const sel = ALL.find((x) => x.id === params.get('s')) || ALL[0]
  const select = (id) => setParams({ s: id }, { replace: true })

  useEffect(() => {
    fetch('/data/dashboard.json').then((r) => (r.ok ? r.json() : Promise.reject())).then(setData).catch(() => setFailed(true))
  }, [])

  // keyboard: "/" opens search, up/down walks the monitor
  useEffect(() => {
    const ids = ALL.map((x) => x.id)
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT') return
      if (e.key === '/') { e.preventDefault(); qRef.current?.focus(); setQOpen(true) }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const i = ids.indexOf(sel.id) + (e.key === 'ArrowDown' ? 1 : -1)
        if (ids[i]) select(ids[i])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const matches = useMemo(() => {
    const t = q.trim().toLowerCase()
    return t ? ALL.filter((x) => (x.code + ' ' + x.name + ' ' + x.note).toLowerCase().includes(t)) : ALL
  }, [q])

  const updated = data && new Date(data.generated).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Edmonton', timeZoneName: 'short' })

  // the selected instrument
  const view = useMemo(() => {
    if (!data) return null
    const months = RANGES.find((r) => r[0] === range)[1]
    if (sel.pipe) {
      const flow = data.series[`${sel.id}_flow`], cap = data.series[`${sel.id}_cap`]
      if (!flow || !cap) return { missing: true }
      const lf = flow.data[flow.data.length - 1]
      const c = at(cap.data, lf[0])
      const prev = flow.data[flow.data.length - 2]
      return {
        s: flow, unit: 'kb/d', monthly: true, last: lf, chg: prev ? lf[1] - prev[1] : null, chgPct: prev ? ((lf[1] - prev[1]) / prev[1]) * 100 : null,
        lines: [
          { key: 'cap', name: 'Capacity', ref: true, data: cut(cap.data, months, true).filter(([d]) => d >= cut(flow.data, months, true)[0]?.[0]) },
          { key: 'flow', name: 'Throughput', data: cut(flow.data, months, true) },
        ],
        extra: [{ k: 'Capacity', v: `${fmt(c, 'kb/d')} kb/d` }, { k: 'Utilisation', v: `${((lf[1] / c) * 100).toFixed(1)}%` }, { k: 'Spare', v: `${fmt(c - lf[1], 'kb/d')} kb/d` }],
        sources: [flow, cap],
      }
    }
    const s = data.series[sel.id]
    if (!s?.data?.length) return { missing: true }
    const qt = quote(s)
    const yr = s.data.filter(([d]) => d >= back(qt.last[0], 12)).map((p) => p[1])
    const hi = Math.max(...yr), lo = Math.min(...yr), avg = yr.reduce((a, b) => a + b, 0) / yr.length
    const ago = (m) => { const v = at(s.data, back(qt.last[0], m)); return v == null ? null : qt.last[1] - v }
    return {
      s, unit: s.unit, monthly: qt.monthly, last: qt.last, chg: qt.chg, chgPct: qt.chgPct,
      lines: [{ key: s.id, name: sel.name, data: cut(s.data, months, qt.monthly) }],
      hi, lo, avg, pos: hi > lo ? (qt.last[1] - lo) / (hi - lo) : 0.5,
      extra: [{ k: qt.monthly ? '3M chg' : '1M chg', v: pm(ago(qt.monthly ? 3 : 1), s.unit), c: sign(ago(qt.monthly ? 3 : 1)) }, { k: '1Y chg', v: pm(ago(12), s.unit), c: sign(ago(12)) }],
      sources: [s],
    }
  }, [data, sel, range])

  return (
    <div className="tm">
      <header className="tm-top">
        <IntelMark small />
        <div className="tm-cmd">
          <Search size={14} aria-hidden="true" />
          <input
            ref={qRef} value={q} placeholder="Search instruments" aria-label="Search instruments"
            onChange={(e) => { setQ(e.target.value); setQOpen(true) }}
            onFocus={() => setQOpen(true)} onBlur={() => setTimeout(() => setQOpen(false), 120)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && matches[0]) { select(matches[0].id); setQ(''); setQOpen(false); e.currentTarget.blur() }
              if (e.key === 'Escape') { setQ(''); e.currentTarget.blur() }
            }}
          />
          <kbd>/</kbd>
          {qOpen && (
            <ul className="tm-cmd-list" role="listbox">
              {matches.slice(0, 8).map((x) => (
                <li key={x.id} role="option" aria-selected={x.id === sel.id} onMouseDown={() => { select(x.id); setQ('') }}>
                  <b>{x.code}</b><span>{x.name}</span><em>{x.note}</em>
                </li>
              ))}
              {!matches.length && <li className="none">No match</li>}
            </ul>
          )}
        </div>
        <div className="tm-status">
          <span className="tm-dot" aria-hidden="true" />
          <span>{updated ? `Updated ${updated}` : failed ? 'Data offline' : 'Loading'}</span>
        </div>
        <div className="tm-user">
          <span className="tm-email" title={user?.email}>{user?.email}</span>
          <ThemeToggle />
          <button type="button" className="tm-icon" onClick={signOut} aria-label="Sign out" title="Sign out"><LogOut size={14} /></button>
        </div>
      </header>

      {failed && <p className="tm-msg">The data could not load. Refresh the page.</p>}
      {!data && !failed && <p className="tm-msg">Loading…</p>}

      {data && (
        <div className="tm-body">
          {/* —— monitor —— */}
          <section className="tm-pane tm-monitor" aria-label="Quote monitor">
            <div className="tm-pane-h"><h2>Monitor</h2><span>Last · Chg · %</span></div>
            <table className="tm-tbl tm-quotes">
              <colgroup><col /><col style={{ width: 62 }} /><col style={{ width: 68 }} /><col style={{ width: 76 }} /><col style={{ width: 72 }} /></colgroup>
              <tbody>
                {MONITOR.map((g) => (
                  <MonitorGroup key={g.group} g={g} data={data} sel={sel.id} onSelect={select} />
                ))}
              </tbody>
            </table>
            <p className="tm-hint">↑ ↓ to move · / to search</p>
          </section>

          {/* —— chart —— */}
          <section className="tm-pane tm-main" aria-label={`${sel.name} chart`}>
            {view?.missing ? (
              <div className="tm-missing">
                <h2>{sel.name}</h2>
                <p>No data at the last update. The source did not answer; the next refresh will try again.</p>
              </div>
            ) : view && (
              <>
                <div className="tm-qhead">
                  <div className="tm-qname">
                    <span className="tm-code">{sel.code}</span>
                    <h1>{sel.name}</h1>
                    <span className="tm-sub">{sel.note} · {view.unit}{view.s.stale && <em className="tm-stale">STALE</em>}</span>
                  </div>
                  <div className="tm-qlast">
                    <span className="tm-px">{fmt(view.last[1], view.unit)}</span>
                    <span className={`tm-chg ${sign(view.chg)}`}>{pm(view.chg, view.unit)} <small>({pct(view.chgPct)})</small></span>
                    <span className="tm-asof">{view.monthly ? 'Month of ' : ''}{dfmt(view.last[0], view.monthly)}</span>
                  </div>
                </div>

                <div className="tm-stats">
                  {view.hi != null && <>
                    <Stat k="52W high" v={fmt(view.hi, view.unit)} />
                    <Stat k="52W low" v={fmt(view.lo, view.unit)} />
                    <Stat k="52W avg" v={fmt(view.avg, view.unit)} />
                    <div className="tm-stat tm-range">
                      <span>52W range</span>
                      <div className="tm-rbar"><i style={{ left: `${(view.pos * 100).toFixed(1)}%` }} /></div>
                    </div>
                  </>}
                  {view.extra.map((x) => <Stat key={x.k} k={x.k} v={x.v} c={x.c} />)}
                </div>

                <div className="tm-chart-h">
                  <div className="tm-seg" role="group" aria-label="Range">
                    {RANGES.map(([r]) => <button key={r} type="button" className={range === r ? 'on' : ''} onClick={() => setRange(r)}>{r}</button>)}
                  </div>
                  <span className="tm-freq">{view.monthly ? 'Monthly' : 'Daily'} · {view.lines[view.lines.length - 1].data.length} obs</span>
                </div>
                <TermChart lines={view.lines} unit={view.unit} monthly={view.monthly} up={(view.chg ?? 0) >= 0} />

                <div className="tm-split">
                  <div>
                    <div className="tm-pane-h"><h2>History</h2>
                      <span className="tm-dl">
                        {view.sources.map((s) => <a key={s.id} href={`/data/${s.id}.csv`} download><Download size={12} /> {s.id}.csv</a>)}
                      </span>
                    </div>
                    <table className="tm-tbl tm-hist">
                      <thead><tr><th>Date</th><th>Value</th><th>Chg</th></tr></thead>
                      <tbody>
                        {view.s.data.slice(-10).reverse().map((p, i, arr) => {
                          const c = arr[i + 1] ? p[1] - arr[i + 1][1] : null
                          return <tr key={p[0]}><td>{dfmt(p[0], view.monthly)}</td><td>{fmt(p[1], view.unit)}</td><td className={sign(c)}>{pm(c, view.unit)}</td></tr>
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div>
                    <div className="tm-pane-h"><h2>Source</h2></div>
                    <dl className="tm-src">
                      {view.sources.map((s) => (
                        <div key={s.id}>
                          <dt>{s.id}</dt>
                          <dd><a href={s.source.url} target="_blank" rel="noopener noreferrer">{s.source.name}</a>{s.derived && <p>{s.derived}</p>}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>
              </>
            )}
          </section>

          {/* —— physical —— */}
          <aside className="tm-side">
            <section className="tm-pane">
              <div className="tm-pane-h"><h2>Crude egress</h2><span>kb/d · monthly</span></div>
              <table className="tm-tbl tm-egress">
                <thead><tr><th>Line</th><th>Flow</th><th>Cap</th><th>Util</th></tr></thead>
                <tbody>
                  {PIPES.map((p) => {
                    const f = data.series[`${p.id}_flow`], c = data.series[`${p.id}_cap`]
                    if (!f || !c) return <tr key={p.id}><td>{p.code}</td><td colSpan="3">—</td></tr>
                    const lf = f.data[f.data.length - 1], cv = at(c.data, lf[0]), u = (lf[1] / cv) * 100
                    return (
                      <tr key={p.id} className={sel.id === p.id ? 'sel' : ''} onClick={() => select(p.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && select(p.id)}>
                        <td><b>{p.code}</b></td>
                        <td>{fmt(lf[1], 'kb/d')}</td>
                        <td className="mut">{fmt(cv, 'kb/d')}</td>
                        <td>
                          <span className={`tm-util ${u >= 95 ? 'hot' : ''}`}>{u.toFixed(0)}%</span>
                          <span className="tm-ubar"><i style={{ width: `${Math.min(u, 100)}%` }} className={u >= 95 ? 'hot' : ''} /></span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              <p className="tm-note">Lines above 95% back barrels up in Alberta and widen WCS. Latest month {data.series.tmx_flow && dfmt(data.series.tmx_flow.data.at(-1)[0], true)}. Source: CER.</p>
            </section>

            {data.storage && (
              <section className="tm-pane">
                <div className="tm-pane-h"><h2>US gas storage</h2><span>Bcf · week to {dfmt(data.storage.week)}</span></div>
                <dl className="tm-kv">
                  <div><dt>Working gas</dt><dd>{fmt(data.storage.stocks, 'kb/d')}</dd></div>
                  <div><dt>Net change</dt><dd className={sign(data.storage.net_change)}>{pm(data.storage.net_change, 'kb/d')}</dd></div>
                  <div><dt>5-yr average</dt><dd>{fmt(data.storage.five_year_avg, 'kb/d')}</dd></div>
                  <div><dt>vs 5-yr</dt><dd className={sign(data.storage.vs_five_year_pct)}>{pct(data.storage.vs_five_year_pct)}</dd></div>
                  <div><dt>Year ago</dt><dd>{fmt(data.storage.year_ago, 'kb/d')}</dd></div>
                  <div><dt>vs year ago</dt><dd className={sign(data.storage.vs_year_ago_pct)}>{pct(data.storage.vs_year_ago_pct)}</dd></div>
                </dl>
                <p className="tm-note">Source: <a href={data.storage.source.url} target="_blank" rel="noopener noreferrer">EIA weekly report</a>.</p>
              </section>
            )}

            <section className="tm-pane">
              <div className="tm-pane-h"><h2>Feeds</h2></div>
              <ul className="tm-feeds">
                {[['FRED', ['wti', 'brent', 'henry_hub', 'cad_usd', 'crack_321']], ['Alberta Economic Dashboard', ['wcs', 'ab_gas']], ['CER pipeline data', ['tmx_flow', 'mainline_flow', 'keystone_flow']], ['AESO', ['aeso_pool']], ['EIA storage', null]].map(([n, ids]) => {
                  const ok = ids ? ids.every((i) => data.series[i] && !data.series[i].stale) : data.storage && !data.storage.stale
                  const any = ids ? ids.some((i) => data.series[i]) : !!data.storage
                  return <li key={n}><i className={ok ? 'ok' : any ? 'warn' : 'off'} />{n}<span>{ok ? 'OK' : any ? 'Stale' : 'No data'}</span></li>
                })}
              </ul>
            </section>
          </aside>
        </div>
      )}

      <footer className="tm-foot">
        For information only. Not investment advice. End-of-day spot prices from public sources; they lag the market by one or more days. Monthly series are averages. Exchange settlements (NGX AECO, ICE) need a licence and are not shown.
      </footer>
    </div>
  )
}

function Stat({ k, v, c }) {
  return <div className="tm-stat"><span>{k}</span><b className={c || ''}>{v}</b></div>
}

function MonitorGroup({ g, data, sel, onSelect }) {
  return (
    <>
      <tr className="tm-grp"><th colSpan="5">{g.group}</th></tr>
      {g.rows.map((r) => {
        const s = data.series[r.id]
        const qt = quote(s)
        const spark = s?.data?.slice(qt?.monthly ? -13 : -30)
        return (
          <tr key={r.id} className={sel === r.id ? 'sel' : ''} onClick={() => onSelect(r.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onSelect(r.id)} aria-selected={sel === r.id}>
            <td className="tm-sym"><b>{r.code}</b><span>{r.note}</span></td>
            <td className="tm-spk">{qt && <Spark data={spark} up={spark[spark.length - 1][1] >= spark[0][1]} />}</td>
            <td className="num">{qt ? fmt(qt.last[1], s.unit) : <span className="mut">n/a</span>}</td>
            <td className={`num ${sign(qt?.chg)}`}>{qt ? pm(qt.chg, s.unit) : ''}</td>
            <td className={`num ${sign(qt?.chg)}`}>{qt ? pct(qt.chgPct) : ''}</td>
          </tr>
        )
      })}
    </>
  )
}
