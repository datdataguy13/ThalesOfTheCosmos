// The astronomy engine, checked against published almanac events. Tolerances
// are the "field-guide" accuracy the engine promises, not spacecraft precision.

import { describe, expect, it } from 'vitest'
import {
  altaz, altOf, computeSky, dirOf, gmst, jdFromMs, moonPhase, moonPhaseAt,
  n360, nextMoonPhase, precess, roughTzHours, sunAltitude, sunAt,
} from './astro.js'

const HOUR = 3600000
const utc = (iso) => Date.parse(iso + 'Z')
const LONDON = { lat: 51.5074, lon: -0.1278 }
const SYDNEY = { lat: -33.8688, lon: 151.2093 }

// Angle between two RA/Dec positions, in degrees.
function separation(a, b) {
  const r = Math.PI / 180
  const cos = Math.sin(a.dec * r) * Math.sin(b.dec * r)
    + Math.cos(a.dec * r) * Math.cos(b.dec * r) * Math.cos((a.ra - b.ra) * r)
  return Math.acos(Math.min(1, cos)) / r
}

describe('basic helpers', () => {
  it('wraps angles into 0..360', () => {
    expect(n360(370)).toBe(10)
    expect(n360(-10)).toBe(350)
    expect(n360(0)).toBe(0)
  })

  it('converts the Unix epoch and J2000 to Julian dates', () => {
    expect(jdFromMs(0)).toBe(2440587.5)
    expect(jdFromMs(utc('2000-01-01T12:00:00'))).toBe(2451545)
  })

  it('gives sidereal time at J2000', () => {
    expect(gmst(2451545)).toBeCloseTo(280.46061837, 6)
  })

  it('names compass directions, wrapping past north', () => {
    expect(dirOf(0)).toBe('N')
    expect(dirOf(90)).toBe('E')
    expect(dirOf(180)).toBe('S')
    expect(dirOf(270)).toBe('W')
    expect(dirOf(359)).toBe('N')
    expect(dirOf(-45)).toBe('NW')
    expect(dirOf(202.5)).toBe('SSW')
  })

  it('guesses a time zone from longitude', () => {
    expect(roughTzHours(0)).toBe(0)
    expect(roughTzHours(-87.6)).toBe(-6) // Chicago
    expect(roughTzHours(151.2)).toBe(10) // Sydney (standard time)
  })
})

describe('altaz', () => {
  it('puts a star straight overhead when its declination equals your latitude and it is on the meridian', () => {
    expect(altaz(100, 40, 100, 40).alt).toBeCloseTo(90, 4)
  })

  it('puts the celestial equator due south, at 90° minus your latitude, on the meridian', () => {
    const { alt, az } = altaz(0, 0, 0, 51.5)
    expect(alt).toBeCloseTo(38.5, 6)
    expect(az).toBeCloseTo(180, 6)
  })

  it('rises in the east and sets in the west', () => {
    expect(dirOf(altaz(0, 0, -90, 40).az)).toBe('E') // six hours before crossing the meridian
    expect(dirOf(altaz(0, 0, 90, 40).az)).toBe('W')
  })

  it('keeps Polaris at about your latitude, due north, all night', () => {
    for (const lst of [0, 90, 180, 270]) {
      const { alt, az } = altaz(37.95, 89.26, lst, LONDON.lat)
      expect(Math.abs(alt - LONDON.lat)).toBeLessThan(1)
      expect(dirOf(az)).toBe('N')
    }
  })
})

