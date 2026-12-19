import { describe, expect, it } from 'vitest'
import { BACKUP_KIND, backupFileName, hasUnsavedTicks, makeBackup, mergeFound, readBackup } from './badgeBackup.js'

const DAY = 86400000
const t = (iso) => Date.parse(iso + 'T12:00:00Z')

describe('saving and reading back a copy', () => {
  const found = { moon: t('2026-12-01'), 'planet:Saturn': t('2026-12-02'), 'con:Boötes': t('2026-12-03'), 'drawn:Leo': t('2026-12-04') }

  it('round-trips everything, including accented names', () => {
    const text = JSON.stringify(makeBackup(found, t('2026-12-18')))
    expect(readBackup(text)).toEqual({ found, savedAt: t('2026-12-18') })
  })

  it('names the file after the day it was saved, on the local calendar', () => {
    expect(backupFileName(t('2026-12-18'))).toBe('cosmos-badges-2026-12-18.json')
    // 9 pm on the 18th in Chicago is already the 19th in UTC
    const late = new Date(2026, 11, 18, 21, 0).getTime()
    expect(backupFileName(late)).toBe('cosmos-badges-2026-12-18.json')
  })

  it.each([
    ['not JSON at all', 'hello'],
    ['some other JSON', '{"name":"x"}'],
    ['another app’s file', JSON.stringify({ kind: 'something-else', found: {} })],
    ['a copy with no log in it', JSON.stringify({ kind: BACKUP_KIND, found: null })],
    ['an empty file', ''],
  ])('refuses %s with a friendly message', (_, text) => {
    expect(() => readBackup(text)).toThrow("That file isn't a saved copy of your badges.")
  })

  it('skips entries it does not recognise', () => {
    const text = JSON.stringify({
      kind: BACKUP_KIND,
      found: { moon: 5, sun: 5, 'planet:Mars': 'yesterday', 'con:Orion': -1, 'con:': 5, '__proto__x': 5, iss: 7 },
    })
    expect(readBackup(text).found).toEqual({ moon: 5, iss: 7 })
  })

  it('copes with a copy that has no date', () => {
    expect(readBackup(JSON.stringify({ kind: BACKUP_KIND, found: { moon: 5 } })).savedAt).toBeNull()
  })
})

describe('mergeFound', () => {
  it('keeps everything from both, with the earliest date for each', () => {
    const here = { moon: 300, iss: 100 }
    const saved = { moon: 200, meteor: 50 }
    expect(mergeFound(here, saved)).toEqual({ moon: 200, iss: 100, meteor: 50 })
  })

  it('does not change what it was given', () => {
    const here = { moon: 1 }
    mergeFound(here, { iss: 2 })
    expect(here).toEqual({ moon: 1 })
  })
})

describe('hasUnsavedTicks', () => {
  it('is false with nothing ticked', () => {
    expect(hasUnsavedTicks({}, null)).toBe(false)
  })

  it('is true when ticks have never been saved', () => {
    expect(hasUnsavedTicks({ moon: t('2026-12-01') }, null)).toBe(true)
  })

  it('is true only for ticks newer than the last saved copy', () => {
    const found = { moon: t('2026-12-01'), iss: t('2026-12-10') }
    expect(hasUnsavedTicks(found, t('2026-12-10') + DAY)).toBe(false)
    expect(hasUnsavedTicks(found, t('2026-12-05'))).toBe(true)
  })
})
