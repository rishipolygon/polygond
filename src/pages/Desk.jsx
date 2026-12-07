import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import Subscribe from '../components/Subscribe.jsx'
import { INDUSTRIES, TRACKS, explainers, industryOf } from '../lib/learn.js'
import { RESOURCES } from '../lib/resources.js'

// The Desk: plain-language explainers on how each industry works, filterable
// by industry. Each industry runs from basics (Start here) to current issues
// (Go deeper). The source library sits folded away at the foot of the page.

export default function Desk() {
  const [params, setParams] = useSearchParams()
  const asked = params.get('industry')
  const industry = INDUSTRIES.some((i) => i.key === asked) ? asked : 'all'

  function pick(key, jump = false) {
    setParams(key === 'all' ? {} : { industry: key }, { replace: true, preventScrollReset: true })
    if (jump) document.getElementById('explainers')?.scrollIntoView({ behavior: 'smooth' })
  }

  const groups = INDUSTRIES.filter((i) => industry === 'all' || i.key === industry)
  const library = RESOURCES.filter((r) => industry === 'all' || r.industries.includes(industry))

  return (
    <>
      <section className="au-sec ab-intro">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">The Desk</span>
            <h1 className="ab-title">Learn how the industry works</h1>
            <p className="ab-lead">
              Short, plain-language explainers on the ideas behind our research. Pick an industry, begin
              with the basics, then go deeper into the issues shaping it now.
            </p>
          </div>

          <div className="pillar-tabs lr-tabs" role="group" aria-label="Filter by industry">
            <button type="button" className={industry === 'all' ? 'on' : ''} onClick={() => pick('all')}>All</button>
            {INDUSTRIES.map((i) => (
              <button key={i.key} type="button" className={industry === i.key ? 'on' : ''} onClick={() => pick(i.key)}>
                {i.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="au-sec au-sec-alt" id="explainers">
        <div className="au-wrap lr-groups">
          {groups.map((g) => {
            const Icon = g.icon
            const list = explainers.filter((e) => e.industry === g.key)
            return (
              <div key={g.key} className="lr-group">
                <header className="lr-group-head">
                  <span className="au-icon"><Icon size={22} /></span>
                  <div>
                    <h2>{g.label}</h2>
                    <p>{g.text}</p>
                  </div>
                </header>
                {TRACKS.map((t) => {
                  // On the overview, each industry shows only its basics.
                  if (industry === 'all' && t.key !== 'start') return null
                  const inTrack = list.filter((e) => e.track === t.key).slice(0, industry === 'all' ? 3 : undefined)
                  if (inTrack.length === 0) return null
                  return (
                    <div key={t.key} className="lr-track">
                      <div className="lr-track-head">
                        <h3 className="lr-track-label">{t.label}</h3>
                        <span>{t.text}</span>
                      </div>
                      <div className="lr-grid">
                        {inTrack.map((e) => (
                          <Link key={e.slug} to={`/desk/${e.slug}`} className="au-card lr-card">
                            <span className="ab-step">{String(list.indexOf(e) + 1).padStart(2, '0')} · {e.minutes} min read</span>
                            <h3>{e.title}</h3>
                            <p>{e.summary}</p>
                            <span className="au-topic-foot">Read <ArrowRight size={15} /></span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )
                })}
                {industry === 'all' && (
                  <button type="button" className="au-pill au-pill-light lr-all" onClick={() => pick(g.key, true)}>
                    All {list.length} {g.label} explainers <ArrowRight size={16} />
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </section>

      <Subscribe />

      <section className="au-sec lr-lib-sec" id="library">
        <div className="au-wrap">
          <details className="lr-lib-wrap">
            <summary>Sources we use ({library.length})</summary>
            <ul className="lr-lib">
              {library.map((r) => (
                <li key={r.id}>
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="lr-res">
                    <span className="lr-res-name">{r.name} <ArrowUpRight size={14} aria-hidden="true" /></span>
                    <span className="lr-org">{r.org} · {r.industries.map((k) => industryOf(k)?.label).join(', ')}</span>
                  </a>
                </li>
              ))}
            </ul>
          </details>
        </div>
      </section>
    </>
  )
}
