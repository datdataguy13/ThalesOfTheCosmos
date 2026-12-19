# 🔭 Thales of the Cosmos

### ▶ Try it live: **https://datdataguy13.github.io/ThalesOfTheCosmos/**

A kid-friendly stargazing guide. Enter where you are and it tells you — from real
astronomy — what's in the sky tonight: the Moon's phase, which planets are up and
what a telescope would show, and the constellations with the ancient stories
behind them. There's also an offline "Ask the sky" helper for curious questions.

Named after Thales of Miletus, one of the first people to study the stars with
reason instead of myth, around 2,600 years ago.

## What it does

- 🔭 **Sky dome** — tonight's real sky, every star in its true place. Drag with a
  cursor or finger to look around; on a phone, "Point at the sky" makes the view
  follow the phone like a window. Tap a gold constellation name for its story.
- 🌙 **Moon phase** — drawn accurately for any date, with illumination, age, and
  the next full/new moon. Flips automatically for the southern hemisphere.
- 🪐 **Planets tonight** — real positions from orbital elements tell you which of
  Mercury→Uranus are above the horizon, where to look, and what you'd see in a scope.
- ⭐ **23 constellations, north and south** — each with its star pattern drawn from
  the real stars, a kid-level myth you can have **read aloud**, how to find it,
  and whether it's up right now. The cards put tonight's best first, say which
  ones never rise where you are, and turn the pictures upside down when that's
  how they look from your side of the equator.
- 🌌 **Naked-eye wonders** — the Pleiades, the Orion Nebula, the Andromeda Galaxy,
  both Magellanic Clouds, the Jewel Box and the Coalsack: what each looks like to
  your eyes, how to find it, and whether it's up (and whether city light hides it).
  They're marked in the sky dome too, and there's a Wonder Seeker badge.
- 💬 **Ask the sky** — an offline, kid-safe Q&A engine that uses tonight's real sky data.
- 📍 **Your location** — uses the browser's geolocation (or search any city).
- ☁️ **Live weather** — pulled from the free Open-Meteo API to judge the stargazing.
- 🗓️ **Moon calendar** — a whole month of little Moons; tap a night to jump to it.
- ★ **Best night this week** — the 7-day cloud forecast combined with the Moon's brightness.
- 🛰️ **Space Station flyovers** — when and where to look, worked out on your device
  from the station's public orbit data (your location is never sent anywhere for this).
- 🌠 **Sky calendar** — meteor showers, named full Moons, Moon-and-planet meetups, eclipses.
- ✏️ **Connect the stars** — a game: draw each constellation from memory.
- 🏆 **Stargazer badges** — tick off what you've really seen; saved on the device only.
- 🔴 **Night-vision mode** — turns the whole screen red so it doesn't spoil dark-adapted eyes.
- 📴 **Works offline** — after one online visit the app opens with no signal.

## Put it on your phone or computer

Thales of the Cosmos installs like an app: its own icon, full screen, and it
opens with no signal once you've visited it online (handy in the garden or at
a campsite). Nothing to download from an app store.

**iPhone or iPad**
1. Open https://datdataguy13.github.io/ThalesOfTheCosmos/ in **Safari**.
2. Tap the **Share** button (the square with an arrow ⬆️).
3. Scroll down and tap **Add to Home Screen**, then **Add**.

The app's **📲 Add to Home Screen** button at the top shows these steps too.

**Android**
1. Open https://datdataguy13.github.io/ThalesOfTheCosmos/ in **Chrome**.
2. Tap the **📲 Install app** button at the top of the page, or the ⋮ menu →
   **Install app**.

**Windows, Mac or ChromeOS (Chrome or Edge)**
1. Open the link, then click **📲 Install app** at the top of the page, or the
   install icon at the right end of the address bar.

Badges you've ticked off and your last place are saved on the device only. On
an iPhone or iPad the home-screen app keeps its own copy, separate from Safari,
so badges ticked in Safari before installing won't carry over. Updates arrive
on their own the next time the app is opened with a signal.

## Privacy

Made for kids, so it collects nothing: no accounts, ads, analytics or cookies.

