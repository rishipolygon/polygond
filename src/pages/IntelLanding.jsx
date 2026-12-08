import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/500.css'
import '@fontsource/ibm-plex-mono/600.css'
import { Link } from 'react-router-dom'
import { ArrowRight, Bell, Calculator, Download, FileText, LayoutDashboard, LineChart, ShieldCheck } from 'lucide-react'

// Product page for Polygon Intel. Lives inside the research site (site nav and
// footer), in the product's black-and-green look. The app itself is at /intel.

const COVERAGE = [
  { k: 'Crude and products', v: ['WTI', 'Brent', 'WCS Hardisty', 'WCS–WTI', 'Brent–WTI', '3-2-1 crack'] },
  { k: 'Natural gas', v: ['Henry Hub', 'Alberta gas', 'US storage vs 5-yr'] },
  { k: 'Canadian egress', v: ['Trans Mountain', 'Enbridge Mainline', 'Keystone', 'Flow vs capacity'] },
  { k: 'Power and FX', v: ['AESO pool price', 'USD/CAD'] },
]

const USERS = [
  { t: 'Analysts', d: 'Every series with its source and a CSV download. Drop it straight into a model.' },
  { t: 'Trade teams', d: 'Spreads, differentials and egress utilisation on one screen, updated twice each weekday.' },
  { t: 'Executives', d: 'The prices and pipeline numbers that move Western Canadian netbacks, in one view.' },
]

const FEATURES = [
  { icon: LineChart, t: 'Interactive charts', d: 'Hover any chart for the value on each date. Switch between 6 months, 1 year and 2 years.' },
  { icon: Download, t: 'CSV on every panel', d: 'Download the full history behind each chart. No copying from screenshots.' },
  { icon: FileText, t: 'Every number sourced', d: 'FRED, the Government of Alberta, EIA and the Canada Energy Regulator. The source shows on each panel.' },
  { icon: ShieldCheck, t: 'Stale data is marked', d: 'If a source does not answer, the panel keeps the last value and shows a STALE flag.' },
]

const NEXT = [
  { icon: Bell, t: 'Price alerts', d: 'Set a level, for example WCS–WTI wider than −$15, and get an email when it crosses.' },
  { icon: Calculator, t: 'Netback calculator', d: 'Compare Mainline, Keystone, TMX and rail routes back to Hardisty.' },
  { icon: LayoutDashboard, t: 'Executive summary', d: 'Five numbers and one line each, every morning.' },
]

export default function IntelLanding() {
  return (
    <div className="pil">
      <section className="pil-hero">
        <div className="pil-grid-bg" aria-hidden="true" />
        <div className="au-wrap pil-hero-copy">
          <span className="pil-tag"><i aria-hidden="true" /> POLYGON INTEL<span className="pil-tag-more"> · FREE DURING EARLY ACCESS</span></span>
          <h1>Market intelligence for energy desks.</h1>
          <p>
            Crude differentials, gas, Canadian pipeline egress and power in one terminal.
            Every number sourced. Every series downloads as CSV.
          </p>
          <div className="pil-cta">
            <Link to="/intel/login?mode=signup" className="pil-btn">Create a free account <ArrowRight size={16} /></Link>
            <Link to="/intel/login" className="pil-btn pil-btn-ghost">Sign in</Link>
          </div>
        </div>
        <div className="au-wrap">
          <figure className="pil-shot">
            <img src="/intel/terminal.jpg" width="1600" height="933" alt="The Polygon Intel terminal: a price ticker above panels for WTI, Brent–WTI, the 3-2-1 crack, WCS and the WCS–WTI differential, each with a chart." />
          </figure>
        </div>
      </section>

      <section className="pil-sec">
        <div className="au-wrap">
          <h2 className="pil-h2"><span>Coverage</span></h2>
          <div className="pil-cov">
            {COVERAGE.map((c) => (
              <div key={c.k} className="pil-cov-col">
                <h3>{c.k}</h3>
                <ul>{c.v.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="pil-sec">
        <div className="au-wrap">
          <h2 className="pil-h2"><span>Built for</span></h2>
          <div className="pil-three">
            {USERS.map((u) => (
              <div key={u.t} className="pil-card">
                <h3>{u.t}</h3>
                <p>{u.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="pil-sec">
        <div className="au-wrap">
          <h2 className="pil-h2"><span>How it works</span></h2>
          <div className="pil-four">
            {FEATURES.map(({ icon: Icon, t, d }) => (
              <div key={t} className="pil-card">
                <Icon size={20} className="pil-ico" aria-hidden="true" />
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="pil-sec">
        <div className="au-wrap">
          <h2 className="pil-h2"><span>Coming next</span></h2>
          <div className="pil-three">
            {NEXT.map(({ icon: Icon, t, d }) => (
              <div key={t} className="pil-card pil-card-dim">
                <Icon size={20} className="pil-ico" aria-hidden="true" />
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="pil-sec pil-end">
        <div className="au-wrap pil-end-in">
          <h2>Open the terminal.</h2>
          <p>Free while in early access. Sign up with your work email.</p>
          <div className="pil-cta">
            <Link to="/intel/login?mode=signup" className="pil-btn">Create a free account <ArrowRight size={16} /></Link>
            <Link to="/intel/login" className="pil-btn pil-btn-ghost">Sign in</Link>
          </div>
          <p className="pil-fine">For information only. Not investment advice. Prices are end-of-day public data and lag the market by one or more days.</p>
        </div>
      </section>
    </div>
  )
}
