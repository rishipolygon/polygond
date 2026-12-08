import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { formatDate } from '../lib/posts.js'
import { pillarLabel, pillarOf } from '../lib/energy.js'
import Cover from '../lib/covers.jsx'

export const readMinutes = (post) => Math.max(1, Math.round(post.body.replace(/<[^>]+>/g, ' ').split(/\s+/).length / 230))

export function noteChip(post) {
  const pillar = pillarOf(post)
  return `${pillar ? `${pillarLabel(pillar).toUpperCase()} · ` : ''}${formatDate(post.date).toUpperCase()}`
}

// One research note as a card. Used on the home page and the Research page.
export default function NoteCard({ post }) {
  const pillar = pillarOf(post)
  return (
    <Link to={`/blog/${post.slug}`} className="au-card au-note">
      <span className="au-note-cover" aria-hidden="true">
        <Cover slug={post.slug} />
        {pillar && <span className="au-cover-tag">{pillarLabel(pillar)}</span>}
      </span>
      <span className="au-note-meta">
        <span>{formatDate(post.date)} · {readMinutes(post)} min</span>
      </span>
      <h3>{post.title}</h3>
      {post.summary && <p>{post.summary}</p>}
      <span className="au-note-go" aria-hidden="true"><ArrowUpRight size={18} /></span>
    </Link>
  )
}
