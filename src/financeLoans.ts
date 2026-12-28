import { d2j, dnOfIso, isoOf, j2d, monthLen } from './jalali'

export type FinCat = {
  id: string
  name: string
  emoji: string
  kind: 'in' | 'out'
}

export type Loan = {
  id: string
  title: string
  lender: string
  totalAmount: number
  installmentAmount: number
  totalInstallments: number
  paidInstallments: number
  dueDay: number
  nextDueDate: string
  startDate: string
  note: string
}

export const DEFAULT_FIN_CATS: FinCat[] = [
  { id: 'out-food', name: 'خوراک', emoji: '🍜', kind: 'out' },
  { id: 'out-trans', name: 'حمل‌ونقل', emoji: '🚕', kind: 'out' },
  { id: 'out-shop', name: 'خرید', emoji: '🛍️', kind: 'out' },
  { id: 'out-bills', name: 'قبوض', emoji: '💡', kind: 'out' },
  { id: 'out-health', name: 'سلامت', emoji: '💊', kind: 'out' },
  { id: 'out-beauty', name: 'زیبایی', emoji: '💄', kind: 'out' },
  { id: 'out-fun', name: 'سرگرمی', emoji: '🎬', kind: 'out' },
  { id: 'out-edu', name: 'آموزش', emoji: '📚', kind: 'out' },
  { id: 'out-rent', name: 'اجاره', emoji: '🏠', kind: 'out' },
  { id: 'out-loan', name: 'وام و قسط', emoji: '🏦', kind: 'out' },
  { id: 'out-other', name: 'سایر', emoji: '✨', kind: 'out' },
  { id: 'in-salary', name: 'حقوق', emoji: '💼', kind: 'in' },
  { id: 'in-proj', name: 'پروژه', emoji: '💻', kind: 'in' },
  { id: 'in-gift', name: 'هدیه', emoji: '🎁', kind: 'in' },
  { id: 'in-inv', name: 'سرمایه‌گذاری', emoji: '📈', kind: 'in' },
  { id: 'in-other', name: 'سایر', emoji: '✨', kind: 'in' },
]

export const CAT_EMOJIS = [
  '🍜', '☕', '🚕', '🚗', '🛍️', '👗', '💡', '📱', '💊', '🏥',
  '💄', '💇‍♀️', '🎬', '🎮', '📚', '🎓', '🏠', '🏦', '💳', '🐾',
  '✈️', '🎁', '💼', '💻', '📈', '🌿', '🏋️‍♀️', '✨',
]

export function getCatsByKind(finCats: FinCat[] | undefined, kind: 'in' | 'out'): FinCat[] {
  const list = Array.isArray(finCats) ? finCats : DEFAULT_FIN_CATS
  return list.filter((c) => c.kind === kind)
}

export function getCatEmoji(finCats: FinCat[] | undefined, name: string, kind?: 'in' | 'out'): string {
  const list = Array.isArray(finCats) ? finCats : DEFAULT_FIN_CATS
  const exact = list.find((c) => c.name === name && (!kind || c.kind === kind))
  if (exact) return exact.emoji
  const fallback = DEFAULT_FIN_CATS.find((c) => c.name === name)
  return fallback?.emoji || '✨'
}

export function addFinCat(
  finCats: FinCat[],
  cat: { id: string; name: string; emoji: string; kind: 'in' | 'out' }
): FinCat[] {
  const cleanName = cat.name.trim()
  if (!cleanName) return finCats
  if (finCats.some((c) => c.kind === cat.kind && c.name === cleanName)) return finCats
  return [...finCats, { id: cat.id, name: cleanName, emoji: cat.emoji.trim() || '✨', kind: cat.kind }]
}

export function removeFinCat(finCats: FinCat[], id: string): FinCat[] {
  return finCats.filter((c) => c.id !== id)
}

export function renameFinCat(finCats: FinCat[], id: string, name: string, emoji?: string): FinCat[] {
  const cleanName = name.trim()
  if (!cleanName) return finCats
  return finCats.map((c) =>
    c.id === id ? { ...c, name: cleanName, emoji: emoji ? emoji.trim() || c.emoji : c.emoji } : c
  )
}

/**
 * Pure Jalali month advancement: moves a given YYYY-MM-DD date forward by 1 Jalali month,
 * clamped to the valid length of the target month and aligned to `dueDay`.
 */
