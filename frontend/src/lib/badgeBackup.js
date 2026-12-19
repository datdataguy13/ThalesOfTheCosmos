// badgeBackup.js — saving a copy of the stargazer's log to a file, and
// reading it back.
//
// The log lives in the browser's storage, which isn't forever: Safari deletes
// a website's saved data after 7 days without a visit (unless it was added to
// the Home Screen), and clearing browsing data wipes it anywhere. A saved copy
// lets a child get every badge back.
//
// The log is a set of ids ("moon", "planet:Saturn", "con:Orion", "drawn:Leo")
// mapped to when each was ticked (milliseconds).

import { toISO } from './time.js'

export const BACKUP_KIND = 'thales-of-the-cosmos-log'

const ID = /^(moon|iss|meteor|(planet|con|wonder|drawn):[^\n]{1,40})$/
const MAX_ENTRIES = 500

export function makeBackup(found, now = Date.now()) {
  return { kind: BACKUP_KIND, version: 1, savedAt: new Date(now).toISOString(), found }
}

// "cosmos-badges-2026-12-18.json", using the date on the device's own calendar
export function backupFileName(now = Date.now()) {
  return `cosmos-badges-${toISO(new Date(now))}.json`
}

// Read a saved copy, giving { found, savedAt }. Anything that doesn't look
// like one of ours is refused with a message a child (or parent) can
// understand; unknown entries inside a good file are quietly skipped.
export function readBackup(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error("That file isn't a saved copy of your badges.")
  }
  if (!data || data.kind !== BACKUP_KIND || typeof data.found !== 'object' || data.found === null) {
    throw new Error("That file isn't a saved copy of your badges.")
  }
  const found = {}
  for (const [id, when] of Object.entries(data.found).slice(0, MAX_ENTRIES)) {
    if (ID.test(id) && Number.isFinite(when) && when > 0) found[id] = when
  }
  const savedAt = Date.parse(data.savedAt)
  return { found, savedAt: Number.isFinite(savedAt) ? savedAt : null }
}

// Put a saved copy together with what's already here: nothing is lost from
// either, and each thing keeps the earliest date it was first seen.
export function mergeFound(current, saved) {
  const out = { ...current }
  for (const [id, when] of Object.entries(saved)) {
    out[id] = out[id] ? Math.min(out[id], when) : when
  }
  return out
}

// Has anything been ticked since the last saved copy (or never saved at all)?
export function hasUnsavedTicks(found, savedAt) {
  const times = Object.values(found)
  if (!times.length) return false
  return !savedAt || Math.max(...times) > savedAt
}
