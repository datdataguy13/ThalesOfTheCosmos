// icons.mjs — remake the app icon PNGs from their SVG masters.
//
//   npm run icons
//
// public/icon.svg          → icon-512.png, icon-192.png, apple-touch-icon.png
// public/icon-maskable.svg → icon-maskable-512.png, icon-maskable-192.png (Android)
//
// The browser-tab icons (favicon.svg, favicon-32.png) are a separate design and
// are not touched. After changing the icon, bump CACHE in public/sw.js so
// devices that already have the app fetch the new pictures.

import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Resvg } from '@resvg/resvg-js'

const publicDir = fileURLToPath(new URL('../public/', import.meta.url))

const jobs = [
  ['icon.svg', 512, 'icon-512.png'],
  ['icon.svg', 192, 'icon-192.png'],
  ['icon.svg', 180, 'apple-touch-icon.png'],
  ['icon-maskable.svg', 512, 'icon-maskable-512.png'],
  ['icon-maskable.svg', 192, 'icon-maskable-192.png'],
]

for (const [source, size, out] of jobs) {
  const svg = readFileSync(publicDir + source, 'utf8')
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng()
  writeFileSync(publicDir + out, png)
  console.log(`${source} → ${out} (${size}×${size})`)
}
