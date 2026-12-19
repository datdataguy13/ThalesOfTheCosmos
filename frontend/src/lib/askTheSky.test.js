import { describe, expect, it } from 'vitest'
import { askTheSky, SUGGESTIONS } from './askTheSky.js'
import { CONSTELLATIONS } from '../data/constellations.js'
import { altOf, computeSky } from '../astro.js'

// A real sky (London, a December evening) for the constellation answers...
const realCtx = {
  sky: computeSky(new Date(2026, 11, 1), 21, 51.5, -0.13, 0),
  cityName: 'London', hourLabel: '9 PM', constellations: CONSTELLATIONS, altOf,
}
// ...and a made-up one where we choose exactly where Saturn is.
const fakeCtx = (saturn, dark = true) => ({
  ...realCtx,
  sky: { ...realCtx.sky, dark, planets: { ...realCtx.sky.planets, Saturn: { alt: 40, elong: 90, dir: 'S', ...saturn } } },
})
const ask = (q, ctx = realCtx) => askTheSky(q, ctx)
const FALLBACK = /^Great question!/

describe('wonders', () => {
  it.each([
    ['Where is the Andromeda Galaxy?', 'The Andromeda Galaxy'],
    ['What are the Seven Sisters?', 'The Pleiades'],
    ['tell me about the Small Magellanic Cloud', 'The Small Magellanic Cloud'],
    ['What is the Coalsack?', 'The Coalsack'],
    ['Where is the Orion Nebula?', 'The Orion Nebula'],
  ])('"%s" → %s', (q, name) => {
    expect(ask(q).startsWith(name + ' (')).toBe(true)
  })

  it('still knows Andromeda the princess from the galaxy', () => {
    expect(ask('Tell me about Andromeda').startsWith('Andromeda (')).toBe(true)
  })

  it('says a southern wonder never rises from London', () => {
    expect(ask('Where is the Large Magellanic Cloud?')).toMatch(/never rises above the horizon from London, so you'd have to travel south/)
  })

  it('lists the wonders up tonight', () => {
    // a December evening in London: the Pleiades and Andromeda are both well up
    const a = ask('Can I see a galaxy tonight?')
    expect(a).toMatch(/the Pleiades/)
    expect(a).toMatch(/the Andromeda Galaxy/)
    expect(a).not.toMatch(/Magellanic/)
  })

  it('still explains galaxies and nebulae in general', () => {
    expect(ask('What is a galaxy?')).toMatch(/^A galaxy is/)
    expect(ask('What is a nebula?')).toMatch(/^A nebula is/)
  })
})

describe('constellations', () => {
  it.each([
    ['Tell me about Orion', 'Orion'],
    ['tell me about Leo', 'Leo'],
    ['Where is Bootes?', 'Boötes'],
    ['Tell me the story of the hunter', 'Orion'],
    ['Where is the Great Bear?', 'Ursa Major'],
    ['where can I see the plough', 'Ursa Major'],
    ['Tell me about the great dog', 'Canis Major'],
    ['Where is the Southern Cross?', 'Crux'],
    ['Who is the chained princess?', 'Andromeda'],
  ])('"%s" → %s', (q, name) => {
    expect(ask(q).startsWith(name + ' (')).toBe(true)
  })

  it('says when a constellation never rises from here', () => {
    expect(ask('Where is the Southern Cross?')).toMatch(/never rises above the horizon from London, so you'd have to travel south/)
  })

  it('says whether the constellation is up right now', () => {
    // 9 pm in December from London: Orion is up, Scorpius has set
    expect(ask('Tell me about Orion')).toMatch(/(high in your sky|low on your horizon)/)
    expect(ask('Tell me about Scorpius')).toMatch(/below the horizon from London at 9 PM/)
  })

  it.each([
    ['Tell me about the centaur', 'Centaurus'],
    ['Where is the Little Dipper?', 'Ursa Minor'],
    ['tell me about the peacock', 'Pavo'],
    ['Where is the Southern Triangle?', 'Triangulum Australe'],
    ['Who was Perseus?', 'Perseus'],
    ['Tell me about Hercules', 'Hercules'],
    ['Tell me about the keel', 'Carina'],
  ])('knows the new constellations: "%s" → %s', (q, name) => {
    expect(ask(q).startsWith(name + ' (')).toBe(true)
  })

  it.each([
    'Tell me about a million stars',
    'Where can I find a sharp telescope?',
    'What is the Great Red Spot?',
    'Who taught the bully?',
  ])('does not mistake part of a word for a constellation: "%s"', (q) => {
    for (const c of CONSTELLATIONS) expect(ask(q).startsWith(c.name + ' (')).toBe(false)
  })
})

describe('planets tonight', () => {
  it('says yes, with where to look, when Saturn is up in a dark sky', () => {
    expect(ask('Can I see Saturn tonight?', fakeCtx({ alt: 40, dir: 'SE' }))).toMatch(/^Yes! .*40° .*SE.*rings/)
  })

  it('explains each reason it can’t be seen', () => {
    expect(ask('Can I see Saturn tonight?', fakeCtx({}, false))).toMatch(/^Not just yet/)
    expect(ask('Can I see Saturn tonight?', fakeCtx({ elong: 5 }))).toMatch(/too close to the Sun/)
    expect(ask('Can I see Saturn tonight?', fakeCtx({ alt: -20 }))).toMatch(/below the horizon/)
  })

  it('lists the planets that are up', () => {
    const answer = ask('What planets can I see tonight?', fakeCtx({ alt: 40, dir: 'S' }))
    expect(answer).toMatch(/Saturn \(look S\)/)
  })
})

describe('general questions', () => {
  it.each([
    ['Why does the Moon change shape?', /sunlight hit it from different angles/],
    ['Why is Mars red?', /rusty dust/],
    ['What is a shooting star?', /space dust/],
    ['How far away is the Sun?', /150 million kilometres/],
    ['Is the Sun a star?', /^Yes — the Sun is a star/],
    ['When can I see the ISS?', /International Space Station/],
    ['What is a black hole?', /gravity is so incredibly strong/],
  ])('"%s"', (q, expected) => {
    expect(ask(q)).toMatch(expected)
  })

  it('does not hear "ISS" inside other words', () => {
    expect(ask('Is a kiss a kind of star?')).not.toMatch(/International Space Station/)
  })

  it('answers every suggested question with something specific', () => {
    for (const q of SUGGESTIONS) expect(ask(q)).not.toMatch(FALLBACK)
  })

  it('has a friendly answer for empty and unknown questions', () => {
    expect(ask('')).toMatch(/^Ask me anything/)
    expect(ask('   ')).toMatch(/^Ask me anything/)
    expect(ask('What is your favourite colour?')).toMatch(FALLBACK)
  })
})
