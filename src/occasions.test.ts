import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { d2j, isoOf, j2d, g2d, isLeap, weekdayIdx } from './jalali.ts'
import {
  chaharshanbehSuriIso,
  computeGiftStats,
  daysUntilIso,
  filterGifts,
  getUpcomingOccasions,
  nextOccasionIso,
  normalizeGift,
  normalizeOccasion,
  occasionsInJalaliMonth,
  occasionsOnIso,
  yearsLabel,
  type Gift,
  type Occasion,
} from './occasions.ts'

describe('occasions & gifts', () => {
  it('matches built-in Iranian national and cultural holidays on accurate Jalali dates', () => {
    const nowruzIso = isoOf(j2d(1405, 1, 1))
    const nowruz = occasionsOnIso(nowruzIso, [], true)
    assert.ok(nowruz.some((o) => o.title.includes('نوروز') && o.holiday))

    const doctorIso = isoOf(j2d(1405, 6, 1))
    assert.ok(occasionsOnIso(doctorIso, [], true).some((o) => o.title === 'روز پزشک'))

    const yaldaIso = isoOf(j2d(1405, 9, 30))
    assert.ok(occasionsOnIso(yaldaIso, [], true).some((o) => o.title === 'شب یلدا'))

    const noBuiltin = occasionsOnIso(nowruzIso, [], false)
    assert.equal(noBuiltin.length, 0)
  })

  it('matches Gregorian fixed occasions and Chaharshanbeh Suri accurately', () => {
    const valentine = occasionsOnIso('2026-02-14', [], true)
    assert.ok(valentine.some((o) => o.title === 'روز ولنتاین'))

    const chaharIso = chaharshanbehSuriIso(1405)
    const chaharDn = j2d(d2j(g2d(...(chaharIso.split('-').map(Number) as [number, number, number]))).jy, 12, d2j(g2d(...(chaharIso.split('-').map(Number) as [number, number, number]))).jd)
    assert.equal(weekdayIdx(chaharDn), 3) // Tuesday
    assert.ok(occasionsOnIso(chaharIso, [], true).some((o) => o.title === 'چهارشنبه‌سوری'))
  })

  it('clamps Esfand 30 in non-leap Jalali years and Feb 29 in non-leap Gregorian years', () => {
    const nonLeapJ = isLeap(1405) ? 1406 : 1405
    const occJ: Occasion = {
      id: 'j30',
      title: 'تولد خاص',
      kind: 'birthday',
      calendar: 'jalali',
      month: 12,
      day: 30,
      year: 1399,
      yearly: true,
    }
    const nextJ = nextOccasionIso(occJ, isoOf(j2d(nonLeapJ, 1, 1)))
    assert.ok(nextJ)
    const nextJd = d2j(g2d(...(nextJ!.split('-').map(Number) as [number, number, number])))
    assert.equal(nextJd.jm, 12)
    assert.equal(nextJd.jd, isLeap(nonLeapJ) ? 30 : 29)

    const occG: Occasion = {
      id: 'g29',
      title: 'سالگرد کبیسه',
      kind: 'anniversary',
      calendar: 'gregorian',
      month: 2,
      day: 29,
      year: 2020,
      yearly: true,
    }
    assert.equal(nextOccasionIso(occG, '2026-01-01'), '2026-02-28')
    assert.equal(nextOccasionIso(occG, '2028-01-01'), '2028-02-29')
  })

  it('computes age/anniversary labels, countdowns, and upcoming ordering', () => {
    const mom: Occasion = {
      id: 'o1',
      title: 'تولد مامان',
      person: 'مامان',
      kind: 'birthday',
      calendar: 'jalali',
      month: 10,
      day: 12,
      year: 1365,
      yearly: true,
    }
    const ann: Occasion = {
      id: 'o2',
      title: 'سالگرد ازدواج',
      kind: 'anniversary',
      calendar: 'jalali',
      month: 10,
      day: 10,
      year: 1400,
      yearly: true,
    }
    const fromIso = isoOf(j2d(1405, 10, 9))
    const list = getUpcomingOccasions([mom, ann], fromIso, false, 30)
    assert.equal(list.length, 2)
    assert.equal(list[0].occ.id, 'o2')
    assert.equal(list[0].daysLeft, 1)
    assert.equal(list[0].yearsText, '۵ سال')
    assert.equal(list[1].occ.id, 'o1')
    assert.equal(list[1].daysLeft, 3)
    assert.equal(list[1].yearsText, '۴۰ ساله')
    assert.equal(daysUntilIso(list[1].nextIso, fromIso), 3)
    assert.equal(yearsLabel(mom, list[1].nextIso), '۴۰ ساله')
    assert.equal(occasionsInJalaliMonth(1405, 10, [mom, ann], false).length, 2)
  })

  it('normalizes occasions and gifts safely and computes gift statistics & filters', () => {
    const occ = normalizeOccasion({ title: '  تولد سارا ', month: 15, day: 40, year: 1378, kind: 'birthday' }, () => 'id1')
    assert.ok(occ)
    assert.equal(occ!.title, 'تولد سارا')
    assert.equal(occ!.month, 12)
    assert.equal(occ!.day, 30)
    assert.equal(normalizeOccasion({ title: '' }, () => 'x'), null)

    const g1 = normalizeGift({ title: 'عطر', person: 'مامان', dir: 'given', price: 2500000, date: '2026-12-20' }, () => 'g1')!
    const g2 = normalizeGift({ title: 'کتاب شعر', person: 'سارا', dir: 'idea', price: 450000, date: '2026-12-30' }, () => 'g2')!
    const g3 = normalizeGift({ title: 'ساعت مچی', person: 'همسر', dir: 'received', price: 5000000, date: '2026-12-25' }, () => 'g3')!
    const gifts: Gift[] = [g1, g2, g3]
    const stats = computeGiftStats(gifts)
    assert.equal(stats.total, 3)
    assert.equal(stats.givenCount, 1)
    assert.equal(stats.receivedCount, 1)
    assert.equal(stats.ideaCount, 1)
    assert.equal(stats.totalSpent, 2500000)
    assert.equal(stats.totalReceivedValue, 5000000)

    const onlyIdeas = filterGifts(gifts, 'idea', '')
    assert.equal(onlyIdeas.length, 1)
    assert.equal(onlyIdeas[0].id, 'g2')

    const searchRes = filterGifts(gifts, 'all', 'مامان')
    assert.equal(searchRes.length, 1)
    assert.equal(searchRes[0].id, 'g1')
  })
})
