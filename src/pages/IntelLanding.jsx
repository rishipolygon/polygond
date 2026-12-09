import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/500.css'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { bindUiSounds, soundOn, setSound, playPress } from '../intel/sound.js'
import { Activity, ArrowRight, Calculator, CalendarRange, GitCompareArrows, Sparkles, Bell, Building2, Check, Clock, Database, Fuel, Globe, Landmark, LineChart, Mail, Newspaper, Percent, RefreshCw, Briefcase, SlidersHorizontal, Smartphone, Volume2, VolumeX, Users, Sigma } from 'lucide-react'
import EnergyField from '../components/EnergyField.jsx'

// Product page for Polygon Intel. Same layout and components as the research
// site (hero, section heads, cards), re-tinted green through the .ix-theme
// variables. Follows the site light / dark switch. The app is at /intel.

const FEATURES = [
  { icon: SlidersHorizontal, t: 'Your own dashboard', d: 'Pick the topics you follow when you sign up. The overview shows only those. Change them at any time.' },
  { icon: RefreshCw, t: 'Live prices every 3 seconds', d: 'WTI, Brent, natural gas, gold, the S&P 500 and the euro move every 3 seconds. Other futures follow with a short delay. Prediction-market odds move live.' },
  { icon: Fuel, t: 'Prices and spreads', d: 'Crude, products and gas, with the spreads that matter.', c: ['WTI', 'Brent', 'WCS–WTI', 'WCS in C$', 'Brent–WTI', '3-2-1 crack', 'Henry Hub', 'TTF', 'Alberta gas', 'Canadian energy stocks'] },
  { icon: CalendarRange, t: 'CMA and the forward curve', d: 'The WTI calendar-month average, day by day, with the contract roll done for you. Forward months, quarterly and calendar strips, and settlements for WTI, Brent and gas.', c: ['This month', 'Forward months', 'Quarter strips', 'Calendar strips', 'Settlements'] },
  { icon: Calculator, t: 'Netback and converter', d: 'WTI plus your differential, less tolls, in US$/bbl, C$/bbl and C$/m³ at live FX. Gas in C$/GJ and US$/MMBtu, side by side.' },
  { icon: Activity, t: 'Technicals', d: 'Signals, RSI, MACD and moving averages on every daily series. Each rule shows how it did in the past.' },
  { icon: GitCompareArrows, t: 'Compare any two', d: 'Put two series on one chart: prices, the spread between them, or both indexed to 100, with their correlation.' },
  { icon: Percent, t: 'Market odds', d: 'What traders on Kalshi and Polymarket expect, with the change since the last close.', c: ['Fed', 'CPI', 'Recession', 'WTI', 'Gasoline', 'Natural gas', 'OPEC'] },
  { icon: Database, t: 'Balances', d: 'Weekly EIA numbers: this week, last week and a year ago.', c: ['Crude stocks', 'Cushing', 'SPR', 'Imports', 'Exports', 'Production', 'Refinery runs', 'Gas storage'] },
  { icon: Landmark, t: 'Macro', d: 'The FX, rates and sentiment around the commodity markets.', c: ['USD/CAD', 'EUR/USD', 'Dollar index', 'Fed funds', '2Y', '10Y', '2s10s', 'Canada 10Y', 'Sentiment'] },
  { icon: Sparkles, t: 'Three insights on every series', d: 'Where it sits in its 1-year range, which way the trend runs, and its typical 1-month range, next to what prediction markets expect.' },
  { icon: Smartphone, t: 'Any screen', d: 'Desktop, tablet and phone, in light or dark mode. On a phone, the views sit in a tab bar at your thumb.' },
]

const PHASES = [
  {
    n: 'Phase 1', status: 'Live now', live: true, t: 'Energy and macro',
    d: 'The prices, spreads and balances behind energy markets, with the macro around them.',
    v: ['Prices and spreads for crude, products and gas', 'Live prices every 3 seconds', 'CMA, forward curves and strips', 'Netback and unit converter', 'Technicals and compare charts', 'FX, rates and consumer sentiment', 'EIA stocks, imports and exports', 'Kalshi and Polymarket odds', 'Three insights on every series', 'A dashboard built from your topics', 'Desktop, tablet and phone'],
  },
  {
    n: 'Phase 2', status: 'Coming soon', t: 'More markets, more context',
    d: 'Wider coverage, so one screen serves more of the desk.',
    v: ['Power and emissions', 'Metals and agriculture', 'Equities and credit', 'Daily heavy-oil and AECO prices', 'Forecasts and scenario models', 'Energy news and industry views'],
  },
  {
    n: 'Phase 3', status: 'Coming soon', t: 'Built into your workflow',
    d: 'Tools that make the screen part of how a team works.',
    v: ['Price alerts and watchlists', 'Team workspaces with Slack', 'Branded portals for enterprise teams', 'API and Excel access'],
  },
]

