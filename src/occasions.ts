import { d2g, d2j, dnOfIso, g2d, isLeap, isoOf, j2d, monthLen, MONTHS, todayIso, weekdayIdx, fa } from './jalali.ts'

export type OccasionKind = 'birthday' | 'anniversary' | 'celebration' | 'memorial' | 'national' | 'cultural' | 'other'
export type OccasionCalendar = 'jalali' | 'gregorian'

export type Occasion = {
  id: string
  title: string
  person?: string
  kind: OccasionKind
  calendar: OccasionCalendar
  month: number // 1..12
  day: number // 1..31
  year?: number // optional birth/start year for age or anniversary count
  yearly: boolean
  remindDays?: number
  note?: string
  emoji?: string
  holiday?: boolean
  builtin?: boolean
}

export type GiftDir = 'given' | 'received' | 'idea'

export type Gift = {
  id: string
  title: string
  person: string
  dir: GiftDir
  date: string // ISO YYYY-MM-DD
  occasionId?: string
  occasionTitle?: string
  price?: number // Tomans
  bought?: boolean
  txLogged?: boolean
  note?: string
}

export const GREGORIAN_MONTHS = [
  'ژانویه (Jan)',
  'فوریه (Feb)',
  'مارس (Mar)',
  'آوریل (Apr)',
  'مه (May)',
  'ژوئن (Jun)',
  'ژوئیه (Jul)',
  'اوت (Aug)',
  'سپتامبر (Sep)',
  'اکتبر (Oct)',
  'نوامبر (Nov)',
  'دسامبر (Dec)',
]

export const OCCASION_KIND_META: Record<
  Exclude<OccasionKind, 'national' | 'cultural'>,
  { label: string; emoji: string; color: string }
> = {
  birthday: { label: 'تولد', emoji: '🎂', color: '#ff8fb8' },
  anniversary: { label: 'سالگرد', emoji: '💍', color: '#d89eff' },
  celebration: { label: 'جشن و مهمانی', emoji: '🎉', color: '#ffd07a' },
  memorial: { label: 'یادبود', emoji: '🕯️', color: '#a8b8e0' },
  other: { label: 'سایر مناسبت', emoji: '🌸', color: '#8fd6b4' },
}

export const GIFT_DIR_META: Record<GiftDir, { label: string; emoji: string; color: string }> = {
  idea: { label: 'ایدهٔ کادو', emoji: '💡', color: '#ffd27a' },
  given: { label: 'داده‌شده', emoji: '🎁', color: '#ff9ed2' },
  received: { label: 'گرفته‌شده', emoji: '🎀', color: '#9fe6c0' },
}

/**
 * Curated fixed Solar Hijri (Jalali) Iranian national & cultural occasions.
 * Variable lunar religious holidays can be added manually by the user for exact local dates.
 */
