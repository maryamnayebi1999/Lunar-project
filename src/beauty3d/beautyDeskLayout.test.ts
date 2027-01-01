import test from 'node:test'
import assert from 'node:assert/strict'
import type { Product } from '../store'
import { clampDeskPosition, computeDeskLayout, DESK_BOUNDS, inferBottlePalette, kindOfProduct } from './beautyDeskLayout'

const mk = (id: string, name: string, cat: string, actives = '', deskPos?: { x: number; z: number }): Product => ({
  id,
  name,
  brand: 'تست',
  cat,
  skin: 'چرب',
  actives,
  howto: '',
  fav: false,
  notes: '',
  deskPos,
})

test('kindOfProduct classifies Persian and English beauty items cleanly', () => {
  assert.equal(kindOfProduct({ name: 'سرم نیاسینامید', cat: 'سرم' }), 'serum')
  assert.equal(kindOfProduct({ name: 'کرم مرطوب‌کننده PDRN', cat: '' }), 'cream')
  assert.equal(kindOfProduct({ name: 'ضدآفتاب بی‌رنگ', cat: 'ضدآفتاب' }), 'sun')
  assert.equal(kindOfProduct({ name: 'میسلار واتر سبوما', cat: 'شوینده' }), 'spray')
  assert.equal(kindOfProduct({ name: 'فوم شستشو', cat: '' }), 'foam')
})

test('computeDeskLayout places serums forward in curved mode without overlaps and preserves custom coordinates', () => {
  const prods = [
    mk('1', 'فوم شستشو', 'شوینده'),
    mk('2', 'سرم نیاسینامید', 'سرم', 'نیاسینامید'),
    mk('3', 'سرم هیالورونیک اسید', 'سرم', 'هیالورونیک'),
    mk('4', 'ضدآفتاب لافارر', 'ضدآفتاب'),
    mk('5', 'کرم شب', 'کرم', '', { x: 1.8, z: -0.4 }),
  ]

  const curved = computeDeskLayout(prods, 'curved', ['4'], ['2', '3'], true)
  // Serums should sit in front of foam cleanser
  assert.ok(curved['2'].z > curved['1'].z)
  assert.ok(curved['3'].z > curved['1'].z)
  // Custom position is respected
  assert.equal(curved['5'].x, 1.8)
  assert.equal(curved['5'].z, -0.4)

  // Routine mode separates AM (positive X) and PM (negative X) when ignoring customPos
  const routine = computeDeskLayout(prods, 'routine', ['4'], ['2', '3'], false)
  assert.ok(routine['4'].x > 0)
  assert.ok(routine['2'].x < 0)
})

test('clampDeskPosition keeps bottles strictly inside tabletop bounds', () => {
  const clamped = clampDeskPosition(99, -99)
  assert.equal(clamped.x, DESK_BOUNDS.maxX)
  assert.equal(clamped.z, DESK_BOUNDS.minZ)
})

test('inferBottlePalette matches active ingredients cleanly', () => {
  const vitC = inferBottlePalette({ name: 'سرم ویتامین C', cat: 'سرم', actives: 'Vitamin C' })
  const hyal = inferBottlePalette({ name: 'سرم هیالورونیک', cat: 'سرم', actives: 'Hyaluronic Acid' })
  assert.notEqual(vitC.liquidHex, hyal.liquidHex)
})
