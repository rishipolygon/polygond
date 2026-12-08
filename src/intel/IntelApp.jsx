import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth.jsx'
import Login from './Login.jsx'
import Terminal from './Terminal.jsx'
import './intel.css'

// Polygon Intel: a separate product inside the site at /intel, with its own
// layout (no site nav or footer), its own sign-in and its own theme.
function Guard({ children }) {
  const { user, ready } = useAuth()
  if (!ready) return <div className="pi-boot">POLYGON INTEL</div>
  return user ? children : <Navigate to="/intel/login" replace />
}

export default function IntelApp() {
  return (
    <AuthProvider>
      <div className="pi">
        <Routes>
          <Route path="login" element={<Login />} />
          <Route index element={<Guard><Terminal /></Guard>} />
          <Route path="*" element={<Navigate to="/intel" replace />} />
        </Routes>
      </div>
    </AuthProvider>
  )
}
