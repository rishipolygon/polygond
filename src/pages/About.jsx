import { Link } from 'react-router-dom'
import { Flame, Zap, Cpu, ArrowRight, FileText, BookOpen, Plus, Activity } from 'lucide-react'
import Subscribe from '../components/Subscribe.jsx'
import { posts, formatDate } from '../lib/posts.js'
import { PILLARS } from '../lib/energy.js'
import Mark from '../components/Mark.jsx'
import { explainers } from '../lib/learn.js'

// About: for someone landing here for the first time. In order: what this is,
// what it publishes, why energy, how the work is done, who is behind it,
// common questions, and where to start.

const CHAIN = [
  { icon: Flame, title: 'Gas and oil', text: 'Most new electricity in North America starts as natural gas.' },
  { icon: Zap, title: 'Power and grids', text: 'Plants, transmission and the load growth they have to meet.' },
  { icon: Cpu, title: 'Data centers', text: 'Where AI runs, and where that electricity ends up.' },
]

const RULES = [
  { title: 'One question per note', text: 'Each note takes a single question and stays on it.' },
  { title: 'A clear view', text: 'Every note says what we think, not just what happened.' },
  { title: 'Every figure sourced', text: 'Numbers come from primary sources, and the charts behind the view are shown.' },
  { title: 'What would change our mind', text: 'Every note names the evidence that would prove it wrong.' },
]

const FAQ = [
  {
    q: 'Is this investment advice?',
    a: 'No. Everything here is research and education. It is not a recommendation to buy or sell anything, and it is not tailored to anyone’s situation.',
  },
  {
    q: 'What is Polygon Intel?',
    a: 'Our live market terminal. It shows live prices, forward curves, spreads, balances, rates, FX and prediction-market odds on one screen, with technicals, a netback calculator, three insights on every series and a dashboard built from the topics you pick. It is free during early access.',
  },
  {
    q: 'Where do the numbers come from?',
    a: 'From primary sources wherever possible: government agencies, grid operators, regulators, exchanges and company filings. Each research note lists its sources at the end, and every series in Polygon Intel names its source.',
  },
  {
    q: 'Do I need a background in energy or finance?',
    a: 'No. The Desk explainers start from the basics and assume no prior knowledge. The research notes build on them and link back where a term needs explaining.',
  },
  {
    q: 'How do I get new research and Polygon Intel updates?',
    a: 'Subscribe by email at the bottom of this page, or follow Polygon Digital on LinkedIn. To use Polygon Intel, create a free account.',
  },
]

