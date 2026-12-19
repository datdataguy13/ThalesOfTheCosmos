import { describe, expect, it } from 'vitest'
import { figureCentre, layoutFigure, riseKind, seenUpsideDown } from './figure.js'
import { CONSTELLATIONS } from '../data/constellations.js'

const orion = CONSTELLATIONS.find((c) => c.name === 'Orion')
const [BETELGEUSE, BELLATRIX, , , , , RIGEL] = [0, 1, 2, 3, 4, 5, 6]

describe('layoutFigure', () => {
  const box = layoutFigure(orion.stars, 0.6)

  it('fits inside the box', () => {
    for (const [u, v] of box) {
      expect(u).toBeGreaterThanOrEqual(-1e-9)
      expect(u).toBeLessThanOrEqual(1 + 1e-9)
      expect(v).toBeGreaterThanOrEqual(-1e-9)
      expect(v).toBeLessThanOrEqual(1 + 1e-9)
    }
  })

  it('draws it the way star charts do: north up, east on the left', () => {
    expect(box[BETELGEUSE][1]).toBeLessThan(box[RIGEL][1]) // Betelgeuse is north of Rigel
    expect(box[BETELGEUSE][0]).toBeLessThan(box[BELLATRIX][0]) // and east of Bellatrix
  })

  it('keeps the true shape whatever the box', () => {
    // the ratio of two distances, measured in real pixels, doesn't depend on the box
    const ratio = (aspect) => {
      const p = layoutFigure(orion.stars, aspect).map(([u, v]) => [u * 100, v * 100 * aspect])
      const d = (a, b) => Math.hypot(p[a][0] - p[b][0], p[a][1] - p[b][1])
      return d(BETELGEUSE, RIGEL) / d(BETELGEUSE, BELLATRIX)
    }
    expect(ratio(0.42)).toBeCloseTo(ratio(0.6), 6)
    expect(ratio(0.62)).toBeCloseTo(ratio(1.5), 6)
  })

  it('turns it half a turn when seen upside down', () => {
    const flipped = layoutFigure(orion.stars, 0.6, true)
    box.forEach(([u, v], i) => {
      expect(flipped[i][0]).toBeCloseTo(1 - u, 9)
      expect(flipped[i][1]).toBeCloseTo(1 - v, 9)
    })
  })

  it('keeps each star’s size', () => {
    expect(box.map((s) => s[2])).toEqual(orion.stars.map((s) => s[2]))
  })

  it('copes with a figure across RA 0° (Pegasus) and around the pole (Ursa Minor)', () => {
    for (const name of ['Pegasus', 'Ursa Minor']) {
      const c = CONSTELLATIONS.find((x) => x.name === name)
      for (const [u, v] of layoutFigure(c.stars, 0.6)) {
        expect(Number.isFinite(u) && Number.isFinite(v)).toBe(true)
      }
    }
  })
})

describe('figureCentre', () => {
  it('handles the 0°/360° line', () => {
    const c = figureCentre([[359, 10], [1, 10]])
    expect(Math.min(c.ra, 360 - c.ra)).toBeLessThan(1e-6)
    expect(c.dec).toBeCloseTo(10, 2)
  })
})

describe('from where you stand', () => {
  const LONDON = 51.5, SYDNEY = -33.9, QUITO = -0.2

  it('knows what never rises, never sets, or does both', () => {
    expect(riseKind(56, SYDNEY)).toBe('never') // the Big Dipper: 0.1° up at best, so never really
    expect(riseKind(-60, LONDON)).toBe('never') // the Southern Cross
    expect(riseKind(56, LONDON)).toBe('always') // the Big Dipper
    expect(riseKind(0, LONDON)).toBe('rises') // Orion
    expect(riseKind(56, SYDNEY)).toBe('never')
    expect(riseKind(-60, SYDNEY)).toBe('always')
    expect(riseKind(-60, QUITO)).toBe('rises') // from the equator everything rises
    expect(riseKind(80, QUITO)).toBe('rises')
  })

  it('turns Orion upside down from Sydney but not from London', () => {
    expect(seenUpsideDown(0, SYDNEY)).toBe(true)
    expect(seenUpsideDown(0, LONDON)).toBe(false)
  })

  it('leaves the Southern Cross as charted from Sydney, where you face south to see it', () => {
    expect(seenUpsideDown(-60, SYDNEY)).toBe(false)
  })

  it('leaves circling-the-pole constellations alone', () => {
    expect(seenUpsideDown(56, LONDON)).toBe(false)
  })

  it('leaves things passing nearly overhead alone', () => {
    expect(seenUpsideDown(-30, SYDNEY)).toBe(false) // Scorpius
  })
})