export const BUILTIN_JALALI_OCCASIONS: Omit<Occasion, 'id' | 'yearly'>[] = [
  { title: 'آغاز نوروز و سال نو', kind: 'national', calendar: 'jalali', month: 1, day: 1, emoji: '🎉', holiday: true, builtin: true },
  { title: 'عید نوروز (روز دوم)', kind: 'national', calendar: 'jalali', month: 1, day: 2, emoji: '🌸', holiday: true, builtin: true },
  { title: 'عید نوروز (روز سوم)', kind: 'national', calendar: 'jalali', month: 1, day: 3, emoji: '🌸', holiday: true, builtin: true },
  { title: 'عید نوروز (روز چهارم)', kind: 'national', calendar: 'jalali', month: 1, day: 4, emoji: '🌸', holiday: true, builtin: true },
  { title: 'روز طبیعت (سیزده‌بدر)', kind: 'national', calendar: 'jalali', month: 1, day: 13, emoji: '🌿', holiday: true, builtin: true },
  { title: 'روز بزرگداشت سعدی', kind: 'cultural', calendar: 'jalali', month: 2, day: 1, emoji: '📖', builtin: true },
  { title: 'روز جهانی کارگر', kind: 'cultural', calendar: 'jalali', month: 2, day: 11, emoji: '🌷', builtin: true },
  { title: 'روز معلم', kind: 'cultural', calendar: 'jalali', month: 2, day: 12, emoji: '📚', builtin: true },
  { title: 'روز بزرگداشت فردوسی', kind: 'cultural', calendar: 'jalali', month: 2, day: 25, emoji: '🖋️', builtin: true },
  { title: 'روز بزرگداشت خیام', kind: 'cultural', calendar: 'jalali', month: 2, day: 28, emoji: '✨', builtin: true },
  { title: 'جشن تیرگان', kind: 'cultural', calendar: 'jalali', month: 4, day: 10, emoji: '💧', builtin: true },
  { title: 'روز قلم', kind: 'cultural', calendar: 'jalali', month: 4, day: 14, emoji: '✒️', builtin: true },
  { title: 'روز پزشک', kind: 'cultural', calendar: 'jalali', month: 6, day: 1, emoji: '🩺', builtin: true },
  { title: 'روز داروساز', kind: 'cultural', calendar: 'jalali', month: 6, day: 5, emoji: '💊', builtin: true },
  { title: 'آغاز پاییز و سال تحصیلی', kind: 'cultural', calendar: 'jalali', month: 7, day: 1, emoji: '🍂', builtin: true },
  { title: 'روز بزرگداشت مولانا', kind: 'cultural', calendar: 'jalali', month: 7, day: 8, emoji: '📜', builtin: true },
  { title: 'جشن مهرگان', kind: 'cultural', calendar: 'jalali', month: 7, day: 16, emoji: '🍁', builtin: true },
  { title: 'روز بزرگداشت حافظ', kind: 'cultural', calendar: 'jalali', month: 7, day: 20, emoji: '🌙', builtin: true },
  { title: 'روز دانشجو', kind: 'cultural', calendar: 'jalali', month: 9, day: 16, emoji: '🎓', builtin: true },
  { title: 'شب یلدا', kind: 'cultural', calendar: 'jalali', month: 9, day: 30, emoji: '🍉', builtin: true },
  { title: 'جشن سده', kind: 'cultural', calendar: 'jalali', month: 11, day: 10, emoji: '🔥', builtin: true },
  { title: 'پیروزی انقلاب (۲۲ بهمن)', kind: 'national', calendar: 'jalali', month: 11, day: 22, emoji: '🇮🇷', holiday: true, builtin: true },
  { title: 'جشن سپندارمذگان (روز عشق ایرانی)', kind: 'cultural', calendar: 'jalali', month: 11, day: 29, emoji: '💜', builtin: true },
  { title: 'ملی شدن صنعت نفت', kind: 'national', calendar: 'jalali', month: 12, day: 29, emoji: '🏛️', holiday: true, builtin: true },
]

export const BUILTIN_GREGORIAN_OCCASIONS: Omit<Occasion, 'id' | 'yearly'>[] = [
  { title: 'سال نو میلادی', kind: 'cultural', calendar: 'gregorian', month: 1, day: 1, emoji: '🥂', builtin: true },
  { title: 'روز ولنتاین', kind: 'cultural', calendar: 'gregorian', month: 2, day: 14, emoji: '💝', builtin: true },
  { title: 'روز جهانی زن', kind: 'cultural', calendar: 'gregorian', month: 3, day: 8, emoji: '🌷', builtin: true },
  { title: 'روز جهانی سلامت', kind: 'cultural', calendar: 'gregorian', month: 4, day: 7, emoji: '🩺', builtin: true },
  { title: 'کریسمس', kind: 'cultural', calendar: 'gregorian', month: 12, day: 25, emoji: '🎄', builtin: true },
]

export function getBuiltinOccasions(): Occasion[] {
  const jalali: Occasion[] = BUILTIN_JALALI_OCCASIONS.map((o) => ({
    ...o,
    id: `bi-j-${o.month}-${o.day}`,
    yearly: true,
  }))
  const greg: Occasion[] = BUILTIN_GREGORIAN_OCCASIONS.map((o) => ({
    ...o,
    id: `bi-g-${o.month}-${o.day}`,
    yearly: true,
  }))
  return [...jalali, ...greg]
}

/** Last Tuesday night (Wednesday eve) of Esfand -> Chaharshanbeh Suri (last Tuesday day of Jalali year). */
export function chaharshanbehSuriIso(jy: number): string {
  const len = monthLen(jy, 12)
  let dn = j2d(jy, 12, len)
  // weekdayIdx: 0=Shanbeh, 1=Yekshanbeh, 2=Doshanbeh, 3=Seshanbeh (Tuesday), 4=Chaharshanbeh, 5=Panjshanbeh, 6=Jomeh
  while (weekdayIdx(dn) !== 3) {
    dn -= 1
  }
  return isoOf(dn)
}

