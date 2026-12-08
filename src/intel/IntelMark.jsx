import Mark from '../components/Mark.jsx'

export default function IntelMark({ small = false }) {
  return (
    <span className={`pi-mark${small ? ' pi-mark-sm' : ''}`}>
      <Mark size={small ? 20 : 26} />
      <span className="pi-mark-name">POLYGON</span>
      <span className="pi-mark-tag">INTEL</span>
    </span>
  )
}
