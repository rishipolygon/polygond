import { useEffect, useRef } from 'react'

// Hero background: a field of dots seen in perspective, with slow waves moving
// through it, like current through a grid. Decorative only: it ignores the
// pointer and stops for people who prefer reduced motion. Colors follow the theme.

const COLS = 96
const ROWS = 48

export default function EnergyField() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let w = 0
    let h = 0

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    function draw(now) {
      const t = reduce ? 0 : now / 1000
      const css = getComputedStyle(canvas) // inherits theme vars (lets a page section re-tint it)
      const fg = css.getPropertyValue('--fg').trim() || '#f5f4f1'
      const flare = css.getPropertyValue('--flare').trim() || '#ff5b1f'
      ctx.clearRect(0, 0, w, h)

      const horizon = h * 0.34
      const focal = 1.15
      for (let r = 0; r < ROWS; r++) {
        // z: depth from far (large) to near (small)
        const z = 0.55 + ((ROWS - 1 - r) / (ROWS - 1)) * 4.2
        const scale = focal / z
        for (let c = 0; c < COLS; c++) {
          const x = (c / (COLS - 1) - 0.5) * 7.5
          const wave =
            Math.sin(x * 1.1 + t * 0.55) * 0.16 +
            Math.sin(z * 1.7 - t * 0.8) * 0.13 +
            Math.sin((x + z) * 0.7 + t * 0.35) * 0.1
          const sx = w / 2 + x * scale * w * 0.5
          if (sx < -10 || sx > w + 10) continue
          const sy = horizon + (0.62 - wave) * scale * h * 0.62
          const size = Math.max(0.6, 2.4 * scale)
          const crest = wave > 0.27
          ctx.globalAlpha = Math.min(0.85, 0.16 + scale * 0.6) * (crest ? 1 : 0.8)
          ctx.fillStyle = crest ? flare : fg
          ctx.fillRect(sx - size / 2, sy - size / 2, size, size)
        }
      }
      ctx.globalAlpha = 1
      if (!reduce) raf = requestAnimationFrame(draw)
    }

    resize()
    draw(0)
    const ro = new ResizeObserver(() => {
      resize()
      if (reduce) draw(0)
    })
    ro.observe(canvas)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [])

  return <canvas ref={ref} className="dk-field" aria-hidden="true" />
}
