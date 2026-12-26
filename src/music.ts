import { useEffect, useState } from 'react'
import {
  BUILT_IN_TRACKS,
  Track,
  isSynthSrc,
  mergePlaylist,
  pickPlayableFallback,
  stepQueueIndex,
} from './musicQueue'
import { renderMusicTrackWav, wavBufferToUrl } from './wavSynth'

export type { Track }
export { BUILT_IN_TRACKS, isSynthSrc }

const trackWavCache = new Map<string, string>()

function getBuiltInTrackWavUrl(src: string): string | null {
  const hit = trackWavCache.get(src)
  if (hit) return hit
  try {
    const url = wavBufferToUrl(renderMusicTrackWav(src, 22050))
    if (url) trackWavCache.set(src, url)
    return url
  } catch {
    return null
  }
}

const KEY = 'lunar-music-urls'
const POS = 'lunar-pos'

let list: Track[] = [...BUILT_IN_TRACKS]
let idx = 0
let a: HTMLAudioElement | null = null
let cur: Track | null = null
let queue: Track[] = [...BUILT_IN_TRACKS]
let qi = 0
let rate = Number(localStorage.getItem('lunar-rate') || 1) || 1
let sleepAt = 0
let sleepT = 0
let lastError = ''

// Polyphonic Web Audio Soundtrack Synthesizer State
type SynthState = {
  ctx: AudioContext
  master: GainNode
  playing: boolean
  elapsed: number
  timer: number
  stepTimer: number
  noiseSrc: AudioBufferSourceNode | null
  step: number
  trackId: string
}

let synth: SynthState | null = null
let synthTicker = 0

const subs = new Set<() => void>()
const emit = () => {
  subs.forEach((f) => f())
}
export const subscribe = (f: () => void) => {
  subs.add(f)
  return () => {
    subs.delete(f)
  }
}

const urls = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(v) ? v.filter((x: unknown): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

const extra = (): Track[] => {
  try {
    return urls().map((u) => ({
      title: decodeURIComponent(u.split('/').pop() || u),
      src: u,
      kind: 'track' as const,
      emoji: '🎵',
    }))
  } catch {
    return []
  }
}

const posMap = (): Record<string, number> => {
  try {
    return JSON.parse(localStorage.getItem(POS) || '{}') || {}
  } catch {
    return {}
  }
}

export const getPos = (src: string) => posMap()[src] || 0

function savePos() {
  if (!a || !cur || cur.kind !== 'podcast' || !isFinite(a.duration)) return
  const m = posMap()
  m[cur.src] = a.currentTime > a.duration - 8 ? 0 : Math.floor(a.currentTime)
  const k = Object.keys(m)
  if (k.length > 60) delete m[k[0]]
  try {
    localStorage.setItem(POS, JSON.stringify(m))
  } catch {}
}

export async function loadList(): Promise<Track[]> {
  let base: Track[] = []
  try {
    const r = await fetch('audio/playlist.json')
    if (r.ok) {
      const j = await r.json()
      if (Array.isArray(j)) {
        base = j.map((x: unknown) => {
          if (typeof x === 'string') return { title: x, src: 'audio/' + x, kind: 'track' as const }
          const row = x as Record<string, unknown>
          const rawSrc = String(row.src || '')
          return {
            title: String(row.title || rawSrc),
            src: rawSrc.startsWith('http') ? rawSrc : 'audio/' + rawSrc,
            kind: rawSrc.startsWith('http') ? ('radio' as const) : ('track' as const),
          }
        })
      }
    }
  } catch {}
  list = mergePlaylist(base, extra(), BUILT_IN_TRACKS)
  if (!queue.length) queue = [...list]
  emit()
  return list
}

export const getList = () => list

export function addUrl(u: string) {
  const c = urls()
  c.push(u)
  localStorage.setItem(KEY, JSON.stringify(c))
  const track: Track = {
    title: decodeURIComponent(u.split('/').pop() || u),
    src: u,
    kind: 'track',
    emoji: '🎵',
  }
  list = [track, ...list.filter((t) => t.src !== u)]
  emit()
}

export function removeUrl(u: string) {
  const c = urls().filter((x) => x !== u)
  localStorage.setItem(KEY, JSON.stringify(c))
  list = list.filter((t) => t.src !== u)
  emit()
}

function stopSynthNodes() {
  if (!synth) return
  window.clearInterval(synth.timer)
  window.clearInterval(synth.stepTimer)
  synth.timer = 0
  synth.stepTimer = 0
  try {
    synth.noiseSrc?.stop()
    synth.noiseSrc?.disconnect()
  } catch {}
  synth.noiseSrc = null
  synth.playing = false
}

function enableMusicSession() {
  try {
    const nav = navigator as unknown as { audioSession?: { type: string } }
    if (nav.audioSession && nav.audioSession.type !== 'playback') {
      nav.audioSession.type = 'playback'
    }
  } catch {}
}

function getOrCreateSynth(): SynthState | null {
  if (typeof window === 'undefined') return null
  enableMusicSession()
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!synth) {
    const ctx = new Ctor()
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -16
    comp.knee.value = 18
    comp.ratio.value = 4
    const master = ctx.createGain()
    master.gain.value = Math.max(0.05, getVol() * 0.92)
    master.connect(comp)
    comp.connect(ctx.destination)
    synth = {
      ctx,
      master,
      playing: false,
      elapsed: 0,
      timer: 0,
      stepTimer: 0,
      noiseSrc: null,
      step: 0,
      trackId: '',
    }
  }
  try {
    const silent = synth.ctx.createBuffer(1, 1, 22050)
    const src = synth.ctx.createBufferSource()
    src.buffer = silent
    src.connect(synth.ctx.destination)
    src.start(0)
  } catch {}
  if (synth.ctx.state === 'suspended') {
    void synth.ctx.resume().then(() => emit()).catch(() => {})
  }
  synth.master.gain.setTargetAtTime(Math.max(0.05, getVol() * 0.92), synth.ctx.currentTime, 0.06)
  return synth
}

