// Site-wide background: a faint dot grid drifting slowly behind every page,
// with two soft glows. Pure CSS (aura.css, .au-ambient), transform-only
// animation, follows the theme tokens and stops for reduced motion.
export default function Ambient() {
  return (
    <div className="au-ambient" aria-hidden="true">
      <div className="au-ambient-grid" />
      <div className="au-ambient-orb au-ambient-orb-1" />
      <div className="au-ambient-orb au-ambient-orb-2" />
    </div>
  )
}
