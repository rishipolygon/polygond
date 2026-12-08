import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/500.css'
import { Link } from 'react-router-dom'
import {
  ArrowRight, Bell, Calculator, Download, Droplet, Flame, Gauge, LayoutDashboard, LineChart,
  Plus, ShieldCheck, Zap, FileText, Briefcase, Users,
} from 'lucide-react'
import EnergyField from '../components/EnergyField.jsx'

// Product page for Polygon Intel. Same layout and components as the research
// site (hero, section heads, cards, FAQ), re-tinted green through the
// .ix-theme variables. Follows the site light / dark switch. The app is at /intel.

const COVERAGE = [
  { icon: Droplet, t: 'Crude and products', d: 'Benchmarks, the heavy differential and refining margins.', v: ['WTI · Brent', 'WCS Hardisty', 'WCS–WTI · Brent–WTI', '3-2-1 crack'] },
  { icon: Flame, t: 'Natural gas', d: 'US and Alberta prices against the storage balance.', v: ['Henry Hub', 'Alberta gas (C$/GJ)', 'US storage vs 5-yr'] },
  { icon: Gauge, t: 'Canadian egress', d: 'Throughput against capacity on each export line.', v: ['Trans Mountain', 'Enbridge Mainline', 'Keystone'] },
  { icon: Zap, t: 'Power and FX', d: 'The Alberta pool and the currency behind netbacks.', v: ['AESO pool price', 'USD/CAD'] },
]

const USERS = [
  { icon: LineChart, t: 'Analysts', d: 'Every series with its source and a CSV download. Drop it straight into a model, no copying from screenshots.' },
  { icon: Users, t: 'Trade teams', d: 'Spreads, differentials and egress utilisation on one screen, refreshed twice each weekday.' },
  { icon: Briefcase, t: 'Executives', d: 'The prices and pipeline numbers that move Western Canadian netbacks, in one view.' },
]

const HOW = [
  { icon: LineChart, t: 'Interactive charts', d: 'Hover any chart for the value on each date. Switch between 6 months, 1 year and 2 years.' },
  { icon: Download, t: 'CSV on every panel', d: 'Download the full history behind each chart in one click.' },
  { icon: FileText, t: 'Every number sourced', d: 'FRED, the Government of Alberta, EIA and the Canada Energy Regulator, named on each panel.' },
  { icon: ShieldCheck, t: 'Stale data is marked', d: 'If a source does not answer, the panel keeps its last value and shows a STALE flag.' },
]

const NEXT = [
  { icon: Bell, t: 'Price alerts', d: 'Set a level, for example WCS–WTI wider than −$15, and get an email when it crosses.' },
  { icon: Calculator, t: 'Netback calculator', d: 'Compare Mainline, Keystone, TMX and rail back to Hardisty.' },
  { icon: LayoutDashboard, t: 'Executive summary', d: 'Five numbers and one line each, every morning.' },
]

const FAQ = [
  { q: 'Is it free?', a: 'Yes, while Polygon Intel is in early access. Create an account with your work email.' },
  { q: 'How current is the data?', a: 'The data refreshes twice each weekday. Daily prices are end-of-day spot prices from public sources and lag the market by one or more days. Monthly series are averages.' },
  { q: 'Why no AECO or NGX settlements?', a: 'Exchange settlements need a licence. Polygon Intel shows the Alberta government monthly gas price for now.' },
  { q: 'Is this investment advice?', a: 'No. Polygon Intel is for information only. It is not a recommendation to buy or sell anything.' },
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
              for energy desks
              <span className="au-h1-pill" aria-hidden="true">
                <span className="au-tile au-tile-1"><Droplet /></span>
                <span className="au-tile au-tile-2"><Flame /></span>
                <span className="au-tile au-tile-3"><Zap /></span>
              </span>
            </span>
          </h1>
          <p className="au-rise au-d2">
            Crude differentials, gas, Canadian pipeline egress and power in one terminal.
            Every number sourced. Every series downloads as CSV.
          </p>
          <div className="au-cta au-rise au-d3">
            <Link to="/intel/login?mode=signup" className="au-pill au-pill-dark">Create a free account</Link>
            <Link to="/intel/login" className="au-pill au-pill-light">Sign in</Link>
          </div>
        </div>
        <div className="au-hero-stat" aria-hidden="true">
          <LineChart size={15} />
          <span>15 series · 4 markets · refreshed twice each weekday</span>
        </div>
      </section>

      {/* The product */}
      <section className="au-sec au-sec-alt">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">The terminal</span>
            <h2>One screen for the Western Canadian barrel</h2>
          </div>
          <figure className="au-card ix-shot">
            <img className="ix-shot-light" src="/intel/terminal-light.jpg" width="1600" height="933" loading="lazy" alt="The Polygon Intel terminal in light mode: a price ticker above panels for WTI, Brent–WTI, the 3-2-1 crack, WCS and the WCS–WTI differential, each with a chart." />
            <img className="ix-shot-dark" src="/intel/terminal.jpg" width="1600" height="933" loading="lazy" alt="The Polygon Intel terminal: a price ticker above panels for WTI, Brent–WTI, the 3-2-1 crack, WCS and the WCS–WTI differential, each with a chart." />
          </figure>
        </div>
      </section>

      {/* Coverage */}
      <section className="au-sec">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">Coverage</span>
            <h2>Four markets. One balance.</h2>
            <p className="ab-sub">Egress sets the WCS discount, gas sets the cost of steam, and the dollar sets the netback.</p>
          </div>
          <div className="hm-areas">
            {COVERAGE.map(({ icon: Icon, t, d, v }) => (
              <div key={t} className="au-card hm-area">
                <span className="au-icon"><Icon size={22} /></span>
                <h3>{t}</h3>
                <p>{d}</p>
                <ul className="ix-series">{v.map((x) => <li key={x}>{x}</li>)}</ul>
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
            {USERS.map(({ icon: Icon, t, d }) => (
              <div key={t} className="au-card hm-way">
                <span className="au-icon"><Icon size={22} /></span>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="au-sec">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">How it works</span>
            <h2>The same four rules, every panel</h2>
          </div>
          <ol className="au-card ab-rules2">
            {HOW.map((r, i) => (
              <li key={r.t}>
                <span className="ab-num">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <h3>{r.t}</h3>
                  <p>{r.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Coming next */}
      <section className="au-sec au-sec-alt">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">Coming next</span>
            <h2>On the roadmap</h2>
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

      {/* FAQ */}
      <section className="au-sec">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">Questions</span>
            <h2>Good to know</h2>
          </div>
          <div className="ab-faq">
            {FAQ.map((f) => (
              <details key={f.q} className="au-card">
                <summary>{f.q}<Plus size={18} aria-hidden="true" /></summary>
                <p>{f.a}</p>
              </details>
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
