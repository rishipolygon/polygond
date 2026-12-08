import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/500.css'
import { Link } from 'react-router-dom'
import { ArrowRight, Bell, Building2, Check, Clock, Globe, LayoutDashboard, LineChart, Percent, Briefcase, Users, Sigma } from 'lucide-react'
import EnergyField from '../components/EnergyField.jsx'

// Product page for Polygon Intel. Same layout and components as the research
// site (hero, section heads, cards), re-tinted green through the .ix-theme
// variables. Follows the site light / dark switch. The app is at /intel.

const PHASES = [
  {
    n: 'Phase 1', status: 'Live now', live: true, t: 'Energy and macro',
    d: 'The first release: the prices, spreads and balances behind energy markets, with the macro around them.',
    v: ['Crude, refined products and spreads', 'Natural gas', 'FX and interest rates', 'Storage, imports and exports', 'Kalshi and Polymarket odds', 'A dashboard built from the topics you pick'],
  },
  {
    n: 'Phase 2', status: 'Coming soon', t: 'More contracts and securities',
    d: 'Wider coverage, so one screen serves more of the desk.',
    v: ['Power and emissions', 'Metals and agriculture', 'Equities and credit', 'Futures curves'],
  },
  {
    n: 'Phase 3', status: 'Coming soon', t: 'Built into your workflow',
    d: 'Tools that turn the screen into part of how a team works.',
    v: ['Watchlists and price alerts', 'Team workspaces', 'API and Excel access'],
  },
]

const USERS = [
  { icon: Sigma, t: 'Analysts', h: 'Data you can model', d: 'Clean, sourced history behind every number, ready to drop into a model.', why: 'Each EIA week and data release, the new numbers are here first.' },
  { icon: Users, t: 'Trade teams', h: 'The whole market at a glance', d: 'Prices, spreads, rates and market odds side by side, refreshed through the day.', why: 'Every morning: what moved overnight and where the odds shifted.' },
  { icon: Briefcase, t: 'Executives', h: 'The big picture in a minute', d: 'What moved, by how much, and what the market expects next.', why: 'Once a week: the few numbers that matter, in one minute.' },
]

const ENT_MAIL = 'rishabh.yyc@gmail.com'
const ENT = [
  ['Your logo, colours and domain'],
  ['Built with your team, around your markets and your book'],
  ['Views ready for client decks and industry events'],
  ['Your own data next to ours'],
  ['Slack inside the portal: alerts and discussion in one place', true],
  ['Team seats, roles and shared watchlists', true],
]

const NEXT = [
  { icon: Bell, t: 'Price alerts', d: 'Set a level on any series and get an email when it crosses.' },
  { icon: LayoutDashboard, t: 'Executive summary', d: 'Five numbers and one line each, every morning.' },
]

