import test from 'node:test'
import assert from 'node:assert/strict'
import { buildLocalAiLesson, normalizeAcademyLesson } from './academyUtils'

test('normalizeAcademyLesson trims and enforces sane defaults', () => {
  assert.equal(normalizeAcademyLesson(null), null)
  assert.equal(normalizeAcademyLesson({ title: '   ' }), null)
  const lesson = normalizeAcademyLesson({
    title: '  تکنیک ایمن فیلر لب  ',
    en: 'Safe Lip Filler Technique',
    category: 'فیلر و MD Codes',
    focus: 'شناخت مسیر شریان لبیال و حجم‌دهی تدریجی',
    pearls: ['  تزریق سطحی کنترل‌شده ', '', 'آمادگی هیالورونیداز'],
    source: 'ai',
  })
  assert.ok(lesson)
  assert.equal(lesson.title, 'تکنیک ایمن فیلر لب')
  assert.equal(lesson.pearls.length, 2)
  assert.equal(lesson.source, 'ai')
})

test('buildLocalAiLesson creates structured clinical lessons for beauty topics', () => {
  const lip = buildLocalAiLesson('تزریق فیلر لب روسی و عوارض عروقی')
  assert.equal(lip.category, 'فیلر و MD Codes')
  assert.ok(lip.pearls.length >= 4)
  assert.ok((lip.dangerZones || []).some((z) => z.includes('هیالورونیداز')))

  const serum = buildLocalAiLesson('سرم نیاسینامید و ترانکسامیک اسید برای لک PIH')
  assert.equal(serum.category, 'پوست‌شناسی و سرم‌ها')
  assert.equal(serum.source, 'ai')
})
