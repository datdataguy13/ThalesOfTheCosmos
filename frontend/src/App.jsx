import { useState, useMemo, useEffect, useRef, useCallback, lazy, Suspense } from 'react'
import { computeSky, altOf, roughTzHours } from './astro.js'
import { CITIES } from './data/cities.js'
import { PLANETS } from './data/planets.js'
import { CONSTELLATIONS } from './data/constellations.js'
import { WONDERS } from './data/wonders.js'
import { getCurrentLocation, placeNameFor, searchCity } from './lib/location.js'
import { getWeather } from './lib/weather.js'
import Starfield from './components/Starfield.jsx'
import Moon from './components/Moon.jsx'
import PlanetIcon from './components/PlanetIcon.jsx'
import ConstellationCanvas from './components/ConstellationCanvas.jsx'
import ConstellationModal from './components/ConstellationModal.jsx'
import AskSky from './components/AskSky.jsx'
import MoonCalendar from './components/MoonCalendar.jsx'
import BestNights from './components/BestNights.jsx'
import SkyEvents from './components/SkyEvents.jsx'
import ConstellationGame from './components/ConstellationGame.jsx'
import StargazerLog from './components/StargazerLog.jsx'
import WonderPicture from './components/WonderPicture.jsx'
import { useStargazerLog } from './lib/useStargazerLog.js'
import { useInstall } from './lib/install.js'
import { riseKind, seenUpsideDown } from './lib/figure.js'
import { wonderStatus } from './lib/wonders.js'
import { load, save } from './lib/storage.js'
import { toISO, fromISO, tzOffsetHours } from './lib/time.js'

// The sky dome brings a star catalogue with it, so it loads as its own piece.
const SkyDome = lazy(() => import('./components/SkyDome.jsx'))

const SKY_META = {
  clear: { label: 'Crystal clear', ico: '✨', stars: 'thousands of' },
  some: { label: 'A few clouds', ico: '🌤️', stars: 'plenty of' },
  cloudy: { label: 'Cloudy', ico: '☁️', stars: 'almost no' },
  city: { label: 'Bright city lights', ico: '🏙️', stars: 'the brightest' },
}
const PHASE_NAMES = ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent']

const DEFAULT_PLACE = { name: CITIES[0][0], lat: CITIES[0][1], lon: CITIES[0][2], source: 'default' }
// The last place used is remembered on this device, so the app opens ready to
// go — even in the garden with no signal.
function rememberedPlace() {
  const p = load('cosmos.place', null)
  return p && typeof p.lat === 'number' && typeof p.lon === 'number' && typeof p.name === 'string' ? p : DEFAULT_PLACE
}
const fmtDays = (n) => { const d = Math.round(n); return d <= 0 ? 'today' : d === 1 ? '1 day' : d + ' days' }
const hourText = (h) => `${((h + 11) % 12) + 1} ${h < 12 ? 'AM' : 'PM'}`