export default function IntelLanding() {
  return (
    <div className="ix-theme">
      <section className="au-hero">
        <div className="au-hero-bg" aria-hidden="true">
          <span className="au-blob au-blob-1" />
          <span className="au-blob au-blob-2" />
          <span className="au-blob au-blob-3" />
          <span className="au-blob au-blob-4" />
          <span className="au-blob au-blob-5" />
          <EnergyField />
        </div>
        <div className="au-hero-copy">
          <Link to="/intel/login?mode=signup" className="au-badge au-rise">
            <LineChart size={15} />
            <span className="au-badge-hot">Polygon Intel</span>
            <i />
            <span className="au-badge-dim"><b />Early access</span>
          </Link>
          <h1 className="au-rise au-d1">
            Market intelligence{' '}
            <span className="au-h1-line">
              on one screen
              <span className="au-h1-pill" aria-hidden="true">
                <span className="au-tile au-tile-1"><LineChart /></span>
                <span className="au-tile au-tile-2"><Percent /></span>
                <span className="au-tile au-tile-3"><Globe /></span>
              </span>
            </span>
          </h1>
          <p className="au-rise au-d2">
            Prices, rates, FX, balances and prediction-market odds in one live terminal.
            Built for the people who make the call.
          </p>
          <div className="au-cta au-rise au-d3">
            <Link to="/intel/login?mode=signup" className="au-pill au-pill-dark">Create a free account</Link>
            <Link to="/intel/login" className="au-pill au-pill-light">Sign in</Link>
          </div>
        </div>
        <div className="au-hero-stat" aria-hidden="true">
          <LineChart size={15} />
          <span>Phase 1 live · more markets coming</span>
        </div>
      </section>

      {/* The product */}
      <section className="au-sec au-sec-alt">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">The terminal</span>
            <h2>One screen for the markets you follow</h2>
          </div>
          <figure className="au-card ix-shot">
            <img className="ix-shot-light" src="/intel/terminal-light.jpg" width="1600" height="933" loading="lazy" alt="The Polygon Intel terminal in light mode." />
            <img className="ix-shot-dark" src="/intel/terminal.jpg" width="1600" height="933" loading="lazy" alt="The Polygon Intel terminal in dark mode." />
          </figure>
        </div>
      </section>

      {/* Roadmap */}
      <section className="au-sec">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">Roadmap</span>
            <h2>Phase 1 is live. More is on the way.</h2>
            <p className="ab-sub">Polygon Intel starts with energy and macro. New contracts, securities and features follow in phases.</p>
          </div>
          <div className="ix-three">
            {PHASES.map((p) => (
              <div key={p.n} className={`au-card hm-area ix-phase${p.live ? ' ix-phase-live' : ''}`}>
                <div className="ix-phase-top">
                  <span className="ix-phase-n">{p.n}</span>
                  <span className={`ix-status${p.live ? ' on' : ''}`}>{p.live ? <i /> : <Clock size={12} />}{p.status}</span>
                </div>
                <h3>{p.t}</h3>
                <p>{p.d}</p>
                <ul className="ix-list">{p.v.map((x) => <li key={x}>{p.live ? <Check size={14} /> : <span className="ix-dot" />}{x}</li>)}</ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Who it is for */}
      <section className="au-sec au-sec-alt">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">Built for</span>
            <h2>Analysts, trade teams and executives</h2>
          </div>
          <div className="ix-three">
            {USERS.map(({ icon: Icon, t, h, d, why }) => (
              <div key={t} className="au-card hm-way">
                <span className="au-icon"><Icon size={22} /></span>
                <span className="hm-way-count">{t}</span>
                <h3>{h}</h3>
                <p>{d}</p>
                <p className="ix-why"><b>Why you come back</b>{why}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Enterprise */}
      <section className="au-sec">
        <div className="au-wrap">
          <div className="au-card ix-ent">
            <div className="ix-ent-l">
              <span className="au-icon"><Building2 size={22} /></span>
              <span className="au-eyebrow">Enterprise</span>
              <h2>A portal that is yours</h2>
              <p>We work with your team, learn what you need and build a portal around your markets. Use it on your desk, in client presentations and at industry events.</p>
              <a className="au-pill au-pill-dark" href={`mailto:${ENT_MAIL}?subject=${encodeURIComponent('Polygon Intel for our team')}`}>Talk to us <ArrowRight size={16} /></a>
            </div>
            <ul className="ix-list ix-ent-list">
              {ENT.map(([x, soon]) => <li key={x}>{soon ? <span className="ix-dot" /> : <Check size={14} />}{x}{soon && <em>Coming soon</em>}</li>)}
            </ul>
          </div>
        </div>
      </section>

      {/* Coming next */}
      <section className="au-sec">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">Coming next</span>
            <h2>Next in the terminal</h2>
          </div>
          <div className="hm-ways">
            {NEXT.map(({ icon: Icon, t, d }) => (
              <div key={t} className="au-card hm-area ix-next">
                <span className="au-icon"><Icon size={22} /></span>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Start */}
      <section className="au-sec au-sec-alt">
        <div className="au-wrap">
          <div className="au-card ab-start">
            <div>
              <span className="au-eyebrow">Get started</span>
              <h2>Open the terminal</h2>
              <p>Free during early access. Sign up with your work email.</p>
            </div>
            <div className="ab-start-cta">
              <Link to="/intel/login?mode=signup" className="au-pill au-pill-dark">Create a free account <ArrowRight size={17} /></Link>
              <Link to="/intel/login" className="au-pill au-pill-light">Sign in</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
