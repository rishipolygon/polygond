import { photoFor } from './photos.js'

// Bespoke monochrome cover art for each post — one abstracted "poster" per note,
// drawn inline with `currentColor` so it inherits the ink/paper theme and adapts
// to dark mode exactly like the in-article charts do.
//
// Add a new post's art here keyed by slug; posts without a match fall back to a
// neutral geometric mark so the layout never breaks.

const VIEWBOX = '0 0 800 450'

function Frame({ children }) {
  return (
    <svg
      viewBox={VIEWBOX}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-hidden="true"
      focusable="false"
    >
      {/* subtle tonal panel so the art reads as a plate on both themes */}
      <rect x="0" y="0" width="800" height="450" fill="currentColor" fillOpacity="0.035" />
      {children}
    </svg>
  )
}

const mono = {
  fontFamily: "'IBM Plex Mono', monospace",
  fontSize: 15,
  letterSpacing: '0.22em',
  fontWeight: 500,
}

// ——— The token economy: cost collapsing (bars) while volume climbs (curve) ———
function TokenEconomy() {
  const bars = [
    { h: 292, o: 0.9 },
    { h: 116, o: 0.78 },
    { h: 46, o: 0.66 },
    { h: 20, o: 0.54 },
    { h: 11, o: 0.44 },
    { h: 7, o: 0.36 },
  ]
  const base = 372
  const bw = 74
  const x0 = 84
  const gap = 42
  return (
    <Frame>
      {/* faint field lines */}
      <g stroke="currentColor" strokeOpacity="0.1">
        <line x1="84" y1="80" x2="716" y2="80" />
        <line x1="84" y1="176" x2="716" y2="176" />
        <line x1="84" y1="272" x2="716" y2="272" />
        <line x1="84" y1="372" x2="716" y2="372" />
      </g>
      {/* cost: deflating bars */}
      {bars.map((b, i) => (
        <rect
          key={i}
          x={x0 + i * (bw + gap)}
          y={base - b.h}
          width={bw}
          height={b.h}
          fill="currentColor"
          fillOpacity={b.o}
        />
      ))}
      {/* volume: the opposing exponential climbing across the frame */}
      <polyline
        points="84,362 200,352 316,330 432,288 548,206 664,86 716,58"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.55"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="2 7"
      />
      <circle cx="716" cy="58" r="4.5" fill="currentColor" />
      <text x="84" y="42" fill="currentColor" fillOpacity="0.62" style={mono}>
        COST ↓
      </text>
      <text x="716" y="42" textAnchor="end" fill="currentColor" fillOpacity="0.62" style={mono}>
        VOLUME ↑
      </text>
    </Frame>
  )
}

// ——— The measuring stick: the dollar-ruler lengthening as oil falls ———
function MeasuringStick() {
  // the ruler rises left→right; ticks sit perpendicular to it
  const ax = 90
  const ay = 372
  const bx = 706
  const by = 96
  const ticks = []
  const N = 13
  for (let i = 0; i <= N; i++) {
    const t = i / N
    const x = ax + (bx - ax) * t
    const y = ay + (by - ay) * t
    // perpendicular direction (normal to the ruler line)
    const dx = bx - ax
    const dy = by - ay
    const len = Math.hypot(dx, dy)
    const nx = -dy / len
    const ny = dx / len
    const long = i % 5 === 0
    const l = long ? 22 : 12
    ticks.push(
      <line
        key={i}
        x1={x}
        y1={y}
        x2={x + nx * l}
        y2={y + ny * l}
        stroke="currentColor"
        strokeOpacity={long ? 0.85 : 0.5}
        strokeWidth={long ? 2 : 1.4}
      />
    )
  }
  return (
    <Frame>
      {/* oil, priced in the ruler, falling as the ruler grows */}
      <polyline
        points="92,120 220,182 348,236 476,288 604,340 700,384"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.4"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="700" cy="384" r="6" fill="currentColor" fillOpacity="0.4" />
      {/* the measuring stick */}
      <line x1={ax} y1={ay} x2={bx} y2={by} stroke="currentColor" strokeOpacity="0.9" strokeWidth="2.5" />
      {ticks}
      {/* the unit at the head of the stick */}
      <text x={bx + 6} y={by - 14} textAnchor="end" fill="currentColor" style={{ ...mono, fontSize: 30, letterSpacing: 0 }}>
        $
      </text>
      <text x="92" y="42" fill="currentColor" fillOpacity="0.62" style={mono}>
        USD ▲
      </text>
      <text x="700" y="420" textAnchor="end" fill="currentColor" fillOpacity="0.62" style={mono}>
        OIL ▼
      </text>
    </Frame>
  )
}

// ——— The gigawatt land grab: a transmission pylon over the fleet's power bars ——
function GigawattLandGrab() {
  return (
    <Frame>
      {/* the fleet: 1 GW · 1 GW · ~5 GW power footprints, faint behind */}
      <g fill="currentColor">
        <rect x="70" y="150" width="120" height="26" fillOpacity="0.16" />
        <rect x="70" y="212" width="120" height="26" fillOpacity="0.16" />
        <rect x="70" y="274" width="470" height="26" fillOpacity="0.22" />
      </g>
      <g stroke="currentColor" strokeOpacity="0.1">
        <line x1="70" y1="120" x2="70" y2="340" />
      </g>
      {/* catenary wires sweeping in from the fleet toward the pylon arms */}
      <g stroke="currentColor" strokeOpacity="0.32" fill="none" strokeWidth="1.4">
        <path d="M70,163 Q320,150 486,196" />
        <path d="M70,225 Q330,232 486,248" />
        <path d="M70,287 Q300,320 512,300" />
      </g>
      {/* transmission pylon (lattice) */}
      <g stroke="currentColor" strokeOpacity="0.85" strokeWidth="2.2" fill="none" strokeLinejoin="round">
        {/* legs */}
        <path d="M486,404 L560,78" />
        <path d="M634,404 L560,78" />
        {/* horizontal members */}
        <line x1="503" y1="330" x2="617" y2="330" />
        <line x1="521" y1="256" x2="599" y2="256" />
        <line x1="536" y1="196" x2="584" y2="196" />
        <line x1="548" y1="140" x2="572" y2="140" />
        {/* lattice bracing */}
        <path d="M486,404 L560,330 L634,404" strokeOpacity="0.5" />
        <path d="M503,330 L560,256 L617,330" strokeOpacity="0.5" />
        <path d="M521,256 L560,196 L599,256" strokeOpacity="0.5" />
        {/* cross-arms */}
        <line x1="470" y1="196" x2="650" y2="196" />
        <line x1="486" y1="248" x2="634" y2="248" />
        {/* insulators + conductor points */}
        <line x1="470" y1="196" x2="470" y2="210" />
        <line x1="650" y1="196" x2="650" y2="210" />
        <line x1="486" y1="248" x2="486" y2="262" />
        <line x1="634" y1="248" x2="634" y2="262" />
      </g>
      <g fill="currentColor">
        <circle cx="470" cy="212" r="3" />
        <circle cx="650" cy="212" r="3" />
        <circle cx="486" cy="264" r="3" />
        <circle cx="634" cy="264" r="3" />
        <circle cx="560" cy="78" r="3.5" />
      </g>
      {/* ground line */}
      <line x1="70" y1="404" x2="730" y2="404" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" />
      <text x="70" y="130" fill="currentColor" fillOpacity="0.62" style={mono}>
        POWER ▸ 1GW
      </text>
      <text x="730" y="42" textAnchor="end" fill="currentColor" fillOpacity="0.62" style={mono}>
        ~5 GW
      </text>
    </Frame>
  )
}

