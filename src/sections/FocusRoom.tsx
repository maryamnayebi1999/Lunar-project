import { useEffect, useRef, useState } from 'react'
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
  const [panelOpen, setPanelOpen] = useState(true)
  const [tabletZoom, setTabletZoom] = useState(false)
  const [noteFlip, setNoteFlip] = useState(false)
  const [studyLabel, setStudyLabel] = useState('')
  const [doneBanner, setDoneBanner] = useState('')
  const [muted, setMuted] = useState(false)
  const [vols, setVols] = useState<Record<AmbTrackId, number>>({
    rain: 0,
    wind: 0,
    fire: 0,
    cafe: 0,
    lofi: 0,
    purr: 0,
  })

  const engineRef = useRef<FocusAudioEngine | null>(null)
  const weatherCvRef = useRef<HTMLCanvasElement>(null)
  const weatherRef = useRef<Weather>(weather)
  const timeRef = useRef<TimeMode>(timeMode)
  weatherRef.current = weather
  timeRef.current = timeMode

  useEffect(() => {
    const eng = new FocusAudioEngine()
    engineRef.current = eng
    return () => {
      eng.dispose()
      engineRef.current = null
    }
  }, [])

  // Countdown timer
  useEffect(() => {
    if (!running) return
    const iv = window.setInterval(() => {
      setSecsLeft((prev) => prev - 1)
    }, 1000)
    return () => window.clearInterval(iv)
  }, [running])

  // Page flip animation while studying together
  useEffect(() => {
    if (!running || mode !== 'focus') {
      setNoteFlip(false)
      return
    }
    const iv = window.setInterval(() => {
      setNoteFlip(true)
      window.setTimeout(() => setNoteFlip(false), 1150)
    }, 6800)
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

  // Weather particle canvas scoped inside the arched window + subtle room ambience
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

    const drops = Array.from({ length: 85 }, () => ({
      x: Math.random() * 600,
      y: Math.random() * 400,
      len: 12 + Math.random() * 18,
      sp: 290 + Math.random() * 180,
    }))
    const paneDrops = Array.from({ length: 18 }, () => ({
      x: Math.random() * 600,
      y: Math.random() * 400,
      r: 1.5 + Math.random() * 2.2,
      sp: 8 + Math.random() * 22,
    }))
    const clouds = Array.from({ length: 6 }, (_, i) => ({
      x: (i * 130) % 620,
      y: 24 + (i % 3) * 44,
      rx: 56 + (i % 3) * 28,
      ry: 18 + (i % 2) * 10,
      sp: 12 + (i % 4) * 5,
    }))
    const petals = Array.from({ length: 28 }, () => ({
      x: Math.random() * 620,
      y: Math.random() * 400,
      sz: 3.5 + Math.random() * 4.5,
      vx: 75 + Math.random() * 75,
      vy: 18 + Math.random() * 45,
      rot: Math.random() * 6.28,
      vr: (Math.random() - 0.5) * 4,
      pink: Math.random() > 0.35,
    }))
    const motes = Array.from({ length: 28 }, (_, i) => ({
      x: Math.random() * 620,
      y: Math.random() * 400,
      r: 1.1 + Math.random() * 2.4,
      ph: i * 0.9,
      sp: 8 + Math.random() * 16,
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
        bg.addColorStop(0, tm === 'day' ? 'rgba(255, 240, 175, 0.24)' : 'rgba(255, 224, 150, 0.08)')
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
          g.fillStyle = tm === 'day' ? '#fff4c2' : '#ffe099'
          g.beginPath()
          g.arc(m.x % W, m.y, m.r, 0, Math.PI * 2)
          g.fill()
        }
        g.globalAlpha = 1
      } else if (w === 'rainy') {
        g.fillStyle = tm === 'day' ? 'rgba(42, 62, 98, 0.34)' : 'rgba(14, 18, 52, 0.42)'
        g.fillRect(0, 0, W, H)
        g.strokeStyle = tm === 'day' ? 'rgba(215, 236, 255, 0.65)' : 'rgba(170, 210, 255, 0.52)'
        g.lineWidth = 1.2
        g.beginPath()
        for (const d of drops) {
          d.y += d.sp * dt
          d.x -= d.sp * 0.22 * dt
          if (d.y > H + 20) {
            d.y = -20
            d.x = Math.random() * (W + 80)
          }
          g.moveTo(d.x, d.y)
          g.lineTo(d.x - d.len * 0.22, d.y + d.len)
        }
        g.stroke()
        // Sliding droplets on windowpane
        for (const p of paneDrops) {
          p.y += p.sp * dt
          if (p.y > H + 8) {
            p.y = -8
            p.x = Math.random() * W
          }
          g.fillStyle = 'rgba(220, 240, 255, 0.55)'
          g.beginPath()
          g.arc(p.x % W, p.y, p.r, 0, Math.PI * 2)
          g.fill()
        }
      } else if (w === 'cloudy') {
        g.fillStyle = tm === 'day' ? 'rgba(155, 165, 198, 0.34)' : 'rgba(26, 22, 62, 0.44)'
        g.fillRect(0, 0, W, H)
        for (const cl of clouds) {
          cl.x += cl.sp * dt
          if (cl.x - cl.rx > W + 40) cl.x = -cl.rx - 20
          const cg = g.createRadialGradient(cl.x, cl.y, 4, cl.x, cl.y, cl.rx)
          cg.addColorStop(0, tm === 'day' ? 'rgba(240, 244, 255, 0.55)' : 'rgba(115, 108, 165, 0.38)')
          cg.addColorStop(1, 'rgba(200, 210, 240, 0)')
          g.fillStyle = cg
          g.beginPath()
          g.ellipse(cl.x, cl.y, cl.rx, cl.ry, 0, 0, Math.PI * 2)
          g.fill()
        }
      } else if (w === 'windy') {
        g.fillStyle = tm === 'day' ? 'rgba(180, 210, 220, 0.14)' : 'rgba(40, 30, 88, 0.2)'
        g.fillRect(0, 0, W, H)
        // Soft wind gust streaks
        g.strokeStyle = 'rgba(255, 255, 255, 0.24)'
        g.lineWidth = 1.1
        for (let i = 0; i < 4; i++) {
          const y = ((i * 73 + now * 0.015) % H)
          const x = ((now * 0.22 + i * 160) % (W + 180)) - 140
          g.beginPath()
          g.moveTo(x, y)
          g.quadraticCurveTo(x + 48, y - 6, x + 96, y + 3)
          g.stroke()
        }
        // Blowing sakura petals & leaves
        for (const p of petals) {
          p.x += p.vx * dt
          p.y += (p.vy + Math.sin(now / 450 + p.rot) * 18) * dt
          p.rot += p.vr * dt
          if (p.x > W + 16 || p.y > H + 16) {
            p.x = -12
            p.y = Math.random() * H * 0.85
          }
          g.save()
          g.translate(p.x, p.y)
          g.rotate(p.rot)
          g.fillStyle = p.pink ? 'rgba(255, 192, 216, 0.85)' : 'rgba(168, 228, 178, 0.8)'
          g.beginPath()
          g.ellipse(0, 0, p.sz, p.sz * 0.52, 0, 0, Math.PI * 2)
          g.fill()
          g.restore()
        }
      }

      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      ro?.disconnect()
    }
  }, [])

  const applyVol = (id: AmbTrackId, val: number) => {
    setVols((v) => ({ ...v, [id]: val }))
    engineRef.current?.setVolume(id, val)
  }

  const toggleTrack = (id: AmbTrackId) => {
    const next = vols[id] > 0.02 ? 0 : 0.55
    applyVol(id, next)
    blip(next > 0 ? 660 : 420)
  }

  const pickWeather = (w: Weather) => {
    setWeather(w)
    blip(w === 'sunny' ? 760 : w === 'rainy' ? 520 : w === 'cloudy' ? 460 : 610)
    // Gentle matching sound suggestion when user taps weather (only if nothing else playing)
    if (w === 'rainy' && vols.rain === 0) applyVol('rain', 0.45)
    if (w === 'windy' && vols.wind === 0) applyVol('wind', 0.4)
  }

  const setDuration = (mins: number) => {
    const m = Math.max(5, Math.min(120, mins))
    setFocusMins(m)
    if (mode === 'focus' && !running) setSecsLeft(m * 60)
  }

  const switchMode = (m: TimerMode) => {
    setRunning(false)
    setMode(m)
    setSecsLeft((m === 'focus' ? focusMins : breakMins) * 60)
    setDoneBanner('')
    blip(560)
  }

  const resetTimer = () => {
    setRunning(false)
    setSecsLeft((mode === 'focus' ? focusMins : breakMins) * 60)
    setDoneBanner('')
    blip(440)
  }

  const totalDur = (mode === 'focus' ? focusMins : breakMins) * 60
  const progress = Math.max(0, Math.min(1, 1 - secsLeft / Math.max(1, totalDur)))
  const todayMin = s.sessions.filter((x) => x.date === todayIso()).reduce((a, b) => a + b.mins, 0)
  const activeSounds = Object.values(vols).filter((v) => v > 0.02).length

  const statusText = running
    ? mode === 'focus'
      ? noteFlip
        ? 'در حال ورق زدن جزوه… 📖'
        : 'در حال یادداشت‌برداری و مطالعه با تو… ✍️'
      : 'وقت استراحت، نفس عمیق و یک جرعه قهوه… ☕'
    : 'آماده برای شروع یک جلسهٔ مطالعهٔ دنج با هم 🌙'

  const C = 2 * Math.PI * 52

  return (
    <div className={'fr-root' + (timeMode === 'night' ? ' is-night' : ' is-day') + (' w-' + weather)}>
      {/* Top Quick Controls Bar */}
      <div className="fr-topbar">
        <div className="fr-status">
          <i className={'fr-dot' + (running ? ' on' : '')} />
          <span>{statusText}</span>
        </div>
        <div className="fr-top-acts">
          <button
            type="button"
            className="fr-chip"
            onClick={() => {
              setTimeMode((t) => (t === 'day' ? 'night' : 'day'))
              blip(timeMode === 'day' ? 420 : 760)
            }}
          >
            {timeMode === 'day' ? '🌙 شب' : '☀️ روز'}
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
            {muted ? '🔇 بی‌صدا' : `🔊 صدا (${fa(activeSounds)})`}
          </button>
          <button type="button" className="fr-chip" onClick={() => setPanelOpen((p) => !p)}>
            {panelOpen ? '⛶ تمام‌صحنه' : '🎛 کنترل‌ها'}
          </button>
        </div>
      </div>

      {/* Main Living Anime Study Scene */}
      <div className="fr-stage">
        <img
          src="/art/focus-day.jpg"
          alt="اتاق مطالعه انیمه‌ای در روز"
          className={'fr-bg' + (timeMode === 'day' ? ' show' : '')}
          referrerPolicy="no-referrer"
        />
        <img
          src="/art/focus-night.jpg"
          alt="اتاق مطالعه انیمه‌ای در شب مهتابی"
          className={'fr-bg' + (timeMode === 'night' ? ' show' : '')}
          referrerPolicy="no-referrer"
        />

        {/* Weather Canvas clipped gracefully to the arched fantasy window */}
        <div className="fr-window-clip" aria-hidden="true">
          <canvas ref={weatherCvRef} className="fr-weather-cv" />
        </div>

        {/* Sunny diagonal window sunbeam */}
        {weather === 'sunny' && (
          <div className={'fr-sunbeam' + (timeMode === 'night' ? ' moonbeam' : '')} aria-hidden="true" />
        )}

        {/* Warm indoor lamp & hanging lantern breathing glows */}
        <div className="fr-lamp-glow" aria-hidden="true" />
        <div className="fr-lantern-glow" aria-hidden="true" />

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

        {/* Sleeping calico cat gentle breathing + floating zZz / purr */}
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

        {/* Interactive Glowing Live Timer directly on her desk tablet! */}
        <button
          type="button"
          className={'fr-tablet-screen' + (running ? ' run' : '') + (mode === 'break' ? ' brk' : '')}
          onClick={() => {
            setTabletZoom(true)
            blip(640)
          }}
          title="باز کردن تایمر روی تبلت"
        >
          <span className="fr-tb-lbl">{mode === 'focus' ? 'FOCUS' : 'BREAK'}</span>
          <b className="fr-tb-time">{fmtTime(secsLeft)}</b>
          <span className="fr-tb-bar">
            <i style={{ width: progress * 100 + '%' }} />
          </span>
        </button>

        {/* Subtle weather pill badge inside scene */}
        <div className="fr-scene-badge">
          {WEATHER_OPTS.find((w) => w.id === weather)?.icon}{' '}
          {WEATHER_OPTS.find((w) => w.id === weather)?.label} ·{' '}
          {timeMode === 'day' ? 'روز آرام' : 'شب مهتابی'} · امروز: {fa(todayMin)}د
        </div>

        {doneBanner && (
          <div className="fr-done-toast" onClick={() => setDoneBanner('')}>
            {doneBanner}
          </div>
        )}
      </div>

      {/* Interactive Tablet Timer & Weather & Sound Mixer Drawer */}
      {panelOpen && (
        <div className="fr-controls">
          {/* Card 1: Timer Tablet */}
          <section className="fr-card fr-timer-card">
            <div className="fr-card-h">
              <b>📱 تایمر مشترک مطالعه</b>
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
                    <button type="button" onClick={() => { const nb = Math.max(1, breakMins - 1); setBreakMins(nb); if (mode === 'break' && !running) setSecsLeft(nb * 60) }}>−</button>
                    <b>{fa(breakMins)}</b>
                    <button type="button" onClick={() => { const nb = Math.min(30, breakMins + 1); setBreakMins(nb); if (mode === 'break' && !running) setSecsLeft(nb * 60) }}>+</button>
                  </div>
                </div>
                <div className="fr-timer-btns">
                  <button
                    type="button"
                    className="pbig fr-go"
                    onClick={() => {
                      setDoneBanner('')
                      setRunning((r) => !r)
                      blip(!running ? 740 : 480)
                    }}
                  >
                    {running ? '⏸ توقف' : '▶ شروع مطالعه با هم'}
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
              <b>🪟 هوای پشت پنجره و نور</b>
              <button
                type="button"
                className="fr-chip mini"
                onClick={() => {
                  setTimeMode((t) => (t === 'day' ? 'night' : 'day'))
                  blip(600)
                }}
              >
                {timeMode === 'day' ? '☀️ روز → شب' : '🌙 شب → روز'}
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
              <b>🎧 صداهای آرامش‌بخش پس‌زمینه</b>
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

      {/* Expanded Tablet Modal when clicking directly on the girl's desk tablet */}
      {tabletZoom && (
        <div
          className="modal"
          onClick={(e) => {
            if (e.target === e.currentTarget) setTabletZoom(false)
          }}
        >
          <div className="mbox fr-tablet-modal">
            <div className="row">
              <b>📱 تبلت مطالعهٔ همراه</b>
              <button type="button" onClick={() => setTabletZoom(false)}>✕</button>
            </div>
            {studyLabel && <small className="fr-modal-sub">📚 {studyLabel}</small>}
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
                  }}
                >
                  {fa(m)}د
                </button>
              ))}
            </div>
            <div className="fr-timer-btns">
              <button type="button" className="pbig fr-go" onClick={() => { setRunning((r) => !r); blip(!running ? 740 : 480) }}>
                {running ? '⏸ توقف' : '▶ شروع'}
              </button>
              <button type="button" className="fr-rst" onClick={resetTimer}>↻</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
