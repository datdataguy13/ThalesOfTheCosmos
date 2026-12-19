// figure.js — turning a constellation's real stars into a picture, and
// working out how it looks from where you are.
//
// Each figure star is stored as its real sky position [ra, dec, size]. To
// draw it, the stars are projected onto a flat picture the way a star chart
// shows them — north at the top, east on the LEFT (that's how the sky looks
// when you face south from the northern hemisphere) — and fitted into the
// drawing box without stretching, so every shape is true.

import { DEG } from '../astro.js'

const unit = (ra, dec) => [Math.cos(dec * DEG) * Math.cos(ra * DEG), Math.cos(dec * DEG) * Math.sin(ra * DEG), Math.sin(dec * DEG)]

// The middle of a group of stars (RA/Dec, degrees).
export function figureCentre(stars) {
  const s = [0, 0, 0]
  for (const [ra, dec] of stars) unit(ra, dec).forEach((x, i) => { s[i] += x })
  const n = Math.hypot(...s)
  return {
    ra: ((Math.atan2(s[1], s[0]) / DEG) + 360) % 360,
    dec: Math.asin(s[2] / n) / DEG,
  }
}

// Stars as [u, v, size] in 0..1 for a box `aspect` times as tall as it is
// wide (the drawing code scales u by the width and v by the height). With
// `upsideDown` the picture is turned half a turn, as seen from the far side
// of the equator.
export function layoutFigure(stars, aspect, upsideDown = false) {
  const c = figureCentre(stars)
  const d0 = c.dec * DEG
  const flat = stars.map(([ra, dec]) => {
    const dra = (ra - c.ra) * DEG, d = dec * DEG
    const cos = Math.sin(d0) * Math.sin(d) + Math.cos(d0) * Math.cos(d) * Math.cos(dra)
    const east = Math.cos(d) * Math.sin(dra) / cos
    const north = (Math.cos(d0) * Math.sin(d) - Math.sin(d0) * Math.cos(d) * Math.cos(dra)) / cos
    return upsideDown ? [east, north] : [-east, -north] // screen: x right, y down
  })
  const xs = flat.map((p) => p[0]), ys = flat.map((p) => p[1])
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys)
  const spanX = maxX - minX || 1e-9, spanY = maxY - minY || 1e-9
  const scale = Math.min(1 / spanX, aspect / spanY) // in widths per radian
  const midX = (minX + maxX) / 2, midY = (minY + maxY) / 2
  return flat.map(([x, y], i) => [0.5 + (x - midX) * scale, 0.5 + ((y - midY) * scale) / aspect, stars[i][2]])
}

// How a fixed point of the sky (declination `dec`) behaves from latitude
// `lat`: 'never' (never rises — or never gets more than a few degrees up,
// which is the same thing to anyone looking), 'always' (never sets) or 'rises'.
export function riseKind(dec, lat) {
  if (90 - Math.abs(lat - dec) < 5) return 'never'
  if (lat >= 0 ? dec > 90 - lat : dec < -90 - lat) return 'always'
  return 'rises'
}

// Does a constellation look upside down (compared with northern star charts)
// from here? It does when you have to face north to see it at its highest —
// true for most of the sky from the southern hemisphere. Constellations that
// circle the pole all night are left as charted, and so is anything passing
// close to straight overhead, where there's no single right way up.
export function seenUpsideDown(dec, lat) {
  return dec > lat + 10 && riseKind(dec, lat) === 'rises'
}
