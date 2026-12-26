export type WavAmbId = 'rain' | 'wind' | 'fire' | 'cafe' | 'lofi' | 'purr'

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Applies a smooth cosine crossfade over the loop boundary so repeated <audio loop> playback has zero clicks.
 */
function crossfadeLoop(buf: Float32Array, fadeSamples: number) {
  const n = buf.length
  const fade = Math.min(fadeSamples, Math.floor(n / 4))
  if (fade <= 0) return
  for (let i = 0; i < fade; i++) {
    const t = i / fade
    const wIn = 0.5 - 0.5 * Math.cos(Math.PI * t)
    const wOut = 1 - wIn
    const head = buf[i]
    const tail = buf[n - fade + i]
    buf[i] = head * wIn + tail * wOut
  }
}

/**
 * Encodes mono Float32 samples into a standards-compliant 16-bit PCM RIFF/WAVE ArrayBuffer.
 * Peak-normalizes gently so audio is lush and clearly audible on phones, tablets, and laptops without clipping.
 */
export function encodeWav(samples: Float32Array, sampleRate: number, targetPeak = 0.84): ArrayBuffer {
  const n = samples.length
  let peak = 0.0001
  for (let i = 0; i < n; i++) {
    const v = Math.abs(samples[i])
    if (Number.isFinite(v) && v > peak) peak = v
  }
  const scale = targetPeak / peak

  const buffer = new ArrayBuffer(44 + n * 2)
  const view = new DataView(buffer)
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i))
  }

  writeStr(0, 'RIFF')
  view.setUint32(4, 36 + n * 2, true)
  writeStr(8, 'WAVE')
  writeStr(12, 'fmt ')
  view.setUint32(16, 16, true) // PCM chunk size
  view.setUint16(20, 1, true) // linear PCM
  view.setUint16(22, 1, true) // mono
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true) // byte rate
  view.setUint16(32, 2, true) // block align
  view.setUint16(34, 16, true) // bits per sample
  writeStr(36, 'data')
  view.setUint32(40, n * 2, true)

  for (let i = 0; i < n; i++) {
    const raw = Number.isFinite(samples[i]) ? samples[i] * scale : 0
    const clamped = Math.max(-1, Math.min(1, Math.tanh(raw * 1.15)))
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true)
  }

  return buffer
}

export function wavBufferToUrl(buf: ArrayBuffer): string | null {
  if (typeof Blob === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) return null
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }))
}