export default function About() {
  const latest = posts[0]
  const first = posts[posts.length - 1]

  const facts = [
    { v: posts.length, l: 'Research notes' },
    { v: explainers.length, l: 'Explainers' },
    { v: PILLARS.length, l: 'Coverage areas' },
    { v: '40+', l: 'Live series in Intel' },
    first && { v: new Date(first.date).getUTCFullYear(), l: 'Publishing since' },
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
              Polygon Digital explains and analyses oil and gas, power markets and the infrastructure
              behind AI, for people who want to understand how the energy system really works. Polygon
              Intel, our live terminal, puts the market numbers behind that work on one screen.
            </p>
          </div>
          <dl className="au-card ab-stats">
            {facts.map((f) => (
              <div key={f.l}>
                <dd>{f.v}</dd>
                <dt>{f.l}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 2. What does it publish? */}
      <section className="au-sec au-sec-alt">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">What we publish</span>
            <h2>Research for the view. The Desk for the basics. Intel for the market.</h2>
          </div>
          <div className="ab-offer ab-offer-3">
            <Link to="/blog" className="au-card ab-offer-card">
              <span className="au-icon"><FileText size={22} /></span>
              <h3>Research notes</h3>
              <p>
                In-depth analysis of one question at a time: a capacity auction, a turbine shortage,
                a deal. Written for readers who follow the industry and want a clear argument with
                the numbers shown.
              </p>
              <span className="au-topic-foot">{posts.length} notes · read the research <ArrowRight size={15} /></span>
            </Link>
            <Link to="/desk" className="au-card ab-offer-card">
              <span className="au-icon"><BookOpen size={22} /></span>
              <h3>The Desk</h3>
              <p>
                Explainers on how AI infrastructure, power, oil and gas and energy
                finance work, organised from the basics to the issues shaping each industry now.
              </p>
              <span className="au-topic-foot">{explainers.length} explainers · start learning <ArrowRight size={15} /></span>
            </Link>
            <Link to="/polygon-intel" className="au-card ab-offer-card hm-way-live">
              <span className="au-icon"><Activity size={22} /></span>
              <h3>Polygon Intel</h3>
              <p>
                A live terminal for crude, heavy oil, refining, gas, FX, rates and macro, with
                Kalshi and Polymarket odds next to the prices. Forward curves, technicals, three insights on every series, and a
                dashboard built from your topics.
              </p>
              <span className="au-topic-foot">40+ series · open Polygon Intel <ArrowRight size={15} /></span>
            </Link>
          </div>
        </div>
      </section>

      {/* 3. Why energy? */}
      <section className="au-sec">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">Why energy</span>
            <h2>AI runs on electricity. We follow the whole chain.</h2>
            <p className="ab-sub">
              The AI build-out is often told as a story about chips. Underneath it is a story about
              power: where it comes from, how it reaches a data center, and who pays to build it.
            </p>
          </div>
          <ol className="ab-flow">
            {CHAIN.map(({ icon: Icon, title, text }, i) => (
              <li key={title}>
                <span className="au-icon"><Icon size={22} /></span>
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
                {i < CHAIN.length - 1 && <ArrowRight className="ab-flow-arrow" size={18} aria-hidden="true" />}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 4. How is it done? */}
      <section className="au-sec au-sec-alt">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">How we work</span>
            <h2>The same four rules, every note</h2>
          </div>
          <ol className="au-card ab-rules2">
            {RULES.map((r, i) => (
              <li key={r.title}>
                <span className="ab-num">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <h3>{r.title}</h3>
                  <p>{r.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 5. Who is behind it? */}
      <section className="au-sec">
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
              <p className="ab-founder-story">
                Polygon began as a blog that explained what was moving markets. The questions kept
                leading back to energy: gas, power, and the data centers that need both. Energy is now
                the whole focus.
              </p>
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
                <a className="au-pill au-pill-light au-pill-sm" href="mailto:contact@polygond.com">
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

      {/* 6. Common questions */}
      <section className="au-sec au-sec-alt">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">Questions</span>
            <h2>Good to know</h2>
          </div>
          <div className="ab-faq">
            {FAQ.map((f) => (
              <details key={f.q} className="au-card">
                <summary>
                  {f.q}
                  <Plus size={18} aria-hidden="true" />
                </summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Where do I start? */}
      <section className="au-sec">
        <div className="au-wrap">
          <div className="au-card ab-start">
            <div>
              <span className="au-eyebrow">Where to start</span>
              <h2>Read the latest note, learn the basics, or open the terminal</h2>
              {latest && (
                <p>
                  Latest: <Link to={`/blog/${latest.slug}`} className="ab-start-link">{latest.title}</Link>
                  <span className="ab-start-date"> · {formatDate(latest.date)}</span>
                </p>
              )}
            </div>
            <div className="ab-start-cta">
              {latest && <Link to={`/blog/${latest.slug}`} className="au-pill au-pill-dark">Read it <ArrowRight size={17} /></Link>}
              <Link to="/desk" className="au-pill au-pill-light">Start learning</Link>
              <Link to="/polygon-intel" className="au-pill au-pill-light au-pill-intel"><Mark size={18} />Polygon Intel</Link>
            </div>
          </div>
        </div>
      </section>

      <Subscribe />
    </>
  )
}
