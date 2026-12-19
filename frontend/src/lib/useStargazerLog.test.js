import { describe, expect, it } from 'vitest'
import { BADGES } from './useStargazerLog.js'

const progress = (id, found) => BADGES.find((b) => b.id === id).progress(found)
const seen = (...ids) => Object.fromEntries(ids.map((id) => [id, 1]))

describe('badges', () => {
  it('counts what has been seen, not what has been drawn', () => {
    expect(progress('first-light', seen('drawn:Orion'))).toBe(0)
    expect(progress('first-light', seen('drawn:Orion', 'moon'))).toBe(1)
    expect(progress('star-artist', seen('drawn:Orion', 'drawn:Leo', 'con:Orion'))).toBe(2)
  })

  it('counts each kind separately', () => {
    const found = seen('moon', 'planet:Mars', 'planet:Venus', 'con:Orion', 'iss')
    expect(progress('planet-hunter', found)).toBe(2)
    expect(progress('star-hopper', found)).toBe(1)
    expect(progress('station-spotter', found)).toBe(1)
    expect(progress('wish-maker', found)).toBe(0)
    expect(progress('wonder-seeker', seen('wonder:pleiades', 'wonder:lmc', 'con:Orion'))).toBe(2)
    expect(progress('first-light', seen('wonder:pleiades'))).toBe(1)
  })

  it('needs the Moon, 4 planets and 12 constellations for Sky Master, and no more', () => {
    const planets = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus'].map((p) => 'planet:' + p)
    const cons = Array.from({ length: 16 }, (_, i) => 'con:' + i)
    expect(progress('sky-master', seen(...planets, ...cons))).toBe(16) // no Moon yet
    expect(progress('sky-master', seen('moon', ...planets, ...cons))).toBe(17)
    expect(BADGES.find((b) => b.id === 'sky-master').goal).toBe(17)
  })

  it('has a unique id for every badge', () => {
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length)
  })
})
