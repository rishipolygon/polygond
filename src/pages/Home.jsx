import { Link } from 'react-router-dom'
import { Flame, Zap, Cpu, ArrowRight, FileText } from 'lucide-react'
import Subscribe from '../components/Subscribe.jsx'
import { posts, formatDate } from '../lib/posts.js'
import NoteCard from '../components/NoteCard.jsx'
import EnergyField from '../components/EnergyField.jsx'
import { PILLARS, pillarOf } from '../lib/energy.js'
import { TOPICS } from '../lib/topics.js'
import { INDUSTRIES, explainers } from '../lib/learn.js'

export default function Home() {
  const latest = posts[0]

  return (
    <>
      <section className="au-hero">
        <div className="au-hero-bg" aria-hidden="true">
          <span className="au-blob au-blob-1" />
          <span className="au-blob au-blob-2" />
          <span className="au-blob au-blob-3" />
          <span className="au-blob au-blob-4" />
          <span className="au-blob au-blob-5" />
          <EnergyField />
        </div>
        <div className="au-hero-copy">
          {latest && (
            <Link to={`/blog/${latest.slug}`} className="au-badge au-rise">
              <FileText size={15} />
              <span className="au-badge-hot">Independent research</span>
              <i />
              <span className="au-badge-dim"><b />New note</span>
            </Link>
          )}
          <h1 className="au-rise au-d1">
            Energy, power and{' '}
            <span className="au-h1-line">
              AI infrastructure
              <span className="au-h1-pill" aria-hidden="true">
                <span className="au-tile au-tile-1"><Flame /></span>
                <span className="au-tile au-tile-2"><Cpu /></span>
                <span className="au-tile au-tile-3"><Zap /></span>
              </span>
            </span>
          </h1>
          <p className="au-rise au-d2">
            Researching the economics and investment trends in oil and gas, power markets and the infrastructure behind AI.
          </p>
          <div className="au-cta au-rise au-d3">
            <Link to="/blog" className="au-pill au-pill-dark">Read the research</Link>
            <Link to="/about" className="au-pill au-pill-light">About Polygon</Link>
          </div>
        </div>
        {latest && (
          <div className="au-hero-stat" aria-hidden="true">
            <FileText size={15} />
            <span>{posts.length} research notes · latest {formatDate(latest.date)}</span>
          </div>
        )}
      </section>

      <section className="au-sec au-sec-alt">
        <div className="au-wrap">
          <div className="au-sec-head">
            <span className="au-eyebrow">Coverage</span>
            <h2>Four areas we cover. One energy system.</h2>
          </div>
          <div className="au-topics">
            {PILLARS.map((p) => {
              const Icon = TOPICS[p.key].icon
              const count = posts.filter((x) => pillarOf(x) === p.key).length
              return (
                <Link key={p.key} to={`/blog?topic=${p.key}`} className="au-card au-topic">
                  <span className="au-icon"><Icon size={22} /></span>
                  <h3>{p.label}</h3>
                  <p>{TOPICS[p.key].text}</p>
                  <span className="au-topic-foot">{count === 0 ? 'First note in preparation' : `${count} ${count === 1 ? 'note' : 'notes'}`} <ArrowRight size={15} /></span>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {posts.length > 0 && (
        <section className="au-sec">
          <div className="au-wrap">
            <div className="au-sec-head au-sec-head-row">
              <div>
                <span className="au-eyebrow">Library</span>
                <h2>Recent research</h2>
              </div>
              <Link to="/blog" className="au-pill au-pill-light">All research <ArrowRight size={17} /></Link>
            </div>
            <div className="au-note-grid">
              {posts.slice(0, 6).map((post) => <NoteCard key={post.slug} post={post} />)}
            </div>
          </div>
        </section>
      )}

      <section className="au-sec au-sec-alt">
        <div className="au-wrap">
          <div className="au-sec-head au-sec-head-row">
            <div>
              <span className="au-eyebrow">The Desk</span>
              <h2>Learn how the industry works</h2>
            </div>
            <Link to="/desk" className="au-pill au-pill-light">Open the desk <ArrowRight size={17} /></Link>
          </div>
          <div className="au-topics">
            {INDUSTRIES.map((i) => {
              const Icon = i.icon
              const n = explainers.filter((e) => e.industry === i.key).length
              return (
                <Link key={i.key} to={`/desk?industry=${i.key}`} className="au-card au-topic">
                  <span className="au-icon"><Icon size={22} /></span>
                  <h3>{i.label}</h3>
                  <p>{i.text}</p>
                  <span className="au-topic-foot">{n} {n === 1 ? 'explainer' : 'explainers'} <ArrowRight size={15} /></span>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      <Subscribe />
    </>
  )
}
