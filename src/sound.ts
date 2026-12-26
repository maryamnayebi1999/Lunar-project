import { renderBlipWav, renderSoftPadWav, wavBufferToUrl } from './wavSynth'

const KEY = 'lunar-sound'
let padEl: HTMLAudioElement | null = null
let padUrl: string | null = null
const blipUrlCache = new Map<number, string>()

function enablePlayback() {
  try {
    const nav = navigator as unknown as { audioSession?: { type: string } }
    if (nav.audioSession && nav.audioSession.type !== 'playback') {
      nav.audioSession.type = 'playback'
    }
  } catch {}
}

// Enabled by default for fresh visitors while honoring explicit mute ('0')
export const soundPref = () => {
  try {
    return localStorage.getItem(KEY) !== '0'
  } catch {
    return true
  }
}

export function setSound(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? '1' : '0')
  } catch {}
  if (!on) {
    if (padEl) {
      padEl.pause()
    }
    return
  }
  enablePlayback()
  if (typeof Audio === 'undefined') return
  try {
    if (!padUrl) {
      padUrl = wavBufferToUrl(renderSoftPadWav(22050))
    }
    if (!padUrl) return
    if (!padEl) {
      const el = new Audio(padUrl)
      el.loop = true
      el.preload = 'auto'
      el.setAttribute('playsinline', '')
      el.volume = 0.07
      padEl = el
    }
    void padEl.play().catch(() => {})
  } catch {}
}

export function blip(f = 660) {
  if (!soundPref() || typeof Audio === 'undefined') return
  enablePlayback()
  const rounded = Math.round(f / 40) * 40
  let url = blipUrlCache.get(rounded) || null
  if (!url) {
    try {
      url = wavBufferToUrl(renderBlipWav(rounded, 22050))
      if (url) blipUrlCache.set(rounded, url)
    } catch {
      return
    }
  }
  if (!url) return
  try {
    const el = new Audio(url)
    el.setAttribute('playsinline', '')
    el.volume = 0.34
    void el.play().catch(() => {})
  } catch {}
}
