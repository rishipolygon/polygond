import { Link } from 'react-router-dom'
import { Flame, Zap, Cpu, ArrowRight, FileText, BookOpen, Activity } from 'lucide-react'
import IntelPromo from '../components/IntelPromo.jsx'
import Subscribe from '../components/Subscribe.jsx'
import { posts, formatDate } from '../lib/posts.js'
import EnergyField from '../components/EnergyField.jsx'
import { pillarLabel, pillarOf } from '../lib/energy.js'
import Cover from '../lib/covers.jsx'
import { readMinutes } from '../components/NoteCard.jsx'
import Mark from '../components/Mark.jsx'
import { INDUSTRIES, explainers } from '../lib/learn.js'

// Home: what Polygon is in one screen, then the newest research, the two ways
// to use the site (read the research, learn the basics), each area of
// coverage, and a starting point for someone new to the industry.

export default function Home() {
  const latest = posts[0]
  const recent = posts.slice(1, 5)
  const starters = INDUSTRIES.map((i) => explainers.find((e) => e.industry === i.key)).filter(Boolean)

  return (
    <>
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
          <Link to="/polygon-intel" className="au-badge au-rise">
            <Activity size={15} />
            <span className="au-badge-hot">New: Polygon Intel</span>
            <i />
            <span className="au-badge-dim"><b />Live terminal</span>
          </Link>
          <h1 className="au-rise au-d1">
            Energy, power and{' '}
            <span className="au-h1-line">
              AI infrastructure
              <span className="au-h1-pill" aria-hidden="true">
                <span className="au-tile au-tile-1"><Flame /></span>
                <span className="au-tile au-tile-2"><Cpu /></span>
                <span className="au-tile au-tile-3"><Zap /></span>
              </span>
            </span>
          </h1>
          <p className="au-rise au-d2">
            Independent research, explainers and a live market terminal for oil and gas, power markets and the infrastructure behind AI.
          </p>
          <div className="au-cta au-rise au-d3">
            <Link to="/blog" className="au-pill au-pill-dark">Read the research</Link>
            <Link to="/polygon-intel" className="au-pill au-pill-light au-pill-intel"><Mark size={18} />Open Polygon Intel</Link>
          </div>
        </div>
        {latest && (
          <div className="au-hero-stat" aria-hidden="true">
            <FileText size={15} />
            <span>{posts.length} research notes · {explainers.length} explainers · 40+ live series</span>
          </div>
        )}
      </section>

      {/* Polygon Intel */}
      <IntelPromo />

      {/* The newest research */}
      {latest && (
        <section className="au-sec au-sec-alt">
          <div className="au-wrap">
            <div className="au-sec-head au-sec-head-row">
              <div>
                <span className="au-eyebrow">Latest research</span>
                <h2>New from the research desk</h2>
              </div>
              <Link to="/blog" className="au-pill au-pill-light au-pill-sm">All research <ArrowRight size={16} /></Link>
            </div>
            <div className="hm-latest">
              <Link to={`/blog/${latest.slug}`} className="au-card hm-feature">
                <span className="hm-feature-cover" aria-hidden="true">
                  <Cover slug={latest.slug} size="lg" eager />
                  {pillarOf(latest) && <span className="au-cover-tag">{pillarLabel(pillarOf(latest))}</span>}
                </span>
                <span className="hm-meta">
                  <span>{formatDate(latest.date)} · {readMinutes(latest)} min read</span>
                </span>
                <h3>{latest.title}</h3>
                {latest.summary && <p>{latest.summary}</p>}
                <span className="au-topic-foot">Read the note <ArrowRight size={15} /></span>
              </Link>
              <ul className="au-card hm-list">
                {recent.map((p) => (
                  <li key={p.slug}>
                    <Link to={`/blog/${p.slug}`}>
                      <span className="hm-meta">
                        {pillarOf(p) && <span className="au-tag">{pillarLabel(pillarOf(p))}</span>}
                        <span>{formatDate(p.date)}</span>
                      </span>
                      <span className="hm-list-title">{p.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Two ways to use the site */}
      <section className="au-sec">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">Three ways in</span>
            <h2>Read the analysis, learn the basics, or watch the market</h2>
          </div>
          <div className="hm-ways hm-ways-3">
            <Link to="/blog" className="au-card hm-way">
              <span className="au-icon"><FileText size={22} /></span>
              <span className="hm-way-count">{posts.length} notes</span>
              <h3>Research</h3>
              <p>
                In-depth notes that take one question at a time. Each one states a view, shows the
                numbers behind it and says what would change our mind.
              </p>
              <span className="au-topic-foot">Read the research <ArrowRight size={15} /></span>
            </Link>
            <Link to="/desk" className="au-card hm-way">
              <span className="au-icon"><BookOpen size={22} /></span>
              <span className="hm-way-count">{explainers.length} explainers</span>
              <h3>The Desk</h3>
              <p>
                Short explainers on how each industry works, from what a barrel is to
                how a power market sets its price. No background needed.
              </p>
              <span className="au-topic-foot">Start learning <ArrowRight size={15} /></span>
            </Link>
            <Link to="/polygon-intel" className="au-card hm-way hm-way-live">
              <span className="au-icon"><Activity size={22} /></span>
              <span className="hm-way-count">40+ series · live prices</span>
              <h3>Polygon Intel</h3>
              <p>
                A live terminal for prices, forward curves, spreads, balances, rates and market odds, with
                technicals and three insights on every series. Pick your topics and it builds your dashboard.
              </p>
              <span className="au-topic-foot">Open Polygon Intel <ArrowRight size={15} /></span>
            </Link>
          </div>
        </div>
      </section>

      {/* Each area, with both its research and its explainers */}
      <section className="au-sec au-sec-alt">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">Coverage</span>
            <h2>Four areas. One energy system.</h2>
            <p className="ab-sub">AI runs on electricity, most new electricity runs on gas, and capital decides what gets built.</p>
          </div>
          <div className="hm-areas">
            {INDUSTRIES.map((i) => {
              const Icon = i.icon
              const notes = posts.filter((p) => pillarOf(p) === i.pillar).length
              const learn = explainers.filter((e) => e.industry === i.key).length
              return (
                <div key={i.key} className="au-card hm-area">
                  <span className="au-icon"><Icon size={22} /></span>
                  <h3>{i.label}</h3>
                  <p>{i.text}</p>
                  <div className="hm-area-links">
                    <Link to={`/blog?topic=${i.pillar}`}>{notes} {notes === 1 ? 'note' : 'notes'} <ArrowRight size={14} /></Link>
                    <Link to={`/desk?industry=${i.key}`}>{learn} explainers <ArrowRight size={14} /></Link>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* A starting point for someone new */}
      {starters.length > 0 && (
        <section className="au-sec">
          <div className="au-wrap">
            <div className="au-card hm-start">
              <div className="hm-start-copy">
                <span className="au-eyebrow">New to the industry?</span>
                <h2>Start with these four</h2>
                <p>One short explainer from each area, about {starters.reduce((n, e) => n + e.minutes, 0)} minutes of reading in all.</p>
                <Link to="/desk" className="au-pill au-pill-dark au-pill-sm">See all explainers <ArrowRight size={16} /></Link>
              </div>
              <ol className="hm-start-list">
                {starters.map((e) => (
                  <li key={e.slug}>
                    <Link to={`/desk/${e.slug}`}>
                      <span className="hm-start-tag">{INDUSTRIES.find((i) => i.key === e.industry)?.label}</span>
                      <span className="hm-start-title">{e.title}</span>
                      <span className="hm-start-min">{e.minutes} min</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      )}

      <Subscribe />
    </>
  )
}
