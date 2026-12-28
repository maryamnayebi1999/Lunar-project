import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_FIN_CATS,
  Loan,
  addFinCat,
  debtToIncomeRatio,
  daysUntilIso,
  getCatsByKind,
  loanProgressPct,
  loanRemainingAmount,
  loanRemainingInstallments,
  monthlyLoanCommitment,
  nextJalaliDueIso,
  payLoanInstallment,
  removeFinCat,
  renameFinCat,
  totalRemainingLoanDebt,
  upcomingLoans,
  upcomingSchedule,
} from './financeLoans'

const sampleLoan: Loan = {
  id: 'l1',
  title: 'وام کلینیک',
  lender: 'بانک ملت',
  totalAmount: 120_000_000,
  installmentAmount: 5_000_000,
  totalInstallments: 24,
  paidInstallments: 4,
  dueDay: 15,
  nextDueDate: '2026-12-30',
  startDate: '2026-08-30',
  note: '',
}

test('loan balance, progress, monthly commitment and DTI calculations are accurate', () => {
  assert.equal(loanRemainingInstallments(sampleLoan), 20)
  assert.equal(loanRemainingAmount(sampleLoan), 100_000_000)
  assert.equal(loanProgressPct(sampleLoan), 17)
  assert.equal(monthlyLoanCommitment([sampleLoan]), 5_000_000)
  assert.equal(totalRemainingLoanDebt([sampleLoan]), 100_000_000)
  assert.equal(debtToIncomeRatio(5_000_000, 25_000_000), 20)
  assert.equal(debtToIncomeRatio(5_000_000, 0), 0)
})

test('paying a loan installment increments paid count and advances Jalali due date', () => {
  const paid = payLoanInstallment(sampleLoan, '2026-12-28')
  assert.equal(paid.paidInstallments, 5)
  assert.ok(paid.nextDueDate > sampleLoan.nextDueDate)
  const schedule = upcomingSchedule(paid, 3)
  assert.equal(schedule.length, 3)
  assert.equal(schedule[0].index, 6)

  const dueSoon = upcomingLoans([sampleLoan], '2026-12-28', 7)
  assert.equal(dueSoon.length, 1)
  assert.equal(dueSoon[0].daysLeft, daysUntilIso('2026-12-30', '2026-12-28'))

  const nextM = nextJalaliDueIso('2026-12-30', 15)
  assert.match(nextM, /^\d{4}-\d{2}-\d{2}$/)
})

test('custom finance categories can be added, renamed, and removed safely', () => {
  const initOut = getCatsByKind(DEFAULT_FIN_CATS, 'out')
  assert.ok(initOut.some((c) => c.name === 'وام و قسط'))
  const added = addFinCat(DEFAULT_FIN_CATS, { id: 'c-pet', name: 'حیوان خانگی', emoji: '🐾', kind: 'out' })
  assert.equal(added.length, DEFAULT_FIN_CATS.length + 1)
  // Duplicate name in same kind is ignored
  const dup = addFinCat(added, { id: 'c-pet2', name: 'حیوان خانگی', emoji: '🐶', kind: 'out' })
  assert.equal(dup.length, added.length)
  const renamed = renameFinCat(added, 'c-pet', 'پت‌شاپ', '🐶')
  assert.equal(renamed.find((c) => c.id === 'c-pet')?.name, 'پت‌شاپ')
  const removed = removeFinCat(renamed, 'c-pet')
  assert.equal(removed.length, DEFAULT_FIN_CATS.length)
})