const USERS = [
  { icon: Sigma, t: 'Analysts', h: 'Data you can model', d: 'Clean, sourced history behind every number, with the balances next to the prices.', why: 'Each EIA week and data release, the new numbers are here first.' },
  { icon: Users, t: 'Trade teams', h: 'The whole market at a glance', d: 'Prices, spreads, rates and market odds side by side, refreshed through the day.', why: 'Every morning: what moved overnight and where the odds shifted.' },
  { icon: Briefcase, t: 'Executives', h: 'The big picture in a minute', d: 'What moved, by how much, and what the market expects next. Only the topics you pick.', why: 'Once a week: the few numbers that matter, in one minute.' },
]

const ENT_MAIL = 'contact@polygond.com'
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
  { icon: Mail, t: 'Morning summary', d: 'Your topics in five numbers and one line each, in your inbox before the open.' },
  { icon: Newspaper, t: 'Energy news', d: 'The headlines that move your topics, next to the prices.' },
]

// Sound on/off for visitors who have no account menu yet.
function SoundToggle() {
  const [on, setOn] = useState(soundOn)
  const flip = () => { setSound(!on); setOn(!on); if (!on) setTimeout(playPress, 0) }
  return (
    <button type="button" data-sound="none" className="ix-sound" onClick={flip} aria-pressed={on} title={on ? 'Turn sounds off' : 'Turn sounds on'}>
      {on ? <Volume2 size={16} /> : <VolumeX size={16} />}<span>{on ? 'Sound on' : 'Sound off'}</span>
    </button>
  )
}

export default function IntelLanding() {
  useEffect(() => bindUiSounds(document.body), [])
  return (
    <div className="ix-theme">
      <SoundToggle />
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
          <Link data-sound="open" to="/intel/login?mode=signup" className="au-badge au-rise">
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
            Prices, forward curves, rates, FX, balances and prediction-market odds in one live terminal.
            Built for the people who make the call.
          </p>
          <div className="au-cta au-rise au-d3">
            <Link data-sound="open" to="/intel/login?mode=signup" className="au-pill au-pill-dark">Create a free account</Link>
            <Link data-sound="open" to="/intel/login" className="au-pill au-pill-light">Sign in</Link>
          </div>
        </div>
        <div className="au-hero-stat" aria-hidden="true">
          <LineChart size={15} />
          <span>Phase 1 live · 40+ series · prices every 3 seconds</span>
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
            <img className="ix-shot-light" src="/intel/terminal-v4-light.jpg" width="1600" height="933" loading="lazy" alt="The Polygon Intel terminal in light mode." />
            <img className="ix-shot-dark" src="/intel/terminal-v4-dark.jpg" width="1600" height="933" loading="lazy" alt="The Polygon Intel terminal in dark mode." />
          </figure>
        </div>
      </section>

      {/* What is inside */}
      <section className="au-sec">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">What is inside</span>
            <h2>Everything in Phase 1</h2>
            <p className="ab-sub">Live now for every account, free during early access.</p>
          </div>
          <div className="ix-feat">
            {FEATURES.map(({ icon: Icon, t, d, c }) => (
              <div key={t} className="au-card hm-area ix-feat-card">
                <span className="au-icon"><Icon size={22} /></span>
                <h3>{t}</h3>
                <p>{d}</p>
                {c && <ul className="ix-chips">{c.map((x) => <li key={x}>{x}</li>)}</ul>}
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

      {/* Coming next */}
      <section className="au-sec au-sec-alt">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">Coming next</span>
            <h2>Next in the terminal</h2>
          </div>
          <div className="ix-three">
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
              <Link data-sound="open" to="/intel/login?mode=signup" className="au-pill au-pill-dark">Create a free account <ArrowRight size={17} /></Link>
              <Link data-sound="open" to="/intel/login" className="au-pill au-pill-light">Sign in</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
