import test from 'node:test'
import assert from 'node:assert/strict'
import { parseJalaliDate, parseJalaliOccasion, parseNavigationIntent } from './moonbrain'

test('parseJalaliDate extracts month and day accurately', () => {
  const d1 = parseJalaliDate('۱۵ بهمن')
  assert.ok(d1)
  assert.equal(d1.jm, 11)
  assert.equal(d1.jd, 15)
  assert.equal(d1.monthName, 'بهمن')

  const d2 = parseJalaliDate('۲۰ام اسفند ۱۴۰۴')
  assert.ok(d2)
  assert.equal(d2.jm, 12)
  assert.equal(d2.jd, 20)
  assert.equal(d2.jy, 1404)

  const d3 = parseJalaliDate('۳ خرداد')
  assert.ok(d3)
  assert.equal(d3.jm, 3)
  assert.equal(d3.jd, 3)
})

test('parseJalaliOccasion parses birthday, anniversary, and person correctly', () => {
  const occ1 = parseJalaliOccasion('تولد مریم ۱۵ بهمنه')
  assert.ok(occ1)
  assert.equal(occ1.kind, 'birthday')
  assert.equal(occ1.person, 'مریم')
  assert.equal(occ1.month, 11)
  assert.equal(occ1.day, 15)

  const occ2 = parseJalaliOccasion('مناسبت سالگرد ازدواج ۲۰ اسفند')
  assert.ok(occ2)
  assert.equal(occ2.kind, 'anniversary')
  assert.equal(occ2.month, 12)
  assert.equal(occ2.day, 20)

  const occ3 = parseJalaliOccasion('تولد علی ۱۰ دی ۱۳۷۵')
  assert.ok(occ3)
  assert.equal(occ3.person, 'علی')
  assert.equal(occ3.month, 10)
  assert.equal(occ3.day, 10)
  assert.equal(occ3.year, 1375)
})

test('parseNavigationIntent resolves calendar vs review and other zones accurately', () => {
  // Calendar request must never resolve to review
  const nav1 = parseNavigationIntent('وصلم کن به تقویم')
  assert.ok(nav1)
  assert.equal(nav1.type, 'zone')
  assert.equal(nav1.zone, 'study')
  assert.equal(nav1.sub, 'calendar')

  const nav2 = parseNavigationIntent('تقویم رو باز کن')
  assert.ok(nav2)
  assert.equal(nav2.zone, 'study')
  assert.equal(nav2.sub, 'calendar')

  const navOcc = parseNavigationIntent('برو به مناسبت‌ها')
  assert.ok(navOcc)
  assert.equal(navOcc.zone, 'study')
  assert.equal(navOcc.sub, 'occasions')

  const navFin = parseNavigationIntent('برو به صفحه مالی')
  assert.ok(navFin)
  assert.equal(navFin.type, 'sec')
  assert.equal(navFin.sec, 'finance')

  const navRev = parseNavigationIntent('مرور هفته رو بیار')
  assert.ok(navRev)
  assert.equal(navRev.type, 'sec')
  assert.equal(navRev.sec, 'review')
})