export function isGregorianLeap(gy: number): boolean {
  return (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0
}

export function gregorianMonthLen(gy: number, gm: number): number {
  if (gm === 2) return isGregorianLeap(gy) ? 29 : 28
  if ([4, 6, 9, 11].includes(gm)) return 30
  return 31
}

export function normalizeOccasion(raw: unknown, makeId: () => string): Occasion | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const title = typeof r.title === 'string' ? r.title.trim() : ''
  if (!title) return null
  const kindRaw = String(r.kind || 'other')
  const validKinds: OccasionKind[] = ['birthday', 'anniversary', 'celebration', 'memorial', 'national', 'cultural', 'other']
  const kind: OccasionKind = validKinds.includes(kindRaw as OccasionKind) ? (kindRaw as OccasionKind) : 'other'
  const calendar: OccasionCalendar = r.calendar === 'gregorian' ? 'gregorian' : 'jalali'
  const month = Math.min(12, Math.max(1, Math.round(Number(r.month) || 1)))
  const maxDay = calendar === 'jalali' ? (month <= 6 ? 31 : 30) : gregorianMonthLen(2024, month)
  const day = Math.min(maxDay, Math.max(1, Math.round(Number(r.day) || 1)))
  const yearNum = r.year !== undefined && r.year !== null && r.year !== '' ? Math.round(Number(r.year)) : NaN
  const year = Number.isFinite(yearNum) && yearNum >= 1200 && yearNum <= 2200 ? yearNum : undefined
  const remindNum = r.remindDays !== undefined && r.remindDays !== null && r.remindDays !== '' ? Math.round(Number(r.remindDays)) : NaN
  const remindDays = Number.isFinite(remindNum) && remindNum >= 0 && remindNum <= 60 ? remindNum : undefined
  const fallbackEmoji =
    kind === 'national' ? '🎉' : kind === 'cultural' ? '🌙' : OCCASION_KIND_META[kind].emoji
  return {
    id: typeof r.id === 'string' && r.id.trim() ? r.id.trim() : makeId(),
    title,
    person: typeof r.person === 'string' && r.person.trim() ? r.person.trim() : undefined,
    kind,
    calendar,
    month,
    day,
    year,
    yearly: r.yearly !== false,
    remindDays,
    note: typeof r.note === 'string' && r.note.trim() ? r.note.trim() : undefined,
    emoji: typeof r.emoji === 'string' && r.emoji.trim() ? r.emoji.trim() : fallbackEmoji,
    holiday: r.holiday === true ? true : undefined,
    builtin: r.builtin === true ? true : undefined,
  }
}

export function normalizeGift(raw: unknown, makeId: () => string): Gift | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const title = typeof r.title === 'string' ? r.title.trim() : ''
  if (!title) return null
  const dir: GiftDir = r.dir === 'given' ? 'given' : r.dir === 'received' ? 'received' : 'idea'
  const dateRaw = typeof r.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : todayIso()
  const priceNum = r.price !== undefined && r.price !== null && r.price !== '' ? Math.round(Number(r.price)) : NaN
  const price = Number.isFinite(priceNum) && priceNum > 0 ? priceNum : undefined
  return {
    id: typeof r.id === 'string' && r.id.trim() ? r.id.trim() : makeId(),
    title,
    person: typeof r.person === 'string' ? r.person.trim() : '',
    dir,
    date: dateRaw,
    occasionId: typeof r.occasionId === 'string' && r.occasionId.trim() ? r.occasionId.trim() : undefined,
    occasionTitle: typeof r.occasionTitle === 'string' && r.occasionTitle.trim() ? r.occasionTitle.trim() : undefined,
    price,
    bought: typeof r.bought === 'boolean' ? r.bought : dir === 'given',
    txLogged: r.txLogged === true ? true : undefined,
    note: typeof r.note === 'string' && r.note.trim() ? r.note.trim() : undefined,
  }
}

