import assert from 'node:assert/strict'
import test from 'node:test'
import {
  filterExcludedItems,
  isMostlyEnglish,
  mergeGroceryIngredients,
  normalizeMediaKey,
  quickDictTranslateFaToEn,
} from './translate'

test('normalizeMediaKey strips punctuation and ZWNJ consistently', () => {
  assert.equal(normalizeMediaKey('کتابخانهٔ نیمه‌شب (رمان)', '2020'), 'کتابخانه نیمه شب|2020')
  assert.equal(normalizeMediaKey('Breaking Bad!', '2008'), 'breaking bad|2008')
})

test('filterExcludedItems removes previously seen titles across repeats', () => {
  const items = [
    { title: 'Breaking Bad', year: '2008' },
    { title: 'Better Call Saul', year: '2015' },
    { title: 'حمله به تایتان', originalTitle: 'Attack on Titan', year: '2013' },
  ]
  const out = filterExcludedItems(items, ['Breaking Bad|2008', 'attack on titan'])
  assert.equal(out.length, 1)
  assert.equal(out[0].title, 'Better Call Saul')
})

test('isMostlyEnglish distinguishes English from Persian strings', () => {
  assert.equal(isMostlyEnglish('A gripping drama series about science.'), true)
  assert.equal(isMostlyEnglish('یک سریال علمی و مهیج'), false)
  assert.equal(isMostlyEnglish(''), false)
})

test('quickDictTranslateFaToEn translates common food terms', () => {
  assert.equal(quickDictTranslateFaToEn('پاستا'), 'pasta')
  assert.equal(quickDictTranslateFaToEn('سالاد مرغ'), 'salad chicken')
  assert.equal(quickDictTranslateFaToEn('عبارت‌نامربوط'), null)
})

test('mergeGroceryIngredients combines duplicate ingredients across recipes and sorts by category', () => {
  const merged = mergeGroceryIngredients([
    [
      { name: 'روغن زیتون', amount: '۲ قاشق', category: 'خواربار' },
      { name: 'گوجه‌فرنگی', amount: '۳ عدد', category: 'میوه و سبزیجات' },
    ],
    [
      { name: 'روغن زیتون', amount: '۱ قاشق', category: 'خواربار' },
      { name: 'سینه مرغ', amount: '۳۰۰ گرم', category: 'پروتئین' },
    ],
  ])
  assert.equal(merged.length, 3)
  assert.equal(merged[0].category, 'میوه و سبزیجات')
  assert.equal(merged[1].category, 'پروتئین')
  assert.equal(merged[2].name, 'روغن زیتون')
  assert.deepEqual(merged[2].amounts, ['۲ قاشق', '۱ قاشق'])
  assert.equal(merged[2].count, 2)
})