// ——— The DeepSeek discount: the official whale mark over a price-gap motif ———
// The logo path is the genuine DeepSeek brand mark (Simple Icons, 24×24 viewBox),
// rendered in brand blue. Behind it, two bars restate the article: a tall
// "frontier price" vs a sliver "DeepSeek price" — nearly-as-good, a fraction the cost.
const DEEPSEEK_LOGO_PATH =
  'M23.748 4.651c-.254-.124-.364.113-.512.233-.051.04-.094.09-.137.137-.372.397-.806.657-1.373.626-.829-.046-1.537.214-2.163.848-.133-.782-.575-1.248-1.247-1.548-.352-.155-.708-.311-.955-.65-.172-.24-.219-.509-.305-.774-.055-.16-.11-.323-.293-.35-.2-.031-.278.136-.356.276-.313.572-.434 1.202-.422 1.84.027 1.436.633 2.58 1.838 3.393.137.094.172.187.129.323-.082.28-.18.553-.266.833-.055.179-.137.218-.328.14a5.5 5.5 0 0 1-1.737-1.179c-.857-.828-1.631-1.743-2.597-2.46a12 12 0 0 0-.689-.47c-.985-.957.13-1.743.387-1.836.27-.098.094-.433-.778-.428-.872.003-1.67.295-2.687.685a3 3 0 0 1-.465.136 9.6 9.6 0 0 0-2.883-.101c-1.885.21-3.39 1.1-4.497 2.622C.082 8.776-.231 10.854.152 13.02c.403 2.284 1.568 4.175 3.36 5.653 1.857 1.533 3.997 2.284 6.438 2.14 1.482-.085 3.132-.284 4.994-1.86.47.234.962.328 1.78.398.629.058 1.235-.031 1.705-.129.735-.155.684-.836.418-.961-2.155-1.004-1.682-.595-2.112-.926 1.095-1.295 2.768-3.598 3.284-6.733.05-.346.115-.834.108-1.114-.004-.171.035-.238.23-.257a4.2 4.2 0 0 0 1.545-.475c1.397-.763 1.96-2.016 2.093-3.517.02-.23-.004-.467-.247-.588M11.58 18.168c-2.088-1.642-3.101-2.183-3.52-2.16-.39.024-.32.472-.234.763.09.288.207.487.371.74.114.167.192.416-.113.603-.673.416-1.842-.14-1.897-.168-1.361-.801-2.5-1.86-3.301-3.306-.775-1.393-1.225-2.888-1.299-4.482-.02-.385.094-.522.477-.592a4.7 4.7 0 0 1 1.53-.038c2.131.311 3.946 1.264 5.467 2.774.868.86 1.525 1.887 2.202 2.89.72 1.066 1.494 2.082 2.48 2.915.348.291.626.513.892.677-.802.09-2.14.109-3.055-.615zm1.001-6.44a.306.306 0 0 1 .415-.287.3.3 0 0 1 .113.074.3.3 0 0 1 .086.214c0 .17-.136.307-.308.307a.303.303 0 0 1-.306-.307m3.11 1.596c-.2.081-.4.151-.591.16a1.25 1.25 0 0 1-.798-.254c-.274-.23-.47-.358-.551-.758a1.7 1.7 0 0 1 .015-.588c.07-.327-.007-.537-.238-.727-.188-.156-.426-.199-.689-.199a.6.6 0 0 1-.254-.078.253.253 0 0 1-.114-.358 1 1 0 0 1 .192-.21c.356-.202.767-.136 1.146.016.352.144.618.408 1.001.782.392.451.462.576.685.915.176.264.336.536.446.848.066.194-.02.353-.25.45'

const DEEPSEEK_BLUE = '#4D6BFE'

function DeepseekDiscount() {
  const base = 372
  return (
    <Frame>
      {/* faint field lines */}
      <g stroke="currentColor" strokeOpacity="0.1">
        <line x1="84" y1="120" x2="716" y2="120" />
        <line x1="84" y1="246" x2="716" y2="246" />
        <line x1="84" y1="372" x2="716" y2="372" />
      </g>
      {/* the price gap: frontier vs DeepSeek */}
      <rect x="112" y={base - 300} width="86" height="300" fill="currentColor" fillOpacity="0.16" />
      <rect x="238" y={base - 22} width="86" height="22" fill="currentColor" fillOpacity="0.5" />
      <text x="155" y="42" textAnchor="middle" fill="currentColor" fillOpacity="0.6" style={mono}>
        FRONTIER
      </text>
      <text x="281" y="42" textAnchor="middle" fill="currentColor" fillOpacity="0.6" style={mono}>
        1/10 PRICE
      </text>
      {/* the official DeepSeek whale mark, brand blue, over the plate */}
      <g transform="translate(468 108) scale(9.6)">
        <path d={DEEPSEEK_LOGO_PATH} fill={DEEPSEEK_BLUE} />
      </g>
    </Frame>
  )
}

// ——— The Kimi shock: the official Moonshot AI mark over a price-gap motif ———
// The logo path is the genuine Moonshot AI brand mark (Simple Icons, 24×24
// viewBox). It is monochrome by design, so we draw it in `currentColor` and it
// inherits the ink/paper theme exactly like the charts. Behind it, two bars
// restate the article: a tall "frontier price" vs a short "Kimi price" — top-four
// capability at a fraction of the cost, with the weights open.
const MOONSHOT_LOGO_PATH =
  'm1.053 16.91 9.538 2.55a21 20.981 0 0 0 .06 2.031l5.956 1.592a12 11.99 0 0 1-15.554-6.172m-1.02-5.79 11.352 3.035a21 20.981 0 0 0-.469 2.01l10.817 2.89a12 11.99 0 0 1-1.845 2.004L.658 15.918a12 11.99 0 0 1-.625-4.796m1.593-5.146L13.573 9.17a21 20.981 0 0 0-1.01 1.874l11.297 3.02a21 20.981 0 0 1-.67 2.362l-11.55-3.087L.125 10.26a12 11.99 0 0 1 1.499-4.285ZM6.067 1.58l11.285 3.016a21 20.981 0 0 0-1.688 1.719l7.824 2.091a21 20.981 0 0 1 .513 2.664L2.107 5.218a12 11.99 0 0 1 3.96-3.638M21.68 4.866 7.222 1.003A12 11.99 0 0 1 21.68 4.866'

function KimiShock() {
  const base = 372
  return (
    <Frame>
      {/* faint field lines */}
      <g stroke="currentColor" strokeOpacity="0.1">
        <line x1="84" y1="120" x2="716" y2="120" />
        <line x1="84" y1="246" x2="716" y2="246" />
        <line x1="84" y1="372" x2="716" y2="372" />
      </g>
      {/* the price gap: closed frontier vs Kimi K3 */}
      <rect x="112" y={base - 300} width="86" height="300" fill="currentColor" fillOpacity="0.16" />
      <rect x="238" y={base - 150} width="86" height="150" fill="currentColor" fillOpacity="0.5" />
      <text x="155" y="42" textAnchor="middle" fill="currentColor" fillOpacity="0.6" style={mono}>
        FRONTIER
      </text>
      <text x="281" y="42" textAnchor="middle" fill="currentColor" fillOpacity="0.6" style={mono}>
        OPEN · ½ PRICE
      </text>
      {/* the official Moonshot AI mark, monochrome, over the plate */}
      <g transform="translate(452 96) scale(10.5)">
        <path d={MOONSHOT_LOGO_PATH} fill="currentColor" fillOpacity="0.9" />
      </g>
    </Frame>
  )
}

// ——— The barrel of intelligence: the price ladder collapsing into an open barrel ——
// Left: the hundredfold spread Chamath drew on air, from the $56 barrel down to the
// 50 cent one. Right: the barrel itself, drawn open at the top, because the real
// deflation arrived as published weights rather than as a price cut.
function BarrelOfIntelligence() {
  const base = 372
  const bars = [
    { h: 300, o: 0.9 },
    { h: 140, o: 0.72 },
    { h: 30, o: 0.56 },
    { h: 16, o: 0.46 },
    { h: 10, o: 0.4 },
    { h: 6, o: 0.34 },
  ]
  const bw = 44
  const gap = 22
  const x0 = 84
  return (
    <Frame>
      {/* faint field lines */}
      <g stroke="currentColor" strokeOpacity="0.1">
        <line x1="84" y1="96" x2="716" y2="96" />
        <line x1="84" y1="234" x2="716" y2="234" />
        <line x1="84" y1="372" x2="716" y2="372" />
      </g>
      {/* the price ladder, collapsing left to right */}
      {bars.map((b, i) => (
        <rect
          key={i}
          x={x0 + i * (bw + gap)}
          y={base - b.h}
          width={bw}
          height={b.h}
          fill="currentColor"
          fillOpacity={b.o}
        />
      ))}
      {/* the barrel, open at the top */}
      <g stroke="currentColor" fill="none" strokeWidth="2.4">
        <ellipse cx="560" cy="112" rx="75" ry="22" strokeOpacity="0.9" />
        <path d="M485,112 L485,338" strokeOpacity="0.9" />
        <path d="M635,112 L635,338" strokeOpacity="0.9" />
        <path d="M485,338 A 75 22 0 0 0 635,338" strokeOpacity="0.9" />
        {/* hoops */}
        <path d="M485,178 A 75 22 0 0 0 635,178" strokeOpacity="0.45" strokeWidth="1.8" />
        <path d="M485,272 A 75 22 0 0 0 635,272" strokeOpacity="0.45" strokeWidth="1.8" />
      </g>
      {/* the fill: what is actually in the barrel */}
      <path
        d="M485,238 L485,338 A 75 22 0 0 0 635,338 L635,238 A 75 22 0 0 1 485,238 Z"
        fill="currentColor"
        fillOpacity="0.22"
      />
      <ellipse cx="560" cy="238" rx="75" ry="22" fill="currentColor" fillOpacity="0.3" />
      <text x="84" y="42" fill="currentColor" fillOpacity="0.62" style={mono}>
        $56 ▼ $0.50
      </text>
      <text x="716" y="42" textAnchor="end" fill="currentColor" fillOpacity="0.62" style={mono}>
        1 BARREL = 1M TOKENS
      </text>
    </Frame>
  )
}

