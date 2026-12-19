// The weather service is replaced by canned answers so these run offline.

import { afterEach, describe, expect, it, vi } from 'vitest'
import { getWeather } from './weather.js'

function answer(body, ok = true) {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok, json: async () => body })))
}
afterEach(() => vi.unstubAllGlobals())

const current = (cloud_cover, weather_code) => ({ current: { cloud_cover, weather_code, temperature_2m: 9, is_day: 0 } })

describe('getWeather', () => {
  it.each([
    [5, 0, 'clear'],
    [29, 1, 'clear'],
    [30, 2, 'some'],
    [69, 2, 'some'],
    [70, 3, 'cloudy'],
    [0, 45, 'cloudy'], // fog, even with no cloud
    [10, 61, 'cloudy'], // rain
  ])('%i%% cloud with weather code %i is %s', async (cloud, code, condition) => {
    answer(current(cloud, code))
    expect((await getWeather(51.5, -0.1)).condition).toBe(condition)
  })

  it('describes the weather in words, with a fallback for unknown codes', async () => {
    answer(current(10, 61))
    expect((await getWeather(0, 0)).description).toBe('Light rain')
    answer(current(10, 42))
    expect((await getWeather(0, 0)).description).toBe('Mixed skies')
  })

  it('guesses "some cloud" when the service leaves the numbers out', async () => {
    answer({})
    const w = await getWeather(0, 0)
    expect(w.cloudCover).toBe(50)
    expect(w.condition).toBe('some')
    expect(w.nights).toEqual([])
    expect(w.timezone).toBeNull()
  })

  it('averages each evening from 8 pm to midnight for the week ahead', async () => {
    answer({
      timezone: 'Europe/London',
      hourly: {
        time: ['2026-12-01T19:00', '2026-12-01T20:00', '2026-12-01T21:00', '2026-12-01T22:00', '2026-12-01T23:00', '2026-12-02T20:00', '2026-12-02T21:00'],
        cloud_cover: [100, 10, 20, 30, 40, 80, null],
      },
    })
    const w = await getWeather(51.5, -0.1)
    expect(w.timezone).toBe('Europe/London')
    expect(w.nights).toEqual([{ date: '2026-12-01', cloud: 25 }, { date: '2026-12-02', cloud: 80 }])
  })

  it('asks for the right place', async () => {
    answer(current(0, 0))
    await getWeather(51.5, -0.1)
    expect(fetch.mock.calls[0][0]).toMatch(/latitude=51\.5&longitude=-0\.1/)
  })

  it('only shares the place rounded to about a kilometre', async () => {
    answer(current(0, 0))
    await getWeather(51.507412, -0.127758)
    expect(fetch.mock.calls[0][0]).toMatch(/latitude=51\.51&longitude=-0\.13&/)
  })

  it('gives a friendly error when the service is down', async () => {
    answer({}, false)
    await expect(getWeather(0, 0)).rejects.toThrow('Weather service is unavailable right now.')
  })
})
