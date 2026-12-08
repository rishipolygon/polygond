import { NavLink, Link } from 'react-router-dom'
import Mark from './Mark.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import { BRIEFS_PAGE_ENABLED } from '../lib/briefs.js'

export default function Nav() {
  return (
    <header className="au-nav-wrap">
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
          <Link to="/polygon-intel" className="au-pill au-pill-green au-pill-sm"><span className="pil-nav-long">Polygon </span>Intel</Link>
        </div>
      </nav>
    </header>
  )
}
