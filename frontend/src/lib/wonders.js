// How a naked-eye wonder is placed tonight, in words for its card.

import { altAzOf, dirOf } from '../astro.js'
import { riseKind } from './figure.js'

// tone is the badge colour: hi (go and look), lo (not quite) or no (not tonight)
export function wonderStatus(w, sky, condition, lat) {
  const { alt, az } = altAzOf(w.ra, w.dec, sky)
  const dir = dirOf(az)
  const at = { alt, dir }
  if (riseKind(w.dec, lat) === 'never') return { ...at, tone: 'no', text: 'Never rises here' }
  if (alt <= 0) return { ...at, tone: 'no', text: 'Not up tonight' }
  if (!sky.dark) return { ...at, tone: 'lo', text: 'Wait for dark' }
  if (condition === 'city' && !w.cityOk) return { ...at, tone: 'lo', text: 'Needs a dark sky' }
  if (alt < 15) return { ...at, tone: 'lo', text: `Low · look ${dir}` }
  return { ...at, tone: 'hi', text: `Up now · look ${dir}` }
}

// Longest name wins, so "small magellanic cloud" isn't taken for the large one.
export function findWonder(text, wonders, hasWords) {
  let best = null, bestLen = 0
  for (const w of wonders) {
    for (const name of w.names) {
      if (name.length > bestLen && hasWords(text, name)) { best = w; bestLen = name.length }
    }
  }
  return best
}