// ——— The margin call: a levered climb, then the vertical break ———
function MarginCallCover() {
  // the run-up is drawn solid; the unwind falls away as a stepped cascade
  const rungs = [
    { x: 470, y: 108 },
    { x: 520, y: 170 },
    { x: 570, y: 232 },
    { x: 620, y: 294 },
    { x: 670, y: 352 },
  ]
  return (
    <Frame>
      <g stroke="currentColor" strokeOpacity="0.1">
        <line x1="84" y1="108" x2="716" y2="108" />
        <line x1="84" y1="236" x2="716" y2="236" />
        <line x1="84" y1="364" x2="716" y2="364" />
      </g>
      {/* the doubling */}
      <polyline
        points="84,362 168,340 252,300 336,236 420,150 462,96"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.85"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="462" cy="96" r="5" fill="currentColor" />
      {/* the unwind, each step a tier of collateral failing */}
      {rungs.map((r, i) => (
        <g key={i}>
          <line
            x1={i === 0 ? 462 : rungs[i - 1].x}
            y1={i === 0 ? 96 : rungs[i - 1].y}
            x2={r.x}
            y2={r.y}
            stroke="currentColor"
            strokeOpacity={0.6 - i * 0.08}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <rect
            x={r.x - 3}
            y={r.y}
            width="6"
            height={396 - r.y}
            fill="currentColor"
            fillOpacity={0.16 - i * 0.02}
          />
        </g>
      ))}
      <text x="84" y="42" fill="currentColor" fillOpacity="0.62" style={mono}>
        9,385.59 ▼ 5,593.56
      </text>
      <text x="716" y="42" textAnchor="end" fill="currentColor" fillOpacity="0.62" style={mono}>
        1.2M CALLED
      </text>
    </Frame>
  )
}

// ——— The forced seller: a vertical run, a collapse into one block, then the
// bounce the seller never got to see ———
function ForcedSeller() {
  // the five positions that reprised once the forced seller was gone
  const bounce = [
    { x: 512, h: 84 },
    { x: 552, h: 82 },
    { x: 592, h: 79 },
    { x: 632, h: 76 },
    { x: 672, h: 64 },
  ]
  const base = 372
  return (
    <Frame>
      <g stroke="currentColor" strokeOpacity="0.1">
        <line x1="84" y1="108" x2="716" y2="108" />
        <line x1="84" y1="240" x2="716" y2="240" />
        <line x1="84" y1={base} x2="716" y2={base} />
      </g>
      {/* the run: 439% in six months */}
      <polyline
        points="84,356 156,332 228,286 300,214 356,124 392,86"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.85"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="392" cy="86" r="5" fill="currentColor" />
      {/* the drop: one month, no steps, no stopping */}
      <line
        x1="392"
        y1="86"
        x2="452"
        y2={base}
        stroke="currentColor"
        strokeOpacity="0.55"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* the block: the entire public book, transferred in one print */}
      <rect x="452" y={base - 30} width="34" height="30" fill="currentColor" fillOpacity="0.9" />
      {/* the bounce the seller no longer owned */}
      {bounce.map((b, i) => (
        <rect
          key={i}
          x={b.x}
          y={base - b.h}
          width="20"
          height={b.h}
          fill="currentColor"
          fillOpacity={0.34 - i * 0.04}
        />
      ))}
      <text x="84" y="42" fill="currentColor" fillOpacity="0.62" style={mono}>
        +439% ▼ −67%
      </text>
      <text x="716" y="42" textAnchor="end" fill="currentColor" fillOpacity="0.62" style={mono}>
        SOLD IN ONE PRINT
      </text>
    </Frame>
  )
}

// ——— The crown jewel: a fifth of the asset cut out, offered, and never taken ———
function CrownJewel() {
  const cx = 392
  const cy = 225
  const r = 116
  const off = 40 // how far the detached wedge sits from the body it came from
  const a1 = (-36 * Math.PI) / 180
  const a2 = (36 * Math.PI) / 180
  const p = (a, dx = 0) => [cx + dx + r * Math.cos(a), cy + r * Math.sin(a)]
  const [x1, y1] = p(a1)
  const [x2, y2] = p(a2)
  const [ox1, oy1] = p(a1, off)
  const [ox2, oy2] = p(a2, off)
  // the 80% that stays with the governing body, drawn the long way round
  const body = `M ${cx},${cy} L ${x2},${y2} A ${r} ${r} 0 1 1 ${x1},${y1} Z`
  // the 20% that was priced, separated from the whole it depends on
  const wedge = `M ${cx + off},${cy} L ${ox1},${oy1} A ${r} ${r} 0 0 1 ${ox2},${oy2} Z`
  return (
    <Frame>
      <circle cx={cx} cy={cy} r={r + 26} fill="none" stroke="currentColor" strokeOpacity="0.12" />
      <path d={body} fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeOpacity="0.55" strokeWidth="2.2" />
      {/* panel seams: the whole is assembled from parts that arrive separately */}
      <g stroke="currentColor" strokeOpacity="0.16" strokeWidth="1.4">
        <line x1={cx} y1={cy} x2={cx + r * Math.cos((150 * Math.PI) / 180)} y2={cy + r * Math.sin((150 * Math.PI) / 180)} />
        <line x1={cx} y1={cy} x2={cx + r * Math.cos((210 * Math.PI) / 180)} y2={cy + r * Math.sin((210 * Math.PI) / 180)} />
        <line x1={cx} y1={cy} x2={cx} y2={cy - r} />
        <line x1={cx} y1={cy} x2={cx} y2={cy + r} />
      </g>
      <path d={wedge} fill="currentColor" fillOpacity="0.04" stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" strokeDasharray="6 5" />
      <text x={cx + off + 74} y={cy + 6} textAnchor="middle" fill="currentColor" fillOpacity="0.7" style={mono}>
        20%
      </text>
      <text x="84" y="42" fill="currentColor" fillOpacity="0.62" style={mono}>
        $20BN VALUATION
      </text>
      <text x="716" y="42" textAnchor="end" fill="currentColor" fillOpacity="0.62" style={mono}>
        WITHDRAWN IN 4 DAYS
      </text>
    </Frame>
  )
}

