import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BUCKET_FIELDS,
  BUCKET_KEYS,
  applyBucketData,
  computeBucketHash,
  extractBucketData,
  isBucketPopulated,
  mergeBucketData,
  prepareBucketForCloud,
  reconcileBucket,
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

test('computeBucketHash ignores undefined differences and object key order', () => {
  const h1 = computeBucketHash({ a: 1, b: undefined, nested: { x: 1, y: 2 } })
  const h2 = computeBucketHash({ nested: { y: 2, x: 1 }, a: 1 })
  assert.equal(h1, h2)
  assert.equal(isBucketPopulated(extractBucketData(empty, 'books'), 'books'), false)
  assert.equal(
    isBucketPopulated({ books: [{ id: 'b1', title: 'شازده کوچولو' }] }, 'books'),
    true
  )
  assert.equal(sanitizeDeviceId('my phone/tab!@#123'), 'myphonetab123')
})

test('reconcileBucket NEVER overwrites offline edits when remote is unchanged (even when remoteTs === syncedTs)', () => {
  const syncedData = { tasks: [{ id: 't1', title: 'قدیمی' }], reminders: [], habits: [] }
  const offlineEditedData = {
    tasks: [
      { id: 't1', title: 'قدیمی' },
      { id: 't2', title: 'کار آفلاین جدید' },
    ],
    reminders: [],
    habits: [],
  }
  const syncedHash = computeBucketHash(syncedData)
  const localHash = computeBucketHash(offlineEditedData)

  const res = reconcileBucket({
    bucket: 'tasks',
    localData: offlineEditedData,
    localHash,
    localPop: true,
    dirtyAt: 2000,
    syncedHash,
    syncedTs: 1000,
    remoteData: syncedData,
    remoteHash: syncedHash,
    remoteTs: 1000, // Previously remoteTs >= localTs (1000 >= 1000) overwrote offline edits!
    now: 3000,
  })

  assert.equal(res.action, 'push')
  if (res.action === 'push') {
    assert.equal((res.data.tasks as unknown[]).length, 2)
    assert.ok(res.ts > 1000)
  }
})

test('reconcileBucket preserves offline edits across reloads even if dirtyAt flag was lost', () => {
  const syncedData = { dayNotes: { '2026-12-27': 'یادداشت قبل' }, notified: {}, hot: {} }
  const localEditedData = { dayNotes: { '2026-12-27': 'یادداشت آفلاین ویرایش‌شده' }, notified: {}, hot: {} }
  const syncedHash = computeBucketHash(syncedData)
  const localHash = computeBucketHash(localEditedData)

  const res = reconcileBucket({
    bucket: 'notes',
    localData: localEditedData,
    localHash,
    localPop: true,
    dirtyAt: 0, // even without explicit dirty timestamp, localHash !== syncedHash proves local divergence
    syncedHash,
    syncedTs: 1000,
    remoteData: syncedData,
    remoteHash: syncedHash,
    remoteTs: 1000,
    now: 3000,
  })

  assert.equal(res.action, 'push')
})

test('reconcileBucket preserves offline deletion of all items instead of resurrecting remote data', () => {
  const syncedData = { tasks: [{ id: 't1', title: 'حذف‌شده' }], reminders: [], habits: [] }
  const deletedAllLocal = { tasks: [], reminders: [], habits: [] }
  const syncedHash = computeBucketHash(syncedData)
  const localHash = computeBucketHash(deletedAllLocal)

  const res = reconcileBucket({
    bucket: 'tasks',
    localData: deletedAllLocal,
    localHash,
    localPop: false,
    dirtyAt: 2500,
    syncedHash,
    syncedTs: 1000,
    remoteData: syncedData,
    remoteHash: syncedHash,
    remoteTs: 1000,
    now: 3000,
  })

  assert.equal(res.action, 'push')
  if (res.action === 'push') {
    assert.equal((res.data.tasks as unknown[]).length, 0)
  }
})