export default function App() {
  const now = new Date()
  const [theme, setTheme] = useState('auto')
  const [redLight, setRedLight] = useState(() => load('cosmos.red', false) === true)
  const [place, setPlace] = useState(rememberedPlace)
  const todayStr = toISO(now)
  const today = useMemo(() => fromISO(todayStr), [todayStr])
  const [dateStr, setDateStr] = useState(todayStr)
  const [hour, setHour] = useState(21)
  const [override, setOverride] = useState(null) // manual sky-condition override

  const [weather, setWeather] = useState(null)
  const [weatherState, setWeatherState] = useState('idle') // idle|loading|ok|error
  const [locating, setLocating] = useState(false)
  const [locError, setLocError] = useState('')

  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(null)
  const log = useStargazerLog()
  const installer = useInstall()
  const [installTip, setInstallTip] = useState(false)
  const closeModal = useCallback(() => setOpen(null), [])

  // Theme attribute. Red night-vision mode always sits on top of the dark
  // theme: the red veil only works over dark colours.
  useEffect(() => {
    const root = document.documentElement
    if (redLight) root.setAttribute('data-theme', 'dark')
    else if (theme === 'auto') root.removeAttribute('data-theme')
    else root.setAttribute('data-theme', theme)
    if (redLight) root.setAttribute('data-night', 'red')
    else root.removeAttribute('data-night')
    save('cosmos.red', redLight)
  }, [theme, redLight])

  useEffect(() => { save('cosmos.place', place) }, [place])

  // fetch live weather whenever the place changes
  useEffect(() => {
    let cancelled = false
    setWeatherState('loading')
    setWeather(null) // the old place's forecast and time zone no longer apply
    setOverride(null)
    getWeather(place.lat, place.lon)
      .then((w) => { if (!cancelled) { setWeather(w); setWeatherState('ok') } })
      .catch(() => { if (!cancelled) { setWeather(null); setWeatherState('error') } })
    return () => { cancelled = true }
  }, [place.lat, place.lon])

  // debounced city search
  const qRef = useRef()
  useEffect(() => {
    clearTimeout(qRef.current)
    if (query.trim().length < 2) { setResults([]); return }
    qRef.current = setTimeout(async () => setResults(await searchCity(query)), 300)
    return () => clearTimeout(qRef.current)
  }, [query])

  async function useMyLocation() {
    setLocating(true); setLocError('')
    try {
      const { lat, lon } = await getCurrentLocation()
      const name = await placeNameFor(lat, lon)
      setPlace({ name, lat, lon, source: 'gps' })
      setQuery(''); setResults([])
    } catch (e) {
      setLocError(e.message || 'Could not get your location.')
    } finally {
      setLocating(false)
    }
  }

  const dateObj = useMemo(() => fromISO(dateStr), [dateStr])

  // The clock of the place being viewed. The weather service tells us its real
  // time zone (so daylight-saving time is right); until then, or offline, we
  // estimate from longitude.
  const tzName = weather ? weather.timezone : null
  const tzHours = useMemo(() => {
    const noon = Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate(), 12)
    const real = tzName ? tzOffsetHours(tzName, noon) : null
    return typeof real === 'number' ? real : roughTzHours(place.lon)
  }, [tzName, dateObj, place.lon])
  const zone = useMemo(() => ({ name: tzName, hours: tzHours }), [tzName, tzHours])

  const sky = useMemo(() => computeSky(dateObj, hour, place.lat, place.lon, tzHours), [dateObj, hour, place.lat, place.lon, tzHours])
  const drawn = useMemo(() => new Set(Object.keys(log.found).filter((id) => id.startsWith('drawn:')).map((id) => id.slice(6))), [log.found])

  const condition = override || (weather && weather.condition) || 'clear'
  const meta = SKY_META[condition]
  const hourLabel = hourText(hour)
  const southern = place.lat < 0

  const planetState = (p) => {
    const d = sky.planets[p.key]
    const tooClose = d.elong < 12
    const up = d.alt > 8 && !tooClose && sky.dark
    return { d, tooClose, up }
  }

  const verdict = useMemo(() => {
    if (condition === 'cloudy') return {
      ico: '☁️', big: 'Clouds tonight — a cosy night in',
      lede: 'The sky is covered, so the stars are hidden. Check back tomorrow — the Moon and planets will have moved!',
    }
    const upPlanets = PLANETS.filter((p) => planetState(p).up).map((p) => p.key)
    const upConst = CONSTELLATIONS.filter((c) => altOf(c.ra, c.dec, sky) > 12).length
    const moonBright = sky.moon.illum > 0.65 && sky.moon.alt > 0
    if (!sky.dark) return {
      ico: '🌇', big: "It's not dark yet",
      lede: `At ${hourLabel} the Sun is still up or the sky is in twilight from ${place.name}. Try a later hour — the stars come out once it's properly dark.`,
    }
    if (condition === 'city') return {
      ico: '🏙️', big: 'City skies — hunt the bright ones',
      lede: `City lights hide the faint stars, but you can still spot the Moon, ${upPlanets.slice(0, 2).join(' and ') || 'bright planets'} and the brightest constellations like Orion.`,
    }
    return {
      ico: meta.ico,
      big: upPlanets.length >= 2 ? 'A great night to be outside!' : 'Plenty to spot tonight',
      lede: `From ${place.name} at ${hourLabel} you'll see ${meta.stars} stars. ${upPlanets.length ? `${upPlanets.length} planet${upPlanets.length > 1 ? 's are' : ' is'} up (${upPlanets.join(', ')}), and ` : ''}${upConst} of our constellations are above the horizon.${moonBright ? ' The bright Moon will wash out the faintest stars.' : ''}`,
    }
  }, [sky, condition, hourLabel, place.name, meta])

  const activePhaseIdx = PHASE_NAMES.indexOf(sky.moon.name)

  return (
    <>
      <header className="hero">
        <Starfield />
        <div className="wrap hero-inner">
          <div className="brandrow">
            <div className="brand">
              <svg className="mark" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                <circle cx="24" cy="24" r="22" stroke="#ffd271" strokeWidth="1.5" opacity="0.5" />
                <path d="M30 13a13 13 0 1 0 5 15 10 10 0 1 1-5-15Z" fill="#f3efe0" />
                <circle cx="16" cy="12" r="1.4" fill="#ffd271" />
                <circle cx="37" cy="36" r="1.2" fill="#ffd271" />
                <circle cx="11" cy="30" r="1" fill="#fff" />
              </svg>
              <div>
                <h1>Thales of the Cosmos</h1>
                <div className="sub">What's in the sky tonight — a stargazing guide for curious kids</div>
              </div>
            </div>
            <div className="topbtns">
              {installer.mode && (
                <button
                  className="themebtn"
                  onClick={() => (installer.mode === 'prompt' ? installer.install() : setInstallTip((t) => !t))}
                  aria-expanded={installer.mode === 'ios' ? installTip : undefined}
                  title="Put Thales of the Cosmos on your home screen so it opens like an app, even with no signal"
                >
                  📲 {installer.mode === 'ios' ? 'Add to Home Screen' : 'Install app'}
                </button>
              )}
              <button
                className={'themebtn' + (redLight ? ' active' : '')} onClick={() => setRedLight((r) => !r)}
                aria-pressed={redLight} title="Turns the whole screen red so it doesn't spoil your night vision outside"
              >
                🔴 Night vision{redLight ? ' on' : ''}
              </button>
              {!redLight && (
                <button className="themebtn" onClick={() => setTheme((t) => (t === 'light' ? 'auto' : t === 'auto' ? 'dark' : 'light'))}>
                  {theme === 'light' ? '☀️ Day' : theme === 'dark' ? '🌙 Night' : '🌓 Auto'}
                </button>
              )}
            </div>
          </div>

          {installer.mode === 'ios' && installTip && (
            <div className="installtip" role="note">
              <span>
                In <b>Safari</b>, tap the <b>Share</b> button <span aria-hidden="true">(a square with an arrow ⬆️)</span>,
                then choose <b>Add to Home Screen</b>. Thales of the Cosmos will open like an app, even with no signal.
              </span>
              <button onClick={() => setInstallTip(false)} aria-label="Close">✕</button>
            </div>
          )}

          {/* location row */}
          <div className="locrow">
            <button className="locbtn" onClick={useMyLocation} disabled={locating}>
              {locating ? '📍 Finding you…' : '📍 Use my location'}
            </button>
            <div className="citysearch">
              <input
                type="text" value={query} placeholder="…or search for a city"
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search for a city"
              />
              {results.length > 0 && (
                <ul className="results">
                  {results.map((r, i) => (
                    <li key={i}>
                      <button onClick={() => { setPlace({ name: r.name, lat: r.lat, lon: r.lon, source: 'search' }); setQuery(''); setResults([]) }}>
                        {r.name}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="placechip">
              <span className="pin">🌍</span>
              <span>{place.name}</span>
            </div>
          </div>
          {locError && <div className="locerror">{locError} You can search for a city instead.</div>}

          {/* controls */}
          <div className="controls">
            <div className="ctrl">
              <label htmlFor="pick-night">Which night?</label>
              <input id="pick-night" type="date" value={dateStr} onChange={(e) => e.target.value && setDateStr(e.target.value)} />
            </div>
            <div className="ctrl">
              <label htmlFor="pick-hour">What time?</label>
              <select id="pick-hour" value={hour} onChange={(e) => setHour(+e.target.value)}>
                {[18, 19, 20, 21, 22, 23, 0, 1, 2, 3, 4, 5].map((h) => (
                  <option key={h} value={h}>{hourText(h)}{h < 6 ? ' (after midnight)' : ''}</option>
                ))}
              </select>
            </div>
            <div className="ctrl">
              <label htmlFor="pick-sky">Tonight's sky {weatherState === 'ok' && !override && <span className="live">● live</span>}</label>
              <select id="pick-sky" value={condition} onChange={(e) => setOverride(e.target.value)}>
                {Object.entries(SKY_META).map(([k, v]) => (
                  <option key={k} value={k}>{v.ico} {v.label}</option>
                ))}
              </select>
            </div>
            <div className="ctrl weatherbox">
              <label>Weather now</label>
              <div className="weatherval">
                {weatherState === 'loading' && 'checking…'}
                {weatherState === 'error' && 'unavailable — set it yourself'}
                {weatherState === 'ok' && weather && `${weather.description}${typeof weather.tempC === 'number' ? `, ${Math.round(weather.tempC)}°C` : ''}`}
                {weatherState === 'idle' && '—'}
              </div>
            </div>
          </div>

          <div className="verdict">
            <div className="ico">{verdict.ico}</div>
            <div>
              <div className="big">{verdict.big}</div>
              <div className="lede">{verdict.lede}</div>
            </div>
          </div>
        </div>
      </header>

      <main className="wrap">
        {/* SKY DOME */}
        <section>
          <div className="sechead">
            <span className="eyebrow">Step 1</span>
            <h2>Look up</h2>
            <p>The real sky over {place.name} at {hourLabel} — every star where you'll find it.</p>
          </div>
          <Suspense fallback={<div className="panel pad light">Unrolling the star map…</div>}>
            <SkyDome
              sky={sky} condition={condition} planets={PLANETS} stories={CONSTELLATIONS} wonders={WONDERS} southern={southern}
              placeName={place.name} hourLabel={hourLabel} onStory={setOpen}
            />
          </Suspense>
        </section>

        {/* MOON */}
        <section>
          <div className="sechead">
            <span className="eyebrow">Step 2</span>
            <h2>The Moon tonight</h2>
            <p>The Moon changes shape a little every night — here's exactly how it looks{southern ? ' from the southern hemisphere' : ''}.</p>
          </div>
          <div className="panel">
            <div className="moongrid">
              <div className="moonstage">
                <Moon frac={sky.moon.frac} size={210} flip={southern} />
                <div className="moon-name">{sky.moon.name}</div>
              </div>
              <div>
                <div className="statrow">
                  <div className="stat"><div className="k">Lit up</div><div className="v">{Math.round(sky.moon.illum * 100)}%</div></div>
                  <div className="stat"><div className="k">Moon age</div><div className="v">{sky.moon.age.toFixed(1)} days</div></div>
                  <div className="stat"><div className="k">{sky.moon.waxing ? 'Next Full Moon' : 'Next New Moon'}</div>
                    <div className="v">{fmtDays(sky.moon.waxing ? sky.moon.toNextFull : sky.moon.toNextNew)}</div></div>
                  <div className="stat"><div className="k">Right now</div>
                    <div className="v">{sky.moon.alt > 0 ? `up, ${sky.moon.dir}` : 'below horizon'}</div></div>
                </div>
                <p className="explain">
                  {sky.moon.waxing
                    ? <>The Moon is <b>waxing</b> (growing). Each night a little more of its sunlit side turns to face us, until it becomes a full circle.</>
                    : <>The Moon is <b>waning</b> (shrinking). Each night a little less of its sunlit side faces us, until it fades to a thin sliver and disappears.</>}
                  {' '}We always see the same half of the Moon — the phases are just sunlight falling on it at different angles as it circles the Earth each month.
                </p>
                <p className="note">Tip: pick a few nights in a row with the date picker and watch the shape grow or shrink.</p>
              </div>
            </div>
            <div className="phstrip">
              {PHASE_NAMES.map((nm, i) => {
                const f = i / 8
                return (
                  <div className={'phase' + (i === activePhaseIdx ? ' active' : '')} key={nm}>
                    <Moon frac={f} size={44} flip={southern} />
                    <span className="pl">{nm}</span>
                  </div>
                )
              })}
            </div>
            <MoonCalendar dateStr={dateStr} todayStr={todayStr} onPick={setDateStr} southern={southern} tzHours={tzHours} />
          </div>
        </section>

        {/* BEST NIGHT THIS WEEK */}
        <section>
          <div className="sechead">
            <span className="eyebrow">Step 3</span>
            <h2>Best night this week</h2>
            <p>The cloud forecast and the Moon, night by night, for {place.name}.</p>
          </div>
          <BestNights
            nights={weather ? weather.nights : []} status={weatherState}
            lat={place.lat} lon={place.lon} tzHours={tzHours} southern={southern}
            todayStr={todayStr} dateStr={dateStr} onPick={setDateStr}
          />
        </section>

        {/* COMING UP */}
        <section>
          <div className="sechead">
            <span className="eyebrow">Step 4</span>
            <h2>Coming up in the sky</h2>
            <p>Things worth staying up for.</p>
          </div>
          <SkyEvents lat={place.lat} lon={place.lon} zone={zone} tzHours={tzHours} today={today} />
        </section>

        {/* ASK THE SKY */}
        <section>
          <div className="sechead">
            <span className="eyebrow">Step 5</span>
            <h2>Ask the sky</h2>
            <p>Let the kids type their own space questions and get friendly answers.</p>
          </div>
          <AskSky sky={sky} cityName={place.name} hourLabel={hourLabel} constellations={CONSTELLATIONS} />
        </section>

        {/* PLANETS */}
        <section>
          <div className="sechead">
            <span className="eyebrow">Step 6</span>
            <h2>Planets through the telescope</h2>
            <p>Which planets are above the horizon from {place.name} at {hourLabel}, and what you'd see.</p>
          </div>
          <div className="cards">
            {PLANETS.map((p) => {
              const { d, tooClose, up } = planetState(p)
              return (
                <div className={'pcard ' + (up ? 'up' : 'down')} key={p.key}>
                  <div className="top">
                    <PlanetIcon planet={p} />
                    <div>
                      <h3>{p.key}</h3>
                      {up ? <span className="badge on">● Up now · look {d.dir}</span>
                        : tooClose ? <span className="badge sun">☼ Too close to the Sun</span>
                          : !sky.dark ? <span className="badge off">🌇 Wait for dark</span>
                            : <span className="badge off">↓ Below the horizon</span>}
                    </div>
                  </div>
                  {up && <div className="where">{Math.round(d.alt)}° above the horizon, toward the {d.dir}</div>}
                  <div className="scope light">{p.scope}</div>
                  <div className="pfact">★ {p.fact}</div>
                </div>
              )
            })}
          </div>
          <p className="note">Planets slowly drift against the stars, so their positions change over weeks — try a date a month from now and watch them move. "Too close to the Sun" means the planet is lost in the Sun's glare for now.</p>
        </section>

        {/* CONSTELLATIONS */}
        <section>
          <div className="sechead">
            <span className="eyebrow">Step 7</span>
            <h2>Constellations &amp; their stories</h2>
            <p>Tap any card to see how to find it, hear the ancient story, and check if it's up tonight.</p>
          </div>
          <div className="cgrid">
            {/* highest in tonight's sky first; ones that never rise from here go last */}
            {CONSTELLATIONS
              .map((c, i) => ({ c, i, alt: altOf(c.ra, c.dec, sky), rise: riseKind(c.dec, place.lat) }))
              .sort((a, b) => (a.rise === 'never') - (b.rise === 'never') || b.alt - a.alt)
              .map(({ c, i, alt, rise }) => {
              const vis = rise === 'never' ? ['no', 'Never rises here'] : alt > 12 ? ['hi', 'High & easy'] : alt > 0 ? ['lo', 'Low on horizon'] : ['no', 'Not up tonight']
              return (
                <button className="ccard" key={c.name} onClick={() => setOpen(i)}>
                  <div className="sky"><ConstellationCanvas data={c} ratio={0.6} maxHeight={170} upsideDown={seenUpsideDown(c.dec, place.lat)} /></div>
                  <div className="meta">
                    <h3>{c.name} <span className="ctitle">· {c.title}</span></h3>
                    <div className="row">
                      <span className="sea">{c.season}</span>
                      <span className={'vis ' + vis[0]}>{vis[1]}</span>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </section>

        {/* NAKED-EYE WONDERS */}
        <section>
          <div className="sechead">
            <span className="eyebrow">Step 8</span>
            <h2>Wonders beyond the stars</h2>
            <p>Star clusters, glowing clouds and whole other galaxies you can see with just your eyes.</p>
          </div>
          <div className="wgrid">
            {/* best placed first; ones that never rise from here go last */}
            {WONDERS
              .map((w) => ({ w, s: wonderStatus(w, sky, condition, place.lat) }))
              .sort((a, b) => (a.s.text === 'Never rises here') - (b.s.text === 'Never rises here') || b.s.alt - a.s.alt)
              .map(({ w, s }) => {
                const seen = !!log.found['wonder:' + w.id]
                return (
                  <article className={'wcard' + (s.tone === 'no' ? ' down' : '')} key={w.id} aria-labelledby={'wonder-' + w.id}>
                    <div className="sky"><WonderPicture w={w} /></div>
                    <div className="meta">
                      <h3 id={'wonder-' + w.id}>{w.name}</h3>
                      <div className="row">
                        <span className="sea">{w.kind} · {w.distance}</span>
                        <span className={'vis ' + s.tone}>{s.text}</span>
                      </div>
                      <p className="wlook">{w.look}</p>
                      <p className="wfind"><b>How to find it:</b> {w.find}</p>
                      <details className="wmore">
                        <summary>Tell me more</summary>
                        <p>{w.what}</p>
                        <p className="pfact">★ {w.fact}</p>
                        <p>{w.legend}</p>
                      </details>
                      <button className={'tick' + (seen ? ' on' : '')} onClick={() => log.toggle('wonder:' + w.id)} aria-pressed={seen}>
                        <span className="box" aria-hidden="true">{seen ? '✓' : ''}</span>I saw it!<span className="sr-only"> ({w.name})</span>
                      </button>
                    </div>
                  </article>
                )
              })}
          </div>
          <p className="note">These look like soft, misty smudges rather than sharp points. Give your eyes 15 minutes in the dark, keep away from street lights, and try looking just to one side — the edge of your eye sees faint light best.</p>
        </section>

        {/* DRAWING GAME */}
        <section>
          <div className="sechead">
            <span className="eyebrow">Step 9</span>
            <h2>Connect the stars</h2>
            <p>Can you draw each constellation from memory? Join the stars to find out.</p>
          </div>
          <ConstellationGame
            constellations={CONSTELLATIONS} drawn={drawn} lat={place.lat}
            onSolved={(name) => log.mark('drawn:' + name)} onStory={setOpen}
          />
        </section>

        {/* STARGAZER LOG */}
        <section>
          <div className="sechead">
            <span className="eyebrow">Step 10</span>
            <h2>My stargazer badges</h2>
            <p>Tick off what you've really seen outside and collect them all.</p>
          </div>
          <StargazerLog
            found={log.found} toggle={log.toggle} badges={log.badges} planets={PLANETS} constellations={CONSTELLATIONS} wonders={WONDERS}
            savedAt={log.savedAt} unsaved={log.unsaved} markSaved={log.markSaved} restore={log.restore}
          />
        </section>

        <footer>
          <p><b>Thales of the Cosmos</b> is a learning tool. The Moon phase and planet positions are calculated from real astronomy for the night you pick, using your location and live weather; the sky dome and the constellation cards use real star positions, with the cards showing just the brighter stars so each shape is easy to learn.</p>
          <details className="privacy">
            <summary>For parents: what this app keeps and what it sends</summary>
            <p>No accounts, no ads, no tracking, no cookies. Nothing is collected about your child.</p>
            <h4>Kept on this device only</h4>
            <ul>
              <li>The badges and "I saw it!" ticks, the last place you looked at, and the night-vision setting.</li>
              <li>A copy of the Space Station's orbit, so flyover times work offline.</li>
              <li>"Save a copy" makes a file of the badges; it goes wherever you choose to put it and nowhere else.</li>
            </ul>
            <h4>Sent over the internet, and to whom</h4>
            <ul>
              <li><b>Weather and the week's forecast</b> → <a href="https://open-meteo.com" target="_blank" rel="noreferrer">Open-Meteo</a>: the place you're looking at, rounded to about a kilometre.</li>
              <li><b>Your town's name</b>, after "Use my location" → <a href="https://www.bigdatacloud.com" target="_blank" rel="noreferrer">BigDataCloud</a>: your position, rounded to about a kilometre. Your exact position never leaves the device; all the astronomy is worked out here.</li>
              <li><b>City search</b> → Open-Meteo: the words typed into the search box.</li>
              <li><b>Space Station flyovers</b> → <a href="https://celestrak.org" target="_blank" rel="noreferrer">CelesTrak</a> (or wheretheiss.at if it's down): a request for the station's orbit, which says nothing about you.</li>
              <li><b>The app itself</b> is served by GitHub Pages.</li>
            </ul>
            <p>Like any website, each of these services can see the device's internet (IP) address when it's asked for something. Fonts are part of the app, and stories are read aloud with a voice built into the device (on the rare device without an English voice of its own, the browser's online voice is used instead). "Ask the sky" works entirely on the device.</p>
          </details>
          <p className="note">Named after Thales of Miletus, one of the first people to study the stars with reason instead of myth — around 2,600 years ago.</p>
        </footer>
      </main>

      {open != null && (
        <ConstellationModal
          c={CONSTELLATIONS[open]} sky={sky} cityName={place.name} hourLabel={hourLabel} lat={place.lat}
          found={!!log.found['con:' + CONSTELLATIONS[open].name]}
          onToggleFound={() => log.toggle('con:' + CONSTELLATIONS[open].name)}
          onClose={closeModal}
        />
      )}
      {redLight && <div className="redveil" aria-hidden="true" />}
    </>
  )
}