// ——— The borrowed hand: a trend, one intervention notch, and half of it returned ———
function BorrowedHand() {
  const peak = { x: 546, y: 150 } // 163.73, the forty-year low
  const trough = { x: 612, y: 290 } // 155.20, the bought level
  const end = { x: 716, y: 206 } // roughly half the move handed back
  const trend = '84,330 150,318 216,300 282,288 348,262 414,240 480,206 546,150'
  const notch = `546,150 578,248 ${trough.x},${trough.y}`
  const giveback = `${trough.x},${trough.y} 664,236 ${end.x},${end.y}`
  return (
    <Frame>
      {/* the level that was defended, and the level it was defended to */}
      <g stroke="currentColor" strokeOpacity="0.16" strokeDasharray="5 6">
        <line x1="84" y1={peak.y} x2="716" y2={peak.y} />
        <line x1="84" y1={trough.y} x2="716" y2={trough.y} />
      </g>
      {/* the year, drawn one way */}
      <polyline
        points={trend}
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.75"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* the two sessions of official buying */}
      <polyline
        points={notch}
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.9"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* what the flow took back */}
      <polyline
        points={giveback}
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.5"
        strokeWidth="2.4"
        strokeDasharray="7 6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* the borrowed hand: two bids beneath the notch, the second a lighter weight */}
      <g stroke="currentColor" strokeLinecap="round">
        <line x1="562" y1="330" x2="562" y2="298" strokeOpacity="0.55" strokeWidth="2.4" />
        <line x1="592" y1="342" x2="592" y2="312" strokeOpacity="0.28" strokeWidth="2.4" />
      </g>
      <circle cx={peak.x} cy={peak.y} r="5" fill="currentColor" />
      <circle cx={trough.x} cy={trough.y} r="4.5" fill="currentColor" fillOpacity="0.6" />
      <circle cx={end.x} cy={end.y} r="5.5" fill="currentColor" />
      <text x="84" y="42" fill="currentColor" fillOpacity="0.62" style={mono}>
        163.73 ▼ 155.20
      </text>
      <text x="716" y="42" textAnchor="end" fill="currentColor" fillOpacity="0.62" style={mono}>
        HALF BACK IN 5 DAYS
      </text>
    </Frame>
  )
}

function Fallback() {
  return (
    <Frame>
      <g stroke="currentColor" strokeOpacity="0.5" strokeWidth="2.2" fill="none">
        <circle cx="400" cy="225" r="120" />
        <path d="M310,300 L400,105 L490,300 Z" strokeOpacity="0.7" />
      </g>
    </Frame>
  )
}

// ——— The key man: one hub, every spoke runs through it, one line runs outside ———
function KeyMan() {
  const hub = { x: 330, y: 225 }
  const n = 15
  const nodes = Array.from({ length: n }, (_, i) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2
    const r = i % 2 ? 150 : 175
    return { x: hub.x + Math.cos(a) * r, y: hub.y + Math.sin(a) * r * 0.82 }
  })
  const outside = { x: 660, y: 70 }
  return (
    <Frame>
      <g stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6">
        {nodes.map((p, i) => (
          <line key={i} x1={hub.x} y1={hub.y} x2={p.x} y2={p.y} />
        ))}
      </g>
      <g fill="currentColor" fillOpacity="0.55">
        {nodes.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="5" />
        ))}
      </g>
      {/* the one line that leaves the org chart */}
      <line
        x1={hub.x}
        y1={hub.y}
        x2={outside.x}
        y2={outside.y}
        stroke="currentColor"
        strokeOpacity="0.8"
        strokeWidth="2.4"
        strokeDasharray="8 7"
        strokeLinecap="round"
      />
      <circle cx={outside.x} cy={outside.y} r="9" fill="none" stroke="currentColor" strokeWidth="2.4" />
      <circle cx={hub.x} cy={hub.y} r="16" fill="currentColor" />
    </Frame>
  )
}

// The turbine queue: a line of rotors waiting, only the first one delivered.
function TurbineQueue() {
  const n = 6
  const rotors = Array.from({ length: n }, (_, i) => ({ x: 120 + i * 112, y: 225, o: i === 0 ? 1 : Math.max(0.18, 0.62 - i * 0.1) }))
  const blades = Array.from({ length: 10 }, (_, k) => (Math.PI * 2 * k) / 10)
  return (
    <Frame>
      <line x1="60" y1="300" x2="740" y2="300" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      {rotors.map((r, i) => (
        <g key={i} stroke="currentColor" strokeOpacity={r.o} strokeWidth={i === 0 ? 2.4 : 1.6} fill="none">
          <circle cx={r.x} cy={r.y} r="44" />
          {blades.map((a, k) => (
            <line key={k} x1={r.x + Math.cos(a) * 12} y1={r.y + Math.sin(a) * 12} x2={r.x + Math.cos(a + 0.5) * 40} y2={r.y + Math.sin(a + 0.5) * 40} />
          ))}
          <line x1={r.x} y1={r.y + 44} x2={r.x} y2="300" strokeDasharray={i === 0 ? undefined : '5 6'} />
        </g>
      ))}
      <circle cx={rotors[0].x} cy={rotors[0].y} r="12" fill="currentColor" />
    </Frame>
  )
}

function CapacityGap() {
  const bars = [150, 168, 186, 204, 222]
  return (
    <Frame>
      <line x1="60" y1="360" x2="740" y2="360" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <line x1="60" y1="110" x2="740" y2="110" stroke="currentColor" strokeWidth="2.4" strokeDasharray="9 8" />
      {bars.map((y, i) => (
        <g key={i}>
          <rect x={110 + i * 124} y={y} width="84" height={360 - y} fill="currentColor" fillOpacity={i === 4 ? 0.9 : 0.2} />
          <rect x={110 + i * 124} y="110" width="84" height={y - 110} fill="none" stroke="currentColor" strokeOpacity={i === 4 ? 1 : 0.35} strokeWidth="1.6" />
        </g>
      ))}
    </Frame>
  )
}

// The storage hole: caverns drawn down well below their usual line.
function StorageHole() {
  const levels = [205, 225, 262, 296, 240]
  return (
    <Frame>
      <line x1="60" y1="170" x2="740" y2="170" stroke="currentColor" strokeWidth="2.4" strokeDasharray="9 8" />
      {levels.map((y, i) => (
        <g key={i}>
          <rect x={100 + i * 128} y="110" width="88" height="250" rx="40" fill="none" stroke="currentColor" strokeOpacity={i === 3 ? 1 : 0.35} strokeWidth="1.8" />
          <rect x={112 + i * 128} y={y} width="64" height={348 - y} rx="24" fill="currentColor" fillOpacity={i === 3 ? 0.9 : 0.2} />
        </g>
      ))}
    </Frame>
  )
}

// The ready megawatts: turbines already running beside the outlines of ones not yet built.
function ReadyMegawatts() {
  return (
    <Frame>
      <line x1="60" y1="340" x2="740" y2="340" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={96 + i * 108} y="150" width="72" height="190" fill={i < 3 ? 'currentColor' : 'none'} fillOpacity="0.88" stroke="currentColor" strokeOpacity={i < 3 ? 0 : 0.45} strokeWidth="1.8" strokeDasharray={i < 3 ? undefined : '7 7'} />
      ))}
    </Frame>
  )
}

// The paper gigawatts: a tall stack of outlined requests beside the one solid block that counts.
function PaperGigawatts() {
  const sheets = [0, 1, 2, 3, 4, 5, 6]
  return (
    <Frame>
      <line x1="60" y1="360" x2="740" y2="360" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      {sheets.map((i) => (
        <rect key={i} x={120 + i * 14} y={110 + i * 6} width="300" height={250 - i * 6} fill="none" stroke="currentColor" strokeOpacity={0.18 + i * 0.05} strokeWidth="1.6" strokeDasharray="7 7" />
      ))}
      <rect x="520" y="250" width="160" height="110" fill="currentColor" fillOpacity="0.9" />
      <line x1="520" y1="110" x2="680" y2="110" stroke="currentColor" strokeWidth="2.4" strokeDasharray="9 8" />
    </Frame>
  )
}

// The billion barrel refill: one drained tank beside a row filled past the usual line.
function BillionBarrelRefill() {
  const tops = [292, 150, 138, 126, 114]
  return (
    <Frame>
      <line x1="60" y1="170" x2="740" y2="170" stroke="currentColor" strokeWidth="2.4" strokeDasharray="9 8" />
      <line x1="60" y1="350" x2="740" y2="350" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      {tops.map((y, i) => (
        <g key={i}>
          <rect x={100 + i * 128} y="100" width="88" height="250" fill="none" stroke="currentColor" strokeOpacity={i === 0 ? 0.45 : 1} strokeWidth="1.8" />
          <rect x={100 + i * 128} y={y} width="88" height={350 - y} fill="currentColor" fillOpacity={i === 0 ? 0.2 : 0.88} />
        </g>
      ))}
    </Frame>
  )
}

// The gas landlords: a row of faded wellheads piped straight into one solid power block.
function GasLandlords() {
  const wells = [0, 1, 2, 3]
  return (
    <Frame>
      <line x1="60" y1="360" x2="740" y2="360" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      {wells.map((i) => (
        <g key={i}>
          <rect x={100 + i * 90} y="220" width="14" height="140" fill="currentColor" fillOpacity="0.35" />
          <line x1={80 + i * 90} y1="220" x2={134 + i * 90} y2="220" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.8" />
        </g>
      ))}
      <line x1="107" y1="300" x2="540" y2="300" stroke="currentColor" strokeWidth="2.4" strokeDasharray="9 8" />
      <rect x="540" y="170" width="160" height="190" fill="currentColor" fillOpacity="0.9" />
    </Frame>
  )
}

