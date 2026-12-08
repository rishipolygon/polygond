import { NavLink, Link, useLocation } from 'react-router-dom'
import Mark from './Mark.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import { BRIEFS_PAGE_ENABLED } from '../lib/briefs.js'

// On the Polygon Intel page the nav folds into one small green Polygon button
// and opens on hover (pointer devices only; touch keeps the full nav).
export default function Nav() {
  const { pathname } = useLocation()
  const intel = pathname.startsWith('/polygon-intel')
  return (
    <header className={`au-nav-wrap${intel ? ' au-nav-intel' : ''}`}>
      <nav className="au-nav">
        <Link to="/" className="au-brand">
          <Mark size={24} />
          <span>Polygon Digital</span>
        </Link>
        <div className="au-links">
          <NavLink to="/" end className="au-link-home">Home</NavLink>
          <NavLink to="/blog">Research</NavLink>
          <NavLink to="/desk">Desk</NavLink>
          {BRIEFS_PAGE_ENABLED && <NavLink to="/brief">Brief</NavLink>}
          <NavLink to="/about">About</NavLink>
        </div>
        <div className="au-nav-end">
          <ThemeToggle />
          <Link to="/blog" className="au-pill au-pill-dark au-pill-sm">Read research</Link>
          <Link to={intel ? '/intel' : '/polygon-intel'} className="au-intel-btn" aria-label={intel ? 'Open the Polygon Intel terminal' : 'Polygon Intelligence'}>
            <span className="au-intel-face">
              <span className="au-intel-ico"><Mark size={18} /></span>
              <span className="au-intel-txt">{intel ? 'Open terminal' : 'Polygon Intelligence'}</span>
            </span>
          </Link>
        </div>
      </nav>
    </header>
  )
}
