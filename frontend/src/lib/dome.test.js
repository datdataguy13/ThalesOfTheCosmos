// The sky-dome geometry. Directions are x = east, y = north, z = up.

import { describe, expect, it } from 'vitest'
import {
  blendCamera, cameraFromDevice, cameraFromLook, fromAltAz, horizonCircle,
  describeSky, project, scaleFor, toAltAz, toHorizon, turnCamera, whereIs,
} from './dome.js'
import { altOf, computeSky } from '../astro.js'

const near = (a, b, digits = 6) => a.forEach((x, i) => expect(x).toBeCloseTo(b[i], digits))
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

function expectSquare(cam) {
  for (const v of [cam.r, cam.u, cam.f]) expect(Math.hypot(...v)).toBeCloseTo(1, 6)
  expect(dot(cam.r, cam.u)).toBeCloseTo(0, 6)
  expect(dot(cam.r, cam.f)).toBeCloseTo(0, 6)
  expect(dot(cam.u, cam.f)).toBeCloseTo(0, 6)
}

describe('directions', () => {
  it('points north, east and straight up', () => {
    near(fromAltAz(0, 0), [0, 1, 0])
    near(fromAltAz(0, 90), [1, 0, 0])
    near(fromAltAz(90, 0), [0, 0, 1])
  })

  it('round-trips altitude and compass direction', () => {
    for (const [alt, az] of [[10, 20], [45, 200], [-30, 359], [80, 90]]) {
      const back = toAltAz(fromAltAz(alt, az))
      expect(back.alt).toBeCloseTo(alt, 6)
      expect(back.az).toBeCloseTo(az, 6)
    }
  })
})

describe('cameras', () => {
  it('looks where it is told, held level', () => {
    const cam = cameraFromLook(90, 30)
    expectSquare(cam)
    near(cam.f, fromAltAz(30, 90))
    expect(cam.r[2]).toBeCloseTo(0, 6) // no tilt
    expect(cam.u[2]).toBeGreaterThan(0) // up is up
  })

  it('looks north through the back of a phone held upright facing north', () => {
    const cam = cameraFromDevice(0, 90, 0)
    expectSquare(cam)
    near(cam.f, [0, 1, 0])
    near(cam.u, [0, 0, 1])
  })

  it('looks at the ground through a phone lying flat, screen up', () => {
    near(cameraFromDevice(0, 0, 0).f, [0, 0, -1])
  })

  it('stays square when turned or blended', () => {
    const cam = cameraFromLook(10, 20)
    expectSquare(turnCamera(cam, 37))
    near(turnCamera(cam, 90).f, cameraFromLook(100, 20).f)
    expectSquare(blendCamera(cam, cameraFromLook(15, 22), 0.3))
  })

  it('jumps instead of blending after a big swing', () => {
    const to = cameraFromLook(180, 20)
    expect(blendCamera(cameraFromLook(0, 20), to, 0.3)).toBe(to)
  })
})

describe('projection', () => {
  const cam = cameraFromLook(180, 20)
  const scale = scaleFor(800, 90)

  it('puts what you look at in the middle of the screen', () => {
    const [x, y, depth] = project(cam.f, cam, scale, 400, 300)
    expect(x).toBeCloseTo(400, 6)
    expect(y).toBeCloseTo(300, 6)
    expect(depth).toBeCloseTo(1, 6)
  })

  it('fits the field of view across the screen width', () => {
    const [x] = project(fromAltAz(0, 180 + 45), cameraFromLook(180, 0), scale, 400, 300)
    expect(x).toBeCloseTo(800, 6) // 45° to the right lands on the right edge
  })

  it('draws higher things higher on screen and things to the right on the right', () => {
    const [, yHigh] = project(fromAltAz(40, 180), cam, scale, 400, 300)
    const [xRight] = project(fromAltAz(20, 200), cam, scale, 400, 300)
    expect(yHigh).toBeLessThan(300)
    expect(xRight).toBeGreaterThan(400) // facing south, west is on your right
  })

  it('puts the ground below the horizon', () => {
    const h = horizonCircle(cameraFromLook(0, 10), scale, 400, 300)
    expect(h.probeIsGround).toBe(true)
    expect(h.groundInside === undefined || typeof h.groundInside === 'boolean').toBe(true)
    // the middle of the horizon is below the screen centre when looking up a little
    expect(Math.max(h.a[1], h.b[1])).toBeGreaterThan(300)
  })
})

describe('catalogue stars', () => {
  it("are drawn on today's grid, at the same height altOf gives", () => {
    const sky = computeSky(new Date(2026, 11, 1), 22, 51.5, -0.13, 0)
    const v = toHorizon(83, 0, sky.lst, sky.lat, sky.T) // Orion's middle
    expect(toAltAz(v).alt).toBeCloseTo(altOf(83, 0, sky), 9)
  })
})

describe('describing the sky in words', () => {
  it.each([
    [10, 135, 'low in the south-east'],
    [35, 270, 'halfway up in the west'],
    [65, 0, 'high in the north'],
    [85, 200, 'almost straight overhead'],
    [5, 22.5, 'low in the north-north-east'],
  ])('%i° up towards %i° is "%s"', (alt, az, words) => {
    expect(whereIs(fromAltAz(alt, az))).toBe(words)
  })

  it('lists what is up, with where to look', () => {
    expect(describeSky(
      [{ label: 'Moon', v: fromAltAz(30, 180) }, { label: 'Jupiter', v: fromAltAz(10, 90) }],
      [{ label: 'Orion', v: fromAltAz(25, 135) }],
    )).toBe('Above the horizon: Moon, halfway up in the south; Jupiter, low in the east. Constellations up: Orion, halfway up in the south-east.')
  })

  it('adds the wonders that are up', () => {
    expect(describeSky([], [], [{ label: 'The Pleiades', v: fromAltAz(60, 180) }]))
      .toBe('No Moon or bright planets are above the horizon. Wonders to find: The Pleiades, high in the south.')
  })

  it('says so when nothing bright is up', () => {
    expect(describeSky([], [])).toBe('No Moon or bright planets are above the horizon.')
  })
})