// The full cost: a pylon feeding one capped solid block, an outlined interruptible block, and a solid block of its own power.
function FullCost() {
  return (
    <Frame>
      <line x1="60" y1="360" x2="740" y2="360" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <path d="M150 360 L190 110 L230 360 M165 270 H215 M175 190 H205" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.8" />
      <line x1="190" y1="120" x2="600" y2="120" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.6" />
      <rect x="300" y="240" width="110" height="120" fill="currentColor" fillOpacity="0.9" />
      <line x1="280" y1="240" x2="430" y2="240" stroke="currentColor" strokeWidth="2.4" strokeDasharray="9 8" />
      <rect x="450" y="170" width="110" height="190" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.8" strokeDasharray="7 7" />
      <rect x="600" y="200" width="110" height="160" fill="currentColor" fillOpacity="0.55" />
    </Frame>
  )
}

// The thin cushion: one storage tank filled just past the dashed usual line, drained by a solid export pipe.
function ThinCushion() {
  return (
    <Frame>
      <line x1="60" y1="360" x2="740" y2="360" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <rect x="140" y="100" width="220" height="260" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.8" />
      <rect x="140" y="190" width="220" height="170" fill="currentColor" fillOpacity="0.2" />
      <rect x="140" y="215" width="220" height="145" fill="currentColor" fillOpacity="0.88" />
      <line x1="110" y1="215" x2="390" y2="215" stroke="currentColor" strokeWidth="2.4" strokeDasharray="9 8" />
      <rect x="360" y="320" width="300" height="22" fill="currentColor" fillOpacity="0.9" />
      <rect x="660" y="250" width="60" height="110" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.8" />
    </Frame>
  )
}

// The spare hours: a day of hourly load under a dashed capacity line, most hours far below it, the peak hours solid and pressing against it.
function SpareHours() {
  const h = [118, 112, 108, 106, 108, 116, 132, 150, 160, 162, 166, 170, 176, 184, 196, 214, 232, 236, 228, 204, 178, 156, 138, 124]
  const peak = (i) => i >= 15 && i <= 18
  return (
    <Frame>
      <line x1="60" y1="360" x2="740" y2="360" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <line x1="60" y1="110" x2="740" y2="110" stroke="currentColor" strokeWidth="2.4" strokeDasharray="9 8" />
      {h.map((v, i) => (
        <rect key={i} x={84 + i * 27} y={360 - v} width="19" height={v} fill="currentColor" fillOpacity={peak(i) ? 0.9 : 0.2} />
      ))}
    </Frame>
  )
}

// The tenant spread: two identical data centre blocks on one ground line; above each, a column for the extra yield its lender demands, short over one, tall and solid over the other.
function TenantSpread() {
  return (
    <Frame>
      <line x1="60" y1="360" x2="740" y2="360" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <rect x="150" y="260" width="200" height="100" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.8" />
      <rect x="450" y="260" width="200" height="100" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.8" />
      <rect x="220" y="215" width="60" height="35" fill="currentColor" fillOpacity="0.2" />
      <rect x="520" y="80" width="60" height="170" fill="currentColor" fillOpacity="0.9" />
      <line x1="120" y1="250" x2="680" y2="250" stroke="currentColor" strokeWidth="2.4" strokeDasharray="9 8" />
    </Frame>
  )
}

// The co-op giant: a small solid co-op block beside a dashed campus outline seven times its size, with a row of battery cells under the campus.
function CoopGiant() {
  return (
    <Frame>
      <line x1="60" y1="360" x2="740" y2="360" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <rect x="110" y="300" width="60" height="60" fill="currentColor" fillOpacity="0.9" />
      <line x1="170" y1="330" x2="300" y2="330" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.8" />
      <rect x="300" y="90" width="400" height="230" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.8" strokeDasharray="9 8" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={310 + i * 66} y="330" width="54" height="26" fill="currentColor" fillOpacity="0.2" />
      ))}
    </Frame>
  )
}

// The unhedged year: a row of barrels on one ground line, only the first one solid (hedged), under a dashed price line stepping down.
function UnhedgedYear() {
  return (
    <Frame>
      <line x1="60" y1="360" x2="740" y2="360" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
        <rect key={i} x={90 + i * 64} y="260" width="46" height="100" fill={i === 0 ? 'currentColor' : 'none'} fillOpacity={i === 0 ? 0.9 : undefined} stroke="currentColor" strokeOpacity={i === 0 ? undefined : 0.45} strokeWidth="1.8" />
      ))}
      <path d="M70 110 H300 V160 H520 V200 H730" fill="none" stroke="currentColor" strokeWidth="2.4" strokeDasharray="9 8" />
    </Frame>
  )
}

// The fifty megawatt line: a dashed size line low over the ground; a row of small faded sites fits under it, one large outlined campus breaks through it, with a solid generation block beside it.
function FiftyMegawattLine() {
  return (
    <Frame>
      <line x1="60" y1="360" x2="740" y2="360" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={90 + i * 56} y="310" width="40" height="50" fill="currentColor" fillOpacity="0.2" />
      ))}
      <rect x="450" y="110" width="170" height="250" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.8" />
      <rect x="640" y="250" width="60" height="110" fill="currentColor" fillOpacity="0.9" />
      <line x1="60" y1="295" x2="740" y2="295" stroke="currentColor" strokeWidth="2.4" strokeDasharray="9 8" />
    </Frame>
  )
}

// The counting gap: three faded tally columns of barrels side by side, two short and level, one solid column standing far taller, with a dashed line marking the gap.
function CountingGap() {
  return (
    <Frame>
      <line x1="60" y1="360" x2="740" y2="360" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <rect x="150" y="250" width="110" height="110" fill="currentColor" fillOpacity="0.2" />
      <rect x="330" y="262" width="110" height="98" fill="currentColor" fillOpacity="0.2" />
      <rect x="510" y="110" width="110" height="250" fill="currentColor" fillOpacity="0.9" />
      <line x1="120" y1="250" x2="660" y2="250" stroke="currentColor" strokeWidth="2.4" strokeDasharray="9 8" />
      <line x1="660" y1="110" x2="660" y2="250" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.8" />
    </Frame>
  )
}

// The powered shell: an outlined building on the ground line holding a grid of faded chip racks it does not own, fed by one solid power block through a line.
function PoweredShell() {
  return (
    <Frame>
      <line x1="60" y1="360" x2="740" y2="360" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <rect x="100" y="250" width="90" height="110" fill="currentColor" fillOpacity="0.9" />
      <line x1="190" y1="290" x2="300" y2="290" stroke="currentColor" strokeWidth="2.4" strokeDasharray="9 8" />
      <rect x="300" y="130" width="400" height="230" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.8" />
      {[0, 1, 2, 3, 4].map((i) => [0, 1].map((j) => (
        <rect key={`${i}-${j}`} x={330 + i * 74} y={190 + j * 80} width="52" height="56" fill="currentColor" fillOpacity="0.2" />
      )))}
    </Frame>
  )
}

// The interruptible reactor: two outlined reactor domes on the ground line feed one solid data centre block through a dashed line that is broken by an open switch.
function InterruptibleReactor() {
  return (
    <Frame>
      <line x1="60" y1="360" x2="740" y2="360" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <path d="M110 360 V250 A60 60 0 0 1 230 250 V360" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.8" />
      <path d="M250 360 V250 A60 60 0 0 1 370 250 V360" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.8" />
      <line x1="370" y1="290" x2="450" y2="290" stroke="currentColor" strokeWidth="2.4" strokeDasharray="9 8" />
      <line x1="450" y1="290" x2="500" y2="250" stroke="currentColor" strokeWidth="2.4" />
      <line x1="510" y1="290" x2="560" y2="290" stroke="currentColor" strokeWidth="2.4" strokeDasharray="9 8" />
      <rect x="560" y="200" width="150" height="160" fill="currentColor" fillOpacity="0.9" />
    </Frame>
  )
}

