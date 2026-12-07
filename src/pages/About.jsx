import { Link } from 'react-router-dom'
import { Flame, Zap, Cpu, ArrowRight, Target, Compass, BarChart3, RefreshCw } from 'lucide-react'
import Subscribe from '../components/Subscribe.jsx'
import { posts, formatDate } from '../lib/posts.js'
import { PILLARS, pillarOf } from '../lib/energy.js'
import { TOPICS } from '../lib/topics.js'

// About: written for someone landing here for the first time. Each section
// answers one question in order: what is this, how did it start, what does
// it cover, how does it work, who is behind it, where do I start.

const CHAIN = [
  { icon: Flame, title: 'Wells and pipelines', text: 'Most new electricity in North America starts as natural gas.' },
  { icon: Zap, title: 'Power plants and grids', text: 'Turbines, transmission and the load growth they have to meet.' },
  { icon: Cpu, title: 'Data centers', text: 'Where AI runs, and where all that electricity ends up.' },
]

const PRINCIPLES = [
  { icon: Target, title: 'One question', text: 'Each note takes a single question and stays on it.' },
  { icon: Compass, title: 'A clear view', text: 'Every note states what we think, not just what happened.' },
  { icon: BarChart3, title: 'Sourced data and charts', text: 'Every figure is sourced and the charts behind the view are shown.' },
  { icon: RefreshCw, title: 'What would change our mind', text: 'Every note says what evidence would prove it wrong.' },
]

export default function About() {
  const latest = posts[0]
  const first = posts[posts.length - 1]

  const story = [
    { step: first ? formatDate(first.date) : 'The start', title: 'A blog about markets', text: 'Polygon started as a blog that explained what was moving markets.' },
    { step: 'Along the way', title: 'The questions led to energy', text: 'The questions kept leading back to energy: gas, power, and the data centers that need both.' },
    { step: 'Today', title: 'Independent energy research', text: 'Energy is now the whole focus. No bank owns the view and no desk needs it to land a certain way.' },
  ]

  const facts = [
    { v: posts.length, l: 'Research notes' },
    { v: PILLARS.length, l: 'Coverage areas' },
    first && { v: new Date(first.date).getUTCFullYear(), l: 'First note published' },
    latest && { v: formatDate(latest.date), l: 'Latest note' },
  ].filter(Boolean)

  return (
    <>
      {/* 1. What is this? */}
      <section className="au-sec ab-intro">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">About Polygon</span>
            <h1 className="ab-title">Independent research on the energy behind AI</h1>
            <p className="ab-lead">
              Polygon Digital is an independent research platform covering oil and gas,
              power markets and the infrastructure behind AI.
            </p>
          </div>
          <dl className="ab-facts">
            {facts.map((f) => (
              <div key={f.l} className="au-card ab-fact">
                <dt>{f.l}</dt>
                <dd>{f.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 2. What does it follow? */}
      <section className="au-sec au-sec-alt">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">What Polygon is</span>
            <h2>AI runs on electricity. We follow the whole chain.</h2>
            <p className="ab-sub">From the gas in the ground to the data centers at the end of the line.</p>
          </div>
          <ol className="ab-chain">
            {CHAIN.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="au-card ab-card">
                <span className="au-icon"><Icon size={22} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
                {i < CHAIN.length - 1 && <ArrowRight className="ab-chain-arrow" size={20} aria-hidden="true" />}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 3. How did it start? */}
      <section className="au-sec">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">How it started</span>
            <h2>From a markets blog to energy research</h2>
          </div>
          <ol className="ab-story">
            {story.map((s, i) => (
              <li key={s.title} className="au-card ab-card">
                <span className="ab-step">{String(i + 1).padStart(2, '0')} · {s.step}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 4. What does it cover? */}
      <section className="au-sec au-sec-alt">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">What we cover</span>
            <h2>Four areas. One energy system.</h2>
          </div>
          <div className="au-topics">
            {PILLARS.map((p) => {
              const Icon = TOPICS[p.key].icon
              const count = posts.filter((x) => pillarOf(x) === p.key).length
              return (
                <Link key={p.key} to={`/blog?topic=${p.key}`} className="au-card au-topic">
                  <span className="au-icon"><Icon size={22} /></span>
                  <h3>{p.label}</h3>
                  <p>{TOPICS[p.key].text}</p>
                  <span className="au-topic-foot">{count === 0 ? 'First note in preparation' : `${count} ${count === 1 ? 'note' : 'notes'}`} <ArrowRight size={15} /></span>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* 5. How does it work? */}
      <section className="au-sec">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">How every note works</span>
            <h2>The same four rules, every time</h2>
          </div>
          <ol className="ab-rules">
            {PRINCIPLES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="au-card ab-card">
                <span className="au-icon"><Icon size={22} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 6. Who is behind it? */}
      <section className="au-sec au-sec-alt">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">Who is behind it</span>
            <h2>Founder</h2>
          </div>
          <div className="au-card ab-founder">
            <img className="ab-founder-photo" src="/rishi-headshot.png" alt="Rishi B." width="160" height="160" loading="lazy" />
            <div className="ab-founder-text">
              <h3>Rishi B.</h3>
              <span className="ab-founder-role">Founder, Polygon Digital</span>
              <blockquote>
                “I started Polygon to do one thing well: read a market honestly and say what I
                actually think. Today that market is energy, and the power and infrastructure that
                AI depends on. No desk and no house view to protect, just the numbers and the
                reasoning.”
              </blockquote>
              <div className="ab-founder-links">
                <a className="au-pill au-pill-light au-pill-sm" href="https://www.linkedin.com/in/rishabhbalakrishnan/" target="_blank" rel="noopener noreferrer">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
                    <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.07 2.07 0 1 1 0-4.13 2.07 2.07 0 0 1 0 4.13zM7.12 20.45H3.55V9h3.57v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.22.79 24 1.77 24h20.45c.98 0 1.78-.78 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
                  </svg>
                  LinkedIn
                </a>
                <a className="au-pill au-pill-light au-pill-sm" href="mailto:rishabh.yyc@gmail.com">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="m3 7 9 6 9-6" />
                  </svg>
                  Email
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Where do I start? */}
      <section className="au-sec">
        <div className="au-wrap">
          <div className="au-card ab-start">
            <div>
              <span className="au-eyebrow">Where to start</span>
              <h2>Read the latest note</h2>
              {latest && (
                <p>
                  <Link to={`/blog/${latest.slug}`} className="ab-start-link">{latest.title}</Link>
                  <span className="ab-start-date"> · {formatDate(latest.date)}</span>
                </p>
              )}
            </div>
            <div className="ab-start-cta">
              {latest && <Link to={`/blog/${latest.slug}`} className="au-pill au-pill-dark">Read it <ArrowRight size={17} /></Link>}
              <Link to="/blog" className="au-pill au-pill-light">All research</Link>
            </div>
          </div>
        </div>
      </section>

      <Subscribe />
    </>
  )
}
