import { NavLink } from 'react-router-dom'
import { DOCS, LEGAL_DATE, CONTACT } from '../lib/legal.js'

// Terms of Service, Privacy Policy and Investment Disclaimer, one page each,
// with tabs between them.
const TABS = [['terms', '/terms'], ['privacy', '/privacy'], ['disclaimer', '/disclaimer']]

export default function Legal({ doc }) {
  const d = DOCS[doc]
  return (
    <section className="au-sec lgl">
      <div className="au-wrap lgl-wrap">
        <nav className="lgl-tabs" aria-label="Legal">
          {TABS.map(([k, to]) => <NavLink key={k} to={to} className={({ isActive }) => (isActive ? 'on' : '')}>{DOCS[k].title}</NavLink>)}
        </nav>
        <header className="lgl-head">
          <span className="au-eyebrow">Legal</span>
          <h1>{d.title}</h1>
          <p className="lgl-date">Last updated {LEGAL_DATE}</p>
          <p className="lgl-intro">{d.intro}</p>
        </header>
        <div className="au-card lgl-card">
          {d.sections.map(([h, items], i) => (
            <section key={h} className="lgl-sec">
              <h2><span>{String(i + 1).padStart(2, '0')}</span>{h}</h2>
              <ul>{items.map((t) => <li key={t}>{t}</li>)}</ul>
            </section>
          ))}
          <section className="lgl-sec">
            <h2><span>{String(d.sections.length + 1).padStart(2, '0')}</span>Contact</h2>
            <ul><li>Questions about this document: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. Polygon Digital, Calgary, Alberta, Canada.</li></ul>
          </section>
        </div>
      </div>
    </section>
  )
}
