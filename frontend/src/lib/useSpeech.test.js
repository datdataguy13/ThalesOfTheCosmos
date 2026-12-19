import { describe, expect, it } from 'vitest'
import { pickVoice } from './useSpeech.js'

const voice = (name, lang, localService) => ({ name, lang, localService })
const googleUk = voice('Google UK English Female', 'en-GB', false)
const samantha = voice('Samantha', 'en-US', true)
const daniel = voice('Daniel', 'en-GB', true)
const thomas = voice('Thomas', 'fr-FR', true)

describe('pickVoice', () => {
  it('never picks an online voice when the device has its own English voice', () => {
    expect(pickVoice([googleUk, daniel])).toBe(daniel)
    expect(pickVoice([googleUk, daniel, samantha])).toBe(samantha)
  })

  it('uses an online voice only if there is no English voice on the device', () => {
    expect(pickVoice([thomas, googleUk])).toBe(googleUk)
  })

  it('gives null when there is no English voice at all', () => {
    expect(pickVoice([thomas])).toBeNull()
    expect(pickVoice([])).toBeNull()
  })
})
