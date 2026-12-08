import { Link } from 'react-router-dom'
import Mark from './Mark.jsx'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Mark size={16} />
          <span>© {new Date().getFullYear()} Polygon Digital</span>
        </div>
        <nav className="footer-legal" aria-label="Links">
          <Link to="/polygon-intel" className="footer-intel">Polygon Intel</Link>
          <Link to="/intel/login">Sign in</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/disclaimer">Disclaimer</Link>
        </nav>
        <div className="footer-right">
          <a
            className="footer-social"
            href="https://www.linkedin.com/company/polygondigitalca/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Polygon Digital on LinkedIn"
            title="LinkedIn"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
              <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.07 2.07 0 1 1 0-4.13 2.07 2.07 0 0 1 0 4.13zM7.12 20.45H3.55V9h3.57v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.22.79 24 1.77 24h20.45c.98 0 1.78-.78 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
            </svg>
          </a>
          <span className="footer-mono">polygond.com · Calgary</span>
        </div>
      </div>
      <p className="footer-fine">Polygon Digital and Polygon Intel give research and market information for general use. It is not investment advice. <Link to="/disclaimer">Read the disclaimer</Link>.</p>
    </footer>
  )
}
