import { describe, expect, it } from 'vitest'
import { fmtDay, fmtTime, fromISO, isoDay, toISO, tzOffsetHours } from './time.js'

const utc = (iso) => Date.parse(iso + 'Z')

describe('tzOffsetHours', () => {
  it('follows daylight saving', () => {
    expect(tzOffsetHours('America/Chicago', utc('2026-01-15T12:00:00'))).toBe(-6)
    expect(tzOffsetHours('America/Chicago', utc('2026-07-15T12:00:00'))).toBe(-5)
    expect(tzOffsetHours('Europe/London', utc('2026-07-15T12:00:00'))).toBe(1)
  })

  it('handles half-hour zones and the far side of the date line', () => {
    expect(tzOffsetHours('Asia/Kolkata', utc('2026-01-15T12:00:00'))).toBe(5.5)
    expect(tzOffsetHours('Pacific/Auckland', utc('2026-01-15T12:00:00'))).toBe(13)
  })

  it('gives null for a zone name it does not know', () => {
    expect(tzOffsetHours('Not/AZone', Date.now())).toBeNull()
  })
})

describe('formatting on the place’s own clock', () => {
  const ms = utc('2026-11-17T02:30:00')

  it('uses the named zone when there is one', () => {
    expect(fmtTime(ms, { name: 'America/Chicago', hours: -6 })).toBe('8:30 PM')
    expect(fmtDay(ms, { name: 'America/Chicago', hours: -6 })).toBe('Mon, Nov 16')
    expect(isoDay(ms, { name: 'America/Chicago', hours: -6 })).toBe('2026-11-16')
  })

  it('falls back to the fixed offset when the zone name is missing or unknown', () => {
    expect(fmtTime(ms, { hours: 10 })).toBe('12:30 PM')
    expect(fmtTime(ms, { name: 'Not/AZone', hours: 10 })).toBe('12:30 PM')
    expect(isoDay(ms, { hours: -6 })).toBe('2026-11-16')
  })

  it('treats no zone at all as UTC', () => {
    expect(fmtTime(ms)).toBe('2:30 AM')
  })
})

describe('calendar dates', () => {
  it('round-trips a date through its ISO form', () => {
    expect(toISO(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(fromISO('2026-01-05')).toEqual(new Date(2026, 0, 5))
    expect(toISO(fromISO('2028-02-29'))).toBe('2028-02-29')
  })
})
