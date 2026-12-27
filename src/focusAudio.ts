import {
  renderAmbientWav,
  renderChimeWav,
  renderPageFlipWav,
  wavBufferToUrl,
} from './wavSynth'

export type AmbTrackId = 'rain' | 'wind' | 'fire' | 'cafe' | 'lofi' | 'purr'

export const AMB_TRACKS: { id: AmbTrackId; icon: string; label: string; desc: string }[] = [
  { id: 'rain', icon: '🌧️', label: 'باران', desc: 'باران نرم روی شیشهٔ پنجره' },
  { id: 'wind', icon: '🍃', label: 'باد ملایم', desc: 'نسیم آرام میان شاخه‌ها' },
  { id: 'fire', icon: '🔥', label: 'شومینه', desc: 'گرما و صدای ملایم هیزم' },
  { id: 'cafe', icon: '☕', label: 'کافهٔ دنج', desc: 'زمزمهٔ گرم محیط مطالعه' },
  { id: 'lofi', icon: '🌙', label: 'لو-فای شبانه', desc: 'آکوردهای آرامش‌بخش پیانو' },
  { id: 'purr', icon: '🐱', label: 'خرخر گربه', desc: 'آوای آرام گربهٔ کنار میز' },
]

function enableMediaPlaybackSession() {
  try {
    const nav = navigator as unknown as { audioSession?: { type: string } }
    if (nav.audioSession && nav.audioSession.type !== 'playback') {
      nav.audioSession.type = 'playback'
    }
  } catch {}
}

// Real recorded public-domain / CC0 ambient loops stored in public/audio/
const REAL_AUDIO_SRC: Record<AmbTrackId, string> = {
  rain: 'audio/amb-rain.mp3',
  wind: 'audio/amb-wind.mp3',
  fire: 'audio/amb-fire.mp3',
  cafe: 'audio/amb-cafe.mp3',
  lofi: 'audio/amb-lofi.mp3',
  purr: 'audio/amb-purr.mp3',
}

// Per-track volume trim so mixing real recordings together stays warm and balanced
const TRACK_TRIM: Record<AmbTrackId, number> = {
  rain: 0.78,
  wind: 0.72,
  fire: 0.80,
  cafe: 0.65,
  lofi: 0.62,
  purr: 0.84,
}

// Cache generated fallback WAV Blob URLs across component remounts
const sharedWavUrls: Partial<Record<AmbTrackId | 'chime' | 'pageFlip', string>> = {}

function getWavUrl(key: AmbTrackId | 'chime' | 'pageFlip'): string | null {
  if (sharedWavUrls[key]) return sharedWavUrls[key]!
  try {
    const buf =
      key === 'chime'
        ? renderChimeWav(22050)
        : key === 'pageFlip'
          ? renderPageFlipWav(22050)
          : renderAmbientWav(key, 22050)
    const url = wavBufferToUrl(buf)
    if (url) sharedWavUrls[key] = url
    return url
  } catch {
    return null
  }
}

export class FocusAudioEngine {
  private els: Partial<Record<AmbTrackId, HTMLAudioElement>> = {}
  private fellBack: Partial<Record<AmbTrackId, boolean>> = {}
  private state: AudioContextState | 'unavailable' = 'suspended'
  private disposed = false
  private onStateChange?: (state: AudioContextState | 'unavailable') => void
  private volumes: Record<AmbTrackId, number> = {
    rain: 0,
    wind: 0,
    fire: 0,
    cafe: 0,
    lofi: 0,
    purr: 0,
  }
  private muted = false

  constructor(onStateChange?: (state: AudioContextState | 'unavailable') => void) {
    this.onStateChange = onStateChange
  }

  getState(): AudioContextState | 'unavailable' {
    return this.state
  }

  private setState(next: AudioContextState | 'unavailable') {
    if (this.state === next) return
    this.state = next
    this.onStateChange?.(next)
  }