// Gentle chord & melody palettes per synth track
const SCALES: Record<string, { chords: number[][]; stepMs: number; wave: OscillatorType; texture: 'vinyl' | 'shimmer' | 'binaural' | 'none' }> = {
  'synth:academia-piano': {
    // Dm9 - Gm7 - Bbmaj7 - A7sus4 (warm Dark Academia minor progression)
    chords: [
      [146.83, 220.0, 261.63, 329.63, 440.0],
      [196.0, 233.08, 293.66, 349.23, 523.25],
      [116.54, 174.61, 220.0, 293.66, 349.23],
      [110.0, 164.81, 220.0, 293.66, 329.63],
    ],
    stepMs: 920,
    wave: 'triangle',
    texture: 'vinyl',
  },
  'synth:celestial-moon': {
    // Ethereal purple galaxy shimmer (Fmaj9 - Em7 - Dm9 - Cmaj7)
    chords: [
      [174.61, 261.63, 329.63, 392.0, 523.25],
      [164.81, 246.94, 293.66, 392.0, 493.88],
      [146.83, 220.0, 261.63, 329.63, 440.0],
      [130.81, 196.0, 246.94, 329.63, 392.0],
    ],
    stepMs: 1350,
    wave: 'sine',
    texture: 'shimmer',
  },
  'synth:lofi-cafe': {
    // Cozy Rhody jazz voicings (Am9 - D9 - Gmaj7 - Cmaj7)
    chords: [
      [220.0, 261.63, 329.63, 392.0, 493.88],
      [146.83, 261.63, 329.63, 369.99, 440.0],
      [196.0, 246.94, 293.66, 369.99, 440.0],
      [130.81, 196.0, 246.94, 329.63, 392.0],
    ],
    stepMs: 780,
    wave: 'triangle',
    texture: 'vinyl',
  },
  'synth:gamma-study': {
    // Deep focus alpha/40Hz harmonic bed
    chords: [
      [130.81, 196.0, 261.63, 329.63, 392.0],
      [146.83, 220.0, 293.66, 349.23, 440.0],
    ],
    stepMs: 1600,
    wave: 'sine',
    texture: 'binaural',
  },
  'synth:observatory-harp': {
    // Luminous midnight harp arpeggio (Em9 - Cmaj7 - Am9 - B7)
    chords: [
      [164.81, 246.94, 293.66, 369.99, 493.88],
      [130.81, 196.0, 246.94, 329.63, 493.88],
      [110.0, 220.0, 261.63, 329.63, 493.88],
      [123.47, 185.0, 246.94, 311.13, 369.99],
    ],
    stepMs: 650,
    wave: 'sine',
    texture: 'shimmer',
  },
  'synth:rose-dusk': {
    // Warm romantic evening strings (Gmaj7 - Em9 - Cmaj9 - D6)
    chords: [
      [196.0, 246.94, 293.66, 369.99, 493.88],
      [164.81, 196.0, 293.66, 369.99, 440.0],
      [130.81, 196.0, 246.94, 293.66, 392.0],
      [146.83, 220.0, 246.94, 293.66, 369.99],
    ],
    stepMs: 1100,
    wave: 'triangle',
    texture: 'none',
  },
}