- **Kept on the device only:** badges and ticks, the last place, the
  night-vision setting and a copy of the Space Station's orbit. The badges panel
  can **save a copy** to a file and **bring it back** — worth doing, because
  Safari deletes a website's saved data after 7 days without a visit (unless the
  app is on the Home Screen). The app also asks the browser to keep its storage
  once something has been ticked.
- **Sent out:** the place being viewed, **rounded to about a kilometre**, to
  [Open-Meteo](https://open-meteo.com) for the weather and to
  [BigDataCloud](https://www.bigdatacloud.com) for the town's name; city
  searches to Open-Meteo; and a plain request for the Space Station's orbit to
  CelesTrak. The exact position never leaves the device.
- **Nothing to Google:** fonts are bundled with the app, and read-aloud uses a
  voice built into the device rather than an online one.

The same list is in the app, under "For parents" at the bottom of the page.

## Accessibility

- Checked with [axe](https://github.com/dequelabs/axe-core) in light and dark
  mode: no violations of WCAG 2.1 AA, including text contrast.
- The sky dome works from the keyboard (arrow keys to look, + and − to zoom),
  and screen readers hear what's above the horizon and where to look ("Orion,
  halfway up in the south-east").
- Every control has a label, the constellation stories keep keyboard focus
  inside while open and hand it back when closed, and a clear outline shows
  where the keyboard is.

## Run it

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
cd frontend
npm install
npm run dev
```

Then open the URL it prints (usually http://localhost:5173). Allow location access
when the browser asks, or search for your city.

To make a production build:

```bash
npm run build      # outputs to frontend/dist
npm run preview    # preview the production build
```

## Tests

```bash
cd frontend
npm test
```

The tests check the parts that are easy to get subtly wrong, against real,
published dates and known geometry:

- **Astronomy** (`src/astro.test.js`) — Moon phases on real dates (the 2024 solar
  eclipse, the 2025 lunar eclipse, the Dec 2026 Cold Moon), the Sun at the
  equinox and solstice, the 2020 Jupiter–Saturn conjunction, Venus at greatest
  elongation, and the Southern Cross staying up all night from Sydney but never
  rising over London.
- **Sky calendar** (`src/lib/events.test.js`) — the right showers for each
  hemisphere, full-Moon names, and the highlights list's variety.
- **Space Station** (`src/lib/iss.test.js`) — passes from a fixed published
  orbit are high enough, long enough and in a dark sky.
- **Ask the sky**, **weather**, **time zones**, **sky-dome geometry**, the **install button** and
  **badges** — each in its own `*.test.js` next to the code. `src/data/wonders.test.js`
  checks each wonder sits in its constellation and where its "how to find it"
  says (the Jewel Box beside Mimosa, the two Clouds a hand-span apart). The weather tests
  use canned answers, so nothing needs the internet.

GitHub runs the tests and a build on every pull request, and the deploy to
GitHub Pages stops if any test fails, so a broken change never reaches the
live site.

## Notes

- **Location, weather, the weekly forecast and Space Station passes need the
  internet**; everything else (moon, planets, constellations, sky calendar, the
  game, badges, Ask-the-sky) works fully offline. The last place you used is
  remembered, and offline support comes from a small service worker
  (`frontend/public/sw.js`) that only runs in the built app, not in `npm run dev`.
- Geolocation and the Web Speech API (read-aloud) require a **secure context** —
  `localhost` during development, or an `https://` URL when you deploy.
- The constellation pictures are simplified stick figures (just the brighter
  stars), but every star is in its true place: each is stored as its real sky
  position and checked against the star catalogue by the tests
  (`src/data/constellations.test.js`).
- The app icon's master drawing is `frontend/public/icon.svg` (and
  `icon-maskable.svg`, the same art shrunk for Android's round icons). After
  editing them, run `npm run icons` in `frontend/` to remake the PNGs, then bump
  `CACHE` in `frontend/public/sw.js` so installed copies pick up the change.

## Credits

Star positions and constellation lines in the sky dome are derived from the
[d3-celestial](https://github.com/ofrohn/d3-celestial) data files (Hipparcos
catalogue), Copyright (c) 2015 Olaf Frohn, BSD 3-Clause licence. To regenerate
`frontend/src/data/sky.json`, run `node scripts/build-sky-data.mjs` in `frontend/`.

See [`backend/README.md`](backend/README.md) for when you'd add a server.