export function renderAmbientWav(id: WavAmbId, sampleRate = 22050): ArrayBuffer {
  const secs = id === 'lofi' ? 12 : 6
  const n = Math.floor(sampleRate * secs)
  const out = new Float32Array(n)
  const rng = mulberry32(id.charCodeAt(0) * 1337 + id.charCodeAt(1) * 97)

  if (id === 'rain') {
    // Pink-filtered rain noise in speaker-friendly mid-high band + soft water droplets
    let b0 = 0, b1 = 0, b2 = 0, lp = 0, hp = 0
    for (let i = 0; i < n; i++) {
      const w = rng() * 2 - 1
      b0 = 0.997 * b0 + w * 0.055
      b1 = 0.985 * b1 + w * 0.085
      b2 = 0.950 * b2 + w * 0.145
      const pink = b0 + b1 + b2 + w * 0.42
      lp = lp * 0.72 + pink * 0.28 // ~1.9 kHz soft sheen
      hp = hp * 0.94 + lp * 0.06
      out[i] = (lp - hp * 0.72) * 0.9
    }
    // Add crisp gentle droplet pings
    const drops = Math.floor(secs * 7)
    for (let d = 0; d < drops; d++) {
      const start = Math.floor(rng() * (n - sampleRate * 0.14))
      const freq = 900 + rng() * 1150
      const len = Math.floor(sampleRate * (0.045 + rng() * 0.055))
      const amp = 0.18 + rng() * 0.18
      for (let k = 0; k < len; k++) {
        const t = k / sampleRate
        const env = Math.sin(Math.min(1, k / (sampleRate * 0.008)) * Math.PI * 0.5) * Math.exp(-t * 38)
        out[start + k] += Math.sin(2 * Math.PI * (freq + t * 1400) * t) * env * amp
      }
    }
    crossfadeLoop(out, Math.floor(sampleRate * 0.35))
    return encodeWav(out, sampleRate, 0.78)
  }

  if (id === 'wind') {
    // Sweeping soft breeze with slow dual-sine amplitude & tone movement
    let last = 0
    let lp1 = 0
    let lp2 = 0
    for (let i = 0; i < n; i++) {
      const t = i / sampleRate
      const w = rng() * 2 - 1
      last = (last + 0.045 * w) / 1.045
      const gust = 0.48 + 0.36 * Math.sin(2 * Math.PI * (t / secs)) + 0.16 * Math.sin(2 * Math.PI * (2 * t / secs) + 1.1)
      const alpha = 0.06 + gust * 0.14
      lp1 = lp1 + alpha * (last - lp1)
      lp2 = lp2 * 0.96 + lp1 * 0.04
      out[i] = (lp1 - lp2 * 0.65) * (0.55 + gust * 0.85)
    }
    crossfadeLoop(out, Math.floor(sampleRate * 0.45))
    return encodeWav(out, sampleRate, 0.76)
  }

  if (id === 'fire') {
    // Warm ember rumble + realistic crackling wood pops audible on tiny speakers
    let last = 0
    let lp = 0
    for (let i = 0; i < n; i++) {
      const w = rng() * 2 - 1
      last = (last + 0.055 * w) / 1.055
      lp = lp * 0.86 + last * 0.14
      const t = i / sampleRate
      const flicker = 0.78 + 0.22 * Math.sin(2 * Math.PI * 1.1 * t) * Math.sin(2 * Math.PI * 0.45 * t)
      out[i] = lp * 1.4 * flicker
    }
    const crackles = Math.floor(secs * 10)
    for (let c = 0; c < crackles; c++) {
      const start = Math.floor(rng() * (n - sampleRate * 0.05))
      const len = Math.floor(sampleRate * (0.008 + rng() * 0.025))
      const amp = 0.3 + rng() * 0.45
      const f = 950 + rng() * 2400
      for (let k = 0; k < len; k++) {
        const t = k / sampleRate
        const env = Math.exp(-t * 145)
        out[start + k] += (Math.sin(2 * Math.PI * f * t) * 0.55 + (rng() * 2 - 1) * 0.45) * env * amp
      }
    }
    crossfadeLoop(out, Math.floor(sampleRate * 0.3))
    return encodeWav(out, sampleRate, 0.8)
  }

  if (id === 'cafe') {
    // Cozy warm murmuring coffee-shop texture with occasional tiny porcelain clink
    let b0 = 0, b1 = 0, lp = 0, hp = 0
    for (let i = 0; i < n; i++) {
      const t = i / sampleRate
      const w = rng() * 2 - 1
      b0 = 0.992 * b0 + w * 0.08
      b1 = 0.960 * b1 + w * 0.12
      const murmur = b0 + b1
      lp = lp * 0.82 + murmur * 0.18
      hp = hp * 0.965 + lp * 0.035
      const swell = 0.72 + 0.18 * Math.sin(2 * Math.PI * 0.5 * t) + 0.1 * Math.cos(2 * Math.PI * 1.33 * t)
      out[i] = (lp - hp * 0.8) * swell
    }
    // Two soft ceramic teacup clinks
    for (let kIdx = 0; kIdx < 2; kIdx++) {
      const start = Math.floor((0.28 + kIdx * 0.47) * n)
      const len = Math.floor(sampleRate * 0.16)
      const f = kIdx === 0 ? 1860 : 2140
      for (let k = 0; k < len && start + k < n; k++) {
        const t = k / sampleRate
        const env = Math.exp(-t * 28)
        out[start + k] += (Math.sin(2 * Math.PI * f * t) * 0.5 + Math.sin(2 * Math.PI * f * 1.48 * t) * 0.25) * env * 0.2
      }
    }
    crossfadeLoop(out, Math.floor(sampleRate * 0.4))
    return encodeWav(out, sampleRate, 0.74)
  }

  if (id === 'lofi') {
    // Lush warm electric-piano chord progression: Am7 → Fmaj7 → G6 → Em7 + subtle vinyl hiss
    const chords = [
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 392.0],
      [164.81, 196.0, 246.94, 293.66],
    ]
    const chordLen = n / chords.length
    chords.forEach((chord, ci) => {
      const cStart = Math.floor(ci * chordLen)
      chord.forEach((freq, ni) => {
        const noteStart = cStart + Math.floor(ni * sampleRate * 0.08)
        const noteLen = Math.floor(chordLen * 1.08)
        for (let k = 0; k < noteLen; k++) {
          const idx = (noteStart + k) % n
          const t = k / sampleRate
          const atk = Math.min(1, t / 0.09)
          const dec = Math.exp(-t * 0.78)
          const vibrato = Math.sin(2 * Math.PI * 3.8 * t) * 0.002
          const phase = 2 * Math.PI * freq * (1 + vibrato) * t
          const sample =
            Math.sin(phase) * (ni === 0 ? 0.34 : 0.24) +
            Math.sin(phase * 2) * 0.08 +
            Math.sin(phase * 3) * 0.025
          out[idx] += sample * atk * dec
        }
      })
    })
    // Subtle cozy vinyl warmth
    let lp = 0
    for (let i = 0; i < n; i++) {
      const w = rng() * 2 - 1
      lp = lp * 0.92 + w * 0.08
      const pop = rng() < 0.0005 ? (rng() - 0.5) * 0.14 : 0
      out[i] += lp * 0.06 + pop
    }
    return encodeWav(out, sampleRate, 0.86)
  }

  // purr — warm breathing harmonics (54 / 81 / 108 / 162 Hz) clearly audible on small speakers
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate
    const breath = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * (t / 2)), 1.4)
    const flutter = 0.78 + 0.22 * Math.sin(2 * Math.PI * 24 * t)
    const tone =
      Math.sin(2 * Math.PI * 54 * t) * 0.38 +
      Math.sin(2 * Math.PI * 81 * t) * 0.32 +
      Math.sin(2 * Math.PI * 108 * t) * 0.22 +
      Math.sin(2 * Math.PI * 162 * t) * 0.12
    const air = (rng() * 2 - 1) * 0.05
    out[i] = (tone * flutter + air) * breath
  }
  crossfadeLoop(out, Math.floor(sampleRate * 0.25))
  return encodeWav(out, sampleRate, 0.74)
}

