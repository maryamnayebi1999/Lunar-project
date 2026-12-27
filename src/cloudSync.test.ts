import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BUCKET_FIELDS,
  BUCKET_KEYS,
  applyBucketData,
  computeBucketHash,
  extractBucketData,
  isBucketPopulated,
  prepareBucketForCloud,
  sanitizeDeviceId,
  stripUndefined,
} from './cloudSync'
import { empty, type State } from './store'

test('BUCKET_FIELDS covers every single key of State exactly once', () => {
  const stateKeys = Object.keys(empty).sort()
  const mappedKeys: string[] = []
  for (const bk of BUCKET_KEYS) {
    mappedKeys.push(...BUCKET_FIELDS[bk])
  }
  assert.equal(mappedKeys.length, new Set(mappedKeys).size, 'duplicate State key across buckets')
  assert.deepEqual([...mappedKeys].sort(), stateKeys)
})

test('stripUndefined removes undefined object properties and array slots cleanly', () => {
  const cleaned = stripUndefined({
    a: 1,
    b: undefined,
    nested: { ok: 'yes', drop: undefined },
    arr: [1, undefined, { x: 2, y: undefined }],
  })
  assert.deepEqual(cleaned, {
    a: 1,
    nested: { ok: 'yes' },
    arr: [1, { x: 2 }],
  })
})

test('extractBucketData and applyBucketData round-trip planner slices accurately', () => {
  const sample: State = {
    ...empty,
    tasks: [
      { id: 't1', title: 'مطالعه', cat: 'پزشکی', date: '2026-12-27', mins: 45, prio: 1, done: false, repeat: 'none' },
    ],
    lists: [
      { id: 'l1', title: 'خرید', emoji: '🛒', items: [{ id: 'i1', text: 'گوجه', done: false }] },
    ],
  }
  const tasksSlice = extractBucketData(sample, 'tasks')
  assert.equal((tasksSlice.tasks as unknown[]).length, 1)
  const merged = applyBucketData(empty, 'tasks', tasksSlice)
  assert.equal(merged.tasks[0].title, 'مطالعه')
  assert.equal(merged.lists.length, 0)
})

test('prepareBucketForCloud scrubs oversized base64 images while preserving metadata', () => {
  const hugeImg = 'data:image/jpeg;base64,' + 'A'.repeat(450_000)
  const res = prepareBucketForCloud({
    wardrobe: [
      { id: 'w1', name: 'کت مشکی', img: hugeImg },
    ],
  })
  assert.equal(res.trimmed, true)
  assert.equal(res.tooLarge, false)
  const row = (res.data.wardrobe as Array<{ name: string; img: string }>)[0]
  assert.equal(row.name, 'کت مشکی')
  assert.equal(row.img, '')
})

test('computeBucketHash ignores undefined differences and isBucketPopulated detects data', () => {
  const h1 = computeBucketHash({ a: 1, b: undefined })
  const h2 = computeBucketHash({ a: 1 })
  assert.equal(h1, h2)
  assert.equal(isBucketPopulated(extractBucketData(empty, 'books'), 'books'), false)
  assert.equal(
    isBucketPopulated({ books: [{ id: 'b1', title: 'شازده کوچولو' }] }, 'books'),
    true
  )
  assert.equal(sanitizeDeviceId('my phone/tab!@#123'), 'myphonetab123')
})
