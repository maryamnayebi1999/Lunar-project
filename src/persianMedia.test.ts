import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  CURATED_PERSIAN_BOOKS,
  PERSIAN_BOOK_CATEGORIES,
  cleanWikiTitle,
  dedupeMediaResults,
  extractYear,
  guessPersianCategory,
  hasPersian,
  normalizePersian,
  pickCuratedPersianBooks,
} from './persianMedia'

describe('persianMedia', () => {
  it('detects Persian script and normalizes Arabic characters', () => {
    assert.equal(hasPersian('شازده کوچولو'), true)
    assert.equal(hasPersian('Interstellar'), false)
    assert.equal(normalizePersian('كافكا\u200cدر كرانه ي'), 'کافکا در کرانه ی')
  })

  it('cleans Wikipedia disambiguation suffixes and extracts Persian or Gregorian years', () => {
    assert.equal(cleanWikiTitle('سمفونی مردگان (رمان)'), 'سمفونی مردگان')
    assert.equal(cleanWikiTitle('جدایی نادر از سیمین (فیلم ۲۰۱۱)'), 'جدایی نادر از سیمین')
    assert.equal(cleanWikiTitle('میان‌ستاره‌ای (فیلم)'), 'میان‌ستاره‌ای')
    assert.equal(extractYear('فیلمی محصول سال 2014 میلادی است.'), '2014')
    assert.equal(extractYear('رمانی منتشرشده در سال 1368 خورشیدی.'), '1368')
  })

  it('guesses Persian book category accurately', () => {
    assert.equal(guessPersianCategory('دیوان غزل‌های حافظ شیرازی'), 'شعر')
    assert.equal(guessPersianCategory('رمان فانتزی جادوگری هاگوارتز'), 'فانتزی')
    assert.equal(guessPersianCategory('کتاب روان‌شناسی و درمان اضطراب'), 'روانشناسی')
    assert.equal(guessPersianCategory('تاریخ ایران در دوره ساسانیان'), 'تاریخ')
  })

  it('covers every Persian category in curated translated books catalog', () => {
    for (const cat of PERSIAN_BOOK_CATEGORIES) {
      const picks = pickCuratedPersianBooks({ category: cat, limit: 3 })
      assert.ok(picks.length >= 1, `Expected at least 1 Persian book for category: ${cat}`)
      assert.ok(picks.every((b) => b.category === cat), `Expected exact category match for ${cat}`)
      assert.ok(picks.every((b) => b.translator.length > 0), `Expected translator info for ${cat}`)
    }
    assert.ok(CURATED_PERSIAN_BOOKS.length >= 30)
  })

  it('deduplicates Persian results by normalized title and year', () => {
    const res = dedupeMediaResults([
      { title: 'سمفونی مردگان (رمان)', year: '1989', id: '1' },
      { title: 'سمفونی مردگان', year: '1989', id: '2' },
      { title: 'سووشون', year: '1969', id: '3' },
    ])
    assert.equal(res.length, 2)
    assert.equal(res[0].id, '1')
    assert.equal(res[1].id, '3')
  })
})