const MUSIC_PALETTES: Record<
  string,
  { chords: number[][]; secs: number; style: 'piano' | 'pad' | 'harp' | 'binaural'; warmth: number }
> = {
  'synth:academia-piano': {
    chords: [
      [146.83, 220.0, 261.63, 329.63, 440.0],
      [196.0, 233.08, 293.66, 349.23, 523.25],
      [116.54, 174.61, 220.0, 293.66, 349.23],
      [110.0, 164.81, 220.0, 293.66, 329.63],
    ],
    secs: 14,
    style: 'piano',
    warmth: 0.045,
  },
  'synth:celestial-moon': {
    chords: [
      [174.61, 261.63, 329.63, 392.0, 523.25],
      [164.81, 246.94, 293.66, 392.0, 493.88],
      [146.83, 220.0, 261.63, 329.63, 440.0],
      [130.81, 196.0, 246.94, 329.63, 392.0],
    ],
    secs: 16,
    style: 'pad',
    warmth: 0.03,
  },
  'synth:lofi-cafe': {
    chords: [
      [220.0, 261.63, 329.63, 392.0, 493.88],
      [146.83, 261.63, 329.63, 369.99, 440.0],
      [196.0, 246.94, 293.66, 369.99, 440.0],
      [130.81, 196.0, 246.94, 329.63, 392.0],
    ],
    secs: 12,
    style: 'piano',
    warmth: 0.06,
  },
  'synth:gamma-study': {
    chords: [
      [130.81, 196.0, 261.63, 329.63, 392.0],
      [146.83, 220.0, 293.66, 349.23, 440.0],
    ],
    secs: 12,
    style: 'binaural',
    warmth: 0.015,
  },
  'synth:observatory-harp': {
    chords: [
      [164.81, 246.94, 293.66, 369.99, 493.88],
      [130.81, 196.0, 246.94, 329.63, 493.88],
      [110.0, 220.0, 261.63, 329.63, 493.88],
      [123.47, 185.0, 246.94, 311.13, 369.99],
    ],
    secs: 12,
    style: 'harp',
    warmth: 0.025,
  },
  'synth:rose-dusk': {
    chords: [
      [196.0, 246.94, 293.66, 369.99, 493.88],
      [164.81, 196.0, 293.66, 369.99, 440.0],
      [130.81, 196.0, 246.94, 329.63, 392.0],
      [146.83, 220.0, 246.94, 293.66, 369.99],
    ],
    secs: 14,
    style: 'pad',
    warmth: 0.02,
  },
}

