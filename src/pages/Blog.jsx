import { useState } from 'react'
import { PILLARS, pillarOf } from '../lib/energy.js'
import { posts } from '../lib/posts.js'
import NoteCard from '../components/NoteCard.jsx'

export default function Blog() {
  const [pillar, setPillar] = useState('all')
  const shown = pillar === 'all' ? posts : posts.filter((p) => pillarOf(p) === pillar)

  return (
    <section className="dk-page">
      <header className="dk-page-head">
        <span className="dk-chip">TWO NOTES A WEEK</span>
        <h1 className="dk-serif">Research</h1>
        <p>
          In-depth notes on oil and gas, power markets and the infrastructure behind AI.
          Every note states a view, shows the numbers and says what would change our mind.
        </p>
      </header>

      <div className="pillar-tabs">
        <button type="button" className={pillar === 'all' ? 'on' : ''} onClick={() => setPillar('all')}>All</button>
        {PILLARS.map((p) => (
          <button key={p.key} type="button" className={pillar === p.key ? 'on' : ''} onClick={() => setPillar(p.key)}>{p.label}</button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="dk-empty">No notes in this area yet.</p>
      ) : (
        <div className="dk-note-grid">
          {shown.map((post) => <NoteCard key={post.slug} post={post} />)}
        </div>
      )}
    </section>
  )
}
