import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BEAUTY_CATALOG,
  buildLocalBeautyRoutine,
  checkLocalRoutineInteractions,
  isForbiddenBrand,
  recommendLocalBeautyProducts,
  searchBeautyCatalog,
} from './beautyCatalog'

test('beauty catalog contains Iranian and international brands and ZERO The Ordinary', () => {
  const iranian = BEAUTY_CATALOG.filter((p) => p.origin === 'iran')
  const intl = BEAUTY_CATALOG.filter((p) => p.origin === 'intl')
  assert.ok(iranian.length >= 25, `expected >= 25 Iranian products, got ${iranian.length}`)
  assert.ok(intl.length >= 20, `expected >= 20 intl products, got ${intl.length}`)
  for (const item of BEAUTY_CATALOG) {
    assert.equal(
      isForbiddenBrand(`${item.name} ${item.brand}`),
      false,
      `Forbidden brand found: ${item.brand} ${item.name}`
    )
  }
})

test('Persian queries return Iranian pharmacy brands and international hits', () => {
  const laf = searchBeautyCatalog('ضدآفتاب لافارر')
  assert.ok(laf.length >= 1)
  assert.ok(laf[0].brand.includes('لافارر'))

  const niacin = searchBeautyCatalog('سرم نیاسینامید')
  assert.ok(niacin.length >= 3)
  assert.ok(niacin.some((p) => p.origin === 'iran'))
  assert.ok(niacin.some((p) => p.origin === 'intl'))

  const hair = searchBeautyCatalog('دکلره مو', 'iran')
  assert.ok(hair.length >= 2)
  assert.ok(hair.every((p) => p.origin === 'iran'))

  assert.deepEqual(searchBeautyCatalog('the ordinary'), [])
  const mixed = searchBeautyCatalog('the ordinary niacinamide')
  assert.ok(mixed.every((p) => !isForbiddenBrand(`${p.name} ${p.brand}`)))
})

test('local beauty routine builder creates complete AM/PM routine without The Ordinary', () => {
  const irRoutine = buildLocalBeautyRoutine('چرب و مستعد جوش', 'iran', [])
  assert.ok(irRoutine.am.length >= 3, 'AM routine should have at least 3 steps')
  assert.ok(irRoutine.pm.length >= 3, 'PM routine should have at least 3 steps')
  assert.ok(irRoutine.weeklyTips.length >= 2)
  for (const step of [...irRoutine.am, ...irRoutine.pm]) {
    assert.equal(isForbiddenBrand(`${step.name} ${step.brand}`), false)
  }
})

test('local beauty recommender and interaction checker handle Persian products cleanly', () => {
  const rec = recommendLocalBeautyProducts('سرم ضدلک', 'چرب', 'all', [], 5)
  assert.ok(rec.recommendations.length >= 3)
  assert.ok(rec.recommendations.every((p) => !isForbiddenBrand(`${p.name} ${p.brand}`)))

  const warning = checkLocalRoutineInteractions(['آداپالن ۰.۱٪', 'سرم سالیسیلیک اسید', 'ویتامین C'])
  assert.ok(warning.includes('تداخل مهم'))
  assert.ok(warning.includes('تفکیک زمان'))
  assert.ok(warning.includes('ضدآفتاب'))
})
