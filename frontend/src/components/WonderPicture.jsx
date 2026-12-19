// A little picture of a naked-eye wonder for its card: a soft galaxy, a knot
// of stars, a glowing cloud, or a dark hole in the Milky Way. These are drawn
// to suggest what you'll see, not to scale.

const W = 240, H = 120

// The same scattering of background stars every time for a given wonder.
function stars(seed, n) {
  let x = 0
  for (const ch of seed) x = (x * 31 + ch.charCodeAt(0)) >>> 0
  const next = () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296 }
  return Array.from({ length: n }, () => [next() * W, next() * H, 0.4 + next() * 0.9, 0.35 + next() * 0.5])
}

function Galaxy({ w }) {
  const big = w.axes[0] >= 8
  const rx = big ? 62 : w.axes[0] >= 5 ? 46 : 70
  const ry = rx * (w.axes[1] / w.axes[0])
  return (
    <g transform={`rotate(${big ? -12 : -28} ${W / 2} ${H / 2})`}>
      <ellipse cx={W / 2} cy={H / 2} rx={rx} ry={ry} fill={`url(#glow-${w.id})`} />
      {!big && <ellipse cx={W / 2} cy={H / 2} rx={rx * 0.22} ry={ry * 0.35} fill="#fff6e0" opacity="0.55" />}
    </g>
  )
}

function Cluster({ w }) {
  const tight = w.id === 'jewel-box'
  const spots = stars(w.id + 'c', tight ? 14 : 9)
  return (
    <g>
      <circle cx={W / 2} cy={H / 2} r={tight ? 26 : 40} fill={`url(#glow-${w.id})`} />
      {spots.map(([x, y, r], i) => {
        const px = W / 2 + (x / W - 0.5) * (tight ? 46 : 80)
        const py = H / 2 + (y / H - 0.5) * (tight ? 34 : 56)
        const ruby = tight && i === 3
        return <circle key={i} cx={px} cy={py} r={r * (tight ? 1.3 : 2.2)} fill={ruby ? '#ff9a6b' : '#cfe0ff'} />
      })}
    </g>
  )
}

function Nebula({ w }) {
  return (
    <g>
      <ellipse cx={W / 2} cy={H / 2} rx="54" ry="38" fill={`url(#glow-${w.id})`} />
      {[[-4, -3], [3, -4], [-2, 3], [5, 2]].map(([x, y], i) => (
        <circle key={i} cx={W / 2 + x} cy={H / 2 + y} r="1.7" fill="#fff" />
      ))}
    </g>
  )
}

function Dark({ w }) {
  // a band of Milky Way with a dark cloud in it, and the Southern Cross beside
  const band = stars(w.id + 'b', 90)
  return (
    <g>
      <rect x="-40" y={H / 2 - 34} width={W + 80} height="68" fill={`url(#band-${w.id})`} transform={`rotate(-14 ${W / 2} ${H / 2})`} />
      {band.map(([x, y, r], i) => {
        const dy = y / H * 64 - 32
        return <circle key={i} cx={x} cy={H / 2 + dy - (x - W / 2) * 0.25} r={r * 0.8} fill="#dfe6ff" opacity="0.7" />
      })}
      <ellipse cx={W / 2 + 18} cy={H / 2 + 4} rx="34" ry="24" fill="#05081a" opacity="0.92" />
      {[[W / 2 - 46, H / 2 - 30], [W / 2 - 52, H / 2 + 26], [W / 2 - 74, H / 2 - 4], [W / 2 - 26, H / 2 - 2]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2.4" fill="#cfe0ff" />
      ))}
    </g>
  )
}

const DRAW = { galaxy: Galaxy, cluster: Cluster, nebula: Nebula, dark: Dark }
const GLOW = { galaxy: '#f2e6cf', cluster: '#9db8ff', nebula: '#ff9fc8', dark: '#9db8ff' }

export default function WonderPicture({ w }) {
  const Figure = DRAW[w.fig]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="wpic" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id={`glow-${w.id}`}>
          <stop offset="0" stopColor={GLOW[w.fig]} stopOpacity="0.85" />
          <stop offset="0.45" stopColor={GLOW[w.fig]} stopOpacity="0.3" />
          <stop offset="1" stopColor={GLOW[w.fig]} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`band-${w.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9d4ff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#c9d4ff" stopOpacity="0.32" />
          <stop offset="1" stopColor="#c9d4ff" stopOpacity="0" />
        </linearGradient>
      </defs>
      {stars(w.id, 26).map(([x, y, r, o], i) => <circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity={o} />)}
      <Figure w={w} />
    </svg>
  )
}
