// Lambert conformal conic (the usual projection for maps of Canada), on a sphere,
// scaled so the area the map shows fits a VIEW.w × VIEW.h box. Shared by the
// base-map build (scripts/geo/build-basemap.mjs) and the browser, so pipelines
// and borders line up.
const RAD = Math.PI / 180
const P1 = 33 * RAD, P2 = 60 * RAD, P0 = 45 * RAD, L0 = -100 // standard parallels 33° and 60°, centred on 100°W
const t = (p) => Math.tan(Math.PI / 4 + p / 2)
const N = Math.log(Math.cos(P1) / Math.cos(P2)) / Math.log(t(P2) / t(P1))
const F = (Math.cos(P1) * t(P1) ** N) / N
const R0 = F / t(P0) ** N

function raw(lon, lat) {
  const r = F / t(lat * RAD) ** N, a = N * (lon - L0) * RAD
  return [r * Math.sin(a), R0 - r * Math.cos(a)]
}

// The area the map frames: the Pacific coast to the Atlantic, the oil sands to the Gulf Coast
const FRAME = [[-131, 59.5], [-66, 59.5], [-131, 27], [-66, 27], [-100, 60.5], [-100, 26.5], [-131, 44], [-66, 44]]
const pts = FRAME.map(([lo, la]) => raw(lo, la))
const x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0]))
const y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1]))
const W = 1000, S = W / (x1 - x0)
export const VIEW = { w: W, h: Math.round((y1 - y0) * S) }

// [lon, lat] -> [x, y] in map units, y down
export function project(lon, lat) {
  const [x, y] = raw(lon, lat)
  return [(x - x0) * S, (y1 - y) * S]
}
