import { FACETS } from '../lib/mark.js'

// The Polygon Digital "Ridge" mark, inlined so it inherits currentColor
// and flips with the theme. Geometry lives in src/lib/mark.js.
export default function Mark({ size = 28, className = '', ...props }) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      {...props}
    >
      {FACETS.map(({ points, opacity }, i) => (
        <polygon
          key={i}
          points={points.map((p) => p.join(',')).join(' ')}
          fill="currentColor"
          fillOpacity={opacity}
        />
      ))}
    </svg>
  )
}
