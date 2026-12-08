import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { briefs } from '../lib/briefs.js'
import { formatDate } from '../lib/posts.js'
import Subscribe from '../components/Subscribe.jsx'

// Archive of the weekly brief: three changes a week, why they matter, what to watch.
export default function Briefs() {
  return (
    <>
      <section className="dk-page">
        <header className="dk-page-head">
          <span className="au-badge">Weekly brief</span>
          <h1>The weekly brief</h1>
          <p>
            One page, every Monday. The three changes in energy and AI power that mattered,
            why each one matters, and the dates to watch. Written for people who run trading
            books, analysis teams and companies.
          </p>
        </header>

        {briefs.length === 0 ? (
          <p className="dk-empty">The first brief comes out on Monday. Subscribe below to get it by email.</p>
        ) : (
          <ol className="brief-list">
            {briefs.map((b) => (
              <li key={b.slug}>
                <Link to={`/brief/${b.slug}`} className="au-card brief-row">
                  <span className="brief-row-meta">
                    {b.issue && <span className="au-tag">Issue {b.issue}</span>}
                    <span>{formatDate(b.date)}</span>
                  </span>
                  <span className="brief-row-title">{b.title}</span>
                  {b.summary && <span className="brief-row-sum">{b.summary}</span>}
                  <span className="au-note-go brief-row-go" aria-hidden="true"><ArrowUpRight size={18} /></span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>
      <Subscribe />
    </>
  )
}