test('reconcileBucket merges safely when BOTH local offline device and another device edited the same bucket', () => {
  const baseData = { tasks: [{ id: 't0', title: 'مشترک' }], reminders: [], habits: [] }
  const offlineLocalData = {
    tasks: [
      { id: 't0', title: 'مشترک' },
      { id: 't-phone', title: 'کار آفلاین گوشی' },
    ],
    reminders: [],
    habits: [],
  }
  const remoteNewData = {
    tasks: [
      { id: 't0', title: 'مشترک' },
      { id: 't-laptop', title: 'کار لپ‌تاپ' },
    ],
    reminders: [],
    habits: [],
  }

  const res = reconcileBucket({
    bucket: 'tasks',
    localData: offlineLocalData,
    localHash: computeBucketHash(offlineLocalData),
    localPop: true,
    dirtyAt: 2200,
    syncedHash: computeBucketHash(baseData),
    syncedTs: 1000,
    remoteData: remoteNewData,
    remoteHash: computeBucketHash(remoteNewData),
    remoteTs: 2100,
    now: 3000,
  })

  assert.equal(res.action, 'merge')
  if (res.action === 'merge') {
    const titles = (res.data.tasks as Array<{ title: string }>).map((t) => t.title)
    assert.deepEqual(titles, ['مشترک', 'کار آفلاین گوشی', 'کار لپ‌تاپ'])
  }
})

test('reconcileBucket merges pre-login offline data with existing cloud data instead of wiping it', () => {
  const preLoginLocal = {
    txs: [{ id: 'tx-off', date: '2026-12-27', type: 'out', amount: 150000, cat: 'خوراک', note: 'خرید آفلاین' }],
    budgets: {},
    savings: [],
    subs: [],
    debts: [],
    loans: [],
    finCats: [],
  }
  const cloudExisting = {
    txs: [{ id: 'tx-cloud', date: '2026-12-26', type: 'in', amount: 5000000, cat: 'درآمد', note: 'حقوق' }],
    budgets: { خوراک: 2000000 },
    savings: [],
    subs: [],
    debts: [],
    loans: [],
    finCats: [],
  }

  const res = reconcileBucket({
    bucket: 'finance',
    localData: preLoginLocal,
    localHash: computeBucketHash(preLoginLocal),
    localPop: true,
    localIsDefault: false,
    dirtyAt: 0,
    syncedHash: undefined,
    syncedTs: 0,
    remoteData: cloudExisting,
    remoteHash: computeBucketHash(cloudExisting),
    remoteTs: 1500,
    now: 3000,
  })

  assert.equal(res.action, 'merge')
  if (res.action === 'merge') {
    const ids = (res.data.txs as Array<{ id: string }>).map((t) => t.id)
    assert.deepEqual(ids, ['tx-off', 'tx-cloud'])
    assert.equal((res.data.budgets as Record<string, number>)['خوراک'], 2000000)
  }
})

test('reconcileBucket pulls untouched fresh device defaults from cloud instead of overwriting cloud', () => {
  const defaultFinance = extractBucketData(empty, 'finance')
  const cloudFinance = {
    ...defaultFinance,
    txs: [{ id: 'tx1', date: '2026-12-27', type: 'out', amount: 90000, cat: 'حمل‌ونقل', note: 'تاکسی' }],
  }

  const res = reconcileBucket({
    bucket: 'finance',
    localData: defaultFinance,
    localHash: computeBucketHash(defaultFinance),
    localPop: true, // finCats has default items
    localIsDefault: true,
    dirtyAt: 0,
    syncedHash: undefined,
    syncedTs: 0,
    remoteData: cloudFinance,
    remoteHash: computeBucketHash(cloudFinance),
    remoteTs: 1500,
    now: 3000,
  })

  assert.equal(res.action, 'pull')
})

test('reconcileBucket pulls newer remote updates when local state has no offline changes', () => {
  const syncedData = { media: [{ id: 'm1', title: 'فیلم ۱' }] }
  const newerRemote = { media: [{ id: 'm1', title: 'فیلم ۱' }, { id: 'm2', title: 'سریال جدید' }] }
  const syncedHash = computeBucketHash(syncedData)

  const res = reconcileBucket({
    bucket: 'media',
    localData: syncedData,
    localHash: syncedHash,
    localPop: true,
    dirtyAt: 0,
    syncedHash,
    syncedTs: 1000,
    remoteData: newerRemote,
    remoteHash: computeBucketHash(newerRemote),
    remoteTs: 2000,
    now: 3000,
  })

  assert.equal(res.action, 'pull')
})

test('mergeBucketData combines nested wellness, readLog, and lists without data loss', () => {
  const mergedBooks = mergeBucketData(
    'books',
    { books: [{ id: 'b1', title: 'کتاب ۱' }], readLog: { '2026-12-27': 45 } },
    { books: [{ id: 'b2', title: 'کتاب ۲' }], readLog: { '2026-12-27': 30, '2026-12-26': 20 } }
  )
  assert.equal((mergedBooks.books as unknown[]).length, 2)
  assert.deepEqual(mergedBooks.readLog, { '2026-12-27': 45, '2026-12-26': 20 })
})
