import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useS, uid } from '../store'
import { fa, todayIso } from '../jalali'
import { confetti } from '../ui'
import { blip } from '../sound'
import { AMB_TRACKS, AmbTrackId, FocusAudioEngine } from '../focusAudio'

type Weather = 'sunny' | 'rainy' | 'cloudy' | 'windy'
type TimeMode = 'day' | 'night'
type TimerMode = 'focus' | 'break'

const WEATHER_OPTS: { id: Weather; icon: string; label: string }[] = [
  { id: 'sunny', icon: '☀️', label: 'آفتابی' },
  { id: 'rainy', icon: '🌧️', label: 'بارانی' },
  { id: 'cloudy', icon: '☁️', label: 'ابری' },
  { id: 'windy', icon: '🍃', label: 'بادی' },
]

const PRESETS = [15, 25, 45, 50, 60]
const fmtTime = (sec: number) => {
  const s = Math.max(0, Math.floor(sec))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${fa(String(m).padStart(2, '0'))}:${fa(String(r).padStart(2, '0'))}`
}

const fmtClock = () => {
  const d = new Date()
  return `${fa(String(d.getHours()).padStart(2, '0'))}:${fa(String(d.getMinutes()).padStart(2, '0'))}`
}

export default function FocusRoom() {
  const { s, set } = useS()
  const [timeMode, setTimeMode] = useState<TimeMode>(() => {
    const h = new Date().getHours()
    return h >= 18 || h < 6 ? 'night' : 'day'
  })
  const [weather, setWeather] = useState<Weather>('rainy')
  const [focusMins, setFocusMins] = useState(25)
  const [breakMins, setBreakMins] = useState(5)
  const [mode, setMode] = useState<TimerMode>('focus')
  const [secsLeft, setSecsLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [tabletZoom, setTabletZoom] = useState(false)
  const [noteFlip, setNoteFlip] = useState(false)
  const [tabletPulse, setTabletPulse] = useState(false)
  const [studyLabel, setStudyLabel] = useState('')
  const [doneBanner, setDoneBanner] = useState('')
  const [muted, setMuted] = useState(false)
  const [audioState, setAudioState] = useState<AudioContextState | 'unavailable'>('suspended')
  const [clock, setClock] = useState(fmtClock)
  const [par, setPar] = useState({ x: 0, y: 0 })
  const [vols, setVols] = useState<Record<AmbTrackId, number>>({
    rain: 0,
    wind: 0,
    fire: 0,
    cafe: 0,
    lofi: 0,
    purr: 0,
  })

  const rootRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<FocusAudioEngine | null>(null)
  const weatherCvRef = useRef<HTMLCanvasElement>(null)
  const ambientCvRef = useRef<HTMLCanvasElement>(null)
  const weatherRef = useRef<Weather>(weather)
  const timeRef = useRef<TimeMode>(timeMode)
  weatherRef.current = weather
  timeRef.current = timeMode

  useEffect(() => {
    const eng = new FocusAudioEngine((st) => setAudioState(st))
    engineRef.current = eng
    // Prime cozy default preset without blocking or creating an AudioContext outside a gesture
    eng.primeVolume('rain', 0.45)
    eng.primeVolume('cafe', 0.35)
    eng.primeVolume('lofi', 0.3)
    setVols((v) => ({ ...v, rain: 0.45, cafe: 0.35, lofi: 0.3 }))

    const cl = window.setInterval(() => setClock(fmtClock()), 15000)
    const onUserGesture = () => {
      if (eng.getState() === 'suspended') {
        eng.unlock()
      }
    }
    const opts: AddEventListenerOptions = { capture: true, passive: true }
    window.addEventListener('pointerdown', onUserGesture, opts)
    window.addEventListener('touchend', onUserGesture, opts)
    window.addEventListener('click', onUserGesture, opts)
    window.addEventListener('keydown', onUserGesture, opts)
    return () => {
      window.clearInterval(cl)
      window.removeEventListener('pointerdown', onUserGesture, opts)
      window.removeEventListener('touchend', onUserGesture, opts)
      window.removeEventListener('click', onUserGesture, opts)
      window.removeEventListener('keydown', onUserGesture, opts)
      eng.dispose()
      engineRef.current = null
    }
  }, [])

  // Handle ESC exiting true fullscreen + lock background scroll
  useEffect(() => {
    if (!fullscreen) return
    document.body.classList.add('fr-fs-open')
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setFullscreen(false)
        if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
      }
    }
    const onFsChange = () => {
      if (!document.fullscreenElement && fullscreen) setFullscreen(false)
    }
    window.addEventListener('keydown', onKey, true)
    document.addEventListener('fullscreenchange', onFsChange)
    return () => {
      document.body.classList.remove('fr-fs-open')
      window.removeEventListener('keydown', onKey, true)
      document.removeEventListener('fullscreenchange', onFsChange)
    }
  }, [fullscreen])

  const toggleFullscreen = () => {
    const next = !fullscreen
    setFullscreen(next)
    setPar({ x: 0, y: 0 })
    blip(next ? 700 : 480)
    if (next) {
      if (document.documentElement.requestFullscreen) {
        void document.documentElement.requestFullscreen().catch(() => {})
      }
    } else if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {})
    }
  }

  // Countdown timer
  useEffect(() => {
    if (!running) return
    const iv = window.setInterval(() => {
      setSecsLeft((prev) => prev - 1)
    }, 1000)
    return () => window.clearInterval(iv)
  }, [running])

  // Realistic page flip animation & soft paper-turn sound while studying together
  useEffect(() => {
    if (!running || mode !== 'focus') {
      setNoteFlip(false)
      return
    }
    const iv = window.setInterval(() => {
      setNoteFlip(true)
      engineRef.current?.pageFlip()
      window.setTimeout(() => setNoteFlip(false), 1200)
    }, 6400)
    return () => window.clearInterval(iv)
  }, [running, mode])

  // Completion handler
  useEffect(() => {
    if (secsLeft > 0 || !running) return
    setRunning(false)
    engineRef.current?.chime()
    confetti()
    if (mode === 'focus') {
      set((x) => ({
        ...x,
        sessions: [...x.sessions, { id: uid(), date: todayIso(), mins: focusMins }],
      }))
      setDoneBanner(`آفرین! ${fa(focusMins)} دقیقه با هم درس خواندیم و ثبت شد 🎉 وقت استراحت و یک جرعه قهوه!`)
      setMode('break')
      setSecsLeft(breakMins * 60)
    } else {
      setDoneBanner('استراحت تمام شد! آمادهٔ دور بعدی مطالعه هستیم؟ ✨')
      setMode('focus')
      setSecsLeft(focusMins * 60)
    }
  }, [secsLeft, running, mode, focusMins, breakMins, set])

  // Weather particle canvas scoped inside the arched fantasy window
  useEffect(() => {
    const c = weatherCvRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const g: CanvasRenderingContext2D = ctx

    let W = 400, H = 260
    const resize = () => {
      const r = c.getBoundingClientRect()
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      W = Math.max(200, r.width || 400)
      H = Math.max(150, r.height || 260)
      c.width = W * dpr
      c.height = H * dpr
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null
    ro?.observe(c)

    const drops = Array.from({ length: 110 }, () => ({
      x: Math.random() * 680,
      y: Math.random() * 440,
      len: 14 + Math.random() * 22,
      sp: 320 + Math.random() * 210,
      w: 0.9 + Math.random() * 0.8,
    }))
    const paneDrops = Array.from({ length: 28 }, () => ({
      x: Math.random() * 680,
      y: Math.random() * 440,
      r: 1.4 + Math.random() * 2.5,
      sp: 10 + Math.random() * 28,
      tail: 10 + Math.random() * 18,
    }))
    const clouds = Array.from({ length: 7 }, (_, i) => ({
      x: (i * 120) % 700,
      y: 22 + (i % 3) * 44,
      rx: 60 + (i % 3) * 34,
      ry: 18 + (i % 2) * 12,
      sp: 10 + (i % 4) * 5,
    }))
    const petals = Array.from({ length: 34 }, () => ({
      x: Math.random() * 700,
      y: Math.random() * 440,
      sz: 3.5 + Math.random() * 4.8,
      vx: 72 + Math.random() * 82,
      vy: 16 + Math.random() * 46,
      rot: Math.random() * 6.28,
      vr: (Math.random() - 0.5) * 4.5,
      pink: Math.random() > 0.3,
    }))
    const motes = Array.from({ length: 34 }, (_, i) => ({
      x: Math.random() * 700,
      y: Math.random() * 440,
      r: 1 + Math.random() * 2.5,
      ph: i * 0.8,
      sp: 8 + Math.random() * 16,
    }))
    const fireflies = Array.from({ length: 20 }, (_, i) => ({
      x: Math.random() * 700,
      y: 120 + Math.random() * 260,
      ph: i * 1.4,
      vx: (Math.random() - 0.5) * 16,
      vy: (Math.random() - 0.5) * 10,
    }))

    let last = performance.now()
    let raf = 0
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const w = weatherRef.current
      const tm = timeRef.current
      g.clearRect(0, 0, W, H)

      if (w === 'sunny') {
        const bg = g.createLinearGradient(0, 0, W, H)
        bg.addColorStop(0, tm === 'day' ? 'rgba(255, 240, 175, 0.28)' : 'rgba(220, 232, 255, 0.1)')
        bg.addColorStop(1, 'rgba(255, 240, 175, 0)')
        g.fillStyle = bg
        g.fillRect(0, 0, W, H)
        for (const m of motes) {
          m.y -= dt * m.sp * 0.45
          m.x += Math.sin(now / 1200 + m.ph) * dt * 8
          if (m.y < -6) {
            m.y = H + 6
            m.x = Math.random() * W
          }
          g.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(now / 900 + m.ph))
          g.fillStyle = tm === 'day' ? '#fff4c2' : '#d8e8ff'
          g.beginPath()
          g.arc(((m.x % W) + W) % W, m.y, m.r, 0, Math.PI * 2)
          g.fill()
        }
        g.globalAlpha = 1
      } else if (w === 'rainy') {
        g.fillStyle = tm === 'day' ? 'rgba(34, 54, 92, 0.36)' : 'rgba(12, 16, 48, 0.46)'
        g.fillRect(0, 0, W, H)
        for (const d of drops) {
          d.y += d.sp * dt
          d.x -= d.sp * 0.24 * dt
          if (d.y > H + 24) {
            d.y = -24
            d.x = Math.random() * (W + 90)
          }
          g.strokeStyle = tm === 'day' ? 'rgba(220, 240, 255, 0.6)' : 'rgba(165, 208, 255, 0.48)'
          g.lineWidth = d.w
          g.beginPath()
          g.moveTo(d.x, d.y)
          g.lineTo(d.x - d.len * 0.24, d.y + d.len)
          g.stroke()
        }
        // Specular sliding raindrops with wet trails on the glass windowpane
        for (const p of paneDrops) {
          p.y += p.sp * dt
          p.x += Math.sin(now / 700 + p.r * 5) * dt * 2.2
          if (p.y > H + 12) {
            p.y = -12
            p.x = Math.random() * W
          }
          const px = ((p.x % W) + W) % W
          const tr = g.createLinearGradient(px, p.y - p.tail, px, p.y)
          tr.addColorStop(0, 'rgba(220, 240, 255, 0)')
          tr.addColorStop(1, 'rgba(220, 240, 255, 0.4)')
          g.strokeStyle = tr
          g.lineWidth = p.r * 0.9
          g.beginPath()
          g.moveTo(px, p.y - p.tail)
          g.lineTo(px, p.y)
          g.stroke()

          g.fillStyle = 'rgba(235, 246, 255, 0.72)'
          g.beginPath()
          g.arc(px, p.y, p.r, 0, Math.PI * 2)
          g.fill()
        }
      } else if (w === 'cloudy') {
        g.fillStyle = tm === 'day' ? 'rgba(148, 158, 194, 0.36)' : 'rgba(22, 18, 56, 0.48)'
        g.fillRect(0, 0, W, H)
        for (const cl of clouds) {
          cl.x += cl.sp * dt
          if (cl.x - cl.rx > W + 40) cl.x = -cl.rx - 20
          const cg = g.createRadialGradient(cl.x, cl.y, 4, cl.x, cl.y, cl.rx)
          cg.addColorStop(0, tm === 'day' ? 'rgba(244, 247, 255, 0.58)' : 'rgba(110, 102, 162, 0.42)')
          cg.addColorStop(1, 'rgba(200, 210, 240, 0)')
          g.fillStyle = cg
          g.beginPath()
          g.ellipse(cl.x, cl.y, cl.rx, cl.ry, 0, 0, Math.PI * 2)
          g.fill()
        }
      } else if (w === 'windy') {
        g.fillStyle = tm === 'day' ? 'rgba(180, 210, 224, 0.14)' : 'rgba(34, 24, 80, 0.22)'
        g.fillRect(0, 0, W, H)
        g.strokeStyle = 'rgba(255, 255, 255, 0.28)'
        g.lineWidth = 1.2
        for (let i = 0; i < 5; i++) {
          const y = (i * 68 + now * 0.015) % H
          const x = ((now * 0.26 + i * 145) % (W + 190)) - 150
          g.beginPath()
          g.moveTo(x, y)
          g.quadraticCurveTo(x + 54, y - 7, x + 108, y + 4)
          g.stroke()
        }
        for (const p of petals) {
          p.x += p.vx * dt
          p.y += (p.vy + Math.sin(now / 420 + p.rot) * 19) * dt
          p.rot += p.vr * dt
          if (p.x > W + 16 || p.y > H + 16) {
            p.x = -12
            p.y = Math.random() * H * 0.85
          }
          g.save()
          g.translate(p.x, p.y)
          g.rotate(p.rot)
          g.fillStyle = p.pink ? 'rgba(255, 192, 220, 0.88)' : 'rgba(168, 228, 178, 0.84)'
          g.beginPath()
          g.ellipse(0, 0, p.sz, p.sz * 0.5, 0, 0, Math.PI * 2)
          g.fill()
          g.restore()
        }
      }

      // Soft twilight fireflies outside the window at night
      if (tm === 'night' && w !== 'rainy') {
        for (const f of fireflies) {
          f.x = (f.x + f.vx * dt + W) % W
          f.y = (f.y + f.vy * dt + Math.sin(now / 900 + f.ph) * 6 * dt + H) % H
          const al = 0.25 + 0.7 * Math.abs(Math.sin(now / 700 + f.ph))
          const fg = g.createRadialGradient(f.x, f.y, 0.5, f.x, f.y, 9)
          fg.addColorStop(0, `rgba(255, 244, 168, ${al})`)
          fg.addColorStop(1, 'rgba(255, 232, 120, 0)')
          g.fillStyle = fg
          g.beginPath()
          g.arc(f.x, f.y, 9, 0, Math.PI * 2)
          g.fill()
        }
      }

      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      ro?.disconnect()
    }
  }, [fullscreen])

  // Indoor floating golden dust motes for photorealistic depth
  useEffect(() => {
    const c = ambientCvRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    let W = 800, H = 450
    const resize = () => {
      const r = c.getBoundingClientRect()
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      W = Math.max(300, r.width || 800)
      H = Math.max(180, r.height || 450)
      c.width = W * dpr
      c.height = H * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null
    ro?.observe(c)
    const dust = Array.from({ length: 34 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.9 + Math.random() * 1.9,
      ph: i * 1.1,
      sp: 0.008 + Math.random() * 0.014,
    }))
    let raf = 0, last = performance.now()
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      ctx.clearRect(0, 0, W, H)
      const night = timeRef.current === 'night'
      for (const d of dust) {
        d.y -= d.sp * dt
        d.x += Math.sin(now / 1800 + d.ph) * 0.004 * dt
        if (d.y < -0.02) { d.y = 1.02; d.x = Math.random() }
        const al = (night ? 0.22 : 0.34) + 0.32 * Math.abs(Math.sin(now / 1100 + d.ph))
        const px = d.x * W, py = d.y * H
        ctx.fillStyle = night ? `rgba(255, 224, 175, ${al})` : `rgba(255, 248, 212, ${al})`
        ctx.beginPath()
        ctx.arc(px, py, d.r, 0, Math.PI * 2)
        ctx.fill()
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); ro?.disconnect() }
  }, [fullscreen])

  const applyVol = (id: AmbTrackId, val: number) => {
    setVols((v) => ({ ...v, [id]: val }))
    const eng = engineRef.current
    if (!eng) return
    if (val > 0.02 && !muted) {
      eng.unlock()
    }
    eng.setVolume(id, val)
  }

  const toggleTrack = (id: AmbTrackId) => {
    const next = vols[id] > 0.02 ? 0 : 0.55
    if (next > 0 && muted) {
      setMuted(false)
      engineRef.current?.setMuted(false)
    }
    applyVol(id, next)
    blip(next > 0 ? 660 : 420)
  }

  const playSoundsNow = () => {
    const eng = engineRef.current
    setMuted(false)
    if (eng) {
      eng.unlock()
      eng.setMuted(false)
    }
    const anyActive = Object.values(vols).some((v) => v > 0.02)
    if (!anyActive) {
      applyVol('rain', 0.45)
      applyVol('cafe', 0.35)
      applyVol('lofi', 0.3)
    } else if (eng) {
      ;(Object.entries(vols) as [AmbTrackId, number][]).forEach(([id, v]) => {
        if (v > 0.02) eng.setVolume(id, v)
      })
    }
    eng?.chime()
  }

  const pickWeather = (w: Weather) => {
    setWeather(w)
    blip(w === 'sunny' ? 760 : w === 'rainy' ? 520 : w === 'cloudy' ? 460 : 610)
    if (w === 'rainy' && vols.rain === 0) applyVol('rain', 0.45)
    if (w === 'windy' && vols.wind === 0) applyVol('wind', 0.4)
  }

  const flashTablet = () => {
    setTabletPulse(true)
    window.setTimeout(() => setTabletPulse(false), 320)
  }

  const setDuration = (mins: number) => {
    const m = Math.max(5, Math.min(120, mins))
    setFocusMins(m)
    if (mode === 'focus' && !running) setSecsLeft(m * 60)
    flashTablet()
    blip(580)
  }

  const nudgeLiveSecs = (deltaMins: number) => {
    if (mode === 'focus') {
      const next = Math.max(5, Math.min(120, focusMins + deltaMins))
      setFocusMins(next)
      setSecsLeft((cur) => Math.max(60, running ? cur + deltaMins * 60 : next * 60))
    } else {
      const next = Math.max(1, Math.min(30, breakMins + deltaMins))
      setBreakMins(next)
      setSecsLeft((cur) => Math.max(30, running ? cur + deltaMins * 60 : next * 60))
    }
    flashTablet()
    blip(deltaMins > 0 ? 640 : 460)
  }

  const switchMode = (m: TimerMode) => {
    setRunning(false)
    setMode(m)
    setSecsLeft((m === 'focus' ? focusMins : breakMins) * 60)
    setDoneBanner('')
    flashTablet()
    blip(560)
  }

  const resetTimer = () => {
    setRunning(false)
    setSecsLeft((mode === 'focus' ? focusMins : breakMins) * 60)
    setDoneBanner('')
    flashTablet()
    blip(440)
  }

  const toggleRun = () => {
    setDoneBanner('')
    setRunning((r) => !r)
    flashTablet()
    blip(!running ? 740 : 480)
  }

  const handleParallax = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const nx = (e.clientX - r.left) / r.width - 0.5
    const ny = (e.clientY - r.top) / r.height - 0.5
    setPar({ x: nx * -10, y: ny * -6 })
  }

  const totalDur = (mode === 'focus' ? focusMins : breakMins) * 60
  const progress = Math.max(0, Math.min(1, 1 - secsLeft / Math.max(1, totalDur)))
  const todayMin = s.sessions.filter((x) => x.date === todayIso()).reduce((a, b) => a + b.mins, 0)
  const activeSounds = Object.values(vols).filter((v) => v > 0.02).length

  const statusText = running
    ? mode === 'focus'
      ? noteFlip
        ? 'در حال ورق زدن جزوه…'
        : 'در حال یادداشت‌برداری و مطالعه با تو…'
      : 'وقت استراحت، نفس عمیق و یک جرعه قهوه…'
    : 'آماده برای شروع یک جلسهٔ مطالعهٔ دنج با هم'

  const C = 2 * Math.PI * 52
  const miniC = 2 * Math.PI * 22

  const view = (
    <div
      ref={rootRef}
      className={
        'fr-root' +
        (timeMode === 'night' ? ' is-night' : ' is-day') +
        (' w-' + weather) +
        (fullscreen ? ' is-fs' : '')
      }
    >
      {/* Top Quick Controls Bar (becomes sleek floating glass overlay in true fullscreen) */}
      <div className="fr-topbar">
        <div className="fr-status">
          <span className="fr-clock">{clock}</span>
          <span className="fr-sep" aria-hidden="true">·</span>
          <span>{statusText}</span>
        </div>
        <div className="fr-top-acts">
          {fullscreen && (
            <div className="fr-fs-weather" role="group" aria-label="آب‌وهوای پنجره">
              {WEATHER_OPTS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  className={'fr-chip mini' + (weather === w.id ? ' on' : '')}
                  onClick={() => pickWeather(w.id)}
                  title={w.label}
                >
                  {w.icon}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            className={'fr-chip' + (audioState === 'suspended' && !muted && activeSounds > 0 ? ' on fr-pulse' : ' on')}
            onClick={playSoundsNow}
            title="پخش فوری صدای باران و کافه"
          >
            {audioState === 'running' && !muted && activeSounds > 0 ? '🔊 صدا فعال است' : '🔊 پخش صداها'}
          </button>
          <button
            type="button"
            className="fr-chip"
            onClick={() => {
              setTimeMode((t) => (t === 'day' ? 'night' : 'day'))
              blip(timeMode === 'day' ? 420 : 760)
            }}
          >
            {timeMode === 'day' ? 'شب' : 'روز'}
          </button>
          <button
            type="button"
            className={'fr-chip' + (!muted && activeSounds > 0 ? ' on' : '')}
            onClick={() => {
              const nm = !muted
              setMuted(nm)
              engineRef.current?.setMuted(nm)
              blip(nm ? 380 : 680)
            }}
          >
            {muted ? 'بی‌صدا' : `صدا (${fa(activeSounds)})`}
          </button>
          <button
            type="button"
            className={'fr-chip' + (fullscreen ? ' on' : '')}
            onClick={toggleFullscreen}
          >
            {fullscreen ? 'خروج از تمام‌صفحه' : 'تمام‌صفحه'}
          </button>
        </div>
      </div>

      {audioState === 'suspended' && !muted && activeSounds > 0 && (
        <button type="button" className="fr-audio-hint" onClick={playSoundsNow}>
          <span>🔇 مرورگر پخش خودکار صدا را متوقف کرده است.</span>
          <b>برای فعال‌شدن صدای باران و محیط این‌جا بزن</b>
        </button>
      )}
      {audioState === 'unavailable' && (
        <div className="fr-audio-hint warn" role="status">
          پخش صدای زنده در این مرورگر در دسترس نیست.
        </div>
      )}

      {/* Main Living Anime Study Scene */}
      <div
        className="fr-stage-outer"
        onPointerMove={handleParallax}
        onPointerLeave={() => setPar({ x: 0, y: 0 })}
      >
        <div
          className="fr-stage"
          style={{
            transform: `translate3d(${par.x.toFixed(1)}px, ${par.y.toFixed(1)}px, 0) scale(${fullscreen ? 1.02 : 1.025})`,
          }}
        >
          <img
            src="art/focus-day.jpg"
            alt="اتاق مطالعه انیمه‌ای در روز"
            className={'fr-bg' + (timeMode === 'day' ? ' show' : '')}
            referrerPolicy="no-referrer"
          />
          <img
            src="art/focus-night.jpg"
            alt="اتاق مطالعه انیمه‌ای در شب مهتابی"
            className={'fr-bg' + (timeMode === 'night' ? ' show' : '')}
            referrerPolicy="no-referrer"
          />

          {/* Weather Canvas clipped gracefully to the arched fantasy window */}
          <div className="fr-window-clip" aria-hidden="true">
            <canvas ref={weatherCvRef} className="fr-weather-cv" />
          </div>

          {/* Floating indoor golden dust motes */}
          <canvas ref={ambientCvRef} className="fr-dust-cv" aria-hidden="true" />

          {/* Sunny diagonal window sunbeam / moonlight beam */}
          {weather === 'sunny' && (
            <div className={'fr-sunbeam' + (timeMode === 'night' ? ' moonbeam' : '')} aria-hidden="true" />
          )}

          {/* Warm indoor lamp & hanging lantern breathing glows */}
          <div className="fr-lamp-glow" aria-hidden="true" />
          <div className="fr-lantern-glow" aria-hidden="true" />

          {/* Soft screen bounce glow onto desk wood */}
          <div className={'fr-desk-glow' + (mode === 'break' ? ' brk' : '') + (running ? ' run' : '')} aria-hidden="true" />

          {/* Crystal wind chime subtle shimmer in windy mode */}
          <div className={'fr-chime-fx' + (weather === 'windy' ? ' sway' : '')} aria-hidden="true">
            <span>✦</span>
            <span>✧</span>
          </div>

          {/* Animated Steam rising from the ceramic coffee mug */}
          <div className={'fr-steam' + (weather === 'windy' ? ' brisk' : '')} aria-hidden="true">
            <i className="s1" />
            <i className="s2" />
            <i className="s3" />
          </div>

          {/* Sleeping calico cat gentle breathing + floating zZz / ♪ */}
          <div className="fr-cat-fx" aria-hidden="true">
            <span className="fr-cat-breath" />
            <span className="fr-cat-zzz z1">{vols.purr > 0.05 ? '♪' : 'z'}</span>
            <span className="fr-cat-zzz z2">Z</span>
          </div>

          {/* Girl writing & notebook page-flip animated overlay */}
          <div className={'fr-study-fx' + (running && mode === 'focus' ? ' active' : '') + (noteFlip ? ' flipping' : '')} aria-hidden="true">
            <i className="fr-ink-spark k1" />
            <i className="fr-ink-spark k2" />
            <div className="fr-page-sheet" />
          </div>

          {/* REALISTIC INTERACTIVE DESK TABLET — change mode, +/- mins, start/pause, reset, or expand DIRECTLY on the tablet screen! */}
          <div
            className={
              'fr-tablet-device' +
              (running ? ' run' : '') +
              (mode === 'break' ? ' brk' : '') +
              (tabletPulse ? ' ping' : '')
            }
            role="region"
            aria-label="تبلت تایمر روی میز"
          >
            <div className="fr-tb-cam" aria-hidden="true" />
            <div className="fr-tb-glare" aria-hidden="true" />

            <div className="fr-tb-top">
              <button
                type="button"
                className="fr-tb-mode"
                onClick={(e) => {
                  e.stopPropagation()
                  switchMode(mode === 'focus' ? 'break' : 'focus')
                }}
                title="تعویض حالت تمرکز / استراحت"
              >
                {mode === 'focus' ? 'تمرکز' : 'استراحت'}
              </button>
              <button
                type="button"
                className="fr-tb-exp"
                onClick={(e) => {
                  e.stopPropagation()
                  setTabletZoom(true)
                  blip(640)
                }}
                title="بزرگ‌نمایی تبلت"
                aria-label="بزرگ‌نمایی تبلت"
              >
                ⤢
              </button>
            </div>

            <button
              type="button"
              className="fr-tb-dial"
              onClick={toggleRun}
              title={running ? 'توقف' : 'شروع'}
            >
              <svg viewBox="0 0 54 54" className="fr-tb-ring">
                <circle cx="27" cy="27" r="22" className="bg" />
                <circle
                  cx="27"
                  cy="27"
                  r="22"
                  className="fg"
                  strokeDasharray={miniC}
                  strokeDashoffset={miniC * (1 - progress)}
                />
              </svg>
              <b className="fr-tb-time">{fmtTime(secsLeft)}</b>
            </button>

            <div className="fr-tb-ctrls">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); nudgeLiveSecs(-5) }}
                aria-label="۵ دقیقه کمتر"
                title="−۵ دقیقه"
              >
                −
              </button>
              <button
                type="button"
                className="play"
                onClick={(e) => { e.stopPropagation(); toggleRun() }}
                aria-label={running ? 'توقف تایمر' : 'شروع تایمر'}
              >
                {running ? '❚❚' : '▶'}
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); nudgeLiveSecs(5) }}
                aria-label="۵ دقیقه بیشتر"
                title="+۵ دقیقه"
              >
                +
              </button>
            </div>
          </div>

          {/* Quiet info line in scene corner */}
          <div className="fr-scene-badge">
            {WEATHER_OPTS.find((w) => w.id === weather)?.label} ·{' '}
            {timeMode === 'day' ? 'روز آرام' : 'شب مهتابی'} · امروز {fa(todayMin)}د
          </div>

          {doneBanner && (
            <div className="fr-done-toast" onClick={() => setDoneBanner('')}>
              {doneBanner}
            </div>
          )}
        </div>
      </div>

      {/* Interactive Controls Grid (hidden in true fullscreen for pure immersion) */}
      {!fullscreen && (
        <div className="fr-controls">
          {/* Card 1: Timer Tablet */}
          <section className="fr-card fr-timer-card">
            <div className="fr-card-h">
              <b>تایمر مشترک مطالعه</b>
              <div className="fr-mode-sw">
                <button type="button" className={mode === 'focus' ? 'on' : ''} onClick={() => switchMode('focus')}>
                  تمرکز
                </button>
                <button type="button" className={mode === 'break' ? 'on' : ''} onClick={() => switchMode('break')}>
                  استراحت
                </button>
              </div>
            </div>

            <div className="fr-timer-main">
              <div className="fr-ring-wrap">
                <svg viewBox="0 0 120 120" className="fr-ring">
                  <circle cx="60" cy="60" r="52" className="fr-ring-bg" />
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    className={'fr-ring-fg' + (mode === 'break' ? ' brk' : '')}
                    strokeDasharray={C}
                    strokeDashoffset={C * (1 - progress)}
                  />
                </svg>
                <div className="fr-ring-txt">
                  <b>{fmtTime(secsLeft)}</b>
                  <small>{mode === 'focus' ? 'تمرکز' : 'استراحت'}</small>
                </div>
              </div>

              <div className="fr-timer-side">
                <input
                  className="fr-label-inp"
                  placeholder="الان چی می‌خونیم؟ (مثلاً فارماکولوژی)"
                  value={studyLabel}
                  onChange={(e) => setStudyLabel(e.target.value)}
                />
                <div className="fr-presets">
                  {PRESETS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={focusMins === m && mode === 'focus' ? 'on' : ''}
                      onClick={() => {
                        setMode('focus')
                        setRunning(false)
                        setFocusMins(m)
                        setSecsLeft(m * 60)
                        flashTablet()
                        blip(560)
                      }}
                    >
                      {fa(m)}د
                    </button>
                  ))}
                </div>
                <div className="fr-steppers">
                  <div className="fr-step">
                    <small>تمرکز</small>
                    <button type="button" onClick={() => setDuration(focusMins - 5)}>−</button>
                    <b>{fa(focusMins)}</b>
                    <button type="button" onClick={() => setDuration(focusMins + 5)}>+</button>
                  </div>
                  <div className="fr-step">
                    <small>استراحت</small>
                    <button type="button" onClick={() => { const nb = Math.max(1, breakMins - 1); setBreakMins(nb); if (mode === 'break' && !running) setSecsLeft(nb * 60); flashTablet() }}>−</button>
                    <b>{fa(breakMins)}</b>
                    <button type="button" onClick={() => { const nb = Math.min(30, breakMins + 1); setBreakMins(nb); if (mode === 'break' && !running) setSecsLeft(nb * 60); flashTablet() }}>+</button>
                  </div>
                </div>
                <div className="fr-timer-btns">
                  <button type="button" className="pbig fr-go" onClick={toggleRun}>
                    {running ? 'توقف' : 'شروع مطالعه با هم'}
                  </button>
                  <button type="button" className="fr-rst" onClick={resetTimer} aria-label="بازنشانی">
                    ↻
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Card 2: Window Weather + Day/Night */}
          <section className="fr-card">
            <div className="fr-card-h">
              <b>هوای پنجره و نور</b>
              <button
                type="button"
                className="fr-chip mini"
                onClick={() => {
                  setTimeMode((t) => (t === 'day' ? 'night' : 'day'))
                  blip(600)
                }}
              >
                {timeMode === 'day' ? 'تغییر به شب' : 'تغییر به روز'}
              </button>
            </div>
            <div className="fr-weather-grid">
              {WEATHER_OPTS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  className={'fr-wbtn' + (weather === w.id ? ' on' : '')}
                  onClick={() => pickWeather(w.id)}
                >
                  <span>{w.icon}</span>
                  <b>{w.label}</b>
                </button>
              ))}
            </div>
          </section>

          {/* Card 3: Ambient Sound Mixer */}
          <section className="fr-card fr-sound-card">
            <div className="fr-card-h">
              <b>صداهای آرامش‌بخش پس‌زمینه</b>
              <button
                type="button"
                className="fr-chip mini"
                onClick={() => {
                  AMB_TRACKS.forEach((t) => applyVol(t.id, 0))
                  blip(380)
                }}
              >
                خاموش‌کردن همه
              </button>
            </div>
            {audioState === 'suspended' && !muted && activeSounds > 0 && (
              <button type="button" className="fr-audio-hint compact" onClick={playSoundsNow}>
                <span>برای شنیدن صداها یک‌بار لمس کن</span>
                <b>فعال‌سازی صدا</b>
              </button>
            )}
            <div className="fr-tracks">
              {AMB_TRACKS.map((t) => {
                const on = vols[t.id] > 0.02
                return (
                  <div className={'fr-track' + (on ? ' on' : '')} key={t.id}>
                    <button type="button" className="fr-tbtn" onClick={() => toggleTrack(t.id)}>
                      <span>{t.icon}</span>
                      <div>
                        <b>{t.label}</b>
                        <small>{t.desc}</small>
                      </div>
                      {on && (
                        <i className="fr-eq" aria-hidden="true">
                          <u />
                          <u />
                          <u />
                        </i>
                      )}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(vols[t.id] * 100)}
                      onChange={(e) => applyVol(t.id, Number(e.target.value) / 100)}
                      aria-label={'میزان صدای ' + t.label}
                    />
                  </div>
                )
              })}
            </div>
          </section>
        </div>
      )}

      {/* Expanded Hyper-Realistic Tablet OS Overlay */}
      {tabletZoom && (
        <div
          className="modal fr-ipad-modal"
          onClick={(e) => {
            if (e.target === e.currentTarget) setTabletZoom(false)
          }}
        >
          <div className={'fr-ipad-shell' + (mode === 'break' ? ' brk' : '')}>
            <div className="fr-ipad-cam" aria-hidden="true" />
            <div className="fr-ipad-screen">
              <div className="fr-ipad-status">
                <span>{clock}</span>
                <span>{studyLabel || 'تبلت مطالعهٔ همراه'}</span>
                <button type="button" className="fr-ipad-x" onClick={() => setTabletZoom(false)} aria-label="بستن">✕</button>
              </div>

              <div className="fr-mode-sw center">
                <button type="button" className={mode === 'focus' ? 'on' : ''} onClick={() => switchMode('focus')}>
                  تمرکز
                </button>
                <button type="button" className={mode === 'break' ? 'on' : ''} onClick={() => switchMode('break')}>
                  استراحت
                </button>
              </div>

              <div className="fr-ring-wrap lg">
                <svg viewBox="0 0 120 120" className="fr-ring">
                  <circle cx="60" cy="60" r="52" className="fr-ring-bg" />
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    className={'fr-ring-fg' + (mode === 'break' ? ' brk' : '')}
                    strokeDasharray={C}
                    strokeDashoffset={C * (1 - progress)}
                  />
                </svg>
                <div className="fr-ring-txt">
                  <b>{fmtTime(secsLeft)}</b>
                  <small>{mode === 'focus' ? 'در حال تمرکز' : 'استراحت کوتاه'}</small>
                </div>
              </div>

              <input
                className="fr-label-inp"
                placeholder="موضوع این جلسه را بنویسید…"
                value={studyLabel}
                onChange={(e) => setStudyLabel(e.target.value)}
              />

              <div className="fr-presets">
                {PRESETS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={focusMins === m && mode === 'focus' ? 'on' : ''}
                    onClick={() => {
                      setMode('focus')
                      setRunning(false)
                      setFocusMins(m)
                      setSecsLeft(m * 60)
                      flashTablet()
                      blip(560)
                    }}
                  >
                    {fa(m)}د
                  </button>
                ))}
              </div>

              <div className="fr-ipad-slider">
                <small>{mode === 'focus' ? `مدت تمرکز: ${fa(focusMins)} دقیقه` : `مدت استراحت: ${fa(breakMins)} دقیقه`}</small>
                <input
                  type="range"
                  min={mode === 'focus' ? 5 : 1}
                  max={mode === 'focus' ? 120 : 30}
                  step={mode === 'focus' ? 5 : 1}
                  value={mode === 'focus' ? focusMins : breakMins}
                  onChange={(e) => {
                    const v = Number(e.target.value)
                    if (mode === 'focus') setDuration(v)
                    else { setBreakMins(v); if (!running) setSecsLeft(v * 60) }
                  }}
                />
              </div>

              <div className="fr-ipad-quick">
                {WEATHER_OPTS.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    className={'fr-chip mini' + (weather === w.id ? ' on' : '')}
                    onClick={() => pickWeather(w.id)}
                  >
                    {w.icon} {w.label}
                  </button>
                ))}
              </div>

              <div className="fr-timer-btns">
                <button type="button" className="pbig fr-go" onClick={toggleRun}>
                  {running ? 'توقف' : 'شروع'}
                </button>
                <button type="button" className="fr-rst" onClick={resetTimer} aria-label="بازنشانی">↻</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )

  return fullscreen ? createPortal(view, document.body) : view
}
