import { Link } from 'react-router-dom'
import { formatDate } from '../lib/posts.js'
import { pillarLabel, pillarOf } from '../lib/energy.js'
import Cover from '../lib/covers.jsx'

// One research note as a card. Used on the home page and the Research page so
// notes look the same everywhere.
export function noteChip(post) {
  const pillar = pillarOf(post)
  return `${pillar ? `${pillarLabel(pillar).toUpperCase()} · ` : ''}${formatDate(post.date).toUpperCase()}`
}

export default function NoteCard({ post }) {
  return (
    <Link to={`/blog/${post.slug}`} className="dk-note">
      <span className="dk-note-cover" aria-hidden="true"><Cover slug={post.slug} /></span>
      <span className="dk-chip">{noteChip(post)}</span>
      <h3>{post.title}</h3>
      {post.summary && <p>{post.summary}</p>}
    </Link>
  )
}