describe('precession (the slow wobble of Earth’s axis)', () => {
  it("matches Meeus's worked example (θ Persei, J2000 → 13 Nov 2028)", () => {
    // Example 21.b of Astronomical Algorithms, with the star's own motion
    // taken out: 2h46m10.342s, +49°20'57.12"
    const T = (2462088.69 - 2451545) / 36525
    const p = precess((2 + 44 / 60 + 11.986 / 3600) * 15, 49 + 13 / 60 + 42.48 / 3600, T)
    expect(Math.abs(p.ra - (2 + 46 / 60 + 10.342 / 3600) * 15)).toBeLessThan(1 / 3600)
    expect(Math.abs(p.dec - (49 + 20 / 60 + 57.12 / 3600))).toBeLessThan(1 / 3600)
  })

  it('changes nothing at J2000', () => {
    const p = precess(123.4, -56.7, 0)
    expect(p.ra).toBeCloseTo(123.4, 9)
    expect(p.dec).toBeCloseTo(-56.7, 9)
  })

  it('carries the planets and the catalogue stars onto the same grid', () => {
    // Regulus (J2000 152.093°, +11.967°) and the sky snapshot must agree on
    // its height above the horizon whichever way we work it out.
    const sky = computeSky(new Date(2026, 11, 1), 3, LONDON.lat, LONDON.lon, 0)
    const p = precess(152.093, 11.967, sky.T)
    expect(altOf(152.093, 11.967, sky)).toBeCloseTo(altaz(p.ra, p.dec, sky.lst, sky.lat).alt, 9)
    expect(Math.abs(p.ra - 152.093)).toBeGreaterThan(0.3) // ~0.35° of drift by 2026
  })
})

describe('the Sun', () => {
  it('sits on the celestial equator at the March equinox (20 Mar 2024, 03:06 UTC)', () => {
    const sun = sunAt(utc('2024-03-20T03:06:00'))
    expect(Math.abs(sun.dec)).toBeLessThan(0.01)
    expect(Math.min(sun.ra, 360 - sun.ra)).toBeLessThan(0.03)
  })

  it('reaches 23.44° north at the June solstice (20 Jun 2024, 20:51 UTC)', () => {
    expect(Math.abs(sunAt(utc('2024-06-20T20:51:00')).dec - 23.44)).toBeLessThan(0.01)
  })

  it('is about 62° up over London at midsummer noon, and well below the horizon at midnight', () => {
    const noon = sunAltitude(utc('2024-06-21T12:02:00'), LONDON.lat, LONDON.lon)
    expect(Math.abs(noon - (90 - LONDON.lat + 23.43))).toBeLessThan(0.5)
    expect(sunAltitude(utc('2024-12-21T00:00:00'), LONDON.lat, LONDON.lon)).toBeLessThan(-50)
  })
})

describe('moonPhase (from the Moon–Sun angle)', () => {
  it.each([
    [0, 'New Moon', 0],
    [45, 'Waxing Crescent', 0.146],
    [90, 'First Quarter', 0.5],
    [135, 'Waxing Gibbous', 0.854],
    [180, 'Full Moon', 1],
    [225, 'Waning Gibbous', 0.854],
    [270, 'Last Quarter', 0.5],
    [315, 'Waning Crescent', 0.146],
  ])('%i° is a %s, %f lit', (elong, name, illum) => {
    const p = moonPhase(elong, 0)
    expect(p.name).toBe(name)
    expect(p.illum).toBeCloseTo(illum, 3)
  })

  it('works out the angle across the 0°/360° line', () => {
    expect(moonPhase(10, 280).elong).toBeCloseTo(90)
    expect(moonPhase(10, 280).name).toBe('First Quarter')
  })

  it('says waxing before full and waning after', () => {
    expect(moonPhase(179, 0).waxing).toBe(true)
    expect(moonPhase(181, 0).waxing).toBe(false)
  })

  it('counts down to the next full and new moon', () => {
    const first = moonPhase(90, 0)
    expect(first.toNextFull).toBeCloseTo(29.530588853 / 4, 3)
    expect(first.toNextNew).toBeCloseTo((29.530588853 * 3) / 4, 3)
  })
})

