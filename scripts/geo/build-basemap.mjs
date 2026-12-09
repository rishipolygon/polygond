// Builds the pipeline map's base layer: provinces and states of Canada and the lower 48,
// Mexico and the large lakes, from Natural Earth 1:50m (public domain), projected and
// simplified into SVG paths. The browser draws them with no map library.
//
//   node scripts/geo/build-basemap.mjs <dir with the Natural Earth GeoJSON files>
//
// Needs, from github.com/nvkelso/natural-earth-vector/tree/master/geojson:
//   ne_50m_admin_1_states_provinces_lakes.geojson, ne_50m_admin_0_countries_lakes.geojson, ne_50m_lakes.geojson
import fs from 'node:fs'
import path from 'node:path'
import { project, VIEW } from '../../src/intel/pipelines/projection.js'

const dir = process.argv[2]
if (!dir) { console.error('usage: node scripts/geo/build-basemap.mjs <dir>'); process.exit(1) }
const read = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))
const OUT = 'src/intel/pipelines/basemap.json'
const TOL = 0.55 // simplification tolerance, in map units (the map is VIEW.w wide)
const BOX = { w: -140, e: -52, s: 23, n: 66 }

// Douglas–Peucker on projected points
function simplify(pts, tol) {
  if (pts.length < 4) return pts
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1
  const stack = [[0, pts.length - 1]]
  while (stack.length) {
    const [a, b] = stack.pop()
    const [ax, ay] = pts[a], [bx, by] = pts[b]
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy)
    let far = -1, fd = tol
    for (let i = a + 1; i < b; i++) {
      // distance to the segment's line; a closed ring starts and ends on one point, so use the distance to it
      const d = len < 1e-9 ? Math.hypot(pts[i][0] - ax, pts[i][1] - ay) : Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / len
      if (d > fd) { fd = d; far = i }
    }
    if (far > 0) { keep[far] = 1; stack.push([a, far], [far, b]) }
  }
  return pts.filter((_, i) => keep[i])
}
const area = (r) => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(s / 2) }
const inBox = (ring) => ring.some(([lon, lat]) => lon >= BOX.w && lon <= BOX.e && lat >= BOX.s && lat <= BOX.n)
const r1 = (v) => Math.round(v * 10) / 10

// geometry -> one SVG path string, dropping specks
function pathOf(geom, minArea = 2) {
  const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.type === 'MultiPolygon' ? geom.coordinates : []
  let d = ''
  for (const poly of polys) {
    if (!inBox(poly[0])) continue
    for (const ring of poly) {
      const pts = simplify(ring.map(([lon, lat]) => project(lon, lat)), TOL)
      if (pts.length < 4 || area(pts) < minArea) continue
      d += 'M' + pts.map(([x, y]) => `${r1(x)},${r1(y)}`).join('L') + 'Z'
    }
  }
  return d
}

const admin1 = read('ne_50m_admin_1_states_provinces_lakes.geojson').features
const prov = admin1
  .filter((f) => ['CAN', 'USA'].includes(f.properties.adm0_a3) && !['Hawaii', 'Alaska'].includes(f.properties.name))
  .map((f) => {
    const p = f.properties
    const [lx, ly] = project(p.longitude, p.latitude)
    return { name: p.name, code: p.postal, country: p.adm0_a3 === 'CAN' ? 'CA' : 'US', d: pathOf(f.geometry), lx: r1(lx), ly: r1(ly) }
  })
  .filter((x) => x.d)

const mexF = read('ne_50m_admin_0_countries_lakes.geojson').features.filter((f) => f.properties.ADM0_A3 === 'MEX' || f.properties.ADM0_A3 === 'CUB' || f.properties.ADM0_A3 === 'BHS')
const other = mexF.map((f) => pathOf(f.geometry, 4)).join('')

const lakes = read('ne_50m_lakes.geojson').features
  .filter((f) => (f.properties.scalerank ?? 9) <= 3)
  .map((f) => ({ name: f.properties.name, d: pathOf(f.geometry, 6) }))
  .filter((x) => x.d)

const out = { view: VIEW, prov, other, lakes: lakes.map((l) => l.d).join('') }
fs.mkdirSync(path.dirname(OUT), { recursive: true })
fs.writeFileSync(OUT, JSON.stringify(out))
console.log(`${OUT}: ${prov.length} provinces and states, ${lakes.length} lakes, ${(fs.statSync(OUT).size / 1024).toFixed(0)} KB`)