function playNote(s: SynthState, freq: number, durSec: number, wave: OscillatorType, amp: number) {
  const now = s.ctx.currentTime
  const osc = s.ctx.createOscillator()
  const filter = s.ctx.createBiquadFilter()
  const gain = s.ctx.createGain()

  osc.type = wave
  osc.frequency.setValueAtTime(freq, now)

  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(Math.min(1800, freq * 3.2), now)
  filter.frequency.exponentialRampToValueAtTime(Math.max(240, freq * 1.15), now + durSec)

  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(amp, now + 0.08)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durSec)

  osc.connect(filter)
  filter.connect(gain)
  gain.connect(s.master)

  osc.start(now)
  osc.stop(now + durSec + 0.05)
}

function startSynthTrack(src: string, resetElapsed = true) {
  const s = getOrCreateSynth()
  if (!s) return false

  stopSynthNodes()
  s.trackId = src
  if (resetElapsed) {
    s.elapsed = 0
    s.step = 0
  }
  s.playing = true

  const spec = SCALES[src] || SCALES['synth:academia-piano']

  // Soft warm ambient noise bed (vinyl warmth / gentle air)
  if (spec.texture === 'vinyl' || spec.texture === 'shimmer') {
    const len = s.ctx.sampleRate * 2
    const buf = s.ctx.createBuffer(1, len, s.ctx.sampleRate)
    const ch = buf.getChannelData(0)
    let last = 0
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1
      last = (last + 0.03 * white) / 1.03
      ch[i] = last * 0.25 + (spec.texture === 'vinyl' && Math.random() < 0.0012 ? (Math.random() - 0.5) * 0.35 : 0)
    }
    const nSrc = s.ctx.createBufferSource()
    nSrc.buffer = buf
    nSrc.loop = true
    const bp = s.ctx.createBiquadFilter()
    bp.type = 'lowpass'
    bp.frequency.value = spec.texture === 'vinyl' ? 900 : 520
    const ng = s.ctx.createGain()
    ng.gain.value = 0.09
    nSrc.connect(bp)
    bp.connect(ng)
    ng.connect(s.master)
    nSrc.start()
    s.noiseSrc = nSrc
  }

  const triggerStep = () => {
    if (!synth || !synth.playing) return
    const chordIdx = Math.floor(s.step / 4) % spec.chords.length
    const chord = spec.chords[chordIdx]
    const subStep = s.step % 4

    // Root + fifth warm pad on downbeat
    if (subStep === 0) {
      playNote(s, chord[0], (spec.stepMs * 4.4) / 1000, 'sine', 0.22)
      playNote(s, chord[1], (spec.stepMs * 4.0) / 1000, 'sine', 0.14)
      if (spec.texture === 'binaural') {
        playNote(s, 220, (spec.stepMs * 3.8) / 1000, 'sine', 0.06)
        playNote(s, 260, (spec.stepMs * 3.8) / 1000, 'sine', 0.05) // 40 Hz beat
      }
    }
    // Delicate melody arpeggio voice
    const noteFreq = chord[(subStep + (s.step % 2)) % chord.length]
    playNote(s, noteFreq, (spec.stepMs * 2.2) / 1000, spec.wave, 0.16)
    if (subStep === 2 && chord.length > 4) {
      playNote(s, chord[4], (spec.stepMs * 2.4) / 1000, 'sine', 0.09)
    }

    s.step += 1
  }

  triggerStep()
  const intervalMs = Math.max(320, Math.round(spec.stepMs / Math.max(0.5, Math.min(2, rate))))
  s.stepTimer = window.setInterval(triggerStep, intervalMs)
  s.timer = window.setInterval(() => {
    if (!synth || !synth.playing) return
    synth.elapsed += 1
    synthTicker += 1
    if (synthTicker % 1 === 0) emit()
  }, 1000)

  emit()
  return true
}