export function nextJalaliDueIso(currentIso: string, dueDay: number): string {
  const j = d2j(dnOfIso(currentIso))
  let ny = j.jy
  let nm = j.jm + 1
  if (nm > 12) {
    nm = 1
    ny += 1
  }
  const safeDay = Math.min(monthLen(ny, nm), Math.max(1, Math.round(dueDay || j.jd)))
  return isoOf(j2d(ny, nm, safeDay))
}

export function initialDueIso(todayIso: string, dueDay: number): string {
  const j = d2j(dnOfIso(todayIso))
  const clampedToday = Math.min(monthLen(j.jy, j.jm), Math.max(1, Math.round(dueDay || j.jd)))
  if (clampedToday >= j.jd) {
    return isoOf(j2d(j.jy, j.jm, clampedToday))
  }
  return nextJalaliDueIso(todayIso, dueDay)
}

export function daysUntilIso(targetIso: string, todayIso: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(targetIso) || !/^\d{4}-\d{2}-\d{2}$/.test(todayIso)) return 0
  return dnOfIso(targetIso) - dnOfIso(todayIso)
}

export function loanRemainingInstallments(loan: Loan): number {
  return Math.max(0, Math.round(loan.totalInstallments) - Math.round(loan.paidInstallments))
}

export function loanRemainingAmount(loan: Loan): number {
  const remCount = loanRemainingInstallments(loan)
  if (remCount === 0) return 0
  const byInstallments = remCount * Math.max(0, loan.installmentAmount || 0)
  return byInstallments > 0 ? byInstallments : Math.max(0, loan.totalAmount - loan.paidInstallments * loan.installmentAmount)
}

export function loanProgressPct(loan: Loan): number {
  const total = Math.max(1, Math.round(loan.totalInstallments || 1))
  return Math.min(100, Math.max(0, Math.round((Math.round(loan.paidInstallments) / total) * 100)))
}

export function isLoanActive(loan: Loan): boolean {
  return loanRemainingInstallments(loan) > 0
}

export function monthlyLoanCommitment(loans: Loan[]): number {
  return (loans || [])
    .filter(isLoanActive)
    .reduce((sum, l) => sum + Math.max(0, Number(l.installmentAmount) || 0), 0)
}

export function totalRemainingLoanDebt(loans: Loan[]): number {
  return (loans || []).reduce((sum, l) => sum + loanRemainingAmount(l), 0)
}

export function payLoanInstallment(loan: Loan, todayIso: string): Loan {
  if (!isLoanActive(loan)) return loan
  const nextPaid = Math.min(loan.totalInstallments, loan.paidInstallments + 1)
  const baseDate = /^\d{4}-\d{2}-\d{2}$/.test(loan.nextDueDate) ? loan.nextDueDate : todayIso
  return {
    ...loan,
    paidInstallments: nextPaid,
    nextDueDate: nextPaid >= loan.totalInstallments ? loan.nextDueDate : nextJalaliDueIso(baseDate, loan.dueDay),
  }
}

export function upcomingLoans(loans: Loan[], todayIso: string, windowDays = 14): Array<Loan & { daysLeft: number }> {
  return (loans || [])
    .filter(isLoanActive)
    .map((l) => ({ ...l, daysLeft: daysUntilIso(l.nextDueDate, todayIso) }))
    .filter((l) => l.daysLeft <= windowDays)
    .sort((a, b) => a.daysLeft - b.daysLeft)
}

export function debtToIncomeRatio(monthlyCommitments: number, monthlyIncome: number): number {
  if (!monthlyIncome || monthlyIncome <= 0) return 0
  return Math.round((Math.max(0, monthlyCommitments) / monthlyIncome) * 100)
}

export function upcomingSchedule(loan: Loan, count = 3): Array<{ index: number; date: string; amount: number }> {
  const rem = loanRemainingInstallments(loan)
  const n = Math.min(count, rem)
  const rows: Array<{ index: number; date: string; amount: number }> = []
  let cur = loan.nextDueDate
  for (let i = 0; i < n; i++) {
    rows.push({
      index: loan.paidInstallments + i + 1,
      date: cur,
      amount: loan.installmentAmount,
    })
    cur = nextJalaliDueIso(cur, loan.dueDay)
  }
  return rows
}
