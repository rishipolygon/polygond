import { Routes, Route, useLocation, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import Nav from './components/Nav.jsx'
import Footer from './components/Footer.jsx'
import Ambient from './components/Ambient.jsx'
import Home from './pages/Home.jsx'
import Blog from './pages/Blog.jsx'
import Post from './pages/Post.jsx'
import About from './pages/About.jsx'
import Desk from './pages/Desk.jsx'
import Explainer from './pages/Explainer.jsx'
import Briefs from './pages/Briefs.jsx'
import Brief from './pages/Brief.jsx'
import Dashboard from './pages/Dashboard.jsx'
import { BRIEFS_PAGE_ENABLED } from './lib/briefs.js'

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
  return (
    <>
      <ScrollToTop />
      <Ambient />
      <Nav />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<Post />} />
          <Route path="/brief" element={BRIEFS_PAGE_ENABLED ? <Briefs /> : <Navigate to="/" replace />} />
          <Route path="/brief/:slug" element={<Brief />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/about" element={<About />} />
          <Route path="/desk" element={<Desk />} />
          <Route path="/desk/:slug" element={<Explainer />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <Footer />
    </>
  )
}