// The eight-dollar discount: a level ground line with faded price bars that rise to a peak and fall away, the last solid bar hanging below the line, with a dashed benchmark line across.
function EightDollarDiscount() {
  const heights = [10, 8, 0, 30, 150, 120, 80]
  return (
    <Frame>
      <line x1="60" y1="250" x2="740" y2="250" stroke="currentColor" strokeWidth="2.4" strokeDasharray="9 8" />
      {heights.map((h, i) => (
        <rect key={i} x={90 + i * 62} y={250 - h} width="40" height={h} fill="currentColor" fillOpacity="0.2" />
      ))}
      {[12, 16, 16, 40, 56].map((h, i) => (
        <rect key={`d${i}`} x={524 + i * 28} y="250" width="20" height={h} fill="currentColor" fillOpacity="0.2" />
      ))}
      <rect x="664" y="250" width="40" height="64" fill="currentColor" fillOpacity="0.9" />
      <line x1="60" y1="360" x2="740" y2="360" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
    </Frame>
  )
}

// The empty tanker: a solid loaded tanker low in the water, followed by three outlined empty tankers riding high, above a dashed waterline.
function EmptyTanker() {
  const hull = (x, y) => `M${x} ${y} h150 l-16 46 h-120 z`
  return (
    <Frame>
      <line x1="60" y1="300" x2="740" y2="300" stroke="currentColor" strokeWidth="2.4" strokeDasharray="9 8" />
      <path d={hull(80, 272)} fill="currentColor" fillOpacity="0.9" />
      <rect x="92" y="232" width="26" height="40" fill="currentColor" fillOpacity="0.9" />
      {[0, 1, 2].map((i) => (
        <g key={i} fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.8">
          <path d={hull(256 + i * 164, 250)} />
          <rect x={268 + i * 164} y="210" width="26" height="40" />
        </g>
      ))}
    </Frame>
  )
}

// The mothball lane: three outlined, idle steam plants with chimneys on a ground line; a dashed tether runs from the last one to a solid data centre block, with a faded new turbine far off in a dashed outline.
function MothballLane() {
  return (
    <Frame>
      <line x1="60" y1="360" x2="740" y2="360" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={90 + i * 120} y="250" width="90" height="110" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.8" />
          <rect x={150 + i * 120} y="170" width="18" height="80" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.8" />
        </g>
      ))}
      <line x1="420" y1="300" x2="540" y2="300" stroke="currentColor" strokeWidth="2.4" strokeDasharray="9 8" />
      <rect x="540" y="230" width="150" height="130" fill="currentColor" fillOpacity="0.9" />
      <rect x="700" y="300" width="30" height="60" fill="none" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" strokeDasharray="5 5" />
    </Frame>
  )
}

// The cash megawatt: a stack of solid coins (cash) on the left balanced against a faded power-plant block with a stack on the right, joined by a ground line.
function CashMegawatt() {
  return (
    <Frame>
      <line x1="60" y1="320" x2="740" y2="320" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x="150" y={290 - i * 30} width="150" height="22" rx="11" fill="currentColor" fillOpacity="0.9" />
      ))}
      <rect x="460" y="200" width="200" height="120" fill="currentColor" fillOpacity="0.18" />
      <rect x="600" y="110" width="34" height="90" fill="currentColor" fillOpacity="0.18" />
      <line x1="300" y1="230" x2="460" y2="230" stroke="currentColor" strokeWidth="2.4" strokeDasharray="9 8" />
    </Frame>
  )
}

// The dearer mile: two identical spans of line on one ground line, the first tower outlined and short, the second solid and twice as tall, joined by a dashed wire.
function DearerMile() {
  return (
    <Frame>
      <line x1="60" y1="360" x2="740" y2="360" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <path d="M170 360 L205 230 L240 360 M150 262 H260" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="2.4" />
      <path d="M500 360 L565 100 H585 L650 360 H625 L575 160 L525 360 Z" fill="currentColor" fillOpacity="0.9" />
      <rect x="480" y="150" width="190" height="12" fill="currentColor" fillOpacity="0.9" />
      <path d="M260 262 Q390 300 480 156" fill="none" stroke="currentColor" strokeWidth="2.4" strokeDasharray="9 8" />
    </Frame>
  )
}

// The used plant: the new plant as a tall dashed outline, the old one half its height and solid, with a hatched patch of repairs on top.
function UsedPlant() {
  return (
    <Frame>
      <line x1="60" y1="360" x2="740" y2="360" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <path d="M470 360 V180 H530 V80 H570 V180 H660 V360" fill="none" stroke="currentColor" strokeOpacity="0.6" strokeWidth="2.4" strokeDasharray="9 8" />
      <path d="M150 360 V270 H210 V220 H250 V270 H340 V360 Z" fill="currentColor" fillOpacity="0.9" />
      <rect x="262" y="236" width="78" height="26" fill="none" stroke="currentColor" strokeWidth="2.4" />
      <path d="M270 262 L290 236 M292 262 L312 236 M314 262 L334 236" stroke="currentColor" strokeWidth="2.4" />
    </Frame>
  )
}

// The vacant slot: a powered wire runs over a row of eight bays on one ground line; two bays are solid (leased), six are outlined and empty.
function VacantSlot() {
  return (
    <Frame>
      <line x1="60" y1="340" x2="740" y2="340" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <line x1="80" y1="150" x2="720" y2="150" stroke="currentColor" strokeWidth="2.4" strokeDasharray="9 8" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <g key={i}>
          <line x1={125 + i * 80} y1="150" x2={125 + i * 80} y2="220" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.8" />
          <rect x={95 + i * 80} y="220" width="60" height="120" fill={i < 2 ? 'currentColor' : 'none'} fillOpacity={i < 2 ? 0.9 : undefined} stroke="currentColor" strokeOpacity={i < 2 ? undefined : 0.45} strokeWidth={i < 2 ? undefined : 1.8} />
        </g>
      ))}
    </Frame>
  )
}

// The backup switch: a grid line feeds six buildings, every drop has its switch thrown open, and each building sits on its own solid generator block.
function BackupSwitch() {
  return (
    <Frame>
      <line x1="60" y1="340" x2="740" y2="340" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <line x1="80" y1="120" x2="720" y2="120" stroke="currentColor" strokeWidth="2.4" />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const x = 140 + i * 104
        return (
          <g key={i}>
            <line x1={x} y1="120" x2={x} y2="160" stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
            <line x1={x} y1="160" x2={x + 22} y2="184" stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
            <line x1={x} y1="196" x2={x} y2="220" stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
            <rect x={x - 36} y="220" width="72" height="84" fill="none" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.8" />
            <rect x={x - 22} y="304" width="44" height="36" fill="currentColor" fillOpacity="0.9" />
          </g>
        )
      })}
    </Frame>
  )
}

// The stranded barrel: a pipeline fills from the left, the refinery branch is cut, and the barrels queue behind a closed valve at the port.
function StrandedBarrel() {
  return (
    <Frame>
      <line x1="60" y1="340" x2="740" y2="340" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={90 + i * 66} y="270" width="48" height="70" fill="currentColor" fillOpacity={0.25 + i * 0.13} />
      ))}
      <line x1="80" y1="210" x2="520" y2="210" stroke="currentColor" strokeWidth="2.4" />
      <line x1="300" y1="210" x2="300" y2="160" stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
      <line x1="284" y1="150" x2="316" y2="138" stroke="currentColor" strokeWidth="2.4" />
      <rect x="264" y="76" width="72" height="52" fill="none" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.8" strokeDasharray="6 6" />
      <path d="M520 186 L568 234 L568 186 L520 234 Z" fill="currentColor" fillOpacity="0.9" />
      <line x1="568" y1="210" x2="720" y2="210" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" strokeDasharray="6 6" />
    </Frame>
  )
}

// The three-year clock: a short solid bar for the chip loan runs out while the utility contract below it keeps going, year after year.
function ThreeYearClock() {
  return (
    <Frame>
      {Array.from({ length: 13 }, (_, i) => (
        <line key={i} x1={100 + i * 50} x2={100 + i * 50} y1="330" y2={i % 3 === 0 ? 350 : 342} stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.6" />
      ))}
      <line x1="100" y1="330" x2="700" y2="330" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <rect x="100" y="150" width="150" height="54" fill="currentColor" />
      <rect x="250" y="150" width="100" height="54" fill="none" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.8" strokeDasharray="6 6" />
      <rect x="100" y="238" width="600" height="54" fill="currentColor" fillOpacity="0.25" />
      <line x1="250" y1="110" x2="250" y2="330" stroke="currentColor" strokeWidth="2.4" />
    </Frame>
  )
}