describe('Moon phases on real dates', () => {
  // Published times (UTC). The short lunar series is good to a few hours.
  const events = [
    ['Full Moon', 180, '2024-01-25T17:54:00'],
    ['First Quarter', 90, '2024-01-18T03:53:00'],
    ['Last Quarter', 270, '2024-02-02T23:18:00'],
    ['New Moon', 0, '2024-04-08T18:21:00'], // the total solar eclipse
    ['Full Moon', 180, '2025-03-14T06:55:00'], // the total lunar eclipse
    ['Full Moon', 180, '2026-12-24T01:28:00'],
  ]

  it.each(events)('%s at %i° on %s', (name, elong, iso) => {
    const when = utc(iso)
    expect(moonPhaseAt(when).name).toBe(name)
    const found = nextMoonPhase(when - 5 * 24 * HOUR, elong)
    expect(Math.abs(found - when)).toBeLessThan(3 * HOUR)
  })

  it('is nearly fully lit at full moon and dark at new moon', () => {
    expect(moonPhaseAt(utc('2024-01-25T17:54:00')).illum).toBeGreaterThan(0.99)
    expect(moonPhaseAt(utc('2024-04-08T18:21:00')).illum).toBeLessThan(0.01)
  })

  it('always finds the next phase after the starting time, within a month', () => {
    const from = utc('2024-01-26T00:00:00') // just after a full moon
    const next = nextMoonPhase(from, 180)
    expect(next).toBeGreaterThan(from)
    expect(next - from).toBeLessThan(30 * 24 * HOUR)
    expect(Math.abs(next - utc('2024-02-24T12:30:00'))).toBeLessThan(3 * HOUR)
  })
})

describe('planets', () => {
  it('puts Jupiter and Saturn on top of each other at the great conjunction (21 Dec 2020)', () => {
    const sky = computeSky(new Date(2020, 11, 21), 18, LONDON.lat, LONDON.lon, 0)
    expect(separation(sky.planets.Jupiter, sky.planets.Saturn)).toBeLessThan(0.3)
  })

  it("has Venus 45° from the Sun at its greatest elongation (4 Jun 2023)", () => {
    const sky = computeSky(new Date(2023, 5, 4), 12, LONDON.lat, LONDON.lon, 0)
    expect(Math.abs(sky.planets.Venus.elong - 45.4)).toBeLessThan(1)
  })

  it('has Mars opposite the Sun at opposition (16 Jan 2025)', () => {
    const sky = computeSky(new Date(2025, 0, 16), 0, LONDON.lat, LONDON.lon, 0)
    expect(sky.planets.Mars.elong).toBeGreaterThan(175)
  })

  it('never lets Mercury or Venus stray far from the Sun', () => {
    for (let month = 0; month < 24; month++) {
      const sky = computeSky(new Date(2025, month, 1), 12, 0, 0, 0)
      expect(sky.planets.Mercury.elong).toBeLessThan(28.5)
      expect(sky.planets.Venus.elong).toBeLessThan(47.5)
    }
  })
})

describe('computeSky', () => {
  it('knows when it is dark', () => {
    expect(computeSky(new Date(2024, 11, 21), 22, LONDON.lat, LONDON.lon, 0).dark).toBe(true)
    expect(computeSky(new Date(2024, 11, 21), 12, LONDON.lat, LONDON.lon, 0).dark).toBe(false)
    // midsummer in London never gets properly dark at 10 pm (BST, UTC+1)
    expect(computeSky(new Date(2024, 5, 21), 22, LONDON.lat, LONDON.lon, 1).dark).toBe(false)
  })

  it('uses the time zone it is given, and guesses one from longitude otherwise', () => {
    const given = computeSky(new Date(2024, 0, 1), 20, SYDNEY.lat, SYDNEY.lon, 11)
    expect(given.ms).toBe(utc('2024-01-01T09:00:00'))
    const guessed = computeSky(new Date(2024, 0, 1), 20, SYDNEY.lat, SYDNEY.lon)
    expect(guessed.tz).toBe(10)
  })

  it("agrees with moonPhaseAt about the Moon", () => {
    const sky = computeSky(new Date(2024, 0, 25), 18, LONDON.lat, LONDON.lon, 0)
    expect(sky.moon.name).toBe(moonPhaseAt(sky.ms).name)
  })

  it('keeps the Southern Cross up all night from Sydney, and never up from London', () => {
    for (let hour = 0; hour < 24; hour += 3) {
      const sydney = computeSky(new Date(2024, 6, 1), hour, SYDNEY.lat, SYDNEY.lon, 10)
      const london = computeSky(new Date(2024, 6, 1), hour, LONDON.lat, LONDON.lon, 1)
      expect(altOf(187, -60, sydney)).toBeGreaterThan(0)
      expect(altOf(187, -60, london)).toBeLessThan(0)
    }
  })
})
