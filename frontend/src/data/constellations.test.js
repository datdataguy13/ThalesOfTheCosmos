// Checks on the hand-entered constellation data, against the real star
// catalogue the sky dome uses. These catch typos: a wrong sign on a
// declination, a star that doesn't exist, a line to a missing star.

import { describe, expect, it } from 'vitest'
import { CONSTELLATIONS } from './constellations.js'
import SKY from './sky.json'
import { figureCentre } from '../lib/figure.js'

const D = Math.PI / 180
function separation(a, b) {
  const cos = Math.sin(a.dec * D) * Math.sin(b.dec * D) + Math.cos(a.dec * D) * Math.cos(b.dec * D) * Math.cos((a.ra - b.ra) * D)
  return Math.acos(Math.min(1, cos)) / D
}
const catalogue = []
for (let i = 0; i < SKY.stars.length; i += 4) catalogue.push({ ra: SKY.stars[i], dec: SKY.stars[i + 1], mag: SKY.stars[i + 2] })

describe.each(CONSTELLATIONS.map((c) => [c.name, c]))('%s', (name, c) => {
  it('has its official id, matching the sky dome', () => {
    expect(SKY.constellations[c.id]).toBeDefined()
    expect(SKY.constellations[c.id].name).toBe(name)
  })

  it('is drawn from real stars a child can see', () => {
    for (const [ra, dec] of c.stars) {
      const nearest = catalogue.reduce((best, s) => {
        const d = separation({ ra, dec }, s)
        return d < best.d ? { d, s } : best
      }, { d: Infinity })
      expect(nearest.d, `star at ${ra}, ${dec}`).toBeLessThan(0.05)
      expect(nearest.s.mag, `star at ${ra}, ${dec}`).toBeLessThan(5.1)
    }
  })

  it('has its middle where its stars are', () => {
    expect(separation(c, figureCentre(c.stars))).toBeLessThan(12)
  })

  it('only joins stars that exist, each pair once', () => {
    const seen = new Set()
    for (const [a, b] of c.links) {
      expect(a).not.toBe(b)
      expect(c.stars[a]).toBeDefined()
      expect(c.stars[b]).toBeDefined()
      const key = Math.min(a, b) + '-' + Math.max(a, b)
      expect(seen.has(key), key).toBe(false)
      seen.add(key)
    }
  })

  it('has a whole story card', () => {
    expect(c.story.length).toBeGreaterThanOrEqual(2)
    for (const text of [c.title, c.hemi, c.season, c.fact, c.find, ...c.story]) {
      expect(typeof text).toBe('string')
      expect(text.trim().length).toBeGreaterThan(3)
    }
  })
})

describe('the collection', () => {
  it('has no repeated names or ids', () => {
    expect(new Set(CONSTELLATIONS.map((c) => c.name)).size).toBe(CONSTELLATIONS.length)
    expect(new Set(CONSTELLATIONS.map((c) => c.id)).size).toBe(CONSTELLATIONS.length)
  })

  it('gives southern stargazers about as much to find as northern ones', () => {
    // constellations that climb at least 30° up at their highest
    const wellPlaced = (lat) => CONSTELLATIONS.filter((c) => 90 - Math.abs(lat - c.dec) >= 30).length
    expect(wellPlaced(-33.87)).toBeGreaterThanOrEqual(wellPlaced(51.5) - 2) // Sydney vs London
  })
})
