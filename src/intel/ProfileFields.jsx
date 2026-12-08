import { INDUSTRIES, HEARD, ROLES } from './profile.js'

// The profile inputs, shared by sign-up and the Profile panel.
export default function ProfileFields({ v, set, full = false }) {
  const field = (k, label, props = {}) => (
    <label className="lg-field">
      <span>{label}{props.required === false && <em> · optional</em>}</span>
      <input value={v[k]} onChange={(e) => set(k, e.target.value)} required {...props} />
    </label>
  )
  const select = (k, label, list, required = true) => (
    <label className="lg-field">
      <span>{label}{!required && <em> · optional</em>}</span>
      <select value={v[k]} data-empty={!v[k]} onChange={(e) => set(k, e.target.value)} required={required}>
        <option value="" disabled>Choose one</option>
        {list.map((x) => <option key={x} value={x}>{x}</option>)}
      </select>
    </label>
  )
  return (
    <div className="lg-fields">
      <div className="lg-two">
        {field('first_name', 'First name', { autoComplete: 'given-name' })}
        {field('last_name', 'Last name', { autoComplete: 'family-name' })}
      </div>
      {field('company', 'Company', { autoComplete: 'organization' })}
      {full && field('job_title', 'Job title', { autoComplete: 'organization-title', required: false })}
      {field('phone', 'Phone number', { type: 'tel', autoComplete: 'tel', inputMode: 'tel', placeholder: '+1 403 555 0123', pattern: '[0-9+()\\-. ]{7,20}', title: 'Use digits, spaces, +, - or brackets' })}
      {full ? (
        <div className="lg-two">
          {select('industry', 'Industry', INDUSTRIES)}
          {select('role', 'Role', ROLES, false)}
        </div>
      ) : select('industry', 'Industry', INDUSTRIES)}
      {select('heard_from', 'How did you hear about us?', HEARD)}
    </div>
  )
}
