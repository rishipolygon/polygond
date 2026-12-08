import { useParams, Link, Navigate } from 'react-router-dom'
import { marked } from 'marked'
import { briefs } from '../lib/briefs.js'
import { formatDate } from '../lib/posts.js'
import Share from '../components/Share.jsx'
import Subscribe from '../components/Subscribe.jsx'

marked.setOptions({ gfm: true })

export default function Brief() {
  const { slug } = useParams()
  const brief = briefs.find((b) => b.slug === slug)
  if (!brief) return <Navigate to="/brief" replace />

  return (
    <>
      <section className="page page-narrow dk-article">
        <Link to="/brief" className="dk-more">← All briefs</Link>
        <header className="article-head">
          <span className="dk-chip">
            WEEKLY BRIEF{brief.issue ? ` · ISSUE ${brief.issue}` : ''} · {formatDate(brief.date).toUpperCase()}
          </span>
          <h1>{brief.title}</h1>
        </header>
        <article className="article brief" dangerouslySetInnerHTML={{ __html: marked.parse(brief.body) }} />
        <Share title={brief.title} path={`/brief/${brief.slug}`} story={false} label="Share this brief" />
      </section>
      <Subscribe />
    </>
  )
}
