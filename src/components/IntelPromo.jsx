import { Link } from 'react-router-dom'
import Mark from './Mark.jsx'
import { ArrowRight, LineChart, Percent, SlidersHorizontal, Sparkles, Activity } from 'lucide-react'

// Polygon Intel across the site.
// variant 'band': a large section with the terminal screenshot (Home).
// variant 'nudge': a small card at the end of a research note or explainer.

const POINTS = [
  { icon: LineChart, t: '40+ series', d: 'Crude, heavy oil, products, gas, FX and rates, with live prices every 3 seconds.' },
  { icon: Percent, t: 'Live market odds', d: 'Kalshi and Polymarket, next to the prices.' },
  { icon: Sparkles, t: 'CMA and the curve', d: 'Monthly averages, forward months and strips.' },
  { icon: SlidersHorizontal, t: 'Your topics', d: 'A dashboard built from what you follow.' },
]

// to / title / text: point the nudge at one view of the terminal (an explainer's live view)
export default function IntelPromo({ variant = 'band', to = '/polygon-intel', title, text }) {
  if (variant === 'nudge') {
    return (
      <aside className="au-card ip-nudge">
        <span className="au-icon"><Activity size={20} /></span>
        <div>
          <b>{title || 'See the live numbers in Polygon Intel'}</b>
          <p>{text || 'Prices, balances and market odds on one screen. Free during early access.'}</p>
        </div>
        <Link data-sound="open" to={to} className="au-pill au-pill-dark au-pill-sm">Open Polygon Intel <ArrowRight size={15} /></Link>
      </aside>
    )
  }
  return (
    <section className="au-sec ip-band">
      <div className="au-wrap">
        <div className="au-card ip-card">
          <div className="ip-copy">
            <span className="ip-badge"><i />New · Polygon Intel</span>
            <h2>The research, now live on one screen</h2>
            <p>
              Polygon Intel puts prices, forward curves, spreads, balances, rates and prediction-market odds in one
              terminal, with live prices every 3 seconds. Pick your topics and get a dashboard built for you.
            </p>
            <ul className="ip-points">
              {POINTS.map(({ icon: Icon, t, d }) => (
                <li key={t}><Icon size={17} aria-hidden="true" /><span><b>{t}</b>{d}</span></li>
              ))}
            </ul>
            <div className="ip-cta">
              <Link data-sound="open" to="/intel/login?mode=signup" className="au-pill au-pill-dark">Create a free account</Link>
              <Link to="/polygon-intel" className="au-pill au-pill-light au-pill-intel"><Mark size={18} />See the product <ArrowRight size={16} /></Link>
            </div>
          </div>
          <Link to="/polygon-intel" className="ip-shot" aria-label="See Polygon Intel">
            <img className="ix-shot-light" src="/intel/terminal-v4-light.jpg" width="1600" height="933" loading="lazy" alt="The Polygon Intel terminal in light mode." />
            <img className="ix-shot-dark" src="/intel/terminal-v4-dark.jpg" width="1600" height="933" loading="lazy" alt="The Polygon Intel terminal in dark mode." />
          </Link>
        </div>
      </div>
    </section>
  )
}
