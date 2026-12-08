import { useEffect, useMemo, useState } from 'react'
import { Download, LogOut } from 'lucide-react'
import LineChart, { fmtNum, fmtDate } from '../components/dash/LineChart.jsx'
import { useAuth } from './auth.jsx'
import IntelMark from './IntelMark.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'

// Polygon Intel terminal. Reads public/data/dashboard.json, built by
// `npm run data` (scripts/data/fetch.mjs) before each deploy.

const RANGES = [
  { key: '6m', label: '6M', months: 6 },
  { key: '1y', label: '1Y', months: 12 },
  { key: '2y', label: '2Y', months: 24 },
]

const SECTIONS = [
  {
    key: 'crude', title: 'Crude and products',
    cards: [
      { id: 'wti', title: 'WTI crude', note: 'Cushing spot' },
      { id: 'brent_wti', title: 'Brent – WTI', note: 'US crude export arbitrage', zero: true },
      { id: 'crack_321', title: '3-2-1 crack', note: 'NYH spot products vs WTI' },
      { id: 'wcs', title: 'WCS Hardisty', note: 'Monthly average' },
      { id: 'wcs_wti', title: 'WCS – WTI', note: 'Heavy differential, monthly', zero: true },
      { id: 'brent', title: 'Brent crude', note: 'North Sea spot' },
    ],
  },
  {
    key: 'gas', title: 'Natural gas',
    cards: [
      { id: 'henry_hub', title: 'Henry Hub', note: 'Louisiana spot' },
      { id: 'ab_gas', title: 'Alberta gas', note: 'Monthly average, C$/GJ' },
      { storage: true, title: 'US storage', note: 'Lower 48, weekly' },
    ],
  },
  {
    key: 'egress', title: 'Canadian crude egress',
    lede: 'Throughput against available capacity. A full line backs barrels up in Alberta and widens the WCS discount.',
    cards: [
      { pipe: 'tmx', title: 'Trans Mountain', note: 'Westbound to Burnaby' },
      { pipe: 'mainline', title: 'Enbridge Mainline', note: 'Export at Gretna' },
      { pipe: 'keystone', title: 'Keystone', note: 'Export at Haskett' },
    ],
  },
  {
    key: 'power', title: 'Power and FX',
    cards: [
      { id: 'aeso_pool', title: 'Alberta pool price', note: 'Daily average of hourly prices' },
      { id: 'cad_usd', title: 'USD/CAD', note: 'C$ per US$' },
    ],
  },
]

const TICKER = [
  ['wti', 'WTI'], ['brent', 'BRENT'], ['wcs', 'WCS'], ['wcs_wti', 'WCS–WTI'], ['crack_321', '3-2-1'],
  ['henry_hub', 'HH'], ['ab_gas', 'AB GAS'], ['cad_usd', 'USD/CAD'],
]

const cut = (data, months, monthly) => {
  if (!data?.length) return []
  const m = monthly ? Math.max(months, 12) : months
  const end = new Date(data[data.length - 1][0] + 'T00:00:00')
  end.setMonth(end.getMonth() - m)
  const from = end.toISOString().slice(0, 10)
  return data.filter(([d]) => d >= from)
}
const delta = (data) => (data?.length > 1 ? data[data.length - 1][1] - data[data.length - 2][1] : null)
const dir = (v) => (v > 0 ? 'up' : v < 0 ? 'down' : 'flat')

function Chg({ v, unit, suffix }) {
  if (v == null) return null
  return (
    <span className={`pi-chg pi-${dir(v)}`}>
      <span aria-hidden="true">{v > 0 ? '▲' : v < 0 ? '▼' : '■'}</span> {v > 0 ? '+' : ''}{fmtNum(v, unit)}
      {suffix && <span className="pi-chg-vs"> {suffix}</span>}
    </span>
  )
}

function Foot({ s, extra = [] }) {
  return (
    <footer className="pi-foot">
      <span className="pi-src">
        SRC <a href={s.source.url} target="_blank" rel="noopener noreferrer">{s.source.name}</a>
        {s.derived && <span className="pi-derived"> · {s.derived}</span>}
      </span>
      <span className="pi-csvs">
        {[s, ...extra].map((x) => (
          <a key={x.id} href={`/data/${x.id}.csv`} download className="pi-csv">
            <Download size={12} aria-hidden="true" /> {extra.length ? (x.id.endsWith('_cap') ? 'CAP' : 'FLOW') : 'CSV'}
          </a>
        ))}
      </span>
    </footer>
  )
}