function el(): HTMLAudioElement {
  if (!a) {
    const e = new Audio()
    e.preload = 'auto'
    e.volume = getVol()
    e.setAttribute('playsinline', '')
    a = e
    ;['play', 'pause', 'loadedmetadata', 'durationchange', 'waiting', 'playing', 'ratechange', 'volumechange', 'error'].forEach((ev) =>
      e.addEventListener(ev, emit),
    )
    let last = 0
    e.addEventListener('timeupdate', () => {
      const n = Date.now()
      if (n - last > 900) {
        last = n
        savePos()
        emit()
      }
    })
    e.addEventListener('ended', () => {
      savePos()
      emit()
      if (queue.length > 1) nextQ()
    })
    e.addEventListener('error', () => {
      if (cur && !isSynthSrc(cur.src)) {
        lastError = `پخش «${cur.title}» ممکن نشد (در دسترس نیست).`
        const fb = pickPlayableFallback(queue, cur.src)
        if (fb && cur.kind !== 'podcast') {
          void playTrack(fb, queue)
        } else {
          emit()
        }
      }
    })
  }
  return a
}

function setMS() {
  const nav = navigator as unknown as { mediaSession?: MediaSession }
  const m = nav.mediaSession
  if (!m || !cur) return
  try {
    m.metadata = new MediaMetadata({
      title: cur.title,
      artist: cur.sub || 'LUNAR',
      artwork: cur.art ? [{ src: cur.art, sizes: '512x512' }] : [],
    })
    m.setActionHandler('play', () => {
      void play()
    })
    m.setActionHandler('pause', () => pause())
    m.setActionHandler('seekbackward', () => skip(-15))
    m.setActionHandler('seekforward', () => skip(30))
    m.setActionHandler('nexttrack', () => next())
    m.setActionHandler('previoustrack', () => prev())
  } catch {}
}

export async function playTrack(t: Track, q?: Track[]): Promise<boolean> {
  lastError = ''
  cur = t
  queue = q && q.length ? q : list.length ? list : [t]
  qi = Math.max(0, queue.findIndex((x) => x.src === t.src))
  if (qi < 0) {
    queue = [t, ...queue]
    qi = 0
  }

  if (isSynthSrc(t.src)) {
    enableMusicSession()
    const wavUrl = getBuiltInTrackWavUrl(t.src)
    if (wavUrl) {
      stopSynthNodes()
      const e = el()
      e.loop = true
      e.src = wavUrl
      e.volume = getVol()
      e.defaultPlaybackRate = rate
      e.playbackRate = rate
      setMS()
      emit()
      try {
        await e.play()
        return true
      } catch {
        // Fall back to Web Audio only if HTML5 playback was rejected
      }
    }
    if (a) {
      try {
        a.pause()
        a.removeAttribute('src')
      } catch {}
    }
    const ok = startSynthTrack(t.src, true)
    setMS()
    emit()
    return ok
  }

  // Stop synth when playing external/file audio
  stopSynthNodes()
  if (a) a.loop = false

  const e = el()
  e.src = t.src
  const r = t.kind === 'radio' ? 1 : rate
  e.defaultPlaybackRate = r
  e.playbackRate = r
  if (t.kind === 'podcast') {
    const p = getPos(t.src)
    if (p > 5) {
      const f = () => {
        try {
          e.currentTime = p
        } catch {}
        e.removeEventListener('loadedmetadata', f)
      }
      e.addEventListener('loadedmetadata', f)
    }
  }
  setMS()
  emit()
  try {
    await e.play()
    return true
  } catch {
    lastError = `ارتباط با «${t.title}» برقرار نشد؛ موسیقی داخلی آماده است.`
    emit()
    return false
  }
}

function nextQ() {
  if (queue.length < 2) return
  qi = stepQueueIndex(qi, queue.length, 1)
  void playTrack(queue[qi], queue)
}

export function isPlaying() {
  if (cur && isSynthSrc(cur.src) && synth?.playing) return true
  return Boolean(a && !a.paused)
}

export async function play(): Promise<boolean> {
  enableMusicSession()
  if (cur && isSynthSrc(cur.src)) {
    if (a && a.src && a.src.startsWith('blob:')) {
      try {
        await a.play()
        emit()
        return true
      } catch {}
    }
    return startSynthTrack(cur.src, false)
  }
  const e = el()
  if (cur && e.src) {
    try {
      await e.play()
      return true
    } catch {
      const fb = pickPlayableFallback(list, cur.src)
      if (fb) return playTrack(fb, list)
      return false
    }
  }
  if (!list.length) await loadList()
  if (!list.length) return false
  return playTrack(list[idx % list.length], list)
}

