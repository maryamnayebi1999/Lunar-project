import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BUILT_IN_TRACKS,
  isSynthSrc,
  mergePlaylist,
  pickPlayableFallback,
  stepQueueIndex,
} from './musicQueue'

test('BUILT_IN_TRACKS are all non-empty synth tracks', () => {
  assert.ok(BUILT_IN_TRACKS.length >= 4)
  for (const t of BUILT_IN_TRACKS) {
    assert.ok(isSynthSrc(t.src))
    assert.ok(t.title.length > 0)
  }
})

test('mergePlaylist deduplicates and guarantees playable built-in fallback', () => {
  const merged = mergePlaylist(
    [
      { title: 'Drone Zone', src: 'https://ice.somafm.com/dronezone', kind: 'radio' },
      { title: 'Local Track', src: 'audio/calm.mp3', kind: 'track' },
    ],
    [{ title: 'Custom', src: 'https://example.com/a.mp3', kind: 'track' }],
  )
  assert.equal(merged[0].src, 'audio/calm.mp3')
  assert.equal(merged[1].src, 'https://example.com/a.mp3')
  assert.ok(merged.some((t) => t.src === 'synth:academia-piano'))
  assert.equal(merged.filter((t) => t.src === 'https://ice.somafm.com/dronezone').length, 1)
})

test('stepQueueIndex wraps forward and backward safely', () => {
  assert.equal(stepQueueIndex(0, 6, -1), 5)
  assert.equal(stepQueueIndex(5, 6, 1), 0)
  assert.equal(stepQueueIndex(2, 6, 2), 4)
  assert.equal(stepQueueIndex(0, 0, 1), 0)
})

test('pickPlayableFallback selects a synth track avoiding failed source', () => {
  const fb = pickPlayableFallback(
    [{ title: 'Broken Radio', src: 'https://ice.somafm.com/lush', kind: 'radio' }, ...BUILT_IN_TRACKS],
    'https://ice.somafm.com/lush',
  )
  assert.ok(fb)
  assert.ok(isSynthSrc(fb.src))
})