// The claimed reactor: two cooling towers already standing, both tagged; the row of small new units beside them is only outlined.
function ClaimedReactor() {
  return (
    <Frame>
      <line x1="60" y1="340" x2="740" y2="340" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      {[110, 280].map((x) => (
        <g key={x}>
          <path d={`M${x} 340 Q${x + 46} 220 ${x + 26} 110 L${x + 114} 110 Q${x + 94} 220 ${x + 140} 340 Z`} fill="currentColor" fillOpacity="0.85" />
          <line x1={x + 70} y1="110" x2={x + 70} y2="76" stroke="currentColor" strokeWidth="2.4" />
          <rect x={x + 70} y="60" width="46" height="26" fill="currentColor" />
        </g>
      ))}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={470 + i * 42} y="270" width="28" height="70" fill="none" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.8" strokeDasharray="6 6" />
      ))}
    </Frame>
  )
}

// The first cut: a row of towers fed by one line; the dashed newcomers on the right are cut, the solid ones already standing are not.
function FirstCut() {
  return (
    <Frame>
      <line x1="60" y1="340" x2="740" y2="340" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <line x1="60" y1="110" x2="520" y2="110" stroke="currentColor" strokeWidth="2.4" />
      <line x1="520" y1="110" x2="572" y2="72" stroke="currentColor" strokeWidth="2.4" />
      <line x1="584" y1="110" x2="740" y2="110" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2.4" />
      <circle cx="520" cy="110" r="7" fill="currentColor" />
      <circle cx="584" cy="110" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
      {[90, 200, 310, 420].map((x) => (
        <g key={x}>
          <line x1={x + 40} y1="110" x2={x + 40} y2="220" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.8" />
          <rect x={x} y="220" width="80" height="120" fill="currentColor" fillOpacity="0.85" />
        </g>
      ))}
      <line x1="660" y1="110" x2="660" y2="220" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.8" strokeDasharray="6 6" />
      <rect x="620" y="220" width="80" height="120" fill="none" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.8" strokeDasharray="6 6" />
    </Frame>
  )
}

// The tenant's loan: a small solid base (the landlord's share) carries a stack twice its size, and an arc returns from the stack to the base.
function TenantsLoan() {
  return (
    <Frame>
      <line x1="60" y1="350" x2="740" y2="350" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <rect x="150" y="270" width="150" height="80" fill="none" stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
      <rect x="480" y="270" width="150" height="80" fill="currentColor" fillOpacity="0.85" />
      <rect x="480" y="182" width="150" height="80" fill="currentColor" fillOpacity="0.85" />
      <path d="M555 170 C 520 60, 270 60, 225 250" fill="none" stroke="currentColor" strokeWidth="2.4" strokeDasharray="7 6" />
      <path d="M216 236 L225 254 L237 239" fill="none" stroke="currentColor" strokeWidth="2.4" />
    </Frame>
  )
}

// The patient lender: a deep cavern under a thin surface line, nearly empty, with the barrels it is owed queued far to the right.
function PatientLender() {
  return (
    <Frame>
      <line x1="60" y1="120" x2="740" y2="120" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <line x1="180" y1="70" x2="180" y2="160" stroke="currentColor" strokeWidth="2.4" />
      <rect x="110" y="160" width="140" height="190" rx="60" fill="none" stroke="currentColor" strokeWidth="2.4" />
      <path d="M110 290 H250 V290 A60 60 0 0 1 190 350 H170 A60 60 0 0 1 110 290 Z" fill="currentColor" fillOpacity="0.85" />
      <line x1="280" y1="98" x2="470" y2="98" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.8" strokeDasharray="6 8" />
      {[490, 550, 610, 670].map((x, i) => (
        <rect key={x} x={x} y="72" width="42" height="48" rx="5" fill="currentColor" fillOpacity={0.28 + i * 0.19} />
      ))}
    </Frame>
  )
}

// The quiet clause: a page of faint lines with one solid line, which leads to the taller of two bars.
function QuietClause() {
  return (
    <Frame>
      <rect x="130" y="50" width="250" height="310" fill="none" stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
      {[90, 122, 154, 218, 250, 282, 314].map((y) => (
        <line key={y} x1="160" y1={y} x2="350" y2={y} stroke="currentColor" strokeOpacity="0.28" strokeWidth="4" />
      ))}
      <rect x="160" y="180" width="190" height="12" fill="currentColor" />
      <line x1="350" y1="186" x2="560" y2="186" stroke="currentColor" strokeWidth="2" strokeDasharray="6 7" />
      <rect x="470" y="220" width="70" height="140" fill="currentColor" fillOpacity="0.3" />
      <rect x="560" y="160" width="70" height="200" fill="currentColor" fillOpacity="0.88" />
      <line x1="440" y1="360" x2="670" y2="360" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
    </Frame>
  )
}

// The buyout clause: two gates in one fence. A small coin opens the left one; the right one waits for a power plant.
function BuyoutClause() {
  return (
    <Frame>
      <line x1="60" y1="330" x2="740" y2="330" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <path d="M130 330 V150 H310 V330" fill="none" stroke="currentColor" strokeWidth="2.4" />
      <path d="M310 150 L250 180 V350 L310 330" fill="none" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.8" />
      <circle cx="190" cy="250" r="26" fill="currentColor" fillOpacity="0.85" />
      <path d="M450 330 V150 H630 V330" fill="none" stroke="currentColor" strokeWidth="2.4" />
      {[480, 510, 540, 570, 600].map((x) => (
        <line key={x} x1={x} y1="150" x2={x} y2="330" stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
      ))}
      <path d="M660 330 C 674 280, 674 250, 666 210 H 724 C 716 250, 716 280, 730 330 Z" fill="none" stroke="currentColor" strokeOpacity="0.7" strokeWidth="2" strokeDasharray="6 7" />
    </Frame>
  )
}

// The oil detour: a pumpjack on the near side, a dashed line to a power plant not yet built.
function OilDetour() {
  return (
    <Frame>
      <line x1="60" y1="330" x2="740" y2="330" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <path d="M190 330 L225 205 L260 330 M205 278 H245" fill="none" stroke="currentColor" strokeWidth="2.4" />
      <line x1="130" y1="232" x2="318" y2="178" stroke="currentColor" strokeWidth="7" />
      <path d="M130 206 C 112 220, 112 244, 122 260 L140 256 L140 212 Z" fill="currentColor" fillOpacity="0.88" />
      <line x1="122" y1="260" x2="122" y2="330" stroke="currentColor" strokeWidth="2" />
      <circle cx="312" cy="286" r="26" fill="currentColor" fillOpacity="0.3" />
      <line x1="318" y1="178" x2="312" y2="286" stroke="currentColor" strokeWidth="2" />
      <path d="M356 330 C 400 120, 470 120, 520 330" fill="none" stroke="currentColor" strokeOpacity="0.7" strokeWidth="2" strokeDasharray="6 7" />
      <path d="M540 330 V240 H640 V330 M656 330 V160 H680 V330" fill="none" stroke="currentColor" strokeOpacity="0.7" strokeWidth="2" strokeDasharray="6 7" />
    </Frame>
  )
}

function BudgetBarrel() {
  return (
    <Frame>
      <line x1="60" y1="340" x2="740" y2="340" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <path d="M90 210 L170 150 L240 236 L320 104 L400 176 L480 84 L560 150 L640 96 L710 128" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="6 7" />
      <line x1="90" y1="224" x2="710" y2="224" stroke="currentColor" strokeWidth="5" />
      <path d="M340 246 H460 V340 H340 Z" fill="currentColor" fillOpacity="0.88" />
      <path d="M332 246 H468 M332 340 H468" stroke="currentColor" strokeWidth="6" />
      <path d="M340 277 H460 M340 309 H460" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" />
    </Frame>
  )
}

function OffSwitch() {
  return (
    <Frame>
      <path d="M90 320 V250 M150 320 V230 M210 320 V240 M270 320 V200 M330 320 V170 M390 320 V120 M450 320 V96 M510 320 V88 M570 320 V130 M630 320 V210 M690 320 V236" stroke="currentColor" strokeOpacity="0.32" strokeWidth="16" />
      <line x1="60" y1="330" x2="740" y2="330" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.6" />
      <rect x="336" y="150" width="128" height="180" rx="10" fill="currentColor" fillOpacity="0.88" />
      <rect x="386" y="178" width="28" height="124" rx="6" fill="none" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" />
      <path d="M400 178 V120" stroke="currentColor" strokeWidth="6" />
      <circle cx="400" cy="108" r="13" fill="none" stroke="currentColor" strokeWidth="5" />
    </Frame>
  )
}