/** Match whether an occasion lands on the given ISO date (handles leap-year clamping cleanly). */
export function occasionMatchesIso(occ: Occasion, iso: string): boolean {
  const dn = dnOfIso(iso)
  if (occ.calendar === 'jalali') {
    const j = d2j(dn)
    if (!occ.yearly && occ.year && occ.year !== j.jy) return false
    const clampedDay = Math.min(occ.day, monthLen(j.jy, occ.month))
    return j.jm === occ.month && j.jd === clampedDay
  }
  const g = d2g(dn)
  if (!occ.yearly && occ.year && occ.year !== g.gy) return false
  const clampedDay = Math.min(occ.day, gregorianMonthLen(g.gy, occ.month))
  return g.gm === occ.month && g.gd === clampedDay
}

export function occasionsOnIso(
  iso: string,
  customOccasions: Occasion[],
  includeBuiltin = true
): Occasion[] {
  const out: Occasion[] = []
  for (const occ of customOccasions) {
    if (occasionMatchesIso(occ, iso)) out.push(occ)
  }
  if (includeBuiltin) {
    for (const occ of getBuiltinOccasions()) {
      if (occasionMatchesIso(occ, iso)) out.push(occ)
    }
    const j = d2j(dnOfIso(iso))
    if (j.jm === 12 && chaharshanbehSuriIso(j.jy) === iso) {
      out.push({
        id: `bi-j-chaharshanbe-${j.jy}`,
        title: 'چهارشنبه‌سوری',
        kind: 'cultural',
        calendar: 'jalali',
        month: 12,
        day: j.jd,
        yearly: true,
        emoji: '🔥',
        builtin: true,
      })
    }
  }
  return out
}

export function occasionDateLabel(occ: Occasion): string {
  if (occ.calendar === 'jalali') {
    return `${fa(occ.day)} ${MONTHS[occ.month - 1]}${occ.year ? ' ' + fa(occ.year) : ''}`
  }
  return `${fa(occ.day)} ${GREGORIAN_MONTHS[occ.month - 1].split(' ')[0]}${occ.year ? ' ' + fa(occ.year) : ''}`
}

export function yearsLabel(occ: Occasion, targetIso: string): string {
  if (!occ.year) return ''
  const dn = dnOfIso(targetIso)
  const targetYear = occ.calendar === 'jalali' ? d2j(dn).jy : d2g(dn).gy
  const diff = targetYear - occ.year
  if (diff <= 0) return ''
  if (occ.kind === 'birthday') return `${fa(diff)} ساله`
  if (occ.kind === 'anniversary') return `${fa(diff)} سال`
  if (occ.kind === 'memorial') return `${fa(diff)} سال`
  return `${fa(diff)} سال`
}

/** Compute next ISO occurrence on or after `fromIso`. Returns null for past non-yearly events. */
export function nextOccasionIso(occ: Occasion, fromIso: string = todayIso()): string | null {
  const fromDn = dnOfIso(fromIso)
  if (occ.calendar === 'jalali') {
    const j = d2j(fromDn)
    if (!occ.yearly && occ.year) {
      const clamped = Math.min(occ.day, monthLen(occ.year, occ.month))
      const dn = j2d(occ.year, occ.month, clamped)
      return dn >= fromDn ? isoOf(dn) : null
    }
    const thisClamped = Math.min(occ.day, monthLen(j.jy, occ.month))
    const thisDn = j2d(j.jy, occ.month, thisClamped)
    if (thisDn >= fromDn) return isoOf(thisDn)
    const nextClamped = Math.min(occ.day, monthLen(j.jy + 1, occ.month))
    return isoOf(j2d(j.jy + 1, occ.month, nextClamped))
  }
  const g = d2g(fromDn)
  if (!occ.yearly && occ.year) {
    const clamped = Math.min(occ.day, gregorianMonthLen(occ.year, occ.month))
    const dn = g2d(occ.year, occ.month, clamped)
    return dn >= fromDn ? isoOf(dn) : null
  }
  const thisClamped = Math.min(occ.day, gregorianMonthLen(g.gy, occ.month))
  const thisDn = g2d(g.gy, occ.month, thisClamped)
  if (thisDn >= fromDn) return isoOf(thisDn)
  const nextClamped = Math.min(occ.day, gregorianMonthLen(g.gy + 1, occ.month))
  return isoOf(g2d(g.gy + 1, occ.month, nextClamped))
}

export function daysUntilIso(targetIso: string, fromIso: string = todayIso()): number {
  return dnOfIso(targetIso) - dnOfIso(fromIso)
}

export function countdownLabel(days: number): string {
  if (days === 0) return 'امروز!'
  if (days === 1) return 'فردا'
  if (days < 0) return `${fa(Math.abs(days))} روز پیش`
  return `${fa(days)} روز دیگر`
}

