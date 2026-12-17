// Space Station passes, worked out from a fixed, published orbit so the
// answers never change. (The orbit download itself needs the internet and is
// not tested here.)

import { describe, expect, it } from 'vitest'
import { findPasses } from './iss.js'
import { sunAltitude } from '../astro.js'

// The ISS orbit from 20 Sep 2008 (the well-known example element set).
const ORBIT = {
  line1: '1 25544U 98067A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927',
  line2: '2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537',
}
const LONDON = [51.5074, -0.1278]
const start = Date.UTC(2008, 8, 20, 12)
const passes = findPasses(ORBIT, ...LONDON, start, 10)

describe('findPasses', () => {
  it('finds some passes over ten days', () => {
    expect(passes.length).toBeGreaterThan(0)
  })

  it('only lists passes worth going outside for', () => {
    for (const p of passes) {
      expect(p.maxAlt).toBeGreaterThanOrEqual(15)
      expect(p.maxAlt).toBeLessThanOrEqual(90)
      expect(p.end - p.start).toBeGreaterThanOrEqual(100000)
      expect(p.minutes).toBeGreaterThanOrEqual(2)
      expect(p.minutes).toBeLessThan(12) // the station crosses the sky in a few minutes
    }
  })

  it('only lists passes in a dark sky', () => {
    for (const p of passes) expect(sunAltitude(p.peak, ...LONDON)).toBeLessThan(-4)
  })

  it('lists them in time order, inside the window, each with its peak in the middle', () => {
    for (let i = 0; i < passes.length; i++) {
      const p = passes[i]
      expect(p.start).toBeGreaterThanOrEqual(start)
      expect(p.end).toBeLessThan(start + 10 * 86400000)
      expect(p.peak).toBeGreaterThanOrEqual(p.start)
      expect(p.peak).toBeLessThanOrEqual(p.end)
      if (i > 0) expect(p.start).toBeGreaterThan(passes[i - 1].end)
    }
  })

  it('says which way to look', () => {
    const compass = /^(N|NNE|NE|ENE|E|ESE|SE|SSE|S|SSW|SW|WSW|W|WNW|NW|NNW)$/
    for (const p of passes) {
      expect(p.fromDir).toMatch(compass)
      expect(p.toDir).toMatch(compass)
    }
  })

  it('finds nothing for a place the station never flies over', () => {
    // The orbit is tilted 51.6°, so from the South Pole it never rises high.
    expect(findPasses(ORBIT, -89.9, 0, start, 3)).toEqual([])
  })
})
