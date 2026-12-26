import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { computeStoragePct, estimateStringBytes, formatBytes, shouldMirrorLocal } from './idbStore'

describe('idbStore helpers', () => {
  it('formats byte sizes cleanly across B, KB, MB, and GB', () => {
    assert.equal(formatBytes(0), '۰ B')
    assert.equal(formatBytes(512), '512 B')
    assert.equal(formatBytes(2048), '2.0 KB')
    assert.equal(formatBytes(5 * 1024 * 1024), '5.0 MB')
    assert.equal(formatBytes(2 * 1024 * 1024 * 1024), '2.00 GB')
  })

  it('guards localStorage mirroring so huge IndexedDB states never trigger quota alerts', () => {
    assert.equal(shouldMirrorLocal(''), false)
    assert.equal(shouldMirrorLocal('{"books":[]}'), true)
    assert.equal(shouldMirrorLocal('a'.repeat(4_000_000)), false)
  })

  it('estimates UTF-16 bytes and clamps storage percentage safely', () => {
    assert.equal(estimateStringBytes('abcd'), 8)
    assert.equal(computeStoragePct(50, 200), 25)
    assert.equal(computeStoragePct(500, 100), 100)
    assert.equal(computeStoragePct(10, 0), 0)
  })
})