function Panel({ title, note, children, stale }) {
  return (
    <article className="pi-panel">
      <header className="pi-panel-head">
        <h3>{title}</h3>
        <span className="pi-note">{note}</span>
        {stale && <span className="pi-stale">STALE</span>}
      </header>
      {children}
    </article>
  )
}

function SeriesPanel({ card, s, months }) {
  if (!s) {
    return (
      <Panel title={card.title} note={card.note}>
        <p className="pi-empty">No data at the last update. The source did not answer.</p>
      </Panel>
    )
  }
  const monthly = s.freq === 'monthly'
  const last = s.data[s.data.length - 1]
  return (
    <Panel title={card.title} note={card.note} stale={s.stale}>
      <div className="pi-quote">
        <span className="pi-px">{fmtNum(last[1], s.unit)}</span>
        <span className="pi-unit">{s.unit}</span>
      </div>
      <div className="pi-sub">
        <Chg v={delta(s.data)} unit={s.unit} suffix={monthly ? 'm/m' : 'd/d'} />
        <span className="pi-asof">{fmtDate(last[0], monthly)}</span>
      </div>
      <LineChart
        area
        lines={[{ key: s.id, data: cut(s.data, months, monthly) }]}
        unit={s.unit}
        monthly={monthly}
        zero={card.zero}
        label={`${card.title}, ${s.unit}, ${s.freq}. Latest ${fmtNum(last[1], s.unit)} on ${last[0]}.`}
      />
      <Foot s={s} />
    </Panel>
  )
}

function PipePanel({ card, flow, cap, months }) {
  if (!flow || !cap) return <SeriesPanel card={card} s={null} />
  const lf = flow.data[flow.data.length - 1]
  const capAt = cap.data.find(([d]) => d === lf[0])?.[1] ?? cap.data[cap.data.length - 1][1]
  const util = (lf[1] / capAt) * 100
  return (
    <Panel title={card.title} note={card.note} stale={flow.stale}>
      <div className="pi-quote">
        <span className="pi-px">{util.toFixed(0)}%</span>
        <span className="pi-unit">utilised</span>
      </div>
      <div className="pi-util" aria-hidden="true"><span style={{ width: `${Math.min(util, 100)}%` }} className={util >= 95 ? 'pi-util-hot' : ''} /></div>
      <div className="pi-sub">
        <span className="pi-asof">{fmtNum(lf[1], 'kb/d')} / {fmtNum(capAt, 'kb/d')} kb/d</span>
        <span className="pi-asof">{fmtDate(lf[0], true)}</span>
      </div>
      <LineChart
        area
        lines={[
          { key: 'cap', short: 'CAP', data: cut(cap.data, months, true), muted: true },
          { key: 'flow', short: 'FLOW', data: cut(flow.data, months, true) },
        ]}
        unit="kb/d"
        monthly
        label={`${card.title}: throughput ${lf[1]} kb/d against capacity ${capAt} kb/d in ${lf[0]}.`}
      />
      <Foot s={flow} extra={[cap]} />
    </Panel>
  )
}

function StoragePanel({ card, st }) {
  if (!st) return <SeriesPanel card={card} s={null} />
  const row = (k, v, cls) => <div><dt>{k}</dt><dd className={cls}>{v}</dd></div>
  return (
    <Panel title={card.title} note={card.note} stale={st.stale}>
      <div className="pi-quote">
        <span className="pi-px">{fmtNum(st.stocks, 'kb/d')}</span>
        <span className="pi-unit">Bcf</span>
      </div>
      <div className="pi-sub">
        <Chg v={st.net_change} unit="kb/d" suffix="Bcf w/w" />
        <span className="pi-asof">Wk to {fmtDate(st.week)}</span>
      </div>
      <dl className="pi-stats">
        {row('5-yr avg', `${fmtNum(st.five_year_avg, 'kb/d')} Bcf`)}
        {row('vs 5-yr', `${st.vs_five_year_pct > 0 ? '+' : ''}${st.vs_five_year_pct}%`, `pi-${dir(st.vs_five_year_pct)}`)}
        {row('Year ago', `${fmtNum(st.year_ago, 'kb/d')} Bcf`)}
        {row('vs year ago', `${st.vs_year_ago_pct > 0 ? '+' : ''}${st.vs_year_ago_pct}%`, `pi-${dir(st.vs_year_ago_pct)}`)}
      </dl>
      <footer className="pi-foot"><span className="pi-src">SRC <a href={st.source.url} target="_blank" rel="noopener noreferrer">{st.source.name}</a></span></footer>
    </Panel>
  )
}

