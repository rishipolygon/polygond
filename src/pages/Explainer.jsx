import { useParams, Link, Navigate } from 'react-router-dom'
import { marked } from 'marked'
import { ArrowUpRight } from 'lucide-react'
import { explainers, industryOf } from '../lib/learn.js'
import { resourceById } from '../lib/resources.js'
import { intelHref, intelLabel } from '../lib/links.js'
import { researchFor } from '../lib/links.js'
import NoteCard from '../components/NoteCard.jsx'
import IntelPromo from '../components/IntelPromo.jsx'

marked.setOptions({ gfm: true })

export default function Explainer() {
  const { slug } = useParams()
  const e = explainers.find((x) => x.slug === slug)
  if (!e) return <Navigate to="/desk" replace />

  const ind = industryOf(e.industry)
  const siblings = explainers.filter((x) => x.industry === e.industry)
  const idx = siblings.indexOf(e)
  const next = siblings[idx + 1] || siblings[0]
  const sources = e.resources.map(resourceById).filter(Boolean)
  const related = researchFor(e)

  return (
    <section className="page page-narrow dk-article">
      <Link to={`/desk?industry=${e.industry}`} className="dk-more">← {ind?.label} explainers</Link>

      <header className="article-head">
        <span className="dk-chip">THE DESK · {ind?.label.toUpperCase()} · {e.minutes} MIN READ</span>
        <h1>{e.title}</h1>
        <p className="lr-dek">{e.summary}</p>
        {e.intel && <Link to={intelHref(e.intel)} className="dk-live"><i />Live in Polygon Intel: {intelLabel(e.intel)} <ArrowUpRight size={14} aria-hidden="true" /></Link>}
      </header>

      <article className="article" dangerouslySetInnerHTML={{ __html: marked.parse(e.body) }} />

      {sources.length > 0 && (
        <aside className="lr-sources">
          <h2>Further reading</h2>
          <ul>
            {sources.map((r) => (
              <li key={r.id}>
                <a href={r.url} target="_blank" rel="noopener noreferrer">
                  {r.name} <ArrowUpRight size={14} aria-hidden="true" />
                </a>
                <span>{r.org}</span>
              </li>
            ))}
          </ul>
        </aside>
      )}

      {e.intel
        ? <IntelPromo variant="nudge" to={intelHref(e.intel)} title={`See it live: ${intelLabel(e.intel)} in Polygon Intel`} text="The numbers in this explainer, on live prices. Free during early access." />
        : <IntelPromo variant="nudge" />}

      {next && next !== e && (
        <nav className="post-nav">
          <span />
          <Link to={`/desk/${next.slug}`} className="post-nav-link post-nav-next">
            <span className="dk-chip">NEXT IN {ind?.label.toUpperCase()} →</span>
            {next.title}
          </Link>
        </nav>
      )}

      {related.length > 0 && (
        <div className="lr-related">
          <h2>Related research</h2>
          <div className="lr-related-grid">
            {related.map((p) => <NoteCard key={p.slug} post={p} />)}
          </div>
        </div>
      )}
    </section>
  )
}
