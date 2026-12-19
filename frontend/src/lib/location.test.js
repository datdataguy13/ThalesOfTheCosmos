import { afterEach, describe, expect, it, vi } from 'vitest'
import { placeNameFor, roundForSharing } from './location.js'

afterEach(() => vi.unstubAllGlobals())

describe('roundForSharing', () => {
  it('rounds to 2 decimal places (about a kilometre)', () => {
    expect(roundForSharing(51.507412)).toBe(51.51)
    expect(roundForSharing(-0.127758)).toBe(-0.13)
    expect(roundForSharing(-33.86882)).toBe(-33.87)
  })
})

describe('placeNameFor', () => {
  it('sends only the rounded position, and names the town with its region', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ city: 'London', principalSubdivision: 'England', countryName: 'UK' }) })))
    expect(await placeNameFor(51.507412, -0.127758)).toBe('London, England')
    expect(fetch.mock.calls[0][0]).toMatch(/latitude=51\.51&longitude=-0\.13&/)
  })

  it('falls back to coordinates when the service is down', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline') }))
    expect(await placeNameFor(-33.8688, 151.2093)).toBe('33.87°S, 151.21°E')
  })
})