export default function Terminal() {
  const { user, signOut } = useAuth()
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)
  const [range, setRange] = useState('1y')
  const [section, setSection] = useState('all')
  const months = RANGES.find((r) => r.key === range).months

  useEffect(() => {
    fetch('/data/dashboard.json')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => setFailed(true))
  }, [])

  const updated = useMemo(() => data && new Date(data.generated).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Edmonton', timeZoneName: 'short',
  }), [data])

  const shown = section === 'all' ? SECTIONS : SECTIONS.filter((s) => s.key === section)

  return (
    <div className="pi-term">
      <header className="pi-top">
        <IntelMark small />
        <nav className="pi-tabs" aria-label="Sections">
          <button type="button" className={section === 'all' ? 'on' : ''} onClick={() => setSection('all')}>OVERVIEW</button>
          {SECTIONS.map((s) => (
            <button key={s.key} type="button" className={section === s.key ? 'on' : ''} onClick={() => setSection(s.key)}>{s.title.toUpperCase()}</button>
          ))}
        </nav>
        <div className="pi-user">
          <span className="pi-live"><i aria-hidden="true" /> {updated ? `UPD ${updated}` : 'LOADING'}</span>
          <span className="pi-email" title={user?.email}>{user?.email}</span>
          <ThemeToggle />
          <button type="button" className="pi-icon" onClick={signOut} aria-label="Sign out" title="Sign out"><LogOut size={15} /></button>
        </div>
      </header>

      {data && (
        <div className="pi-ticker" role="list" aria-label="Latest prices">
          {TICKER.map(([id, sym]) => {
            const s = data.series[id]
            if (!s) return null
            const last = s.data[s.data.length - 1]
            return (
              <span key={id} className="pi-tick" role="listitem">
                <b>{sym}</b> <span className="pi-tick-px">{fmtNum(last[1], s.unit)}</span> <Chg v={delta(s.data)} unit={s.unit} />
              </span>
            )
          })}
        </div>
      )}

      <main className="pi-body">
        <div className="pi-bar">
          <div className="pi-seg" role="group" aria-label="Time range">
            {RANGES.map((r) => (
              <button key={r.key} type="button" className={range === r.key ? 'on' : ''} onClick={() => setRange(r.key)}>{r.label}</button>
            ))}
          </div>
          <span className="pi-hint">Hover a chart for values · CSV on every panel</span>
        </div>

        {failed && <p className="pi-empty">The data could not load. Refresh the page.</p>}
        {!data && !failed && <p className="pi-empty">Loading…</p>}

        {data && shown.map((sec) => (
          <section key={sec.key} className="pi-sec">
            <h2><span>{sec.title}</span></h2>
            {sec.lede && <p className="pi-lede">{sec.lede}</p>}
            <div className="pi-grid">
              {sec.cards.map((card) =>
                card.storage ? <StoragePanel key="st" card={card} st={data.storage} />
                  : card.pipe ? <PipePanel key={card.pipe} card={card} flow={data.series[`${card.pipe}_flow`]} cap={data.series[`${card.pipe}_cap`]} months={months} />
                    : <SeriesPanel key={card.id} card={card} s={data.series[card.id]} months={months} />
              )}
            </div>
          </section>
        ))}

        <p className="pi-disclaimer">
          For information only. Not investment advice. Daily prices are end-of-day spot prices from public
          sources and lag the market by one or more days. Monthly series are averages. Exchange settlements
          (NGX AECO, ICE) need a licence and are not shown.
        </p>
      </main>
    </div>
  )
}
