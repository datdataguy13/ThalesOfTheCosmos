// The badge shelf and "I saw it!" checklist. Everything is saved on this
// device only — there are no accounts — so there's a button to save a copy
// to a file and bring it back later (or on another device).

import { useRef, useState } from 'react'
import { backupFileName, makeBackup, readBackup } from '../lib/badgeBackup.js'

function Tick({ id, label, found, toggle }) {
  const on = !!found[id]
  return (
    <button className={'tick' + (on ? ' on' : '')} onClick={() => toggle(id)} aria-pressed={on}>
      <span className="box" aria-hidden="true">{on ? '✓' : ''}</span>{label}
    </button>
  )
}

const fmtDate = (ms) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })

// Phones and tablets get the share sheet (Save to Files, AirDrop, email…);
// computers get an ordinary download.
async function hand(file) {
  const touch = window.matchMedia?.('(pointer: coarse)').matches
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'My Thales of the Cosmos badges' })
      return true
    } catch (e) {
      if (e && e.name === 'AbortError') return false // closed the share sheet
      // sharing failed for another reason — fall back to a download
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
  return true
}

function SaveCopy({ found, savedAt, unsaved, markSaved, restore }) {
  const input = useRef(null)
  const [message, setMessage] = useState(null)
  const count = Object.keys(found).length

  async function save() {
    const now = Date.now()
    const file = new File([JSON.stringify(makeBackup(found, now), null, 2)], backupFileName(now), { type: 'application/json' })
    if (await hand(file)) {
      markSaved(now)
      setMessage({ ok: true, text: 'Saved! Keep that file somewhere safe.' })
    }
  }

  async function load(e) {
    const file = e.target.files && e.target.files[0]
    e.target.value = '' // so choosing the same file again still works
    if (!file) return
    try {
      const backup = readBackup(await file.text())
      const fresh = Object.keys(backup.found).filter((id) => !found[id]).length
      restore(backup)
      setMessage({ ok: true, text: fresh ? `Welcome back! ${fresh} thing${fresh === 1 ? '' : 's'} brought back from your saved copy.` : 'Everything in that copy is already here.' })
    } catch (err) {
      setMessage({ ok: false, text: err.message || "That file couldn't be read." })
    }
  }

  return (
    <div className={'savecopy' + (unsaved ? ' nudge' : '')}>
      <p>
        {unsaved
          ? <><b>📦 Keep your badges safe.</b> They're only saved in this browser, which can forget them (Safari clears sites you haven't opened for a week). Save a copy you can bring back any time.</>
          : count
            ? <>Your log is saved on this device. Last saved copy: <b>{fmtDate(savedAt)}</b>.</>
            : <>Your log is saved on this device only. Got a saved copy? You can bring it back here.</>}
      </p>
      <div className="savebtns">
        {count > 0 && <button className="savebtn" onClick={save}>💾 Save a copy</button>}
        <button className="savebtn ghost" onClick={() => input.current?.click()}>📂 Bring back a saved copy</button>
        <input ref={input} type="file" accept=".json,application/json" onChange={load} hidden />
      </div>
      {message && <p className={'savemsg' + (message.ok ? '' : ' bad')} role="status">{message.text}</p>}
    </div>
  )
}

export default function StargazerLog({ found, toggle, badges, planets, constellations, wonders, savedAt, unsaved, markSaved, restore }) {
  const earned = badges.filter((b) => b.earned).length
  return (
    <div className="panel pad log">
      <div className="badges">
        {badges.map((b) => (
          <div className={'badgecard' + (b.earned ? ' earned' : '')} key={b.id}>
            <div className="bico" aria-hidden="true">{b.ico}</div>
            <div className="bname">{b.name}</div>
            <div className="bhow">{b.how}</div>
            <div className="bbar" role="img" aria-label={`${b.have} of ${b.goal}`}><span style={{ width: `${(b.have / b.goal) * 100}%` }} /></div>
            <div className="bcount">{b.earned ? 'Earned!' : `${b.have} / ${b.goal}`}</div>
          </div>
        ))}
      </div>
      <p className="logsum">{earned === 0 ? 'Go outside, find something, then tick it off below to earn your first badge.' : `${earned} of ${badges.length} badges earned — keep looking up!`}</p>

      <div className="tickgroup">
        <div className="k">I saw…</div>
        <div className="ticks">
          <Tick id="moon" label="The Moon" found={found} toggle={toggle} />
          <Tick id="iss" label="The Space Station" found={found} toggle={toggle} />
          <Tick id="meteor" label="A shooting star" found={found} toggle={toggle} />
        </div>
      </div>
      <div className="tickgroup">
        <div className="k">Planets</div>
        <div className="ticks">
          {planets.map((p) => <Tick key={p.key} id={'planet:' + p.key} label={p.key} found={found} toggle={toggle} />)}
        </div>
      </div>
      <div className="tickgroup">
        <div className="k">Constellations</div>
        <div className="ticks">
          {constellations.map((c) => <Tick key={c.name} id={'con:' + c.name} label={c.name} found={found} toggle={toggle} />)}
        </div>
      </div>
      <div className="tickgroup">
        <div className="k">Wonders</div>
        <div className="ticks">
          {wonders.map((w) => <Tick key={w.id} id={'wonder:' + w.id} label={w.name.replace(/^The /, '')} found={found} toggle={toggle} />)}
        </div>
      </div>
      <SaveCopy found={found} savedAt={savedAt} unsaved={unsaved} markSaved={markSaved} restore={restore} />
    </div>
  )
}