export function renderMusicTrackWav(trackId: string, sampleRate = 22050): ArrayBuffer {
  const spec = MUSIC_PALETTES[trackId] || MUSIC_PALETTES['synth:academia-piano']
  const n = Math.floor(sampleRate * spec.secs)
  const out = new Float32Array(n)
  const rng = mulberry32(trackId.length * 7919 + trackId.charCodeAt(6) * 31)
  const chordLen = n / spec.chords.length

  spec.chords.forEach((chord, ci) => {
    const cStart = Math.floor(ci * chordLen)

    // Warm root + fifth pad
    for (let k = 0; k < Math.floor(chordLen * 1.12); k++) {
      const idx = (cStart + k) % n
      const t = k / sampleRate
      const atk = Math.min(1, t / (spec.style === 'pad' ? 0.45 : 0.14))
      const rel = Math.exp(-t * (spec.style === 'pad' ? 0.34 : 0.55))
      const p0 = 2 * Math.PI * chord[0] * t
      const p1 = 2 * Math.PI * chord[1] * t
      out[idx] += (Math.sin(p0) * 0.28 + Math.sin(p1) * 0.18 + Math.sin(p0 * 2) * 0.06) * atk * rel
      if (spec.style === 'binaural') {
        out[idx] += (Math.sin(2 * Math.PI * 220 * t) * 0.08 + Math.sin(2 * Math.PI * 260 * t) * 0.07) * atk * rel
      }
    }

    // Arpeggiated melodic notes
    const arpStep = chordLen / 4
    for (let s = 0; s < 4; s++) {
      const freq = chord[(s + 2) % chord.length]
      const noteStart = cStart + Math.floor(s * arpStep)
      const dur = spec.style === 'harp' ? arpStep * 1.45 : arpStep * 1.9
      const decayRate = spec.style === 'harp' ? 2.1 : spec.style === 'piano' ? 1.45 : 0.85
      for (let k = 0; k < Math.floor(dur); k++) {
        const idx = (noteStart + k) % n
        const t = k / sampleRate
        const atk = Math.min(1, t / (spec.style === 'pad' ? 0.18 : 0.028))
        const env = atk * Math.exp(-t * decayRate)
        const ph = 2 * Math.PI * freq * t
        const voice =
          spec.style === 'piano'
            ? Math.sin(ph) * 0.3 + Math.sin(ph * 2) * 0.11 + Math.sin(ph * 3) * 0.035
            : spec.style === 'harp'
              ? Math.sin(ph) * 0.32 + Math.sin(ph * 2) * 0.09
              : Math.sin(ph) * 0.26 + Math.sin(ph * 1.003) * 0.08
        out[idx] += voice * env
      }
    }
  })

  // Optional vinyl warmth texture
  if (spec.warmth > 0) {
    let lp = 0
    for (let i = 0; i < n; i++) {
      lp = lp * 0.91 + (rng() * 2 - 1) * 0.09
      const pop = spec.warmth >= 0.04 && rng() < 0.00045 ? (rng() - 0.5) * 0.14 : 0
      out[i] += lp * spec.warmth + pop
    }
  }

  return encodeWav(out, sampleRate, 0.86)
}

export function renderChimeWav(sampleRate = 22050): ArrayBuffer {
  const secs = 1.6
  const n = Math.floor(sampleRate * secs)
  const out = new Float32Array(n)
  ;[523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    const start = Math.floor(i * 0.12 * sampleRate)
    const len = Math.floor(1.05 * sampleRate)
    for (let k = 0; k < len && start + k < n; k++) {
      const t = k / sampleRate
      const env = Math.min(1, t / 0.015) * Math.exp(-t * 3.8)
      out[start + k] += (Math.sin(2 * Math.PI * freq * t) * 0.7 + Math.sin(2 * Math.PI * freq * 2 * t) * 0.18) * env
    }
  })
  return encodeWav(out, sampleRate, 0.78)
}

export function renderPageFlipWav(sampleRate = 22050): ArrayBuffer {
  const secs = 0.28
  const n = Math.floor(sampleRate * secs)
  const out = new Float32Array(n)
  const rng = mulberry32(4049)
  let lp = 0, hp = 0
  for (let i = 0; i < n; i++) {
    const t = i / secs / sampleRate
    const w = rng() * 2 - 1
    lp = lp * 0.65 + w * 0.35
    hp = hp * 0.92 + lp * 0.08
    const env = Math.sin(Math.PI * t) * Math.sin(Math.PI * t)
    out[i] = (lp - hp) * env
  }
  return encodeWav(out, sampleRate, 0.55)
}

export function renderBlipWav(freq = 660, sampleRate = 22050): ArrayBuffer {
  const secs = 0.16
  const n = Math.floor(sampleRate * secs)
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate
    const env = Math.min(1, t / 0.01) * Math.exp(-t * 24)
    out[i] = Math.sin(2 * Math.PI * freq * t) * env
  }
  return encodeWav(out, sampleRate, 0.6)
}

export function renderSoftPadWav(sampleRate = 22050): ArrayBuffer {
  const secs = 8
  const n = Math.floor(sampleRate * secs)
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate
    const swell = 0.72 + 0.28 * Math.sin(2 * Math.PI * (t / secs))
    out[i] =
      (Math.sin(2 * Math.PI * 220 * t) * 0.4 +
        Math.sin(2 * Math.PI * 261.63 * t) * 0.32 +
        Math.sin(2 * Math.PI * 329.63 * t) * 0.26) *
      swell
  }
  return encodeWav(out, sampleRate, 0.42)
}
