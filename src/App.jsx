import { Routes, Route, useLocation, Navigate } from 'react-router-dom'
import { useEffect, lazy, Suspense } from 'react'
import Nav from './components/Nav.jsx'
import Footer from './components/Footer.jsx'
import Ambient from './components/Ambient.jsx'
import IntelSpotlight from './components/IntelSpotlight.jsx'
import Home from './pages/Home.jsx'
import Blog from './pages/Blog.jsx'
import Post from './pages/Post.jsx'
import About from './pages/About.jsx'
import IntelLanding from './pages/IntelLanding.jsx'
import Legal from './pages/Legal.jsx'
import Desk from './pages/Desk.jsx'
import Explainer from './pages/Explainer.jsx'
import Briefs from './pages/Briefs.jsx'
import Brief from './pages/Brief.jsx'
import { BRIEFS_PAGE_ENABLED } from './lib/briefs.js'

// Polygon Intel is a separate product with its own layout and theme.
// It loads on demand, so the research site does not carry its code.
const IntelApp = lazy(() => import('./intel/IntelApp.jsx'))

// New page: start at the top, or at the #anchor when the link has one
// (e.g. /desk?industry=power#library).
function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    const el = hash && document.getElementById(decodeURIComponent(hash.slice(1)))
    if (el) el.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

export default function App() {
  const { pathname } = useLocation()
  if (pathname === '/intel' || pathname.startsWith('/intel/')) {
    return (
      <Suspense fallback={<div className="pi"><div className="pi-boot">POLYGON INTEL</div></div>}>
        <ScrollToTop />
        <Routes>
          <Route path="/intel/*" element={<IntelApp />} />
        </Routes>
      </Suspense>
    )
  }
  return (
    <>
      <ScrollToTop />
      <Ambient />
      <Nav />
      <IntelSpotlight />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<Post />} />
          <Route path="/brief" element={BRIEFS_PAGE_ENABLED ? <Briefs /> : <Navigate to="/" replace />} />
          <Route path="/brief/:slug" element={<Brief />} />
          <Route path="/dashboard" element={<Navigate to="/intel" replace />} />
          <Route path="/polygon-intel" element={<IntelLanding />} />
          <Route path="/about" element={<About />} />
          <Route path="/terms" element={<Legal doc="terms" />} />
          <Route path="/privacy" element={<Legal doc="privacy" />} />
          <Route path="/disclaimer" element={<Legal doc="disclaimer" />} />
          <Route path="/desk" element={<Desk />} />
          <Route path="/desk/:slug" element={<Explainer />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <Footer />
    </>
  )
}
