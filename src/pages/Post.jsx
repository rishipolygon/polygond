import { createElement } from 'react'
import { useParams, Link, Navigate } from 'react-router-dom'
import { marked } from 'marked'
import { posts } from '../lib/posts.js'
import Share from '../components/Share.jsx'
import { noteChip } from '../components/NoteCard.jsx'
import { charts, CHART_TOKEN } from '../components/charts/index.js'
import { photoFor } from '../lib/photos.js'
import IntelPromo from '../components/IntelPromo.jsx'
import { deskForPost, intelHref } from '../lib/links.js'
import SubscribeNudge from '../components/SubscribeNudge.jsx'

marked.setOptions({ gfm: true })

// Splits a body on `[[chart:key]]` lines into an array of markdown strings and
// chart keys, so interactive figures can be React while the prose stays markdown.
function splitBody(body) {
  const parts = []
  let last = 0
  CHART_TOKEN.lastIndex = 0
  let m
  while ((m = CHART_TOKEN.exec(body)) !== null) {
    parts.push({ md: body.slice(last, m.index) })
    parts.push({ chart: m[1] })
    last = m.index + m[0].length
  }
  parts.push({ md: body.slice(last) })
  return parts.filter((p) => (p.chart ? charts[p.chart] : p.md.trim()))
}

export default function Post() {
  const { slug } = useParams()
  const post = posts.find((p) => p.slug === slug)
  if (!post) return <Navigate to="/blog" replace />

  const photo = photoFor(post.slug)
  const idx = posts.indexOf(post)
  const newer = posts[idx - 1]
  const older = posts[idx + 1]

  return (
    <section className="page page-narrow dk-article">
      <Link to="/blog" className="dk-more">← All research</Link>

      <header className="article-head">
        <span className="dk-chip">{noteChip(post)} · RISHI B.</span>
        <h1>{post.title}</h1>
      </header>

      {photo && (
        <figure className="article-hero">
          <img
            src={photo.src}
            srcSet={`${photo.srcSm} 800w, ${photo.src} 1600w`}
            sizes="(max-width: 900px) 100vw, 860px"
            alt={photo.alt}
            style={{ objectPosition: photo.focus }}
            fetchPriority="high"
            decoding="async"
          />
          <figcaption>
            Photo: <a href={photo.page} target="_blank" rel="noopener noreferrer">{photo.author}</a>, {photo.license}, via Wikimedia Commons
          </figcaption>
        </figure>
      )}

      <article className="article">
        {splitBody(post.body).map((part, i) =>
          part.chart ? (
            createElement(charts[part.chart], { key: i })
          ) : (
            <div key={i} dangerouslySetInnerHTML={{ __html: marked.parse(part.md) }} />
          )
        )}
      </article>

      <Share slug={post.slug} title={post.title} />

      {(() => {
        const desk = deskForPost(post)
        if (!desk.length) return null
        return (
          <aside className="dk-ondesk">
            <h2>Background on the Desk</h2>
            <div className="dk-ondesk-grid">
              {desk.map((e) => (
                <div key={e.slug} className="au-card dk-ondesk-card">
                  <Link to={`/desk/${e.slug}`}><span className="ab-step">THE DESK · {e.minutes} MIN READ</span><b>{e.title}</b><span>{e.summary}</span></Link>
                  {e.intel && <Link to={intelHref(e.intel)} className="dk-live sm"><i />See it live</Link>}
                </div>
              ))}
            </div>
          </aside>
        )
      })()}

      <IntelPromo variant="nudge" />

      <nav className="post-nav">
        {older ? (
          <Link to={`/blog/${older.slug}`} className="post-nav-link">
            <span className="dk-chip">← OLDER</span>
            {older.title}
          </Link>
        ) : <span />}
        {newer ? (
          <Link to={`/blog/${newer.slug}`} className="post-nav-link post-nav-next">
            <span className="dk-chip">NEWER →</span>
            {newer.title}
          </Link>
        ) : <span />}
      </nav>

      <SubscribeNudge key={post.slug} />
    </section>
  )
}
