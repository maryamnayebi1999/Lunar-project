import test from 'node:test'
import assert from 'node:assert/strict'
import { BEAUTY_CATALOG, isForbiddenBrand, searchBeautyCatalog } from './beautyCatalog'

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
