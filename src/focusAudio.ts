export type AmbTrackId = 'rain' | 'wind' | 'fire' | 'cafe' | 'lofi' | 'purr'

export const AMB_TRACKS: { id: AmbTrackId; icon: string; label: string; desc: string }[] = [
  { id: 'rain', icon: '🌧️', label: 'باران', desc: 'باران نرم روی شیشهٔ پنجره' },
  { id: 'wind', icon: '🍃', label: 'باد ملایم', desc: 'نسیم آرام میان شاخه‌ها' },
  { id: 'fire', icon: '🔥', label: 'شومینه', desc: 'گرما و صدای ملایم هیزم' },
  { id: 'cafe', icon: '☕', label: 'کافهٔ دنج', desc: 'زمزمهٔ گرم محیط مطالعه' },
  { id: 'lofi', icon: '🌙', label: 'لو-فای شبانه', desc: 'آکوردهای آرامش‌بخش پیانو' },
  { id: 'purr', icon: '🐱', label: 'خرخر گربه', desc: 'آوای آرام گربهٔ کنار میز' },
]

function makeNoiseBuffer(ctx: AudioContext, type: 'pink' | 'brown' | 'white', seconds = 3): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds)
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const data = buf.getChannelData(0)
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
  let lastOut = 0
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1
    if (type === 'white') {
      data[i] = white * 0.5
    } else if (type === 'pink') {
      b0 = 0.99886 * b0 + white * 0.0555179
      b1 = 0.99332 * b1 + white * 0.0750759
      b2 = 0.96900 * b2 + white * 0.1538520
      b3 = 0.86650 * b3 + white * 0.3104856
      b4 = 0.55000 * b4 + white * 0.5329522
      b5 = -0.7616 * b5 - white * 0.0168980
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06
      b6 = white * 0.115926
    } else {
      data[i] = (lastOut + 0.02 * white) / 1.02
      lastOut = data[i]
      data[i] *= 2.4
    }
  }
  return buf
}

