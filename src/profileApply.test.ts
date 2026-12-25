import test from 'node:test'
import assert from 'node:assert/strict'
import { empty } from './store'
import { applyMasterProfile, buildProfileAiSnapshot } from './profileApply'
import { SEED_PRODUCTS } from './profile'

test('applyMasterProfile never deletes or overwrites existing user records', () => {
  let seq = 0
  const state = {
    ...empty,
    tasks: [{ id: 't1', title: 'کار من', cat: 'پزشکی', date: '2026-01-01', mins: 30, prio: 1 as const, done: false }],
    products: [
      { id: 'p1', name: 'ضدآفتاب بیوتی آو جوسان', brand: 'BOJ', cat: 'ضدآفتاب', skin: 'چرب', actives: '', howto: 'صبح', fav: true, notes: 'شخصی من' },
    ],
    life: { ...empty.life, name: 'رویا جان' },
  }

  const { next, summary } = applyMasterProfile(state, () => `id_${++seq}`)

  assert.equal(next.life.name, 'رویا جان')
  assert.equal(next.tasks.length, 1)
  assert.equal(next.tasks[0].title, 'کار من')
  // Existing BOJ sunscreen was preserved with fav:true & personal note, not duplicated
  const boj = next.products.filter((p) => p.name === 'ضدآفتاب بیوتی آو جوسان')
  assert.equal(boj.length, 1)
  assert.equal(boj[0].fav, true)
  assert.equal(boj[0].notes, 'شخصی من')
  assert.equal(summary.addedProducts, SEED_PRODUCTS.length - 1)
})

test('applyMasterProfile is idempotent on repeated calls and includes no The Ordinary', () => {
  let seq = 0
  const first = applyMasterProfile(empty, () => `id_${++seq}`)
  const second = applyMasterProfile(first.next, () => `id_${++seq}`)

  assert.equal(second.summary.addedGoals, 0)
  assert.equal(second.summary.addedHabits, 0)
  assert.equal(second.summary.addedProducts, 0)
  assert.equal(second.summary.addedLists, 0)
  assert.equal(
    first.next.products.some((p) => /the ordinary/i.test(`${p.name} ${p.brand}`)),
    false,
  )
})

test('buildProfileAiSnapshot treats historical metrics as unconfirmed when missing', () => {
  const { next } = applyMasterProfile(empty, () => 'x')
  const snap = buildProfileAiSnapshot(next)
  assert.equal(snap.preferredName, 'رویا')
  assert.ok(String(snap.currentWeightKg).includes('unconfirmed'))
  assert.ok(snap.unconfirmedHistoricalItems.length >= 3)
  assert.ok(snap.skinProfile.includes('avoid The Ordinary'))
})
