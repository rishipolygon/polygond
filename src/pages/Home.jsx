import { Link } from 'react-router-dom'
import Subscribe from '../components/Subscribe.jsx'
import EnergyField from '../components/EnergyField.jsx'
import { posts } from '../lib/posts.js'
import NoteCard from '../components/NoteCard.jsx'

export default function Home() {
  return (
    <>
      <section className="dk-hero">
        <EnergyField />
        <div className="dk-hero-veil" aria-hidden="true" />
        <div className="dk-hero-copy">
          <h1>Energy, Power and AI Infrastructure</h1>
          <span className="dk-hero-tag">Data. Charts. A clear view.</span>
          <p>
            Researching the economics and investment trends in oil and gas, power markets and the infrastructure behind AI.
          </p>
          <div className="dk-cta">
            <Link to="/blog" className="dk-btn dk-btn-solid">Read the research</Link>
            <Link to="/about" className="dk-btn">About Polygon</Link>
          </div>
        </div>
      </section>

      {posts.length > 0 && (
        <section className="dk-notes">
          <div className="dk-sec-head">
            <h2 className="dk-serif">Research notes</h2>
            <Link to="/blog" className="dk-more">All research <span className="arrow">→</span></Link>
          </div>
          <div className="dk-note-grid">
            {posts.slice(0, 6).map((post) => <NoteCard key={post.slug} post={post} />)}
          </div>
        </section>
      )}

      <Subscribe />
    </>
  )
}