export class FocusAudioEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private gains: Partial<Record<AmbTrackId, GainNode>> = {}
  private timers: number[] = []
  private started = false
  private volumes: Record<AmbTrackId, number> = {
    rain: 0,
    wind: 0,
    fire: 0,
    cafe: 0,
    lofi: 0,
    purr: 0,
  }
  private muted = false

  resume() {
    this.ensure()
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {})
    }
  }

  private ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {})
      }
      if (this.started) return
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    const ctx = new AC()
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {})
    }
    const master = ctx.createGain()
    master.gain.value = this.muted ? 0 : 0.95
    master.connect(ctx.destination)
    this.ctx = ctx
    this.master = master
    this.started = true

    const pinkBuf = makeNoiseBuffer(ctx, 'pink', 3.5)
    const brownBuf = makeNoiseBuffer(ctx, 'brown', 4)

    // 1. RAIN
    {
      const g = ctx.createGain()
      g.gain.value = this.volumes.rain * 0.85
      const src = ctx.createBufferSource()
      src.buffer = pinkBuf
      src.loop = true
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 1850
      const hp = ctx.createBiquadFilter()
      hp.type = 'highpass'
      hp.frequency.value = 260
      src.connect(lp).connect(hp).connect(g).connect(master)
      src.start()
      this.gains.rain = g

      // Occasional soft window droplet pings
      const t = window.setInterval(() => {
        if (!this.ctx || this.volumes.rain <= 0.02 || this.muted) return
        if (Math.random() > 0.45) return
        const osc = this.ctx.createOscillator()
        const dg = this.ctx.createGain()
        const now = this.ctx.currentTime
        const base = 900 + Math.random() * 900
        osc.type = 'sine'
        osc.frequency.setValueAtTime(base, now)
        osc.frequency.exponentialRampToValueAtTime(base * 1.35, now + 0.04)
        dg.gain.setValueAtTime(0.0001, now)
        dg.gain.exponentialRampToValueAtTime(0.03 * this.volumes.rain, now + 0.008)
        dg.gain.exponentialRampToValueAtTime(0.0001, now + 0.09)
        osc.connect(dg).connect(g)
        osc.start(now)
        osc.stop(now + 0.1)
      }, 280)
      this.timers.push(t)
    }

    // 2. WIND
    {
      const g = ctx.createGain()
      g.gain.value = this.volumes.wind * 0.9
      const src = ctx.createBufferSource()
      src.buffer = brownBuf
      src.loop = true
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = 340
      bp.Q.value = 1.6
      const lfo = ctx.createOscillator()
      const lfoG = ctx.createGain()
      lfo.frequency.value = 0.11
      lfoG.gain.value = 190
      lfo.connect(lfoG).connect(bp.frequency)
      lfo.start()
      src.connect(bp).connect(g).connect(master)
      src.start()
      this.gains.wind = g
    }

    // 3. FIREPLACE
    {
      const g = ctx.createGain()
      g.gain.value = this.volumes.fire * 0.9
      const src = ctx.createBufferSource()
      src.buffer = brownBuf
      src.loop = true
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 210
      src.connect(lp).connect(g).connect(master)
      src.start()
      this.gains.fire = g

      const t = window.setInterval(() => {
        if (!this.ctx || this.volumes.fire <= 0.02 || this.muted) return
        if (Math.random() > 0.55) return
        const now = this.ctx.currentTime
        const osc = this.ctx.createOscillator()
        const cg = this.ctx.createGain()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(1400 + Math.random() * 1900, now)
        cg.gain.setValueAtTime(0.0001, now)
        cg.gain.exponentialRampToValueAtTime(0.08 * this.volumes.fire, now + 0.004)
        cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.032)
        osc.connect(cg).connect(g)
        osc.start(now)
        osc.stop(now + 0.035)
      }, 220)
      this.timers.push(t)
    }

    // 4. CAFE
    {
      const g = ctx.createGain()
      g.gain.value = this.volumes.cafe * 0.75
      const src = ctx.createBufferSource()
      src.buffer = pinkBuf
      src.loop = true
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = 520
      bp.Q.value = 0.7
      const lfo = ctx.createOscillator()
      const lfoG = ctx.createGain()
      lfo.frequency.value = 0.24
      lfoG.gain.value = 120
      lfo.connect(lfoG).connect(bp.frequency)
      lfo.start()
      src.connect(bp).connect(g).connect(master)
      src.start()
      this.gains.cafe = g
    }

    // 5. LO-FI NIGHT CHORDS
    {
      const g = ctx.createGain()
      g.gain.value = this.volumes.lofi * 0.65
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 920
      lp.connect(g).connect(master)
      this.gains.lofi = g

      const chords = [
        [220.0, 261.63, 329.63, 392.0], // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 293.66, 392.0], // G6
        [164.81, 196.0, 246.94, 293.66], // Em7
      ]
      let step = 0
      const playChord = () => {
        if (!this.ctx || this.volumes.lofi <= 0.02 || this.muted) return
        const now = this.ctx.currentTime
        const chord = chords[step % chords.length]
        step++
        chord.forEach((freq, idx) => {
          if (!this.ctx) return
          const osc = this.ctx.createOscillator()
          const ng = this.ctx.createGain()
          osc.type = idx === 0 ? 'sine' : 'triangle'
          const t0 = now + idx * 0.16
          osc.frequency.setValueAtTime(freq, t0)
          ng.gain.setValueAtTime(0.0001, t0)
          ng.gain.exponentialRampToValueAtTime(idx === 0 ? 0.13 : 0.065, t0 + 0.18)
          ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.8)
          osc.connect(ng).connect(lp)
          osc.start(t0)
          osc.stop(t0 + 4.0)
        })
      }
      playChord()
      const t = window.setInterval(playChord, 3900)
      this.timers.push(t)
    }

    // 6. CAT PURR
    {
      const g = ctx.createGain()
      g.gain.value = this.volumes.purr * 0.6
      const osc = ctx.createOscillator()
      osc.type = 'sawtooth'
      osc.frequency.value = 26
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 120
      const breath = ctx.createOscillator()
      const breathG = ctx.createGain()
      breath.frequency.value = 0.38 // breathing ~22/min purr wave
      breathG.gain.value = 0.35
      const amp = ctx.createGain()
      amp.gain.value = 0.55
      breath.connect(breathG).connect(amp.gain)
      osc.connect(lp).connect(amp).connect(g).connect(master)
      osc.start()
      breath.start()
      this.gains.purr = g
    }
  }

  setVolume(id: AmbTrackId, vol: number) {
    const v = Math.max(0, Math.min(1, vol))
    this.volumes[id] = v
    this.ensure()
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {})
    }
    const g = this.gains[id]
    if (g && this.ctx) {
      const scale = id === 'rain' ? 0.95 : id === 'lofi' ? 0.85 : id === 'purr' ? 0.75 : id === 'cafe' ? 0.85 : 0.95
      g.gain.setTargetAtTime(v * scale, this.ctx.currentTime, 0.05)
    }
  }

  setMuted(m: boolean) {
    this.muted = m
    this.ensure()
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {})
    }
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.95, this.ctx.currentTime, 0.05)
    }
  }

  chime() {
    this.ensure()
    if (!this.ctx || !this.master) return
    const now = this.ctx.currentTime
    ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      if (!this.ctx || !this.master) return
      const osc = this.ctx.createOscillator()
      const g = this.ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(f, now + i * 0.14)
      g.gain.setValueAtTime(0.0001, now + i * 0.14)
      g.gain.exponentialRampToValueAtTime(0.14, now + i * 0.14 + 0.03)
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 1.2)
      osc.connect(g).connect(this.master)
      osc.start(now + i * 0.14)
      osc.stop(now + i * 0.14 + 1.3)
    })
  }

  pageFlip() {
    if (this.muted || !this.ctx || !this.master || this.ctx.state !== 'running') return
    const now = this.ctx.currentTime
    const buf = makeNoiseBuffer(this.ctx, 'white', 0.22)
    const src = this.ctx.createBufferSource()
    src.buffer = buf
    const bp = this.ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(1400, now)
    bp.frequency.exponentialRampToValueAtTime(620, now + 0.18)
    bp.Q.value = 1.4
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0.0001, now)
    g.gain.exponentialRampToValueAtTime(0.055, now + 0.04)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2)
    src.connect(bp).connect(g).connect(this.master)
    src.start(now)
    src.stop(now + 0.22)
  }

  dispose() {
    this.timers.forEach((t) => window.clearInterval(t))
    this.timers = []
    if (this.ctx) {
      void this.ctx.close().catch(() => {})
      this.ctx = null
    }
    this.started = false
    this.gains = {}
    this.master = null
  }
}