  private ensureEl(id: AmbTrackId): HTMLAudioElement | null {
    if (this.disposed || typeof Audio === 'undefined') return null
    const existing = this.els[id]
    if (existing) return existing
    const el = new Audio(REAL_AUDIO_SRC[id])
    el.loop = true
    el.preload = 'auto'
    el.setAttribute('playsinline', '')
    el.volume = this.muted ? 0 : Math.min(1, this.volumes[id] * TRACK_TRIM[id])
    el.addEventListener('playing', () => {
      if (!this.disposed) this.setState('running')
    })
    el.addEventListener('error', () => {
      if (this.disposed || this.fellBack[id]) return
      this.fellBack[id] = true
      const fallbackUrl = getWavUrl(id)
      if (!fallbackUrl) return
      el.src = fallbackUrl
      el.load()
      if (!this.muted && this.volumes[id] > 0.02) {
        void el.play().catch(() => {})
      }
    })
    this.els[id] = el
    return el
  }

  private syncTrackPlayback(id: AmbTrackId) {
    if (this.disposed) return
    const v = this.volumes[id]
    const shouldPlay = !this.muted && v > 0.02
    const el = this.els[id] || (shouldPlay ? this.ensureEl(id) : null)
    if (!el) return
    el.volume = this.muted ? 0 : Math.min(1, v * TRACK_TRIM[id])
    if (!shouldPlay) {
      if (!el.paused) el.pause()
      return
    }
    if (el.paused) {
      const p = el.play()
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (!this.disposed) this.setState('running')
        }).catch(() => {
          if (!this.disposed) this.setState('suspended')
        })
      }
    } else {
      this.setState('running')
    }
  }

  /**
   * Unlocks and starts all active HTML5 <audio> tracks.
   * Safe on iOS Safari (media playback channel), Android Chrome, desktop browsers, iframes, and offline GitHub Pages.
   */
  unlock() {
    if (this.disposed) return
    enableMediaPlaybackSession()
    const ids = Object.keys(this.volumes) as AmbTrackId[]
    const anyActive = ids.some((id) => this.volumes[id] > 0.02)
    if (!anyActive || this.muted) {
      return
    }
    ids.forEach((id) => {
      if (this.volumes[id] > 0.02) {
        this.syncTrackPlayback(id)
      }
    })
  }

  resume() {
    this.unlock()
  }

  /**
   * Stores initial track volume without calling play() outside a user gesture.
   */
  primeVolume(id: AmbTrackId, vol: number) {
    this.volumes[id] = Math.max(0, Math.min(1, vol))
    const el = this.els[id]
    if (el) {
      el.volume = this.muted ? 0 : Math.min(1, this.volumes[id] * TRACK_TRIM[id])
    }
  }

  setVolume(id: AmbTrackId, vol: number) {
    const v = Math.max(0, Math.min(1, vol))
    this.volumes[id] = v
    enableMediaPlaybackSession()
    this.syncTrackPlayback(id)
    if (v <= 0.02 && !Object.values(this.volumes).some((x) => x > 0.02)) {
      this.setState('suspended')
    }
  }

  setMuted(m: boolean) {
    this.muted = m
    enableMediaPlaybackSession()
    ;(Object.keys(this.volumes) as AmbTrackId[]).forEach((id) => {
      const el = this.els[id]
      if (m) {
        if (el) {
          el.volume = 0
          el.pause()
        }
      } else if (this.volumes[id] > 0.02) {
        this.syncTrackPlayback(id)
      }
    })
  }

  chime() {
    if (this.disposed || this.muted || typeof Audio === 'undefined') return
    enableMediaPlaybackSession()
    const url = getWavUrl('chime')
    if (!url) return
    const el = new Audio(url)
    el.setAttribute('playsinline', '')
    el.volume = 0.65
    void el.play().catch(() => {})
  }

  pageFlip() {
    if (this.disposed || this.muted || typeof Audio === 'undefined') return
    const url = getWavUrl('pageFlip')
    if (!url) return
    const el = new Audio(url)
    el.setAttribute('playsinline', '')
    el.volume = 0.42
    void el.play().catch(() => {})
  }

  dispose() {
    this.disposed = true
    ;(Object.keys(this.els) as AmbTrackId[]).forEach((id) => {
      const el = this.els[id]
      if (el) {
        el.pause()
        el.removeAttribute('src')
        el.load()
      }
    })
    this.els = {}
  }
}
