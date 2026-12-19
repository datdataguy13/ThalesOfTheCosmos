import { useEffect, useRef } from 'react'
import ConstellationCanvas from './ConstellationCanvas.jsx'
import { altOf } from '../astro.js'
import { useSpeech } from '../lib/useSpeech.js'
import { riseKind, seenUpsideDown } from '../lib/figure.js'

export default function ConstellationModal({ c, sky, cityName, hourLabel, lat, found, onToggleFound, onClose }) {
  const { supported, speaking, speak, stop } = useSpeech()
  const dialog = useRef(null)

  // Move focus into the story when it opens, keep Tab inside it, and put focus
  // back on the card that opened it afterwards.
  useEffect(() => {
    const opener = document.activeElement
    dialog.current?.focus()
    return () => { if (opener && opener.focus) opener.focus() }
  }, [])

  function keepFocusInside(e) {
    if (e.key !== 'Tab' || !dialog.current) return
    const items = [...dialog.current.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
    if (!items.length) return
    const first = items[0], last = items[items.length - 1]
    if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      stop()
    }
  }, [onClose, stop])

  const alt = altOf(c.ra, c.dec, sky)
  const rise = riseKind(c.dec, lat)
  const upsideDown = seenUpsideDown(c.dec, lat)
  const vis = rise === 'never'
    ? ['no', `Never rises above the horizon from ${cityName} — you'd have to travel ${lat >= 0 ? 'south' : 'north'} to see it`]
    : alt > 12
      ? ['hi', 'High in the sky — easy to find now']
      : alt > 0
        ? ['lo', 'Low on the horizon right now']
        : ['no', 'Below the horizon at this time']

  const narration = `${c.name}. ${c.title}. ${c.story.join(' ')} How to find it. ${c.find} Did you know? ${c.fact}`

  return (
    <div className="backdrop" onClick={onClose}>
      <div
        className="modal" onClick={(e) => e.stopPropagation()} onKeyDown={keepFocusInside}
        role="dialog" aria-modal="true" aria-labelledby="story-title" ref={dialog} tabIndex={-1}
      >
        <div className="msky">
          <ConstellationCanvas
            data={c} ratio={0.42} maxHeight={260} upsideDown={upsideDown}
            label={`The star pattern of ${c.name}, drawn as a dot-to-dot picture${upsideDown ? ', the way it looks from the southern hemisphere' : ''}`}
          />
          <button className="mclose" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="modal-body">
          <span className="tag">{c.hemi} · best {c.season}</span>
          <div className="modal-titlerow">
            <h2 id="story-title">{c.name} — {c.title}</h2>
            {supported && (
              <button className="narrate" onClick={() => (speaking ? stop() : speak(narration))}>
                {speaking ? '■ Stop' : '▶ Read it to me'}
              </button>
            )}
          </div>
          <div className="chips">
            <span className={'vis ' + vis[0]}>{vis[1]}</span>
            <span className="chip">Height now: <b>{Math.round(alt)}°</b></span>
            <span className="chip">From <b>{cityName}</b> at {hourLabel}</span>
          </div>
          {upsideDown && (
            <p className="flipnote">🙃 The picture is turned the way {c.name} looks from {cityName} — upside down compared with most star maps, which are drawn for the northern half of the world.</p>
          )}
          {onToggleFound && (
            <button className={'tick foundbtn' + (found ? ' on' : '')} onClick={onToggleFound} aria-pressed={!!found}>
              <span className="box" aria-hidden="true">{found ? '✓' : ''}</span>{found ? 'In my stargazer log' : 'I found it in the sky!'}
            </button>
          )}
          <div className="factbox">
            <div className="k">How to find it</div>
            <p className="light">{c.find}</p>
          </div>
          {c.story.map((s, i) => <p className="story" key={i}>{s}</p>)}
          <div className="factbox">
            <div className="k">Did you know?</div>
            <p>{c.fact}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
