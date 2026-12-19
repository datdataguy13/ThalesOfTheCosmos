import { describe, expect, it } from 'vitest'
import { WONDERS } from './wonders.js'
import SKY from './sky.json'
import { computeSky } from '../astro.js'
import { wonderStatus } from '../lib/wonders.js'
import { readBackup, makeBackup } from '../lib/badgeBackup.js'

const DEG = Math.PI / 180
const apart = ([ra1, dec1], [ra2, dec2]) => Math.acos(Math.min(1,
  Math.sin(dec1 * DEG) * Math.sin(dec2 * DEG) + Math.cos(dec1 * DEG) * Math.cos(dec2 * DEG) * Math.cos((ra1 - ra2) * DEG))) / DEG
const star = (name) => SKY.named.find((s) => s[0] === name).slice(1)

describe.each(WONDERS.map((w) => [w.name, w]))('%s', (_, w) => {
  it('has everything its card needs', () => {
    for (const key of ['id', 'name', 'kind', 'distance', 'what', 'look', 'find', 'fact', 'legend']) {
      expect(typeof w[key], key).toBe('string')
      expect(w[key].length, key).toBeGreaterThan(2)
    }
    expect(['galaxy', 'cluster', 'nebula', 'dark']).toContain(w.fig)
    expect(w.axes[0]).toBeGreaterThanOrEqual(w.axes[1])
    expect(w.names.length).toBeGreaterThan(0)
  })

  it('is asked about in plain lower-case words', () => {
    for (const n of w.names) expect(n).toMatch(/^[a-z0-9 ]+$/)
  })

  it('sits in the constellation it says it does', () => {
    const host = SKY.constellations[w.host]
    expect(host, w.host).toBeTruthy()
    const nearest = Math.min(...host.lines.flat().map((p) => apart([w.ra, w.dec], p)))
    expect(nearest).toBeLessThan(12)
  })

  it('can be ticked off and survives a saved copy', () => {
    const found = { ['wonder:' + w.id]: 1700000000000 }
    expect(readBackup(JSON.stringify(makeBackup(found))).found).toEqual(found)
  })
})

describe('the wonders together', () => {
  it('have unique ids, names and nicknames', () => {
    const ids = WONDERS.map((w) => w.id), names = WONDERS.map((w) => w.name), nick = WONDERS.flatMap((w) => w.names)
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(names).size).toBe(names.length)
    expect(new Set(nick).size).toBe(nick.length)
  })

  it('match where the stories say they are', () => {
    expect(apart([193.4, -60.37], star('Mimosa'))).toBeLessThan(1.5) // the Jewel Box beside Mimosa
    const coalsack = WONDERS.find((w) => w.id === 'coalsack')
    expect(apart([coalsack.ra, coalsack.dec], star('Acrux'))).toBeLessThan(4)
    const [lmc, smc] = ['lmc', 'smc'].map((id) => WONDERS.find((w) => w.id === id))
    const handSpan = apart([lmc.ra, lmc.dec], [smc.ra, smc.dec])
    expect(handSpan).toBeGreaterThan(16); expect(handSpan).toBeLessThan(24)
    // the small cloud is on the Achernar side of the large one
    expect(apart([smc.ra, smc.dec], star('Achernar'))).toBeLessThan(apart([lmc.ra, lmc.dec], star('Achernar')))
  })

  it('give both hemispheres something to find through the year', () => {
    // which wonders reach a given tone on some dark evening, month by month
    const evenings = (lat) => Array.from({ length: 12 }, (_, m) => computeSky(new Date(2026, m, 15), 22, lat, 0, 0))
    const reach = (lat, tones) => WONDERS.filter((w) => evenings(lat).some((sky) => tones.includes(wonderStatus(w, sky, 'clear', lat).tone)))
      .map((w) => w.id)
    // Sydney sees all seven; Andromeda only ever skims low over the northern horizon
    expect(reach(-33.9, ['hi', 'lo'])).toHaveLength(WONDERS.length)
    expect(reach(-33.9, ['hi'])).not.toContain('andromeda-galaxy')
    expect(reach(-33.9, ['hi'])).toHaveLength(WONDERS.length - 1)
    // London: the Pleiades, the Orion Nebula and Andromeda
    expect(reach(51.5, ['hi', 'lo']).sort()).toEqual(['andromeda-galaxy', 'orion-nebula', 'pleiades'])
  })
})