export function pause() {
  if (cur && isSynthSrc(cur.src)) {
    stopSynthNodes()
  }
  if (a) a.pause()
  emit()
}

export function stop() {
  window.clearTimeout(sleepT)
  sleepAt = 0
  stopSynthNodes()
  if (a) {
    savePos()
    try {
      a.pause()
      a.removeAttribute('src')
      a.load()
    } catch {}
  }
  cur = null
  queue = [...list]
  qi = 0
  lastError = ''
  try {
    const ms = (navigator as unknown as { mediaSession?: MediaSession }).mediaSession
    if (ms) {
      ms.metadata = null
      ms.playbackState = 'none'
    }
  } catch {}
  emit()
}

export async function toggle() {
  if (isPlaying()) pause()
  else await play()
}

export function next() {
  const activeQueue = queue.length > 1 ? queue : list
  if (!activeQueue.length) return
  const baseIdx = cur ? Math.max(0, activeQueue.findIndex((x) => x.src === cur?.src)) : idx
  const nextIdx = stepQueueIndex(baseIdx, activeQueue.length, 1)
  idx = nextIdx
  void playTrack(activeQueue[nextIdx], activeQueue)
}

export function prev() {
  const activeQueue = queue.length > 1 ? queue : list
  if (!activeQueue.length) return
  const baseIdx = cur ? Math.max(0, activeQueue.findIndex((x) => x.src === cur?.src)) : idx
  const prevIdx = stepQueueIndex(baseIdx, activeQueue.length, -1)
  idx = prevIdx
  void playTrack(activeQueue[prevIdx], activeQueue)
}

export function seek(t: number) {
  if (a && isFinite(a.duration)) a.currentTime = Math.max(0, Math.min(a.duration, t))
}

export function skip(d: number) {
  if (a && isFinite(a.duration)) seek(a.currentTime + d)
}

export function setRate(r: number) {
  rate = r
  localStorage.setItem('lunar-rate', String(r))
  if (cur && isSynthSrc(cur.src) && synth?.playing) {
    void startSynthTrack(cur.src, false)
    return
  }
  if (a && cur?.kind !== 'radio') {
    a.defaultPlaybackRate = r
    a.playbackRate = r
  }
  emit()
}

export const getRate = () => rate

export function setVol(v: number) {
  const clamped = Math.max(0, Math.min(1, v))
  localStorage.setItem('lunar-vol', String(clamped))
  if (a) a.volume = clamped
  if (synth) synth.master.gain.setTargetAtTime(clamped * 0.92, synth.ctx.currentTime, 0.06)
  emit()
}

export const getVol = () => {
  try {
    const raw = localStorage.getItem('lunar-vol')
    if (raw === null || raw === '') return 0.78
    const n = Number(raw)
    return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0.78
  } catch {
    return 0.78
  }
}

export function setSleep(min: number) {
  window.clearTimeout(sleepT)
  if (!min) {
    sleepAt = 0
    emit()
    return
  }
  sleepAt = Date.now() + min * 60000
  sleepT = window.setTimeout(() => {
    pause()
    sleepAt = 0
    emit()
  }, min * 60000)
  emit()
}

export const current = () => (cur || list[idx % Math.max(1, list.length)]) as Track
export const hasCurrent = () => !!cur

export function snap() {
  const e = a
  const isSynth = Boolean(cur && isSynthSrc(cur.src))
  const usingBlob = Boolean(isSynth && e && e.src && e.src.startsWith('blob:'))
  const playing = usingBlob ? Boolean(e && !e.paused) : isSynth ? Boolean(synth?.playing) : Boolean(e && !e.paused)
  const live = Boolean(cur && !isSynth && (cur.kind === 'radio' || (e && !isFinite(e.duration) && e.readyState > 0)))
  return {
    cur,
    playing,
    time: usingBlob ? (e ? e.currentTime : 0) : isSynth ? (synth?.elapsed || 0) : (e ? e.currentTime : 0),
    dur: isSynth ? 0 : (e && isFinite(e.duration) ? e.duration : 0),
    rate,
    vol: getVol(),
    live,
    isSynth,
    error: lastError,
    sleepLeft: sleepAt ? Math.max(0, Math.round((sleepAt - Date.now()) / 1000)) : 0,
    buffering: !isSynth && Boolean(e && !e.paused && e.readyState < 3),
  }
}

export function usePlayer() {
  const [, t] = useState(0)
  useEffect(() => subscribe(() => t((n) => n + 1)), [])
  return snap()
}
