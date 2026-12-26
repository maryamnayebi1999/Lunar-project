import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  WavAmbId,
  renderAmbientWav,
  renderBlipWav,
  renderChimeWav,
  renderMusicTrackWav,
  renderPageFlipWav,
  renderSoftPadWav,
} from './wavSynth'

function inspectWav(buf: ArrayBuffer) {
  const view = new DataView(buf)
  const magic = String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3))
  const wave = String.fromCharCode(view.getUint8(8), view.getUint8(9), view.getUint8(10), view.getUint8(11))
  const dataBytes = view.getUint32(40, true)
  const samples = dataBytes / 2
  let sumSq = 0
  let maxAbs = 0
  for (let i = 0; i < samples; i++) {
    const s = view.getInt16(44 + i * 2, true) / 32767
    sumSq += s * s
    const a = Math.abs(s)
    if (a > maxAbs) maxAbs = a
  }
  const rms = Math.sqrt(sumSq / Math.max(1, samples))
  return { magic, wave, dataBytes, samples, rms, maxAbs }
}

describe('wavSynth', () => {
  it('generates valid, clearly audible PCM WAV loops for every ambient track', () => {
    const ids: WavAmbId[] = ['rain', 'wind', 'fire', 'cafe', 'lofi', 'purr']
    for (const id of ids) {
      const stats = inspectWav(renderAmbientWav(id, 11025))
      assert.equal(stats.magic, 'RIFF')
      assert.equal(stats.wave, 'WAVE')
      assert.ok(stats.samples > 11025, `${id} should be longer than 1s`)
      assert.ok(stats.maxAbs > 0.5, `${id} peak amplitude must be clearly audible`)
      assert.ok(stats.rms > 0.05, `${id} RMS loudness must be audible`)
    }
  })

  it('generates valid audible loops for built-in LUNAR music tracks', () => {
    const ids = [
      'synth:academia-piano',
      'synth:celestial-moon',
      'synth:lofi-cafe',
      'synth:gamma-study',
      'synth:observatory-harp',
      'synth:rose-dusk',
    ]
    for (const id of ids) {
      const stats = inspectWav(renderMusicTrackWav(id, 11025))
      assert.equal(stats.magic, 'RIFF')
      assert.equal(stats.wave, 'WAVE')
      assert.ok(stats.rms > 0.08, `${id} RMS must be audible`)
      assert.ok(stats.maxAbs > 0.6, `${id} peak must be audible`)
    }
  })

  it('generates crisp chime, pageFlip, blip, and softPad WAV effects', () => {
    for (const buf of [renderChimeWav(11025), renderPageFlipWav(11025), renderBlipWav(740, 11025), renderSoftPadWav(11025)]) {
      const stats = inspectWav(buf)
      assert.equal(stats.magic, 'RIFF')
      assert.equal(stats.wave, 'WAVE')
      assert.ok(stats.maxAbs > 0.35)
    }
  })
})
