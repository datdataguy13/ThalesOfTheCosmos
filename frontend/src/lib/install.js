// install.js — the "Install app" button.
//
// Chrome, Edge and Samsung Internet (Android, Windows, Mac, ChromeOS) announce
// that the app can be installed with a `beforeinstallprompt` event; we keep it
// and show it when the button is pressed. iPhones and iPads never send that
// event — Safari only installs through Share → Add to Home Screen — so there
// the button shows those steps instead. Once the app is installed (or opened
// from the home screen) the button disappears.

import { useEffect, useState } from 'react'

// The event can arrive before React has drawn anything, so listen from the
// moment this file loads and hand it to whoever asks later.
let deferred = null
const listeners = new Set()
const tell = () => listeners.forEach((fn) => fn())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault() // we show our own button instead of the browser's banner
    deferred = event
    tell()
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    tell()
  })
}

// iPadOS says it's a Mac, so a Mac with a touch screen counts as an iPad.
export function isIOS(userAgent, maxTouchPoints = 0) {
  if (/iPhone|iPad|iPod/.test(userAgent)) return true
  return /Macintosh/.test(userAgent) && maxTouchPoints > 1
}

// Opened from the home screen / as an installed app rather than in a browser tab.
export function isStandalone() {
  if (typeof window === 'undefined') return false
  const media = window.matchMedia?.('(display-mode: standalone)').matches
  return Boolean(media || window.navigator.standalone)
}

// What the button should do here: 'prompt' (browser install dialog),
// 'ios' (show Share → Add to Home Screen steps) or null (hide it).
export function installMode({ standalone, hasPrompt, ios }) {
  if (standalone) return null
  if (hasPrompt) return 'prompt'
  if (ios) return 'ios'
  return null
}

export function useInstall() {
  const [, redraw] = useState(0)
  const [installed, setInstalled] = useState(isStandalone)

  useEffect(() => {
    const update = () => redraw((n) => n + 1)
    const onInstalled = () => setInstalled(true)
    listeners.add(update)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      listeners.delete(update)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const mode = installMode({
    standalone: installed,
    hasPrompt: Boolean(deferred),
    ios: typeof navigator !== 'undefined' && isIOS(navigator.userAgent, navigator.maxTouchPoints),
  })

  async function install() {
    const event = deferred
    if (!event) return
    deferred = null // the browser lets each event be shown only once
    tell()
    event.prompt()
    try {
      const { outcome } = await event.userChoice
      if (outcome === 'accepted') setInstalled(true)
    } catch {
      // the dialog closed without an answer — nothing to do
    }
  }

  return { mode, install }
}