export type UpcomingOccasion = {
  occ: Occasion
  nextIso: string
  daysLeft: number
  yearsText: string
}

export function getUpcomingOccasions(
  customOccasions: Occasion[],
  fromIso: string = todayIso(),
  includeBuiltin = false,
  withinDays = 366
): UpcomingOccasion[] {
  const pool: Occasion[] = includeBuiltin
    ? [...customOccasions, ...getBuiltinOccasions()]
    : [...customOccasions]

  if (includeBuiltin) {
    const j = d2j(dnOfIso(fromIso))
    for (const yr of [j.jy, j.jy + 1]) {
      const iso = chaharshanbehSuriIso(yr)
      if (dnOfIso(iso) >= dnOfIso(fromIso)) {
        const jd = d2j(dnOfIso(iso)).jd
        pool.push({
          id: `bi-j-chaharshanbe-${yr}`,
          title: 'چهارشنبه‌سوری',
          kind: 'cultural',
          calendar: 'jalali',
          month: 12,
          day: jd,
          year: yr,
          yearly: false,
          emoji: '🔥',
          builtin: true,
        })
        break
      }
    }
  }

  const out: UpcomingOccasion[] = []
  for (const occ of pool) {
    const nextIso = nextOccasionIso(occ, fromIso)
    if (!nextIso) continue
    const daysLeft = daysUntilIso(nextIso, fromIso)
    if (daysLeft >= 0 && daysLeft <= withinDays) {
      out.push({
        occ,
        nextIso,
        daysLeft,
        yearsText: occ.builtin ? '' : yearsLabel(occ, nextIso),
      })
    }
  }
  out.sort((a, b) => a.daysLeft - b.daysLeft || (a.occ.builtin ? 1 : 0) - (b.occ.builtin ? 1 : 0) || a.occ.title.localeCompare(b.occ.title, 'fa'))
  return out
}

export function occasionsInJalaliMonth(
  jy: number,
  jm: number,
  customOccasions: Occasion[],
  includeBuiltin = true
): Array<{ iso: string; jd: number; occ: Occasion }> {
  const first = j2d(jy, jm, 1)
  const len = monthLen(jy, jm)
  const out: Array<{ iso: string; jd: number; occ: Occasion }> = []
  for (let i = 0; i < len; i++) {
    const iso = isoOf(first + i)
    const list = occasionsOnIso(iso, customOccasions, includeBuiltin)
    for (const occ of list) {
      out.push({ iso, jd: i + 1, occ })
    }
  }
  return out
}

export function computeGiftStats(gifts: Gift[]) {
  let givenCount = 0
  let receivedCount = 0
  let ideaCount = 0
  let totalSpent = 0
  let totalReceivedValue = 0
  for (const g of gifts) {
    if (g.dir === 'given') {
      givenCount++
      if (g.price && g.price > 0) totalSpent += g.price
    } else if (g.dir === 'received') {
      receivedCount++
      if (g.price && g.price > 0) totalReceivedValue += g.price
    } else {
      if (!g.bought) ideaCount++
    }
  }
  return {
    total: gifts.length,
    givenCount,
    receivedCount,
    ideaCount,
    totalSpent,
    totalReceivedValue,
  }
}

export function filterGifts(
  gifts: Gift[],
  dirFilter: 'all' | GiftDir,
  query: string
): Gift[] {
  const ql = query.trim().toLowerCase()
  return [...gifts]
    .filter((g) => (dirFilter === 'all' ? true : g.dir === dirFilter))
    .filter((g) => {
      if (!ql) return true
      const hay = `${g.title} ${g.person} ${g.occasionTitle || ''} ${g.note || ''}`.toLowerCase()
      return hay.includes(ql)
    })
    .sort((a, b) => {
      if (a.dir === 'idea' && b.dir !== 'idea') return -1
      if (b.dir === 'idea' && a.dir !== 'idea') return 1
      return b.date.localeCompare(a.date)
    })
}

export function subtractDaysIso(iso: string, days: number): string {
  return isoOf(dnOfIso(iso) - Math.max(0, days))
}

export function occasionDraftFromIso(iso: string): { calendar: OccasionCalendar; month: number; day: number; year: number } {
  const j = d2j(dnOfIso(iso))
  return { calendar: 'jalali', month: j.jm, day: j.jd, year: j.jy }
}
