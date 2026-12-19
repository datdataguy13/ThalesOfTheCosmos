import { describe, expect, it } from 'vitest'
import { findWonder, wonderStatus } from './wonders.js'
import { WONDERS } from '../data/wonders.js'
import { computeSky } from '../astro.js'

const get = (id) => WONDERS.find((w) => w.id === id)
const hasWords = (text, phrase) => new RegExp(`\\b${phrase}\\b`).test(text)
const london = (month, hour) => computeSky(new Date(2026, month, 15), hour, 51.5, -0.13, 0)
const sydney = (month, hour) => computeSky(new Date(2026, month, 15), hour, -33.87, 151.2, 10)

describe('wonderStatus', () => {
  it('says when a wonder never rises', () => {
    expect(wonderStatus(get('lmc'), london(10, 21), 'clear', 51.5).text).toBe('Never rises here')
  })

  it('points the way when a wonder is well up', () => {
    // a November evening: Andromeda is high over London
    const s = wonderStatus(get('andromeda-galaxy'), london(10, 21), 'clear', 51.5)
    expect(s.tone).toBe('hi')
    expect(s.text).toBe(`Up now · look ${s.dir}`)
    expect(s.alt).toBeGreaterThan(50)
  })

  it('keeps faint wonders for dark skies, but not the Pleiades', () => {
    const sky = london(10, 21)
    expect(wonderStatus(get('andromeda-galaxy'), sky, 'city', 51.5).text).toBe('Needs a dark sky')
    expect(wonderStatus(get('pleiades'), sky, 'city', 51.5).tone).toBe('hi')
  })

  it('waits for dark', () => {
    // a midsummer London evening is still light at 9 pm; the Pleiades are below the horizon then, so use Andromeda up in the north-east
    const sky = { ...london(5, 22), dark: false }
    const s = wonderStatus(get('andromeda-galaxy'), sky, 'clear', 51.5)
    expect(s.alt).toBeGreaterThan(0)
    expect(s.text).toBe('Wait for dark')
  })

  it('knows the southern Clouds never set from Sydney', () => {
    for (const m of [0, 3, 6, 9]) expect(wonderStatus(get('smc'), sydney(m, 3), 'clear', -33.87).alt).toBeGreaterThan(0)
  })
})

describe('findWonder', () => {
  it.each([
    ['where is the andromeda galaxy', 'andromeda-galaxy'],
    ['what are the seven sisters', 'pleiades'],
    ['tell me about the small magellanic cloud', 'smc'],
    ['where are the magellanic clouds', 'lmc'],
    ['what is the coal sack', 'coalsack'],
    ['show me m42', 'orion-nebula'],
  ])('"%s" → %s', (q, id) => {
    expect(findWonder(q, WONDERS, hasWords)?.id).toBe(id)
  })

  it('leaves constellations alone', () => {
    expect(findWonder('tell me about andromeda', WONDERS, hasWords)).toBe(null)
    expect(findWonder('where is orion', WONDERS, hasWords)).toBe(null)
  })
})
