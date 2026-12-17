// The sky calendar: real dates in December 2026, viewed from London and Sydney.

import { describe, expect, it } from 'vitest'
import { highlights, upcomingEvents } from './events.js'

const LONDON = [51.5074, -0.1278, 0]
const SYDNEY = [-33.8688, 151.2093, 11]
const today = new Date(2026, 11, 1) // 1 Dec 2026, local midnight (tests run in UTC)

const london = upcomingEvents(today, ...LONDON)
const sydney = upcomingEvents(today, ...SYDNEY)
const titles = (events) => events.map((e) => e.title)

describe('upcomingEvents', () => {
  it('lists events soonest first, none in the past', () => {
    for (let i = 1; i < london.length; i++) expect(london[i].date >= london[i - 1].date).toBe(true)
    expect(london.every((e) => e.daysAway >= 0)).toBe(true)
  })

  it("names December's full Moon the Cold Moon, on 24 Dec 2026", () => {
    const full = london.find((e) => e.kind === 'moon')
    expect(full.title).toBe('Full Cold Moon')
    expect(full.date).toEqual(new Date(2026, 11, 24))
  })

  it('finds the next new Moon (9 Dec 2026)', () => {
    const dark = london.find((e) => e.kind === 'dark')
    expect(dark.date).toEqual(new Date(2026, 11, 9))
  })

  it('includes the showers coming up from the north, in date order', () => {
    const showers = titles(london.filter((e) => e.kind === 'meteors'))
    expect(showers.slice(0, 3)).toEqual(['Geminids meteor shower', 'Ursids meteor shower', 'Quadrantids meteor shower'])
  })

  it('leaves out northern-only showers in the southern hemisphere', () => {
    const showers = titles(sydney.filter((e) => e.kind === 'meteors'))
    expect(showers).toContain('Geminids meteor shower')
    expect(showers).not.toContain('Ursids meteor shower')
    expect(showers).not.toContain('Quadrantids meteor shower')
  })

  it('shows at most the next two eclipses', () => {
    const eclipses = london.filter((e) => e.kind === 'eclipse')
    expect(eclipses).toHaveLength(2)
    expect(eclipses[0].date).toEqual(new Date(2027, 1, 6))
    expect(eclipses[0].text).toMatch(/eclipse glasses/)
  })

  it('only describes Moon–planet meetups for bright planets', () => {
    for (const e of london.filter((x) => x.kind === 'meetup')) {
      expect(e.title).toMatch(/^The Moon visits (Venus|Mars|Jupiter|Saturn)$/)
    }
  })
})

describe('highlights', () => {
  const picked = highlights(london)

  it('keeps the list short', () => {
    expect(picked.length).toBeLessThanOrEqual(5)
    expect(highlights(london, 2)).toHaveLength(2)
  })

  it("doesn't let one kind crowd out the rest", () => {
    const count = (kind) => picked.filter((e) => e.kind === kind).length
    expect(count('meteors')).toBeLessThanOrEqual(2)
    expect(count('moon')).toBeLessThanOrEqual(1)
    expect(count('dark')).toBe(0)
  })

  it('keeps the order it was given', () => {
    for (let i = 1; i < picked.length; i++) expect(picked[i].date >= picked[i - 1].date).toBe(true)
  })
})
