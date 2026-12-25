import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  filterWardrobeItems,
  pickSmartOutfitIds,
  resolveOutfitItems,
  summarizeClosetForAi,
  wardrobeStats,
  parseDataUrlImage,
  colorHexOf,
} from './wardrobeUtils'
import type { WardrobeItem, Outfit } from './store'

const SAMPLE_ITEMS: WardrobeItem[] = [
  {
    id: 'w1',
    name: 'کت بلیزر مشکی کمرکرستی',
    cat: 'outer',
    color: 'مشکی',
    season: 'all',
    occasion: 'کلینیک زیبایی (شیک)',
    brand: 'Zara',
    notes: 'عالی برای استایل دارک آکادمیا',
    img: 'data:image/jpeg;base64,/9j/4AAQ',
    fav: true,
    wears: 5,
  },
  {
    id: 'w2',
    name: 'بلوز حریر شیری',
    cat: 'top',
    color: 'سفید / شیری',
    season: 'spring',
    occasion: 'کلینیک زیبایی (شیک)',
    brand: '',
    notes: '',
    fav: true,
    wears: 3,
  },
  {
    id: 'w3',
    name: 'شلوار پارچه‌ای واید طوسی',
    cat: 'bottom',
    color: 'طوسی / نوک‌مدادی',
    season: 'all',
    occasion: 'کلینیک زیبایی (شیک)',
    brand: '',
    notes: '',
    fav: false,
    wears: 7,
  },
  {
    id: 'w4',
    name: 'لوفر چرم مشکی',
    cat: 'shoes',
    color: 'مشکی',
    season: 'autumn',
    occasion: 'کلینیک زیبایی (شیک)',
    brand: '',
    notes: '',
    fav: true,
    wears: 4,
  },
  {
    id: 'w5',
    name: 'پیراهن بافت پاییزی زرشکی',
    cat: 'dress',
    color: 'زرشکی / شرابی',
    season: 'winter',
    occasion: 'مهمانی و رسمی',
    brand: '',
    notes: '',
    fav: false,
    wears: 1,
  },
]

describe('wardrobeUtils', () => {
  it('filters by category, season, favorites, and text query', () => {
    const byCat = filterWardrobeItems(SAMPLE_ITEMS, { cat: 'outer' })
    assert.deepEqual(byCat.map((x) => x.id), ['w1'])

    // 'all' season items still appear when filtering for winter
    const winterItems = filterWardrobeItems(SAMPLE_ITEMS, { season: 'winter' })
    assert.deepEqual(winterItems.map((x) => x.id), ['w1', 'w3', 'w5'])

    const favs = filterWardrobeItems(SAMPLE_ITEMS, { favOnly: true })
    assert.deepEqual(favs.map((x) => x.id), ['w1', 'w2', 'w4'])

    const search = filterWardrobeItems(SAMPLE_ITEMS, { query: 'بلیزر' })
    assert.deepEqual(search.map((x) => x.id), ['w1'])
  })

  it('picks coherent smart outfit item ids matching occasion without mixing dress with top/bottom', () => {
    const picked = pickSmartOutfitIds(SAMPLE_ITEMS, { occasion: 'کلینیک زیبایی (شیک)', seed: 1 })
    assert.ok(picked.length >= 3)
    const pickedSet = new Set(picked)
    // Should include outer, shoes, and either dress OR top+bottom (never dress + top together)
    assert.ok(pickedSet.has('w1'))
    assert.ok(pickedSet.has('w4'))
    assert.ok(!(pickedSet.has('w5') && pickedSet.has('w2')))
  })

  it('resolves saved outfit item ids safely even if an item was deleted', () => {
    const outfit: Outfit = {
      id: 'o1',
      name: 'ست کلینیک',
      itemIds: ['w1', 'missing-id', 'w3'],
      occasion: 'کلینیک زیبایی (شیک)',
      season: 'all',
      notes: '',
      fav: true,
      wears: 2,
      createdAt: '2025-05-01',
    }
    const resolved = resolveOutfitItems(outfit, SAMPLE_ITEMS)
    assert.deepEqual(resolved.map((x) => x.id), ['w1', 'w3'])
  })

  it('computes closet stats and AI summary cleanly', () => {
    const stats = wardrobeStats(SAMPLE_ITEMS, [])
    assert.equal(stats.totalItems, 5)
    assert.equal(stats.withPhoto, 1)
    assert.equal(stats.favItems, 3)
    assert.equal(stats.topWorn?.id, 'w3')

    const summary = summarizeClosetForAi(SAMPLE_ITEMS, 2)
    assert.equal(summary.length, 2)
    assert.equal(summary[0].cat, 'مانتو و کت')
  })

  it('parses base64 image data URLs and resolves color hexes', () => {
    const parsed = parseDataUrlImage('data:image/jpg;base64,QUJDREVGRw==')
    assert.deepEqual(parsed, { mimeType: 'image/jpeg', base64: 'QUJDREVGRw==' })
    assert.equal(parseDataUrlImage('https://example.com/a.jpg'), null)
    assert.equal(colorHexOf('زرشکی / شرابی'), '#7b233d')
    assert.equal(colorHexOf('مشکی مات'), '#231f2e')
  })
})
