import { Link } from 'react-router-dom'

// The consent boxes: terms, privacy and the disclaimer (required), and
// product emails (optional). Links open in a new tab, so a form is not lost.
export default function Consent({ v, set }) {
  const L = (to, t) => <Link to={to} target="_blank" rel="noopener noreferrer">{t}</Link>
  return (
    <div className="lg-consent">
      <label className="lg-check">
        <input type="checkbox" required checked={v.terms} onChange={(e) => set('terms', e.target.checked)} />
        <span>I agree to the {L('/terms', 'Terms of Service')} and the {L('/privacy', 'Privacy Policy')}. I understand that Polygon Intel gives general market information, not investment advice ({L('/disclaimer', 'Disclaimer')}).</span>
      </label>
      <label className="lg-check">
        <input type="checkbox" checked={v.marketing} onChange={(e) => set('marketing', e.target.checked)} />
        <span>Send me product updates by email. Optional; you can stop them at any time.</span>
      </label>
    </div>
  )
}
