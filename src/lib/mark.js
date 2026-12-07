// The Polygon Digital "Ridge" mark: a hexagon cut into eight facets around a
// ridge between two inner points, shaded as if lit from the top right.
// One source of truth for the site (Mark.jsx), share images and Instagram cards.
// Geometry is in a 100 x 100 box. Opacity is applied to a single ink colour,
// so the mark works in any one colour on any background.

export const FACETS = [
  { points: [[10.2, 27], [50, 4], [40, 38]], opacity: 0.72 },
  { points: [[50, 4], [89.8, 27], [40, 38]], opacity: 0.97 },
  { points: [[40, 38], [89.8, 27], [62, 60]], opacity: 0.99 },
  { points: [[89.8, 27], [89.8, 73], [62, 60]], opacity: 0.87 },
  { points: [[89.8, 73], [50, 96], [62, 60]], opacity: 0.57 },
  { points: [[50, 96], [10.2, 73], [62, 60]], opacity: 0.32 },
  { points: [[62, 60], [10.2, 73], [40, 38]], opacity: 0.29 },
  { points: [[10.2, 73], [10.2, 27], [40, 38]], opacity: 0.42 },
]

// SVG markup for the mark in one colour. map(x, y) converts master units to
// output coordinates (defaults to the 100 x 100 box).
export function markSvg(color, map = (x, y) => [x, y]) {
  return FACETS.map(({ points, opacity }) => {
    const pts = points.map(([x, y]) => map(x, y).map((n) => +n.toFixed(2)).join(',')).join(' ')
    return `<polygon points="${pts}" fill="${color}" fill-opacity="${opacity}"/>`
  }).join('')
}