function BorrowedRating() {
  return (
    <Frame>
      <line x1="60" y1="330" x2="740" y2="330" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.6" />
      <rect x="130" y="110" width="110" height="220" fill="currentColor" fillOpacity="0.88" />
      <path d="M240 140 H640" stroke="currentColor" strokeWidth="6" />
      <path d="M400 330 V250 H450 V330 M480 330 V210 H530 V330 M560 330 V230 H610 V330" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="6 7" />
      <path d="M425 140 V250 M505 140 V210 M585 140 V230" stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
      <circle cx="640" cy="140" r="9" fill="currentColor" />
    </Frame>
  )
}

function OpenDock() {
  return (
    <Frame>
      <line x1="60" y1="340" x2="740" y2="340" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <path d="M80 340 V180 H250 V340 M80 222 H250 M122 222 V340 M208 222 V340" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M250 196 H330 L372 238" fill="none" stroke="currentColor" strokeWidth="5" />
      <path d="M330 284 H720 L684 340 H362 Z" fill="currentColor" fillOpacity="0.88" />
      <path d="M380 284 A42 42 0 0 1 464 284 M476 284 A42 42 0 0 1 560 284 M572 284 A42 42 0 0 1 656 284" fill="none" stroke="currentColor" strokeOpacity="0.5" strokeWidth="2.4" strokeDasharray="6 7" />
      <path d="M668 284 V222 H700 V284" fill="none" stroke="currentColor" strokeWidth="3" />
    </Frame>
  )
}

function CheapAcre() {
  return (
    <Frame>
      <line x1="60" y1="340" x2="740" y2="340" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <path d="M60 340 L150 296 H740 L650 340 Z" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="6 7" />
      <path d="M342 340 L432 296 H498 L408 340 Z" fill="currentColor" fillOpacity="0.88" />
      <path d="M160 318 L190 110 L220 318 M172 236 H208 M150 140 H230 M160 170 H220" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M580 318 L610 110 L640 318 M592 236 H628 M570 140 H650 M580 170 H640" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M230 140 Q400 210 570 140 M220 170 Q400 244 580 170" fill="none" stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
    </Frame>
  )
}

function SecondBuyer() {
  return (
    <Frame>
      <line x1="60" y1="340" x2="740" y2="340" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <rect x="90" y="190" width="190" height="150" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="6 7" />
      <rect x="500" y="190" width="190" height="150" fill="currentColor" fillOpacity="0.88" />
      <path d="M530 190 V150 H560 V190 M600 190 V150 H630 V190" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M190 160 Q390 40 580 126 M556 100 L582 127 L546 134" fill="none" stroke="currentColor" strokeWidth="3" />
    </Frame>
  )
}

function FullTank() {
  return (
    <Frame>
      <line x1="60" y1="340" x2="740" y2="340" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <path d="M250 340 V120 Q400 60 550 120 V340 Z" fill="none" stroke="currentColor" strokeWidth="3" />
      <rect x="262" y="142" width="276" height="188" fill="currentColor" fillOpacity="0.88" />
      <line x1="220" y1="230" x2="580" y2="230" stroke="currentColor" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="6 7" />
      <path d="M110 300 H250 M550 300 H690 M640 282 V318 M622 282 H658" fill="none" stroke="currentColor" strokeWidth="3" />
    </Frame>
  )
}

function LongRebate() {
  return (
    <Frame>
      <line x1="60" y1="340" x2="740" y2="340" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <path d="M90 340 V130 H170 V340 Z" fill="currentColor" fillOpacity="0.88" />
      <path d="M200 340 V190 H280 V340 M310 340 V236 H390 V340 M420 340 V270 H500 V340 M530 340 V296 H610 V340 M640 340 V316 H720 V340" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M130 92 Q300 100 420 210 T716 292" fill="none" stroke="currentColor" strokeOpacity="0.6" strokeWidth="2.4" strokeDasharray="6 7" />
    </Frame>
  )
}

function EarlyLoad() {
  return (
    <Frame>
      <line x1="60" y1="340" x2="740" y2="340" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.6" />
      <rect x="110" y="150" width="200" height="190" fill="currentColor" fillOpacity="0.88" />
      <path d="M430 340 V230 H520 V340 M560 340 V230 H650 V340 M462 230 V120 H488 V230 M592 230 V120 H618 V230" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="6 7" />
      <path d="M322 285 H408 M390 268 L409 285 L390 302" fill="none" stroke="currentColor" strokeWidth="3" />
    </Frame>
  )
}

const covers = {
  'the-early-load': EarlyLoad,
  'the-long-rebate': LongRebate,
  'the-full-tank': FullTank,
  'the-second-buyer': SecondBuyer,
  'the-cheap-acre': CheapAcre,
  'the-open-dock': OpenDock,
  'the-borrowed-rating': BorrowedRating,
  'the-off-switch': OffSwitch,
  'the-budget-barrel': BudgetBarrel,
  'the-oil-detour': OilDetour,
  'the-buyout-clause': BuyoutClause,
  'the-quiet-clause': QuietClause,
  'the-patient-lender': PatientLender,
  'the-tenants-loan': TenantsLoan,
  'the-first-cut': FirstCut,
  'the-claimed-reactor': ClaimedReactor,
  'the-three-year-clock': ThreeYearClock,
  'the-stranded-barrel': StrandedBarrel,
  'the-backup-switch': BackupSwitch,
  'the-vacant-slot': VacantSlot,
  'the-used-plant': UsedPlant,
  'the-dearer-mile': DearerMile,
  'the-cash-megawatt': CashMegawatt,
  'the-mothball-lane': MothballLane,
  'the-empty-tanker': EmptyTanker,
  'the-eight-dollar-discount': EightDollarDiscount,
  'the-interruptible-reactor': InterruptibleReactor,
  'the-powered-shell': PoweredShell,
  'the-counting-gap': CountingGap,
  'the-fifty-megawatt-line': FiftyMegawattLine,
  'the-unhedged-year': UnhedgedYear,
  'the-co-op-giant': CoopGiant,
  'the-tenant-spread': TenantSpread,
  'the-spare-hours': SpareHours,
  'the-thin-cushion': ThinCushion,
  'the-full-cost': FullCost,
  'the-gas-landlords': GasLandlords,
  'the-billion-barrel-refill': BillionBarrelRefill,
  'the-paper-gigawatts': PaperGigawatts,
  'the-ready-megawatts': ReadyMegawatts,
  'the-token-economy': TokenEconomy,
  'the-measuring-stick': MeasuringStick,
  'the-gigawatt-land-grab': GigawattLandGrab,
  'the-deepseek-discount': DeepseekDiscount,
  'the-kimi-shock': KimiShock,
  'the-barrel-of-intelligence': BarrelOfIntelligence,
  'the-margin-call': MarginCallCover,
  'the-forced-seller': ForcedSeller,
  'the-crown-jewel': CrownJewel,
  'the-borrowed-hand': BorrowedHand,
  'the-key-man': KeyMan,
  'the-turbine-queue': TurbineQueue,
  'the-capacity-gap': CapacityGap,
  'the-storage-hole': StorageHole,
}

export function hasCover(slug) {
  return Boolean(covers[slug])
}

// Thumbnail for a note: the post's real photo when it has one, otherwise its
// monochrome SVG art. `size` picks the 800px ('sm') or 1600px ('lg') file.
export default function Cover({ slug, size = 'sm', eager = false }) {
  const photo = photoFor(slug)
  if (photo) {
    return (
      <img
        className="cover-photo"
        src={size === 'lg' ? photo.src : photo.srcSm}
        srcSet={`${photo.srcSm} 800w, ${photo.src} 1600w`}
        sizes={size === 'lg' ? '(max-width: 900px) 100vw, 900px' : '(max-width: 700px) 100vw, 420px'}
        alt={photo.alt}
        style={{ objectPosition: photo.focus }}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
      />
    )
  }
  const Art = covers[slug] || Fallback
  return <Art />
}
