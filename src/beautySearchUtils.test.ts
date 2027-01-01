import test from 'node:test'
import assert from 'node:assert/strict'
import {
  computeBeautySourceStats,
  dedupeAndFilterBeautyItems,
  matchMakeupProductType,
  safeHttpsUrl,
  type BeautySearchItem,
} from './beautySearchUtils'
import { BEAUTY_CATALOG, searchBeautyCatalog } from './beautyCatalog'

test('dedupeAndFilterBeautyItems merges richer fields across sources and blocks The Ordinary', () => {
  const raw: BeautySearchItem[] = [
    {
      name: 'Niacinamide Serum',
      brand: 'BrandA',
      cat: 'سرم',
      skin: 'چرب',
      actives: 'Niacinamide 10%',
      howto: 'شب‌ها',
      origin: 'iran',
      src: 'بانک تخصصی',
      sourceId: 'catalog',
    },
    {
      name: 'Niacinamide Serum',
      brand: 'BrandA',
      cat: '',
      skin: '',
      actives: '',
      howto: '',
      img: 'https://example.com/bottle.jpg',
      url: 'https://example.com/p',
      origin: 'iran',
      src: 'Open Beauty Facts',
      sourceId: 'obf',
    },
    {
      name: 'Niacinamide 10% + Zinc 1%',
      brand: 'The Ordinary',
      cat: 'سرم',
      skin: 'چرب',
      actives: 'Niacinamide',
      howto: '',
      origin: 'intl',
      src: 'هوش مصنوعی + وب',
      sourceId: 'ai',
      aiPowered: true,
    },
    {
      name: 'سرم دی اوردینری نیاسینامید',
      brand: 'اوردینری',
      cat: 'سرم',
      skin: 'چرب',
      actives: '',
      howto: '',
      origin: 'intl',
      src: 'Open Beauty Facts',
      sourceId: 'obf',
    },
  ]

  const merged = dedupeAndFilterBeautyItems(raw, 'all', 'all', 20)
  assert.equal(merged.length, 1)
  assert.equal(merged[0].name, 'Niacinamide Serum')
  assert.equal(merged[0].actives, 'Niacinamide 10%')
  assert.equal(merged[0].img, 'https://example.com/bottle.jpg')
  assert.equal(merged[0].url, 'https://example.com/p')

  const stats = computeBeautySourceStats([
    ...merged,
    {
      name: 'Birch Juice Sunscreen',
      brand: 'Round Lab',
      cat: 'ضدآفتاب',
      skin: 'چرب',
      actives: '',
      howto: '',
      origin: 'intl',
      src: 'ویکی‌پدیا انگلیسی',
      sourceId: 'wiki_en',
    },
  ])
  assert.equal(stats.catalog, 1)
  assert.equal(stats.wiki_en, 1)
})

test('sourceFilter and origin filter work independently', () => {
  const raw: BeautySearchItem[] = [
    {
      name: 'A',
      brand: 'B',
      cat: 'سرم',
      skin: '',
      actives: '',
      howto: '',
      origin: 'iran',
      src: 'بانک تخصصی',
      sourceId: 'catalog',
    },
    {
      name: 'C',
      brand: 'D',
      cat: 'ضدآفتاب',
      skin: '',
      actives: '',
      howto: '',
      origin: 'intl',
      src: 'هوش مصنوعی + وب',
      sourceId: 'ai',
      aiPowered: true,
    },
  ]
  assert.equal(dedupeAndFilterBeautyItems(raw, 'iran', 'all').length, 1)
  assert.equal(dedupeAndFilterBeautyItems(raw, 'all', 'ai').length, 1)
  assert.equal(dedupeAndFilterBeautyItems(raw, 'iran', 'ai').length, 0)
})

test('matchMakeupProductType maps Persian and English terms accurately', () => {
  assert.equal(matchMakeupProductType('رژ لب مات'), 'lipstick')
  assert.equal(matchMakeupProductType('liquid foundation'), 'foundation')
  assert.equal(matchMakeupProductType('ریمل حجم‌دهنده'), 'mascara')
  assert.equal(matchMakeupProductType('سرم نیاسینامید'), null)
})

test('safeHttpsUrl upgrades http and rejects javascript/data URLs', () => {
  assert.equal(safeHttpsUrl('http://example.com/a.jpg'), 'https://example.com/a.jpg')
  assert.equal(safeHttpsUrl('https://example.com/b.jpg'), 'https://example.com/b.jpg')
  assert.equal(safeHttpsUrl('javascript:alert(1)'), undefined)
  assert.equal(safeHttpsUrl('data:text/html,hi'), undefined)
  assert.equal(safeHttpsUrl(''), undefined)
})

test('expanded catalog finds new Iranian and international brands', () => {
  assert.ok(BEAUTY_CATALOG.length >= 80, `expected >= 80 items, got ${BEAUTY_CATALOG.length}`)
  assert.ok(searchBeautyCatalog('تراست', 'iran').length >= 2)
  assert.ok(searchBeautyCatalog('الارو', 'iran').length >= 2)
  assert.ok(searchBeautyCatalog('Round Lab', 'intl').length >= 1)
  assert.ok(searchBeautyCatalog('Eucerin', 'intl').length >= 1)
  assert.ok(searchBeautyCatalog('Torriden', 'intl').length >= 1)
  assert.ok(searchBeautyCatalog('رژ لب').every((p) => !p.brand.includes('Round Lab')))
})
