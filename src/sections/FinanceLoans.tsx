import { useState } from 'react'
import { useS, uid, type FinCat, type Loan } from '../store'
import {
  CAT_EMOJIS,
  addFinCat,
  daysUntilIso,
  getCatsByKind,
  initialDueIso,
  isLoanActive,
  loanProgressPct,
  loanRemainingAmount,
  loanRemainingInstallments,
  monthlyLoanCommitment,
  payLoanInstallment,
  removeFinCat,
  renameFinCat,
  totalRemainingLoanDebt,
  upcomingSchedule,
} from '../financeLoans'
import { fa, faDate, todayIso } from '../jalali'
import { Empty, Stat, Stats, confetti, num, money as moneyRaw } from '../ui'
import { AmtInput } from './FinanceTools'

export function CatManager({
  kind,
  onSelect,
  title,
}: {
  kind: 'in' | 'out'
  onSelect?: (name: string) => void
  title?: string
}) {
  const { s, set } = useS()
  const cats = getCatsByKind(s.finCats, kind)
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState(kind === 'out' ? '✨' : '💰')
  const [editId, setEditId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editEmoji, setEditEmoji] = useState('')

  const handleAdd = () => {
    const clean = name.trim()
    if (!clean) return
    set((x) => ({
      ...x,
      finCats: addFinCat(x.finCats, { id: uid(), name: clean, emoji: emoji || '✨', kind }),
    }))
    onSelect?.(clean)
    setName('')
  }

  const handleRename = (c: FinCat) => {
    const clean = editName.trim()
    if (!clean) return
    set((x) => {
      const nextCats = renameFinCat(x.finCats, c.id, clean, editEmoji || c.emoji)
      const nextBudgets = { ...x.budgets }
      if (c.name !== clean && Object.prototype.hasOwnProperty.call(nextBudgets, c.name)) {
        nextBudgets[clean] = nextBudgets[c.name]
        delete nextBudgets[c.name]
      }
      const nextTxs =
        c.name !== clean
          ? x.txs.map((t) => (t.type === kind && t.cat === c.name ? { ...t, cat: clean } : t))
          : x.txs
      return { ...x, finCats: nextCats, budgets: nextBudgets, txs: nextTxs }
    })
    if (onSelect && c.name !== clean) onSelect(clean)
    setEditId(null)
  }

  const handleRemove = (c: FinCat) => {
    if (cats.length <= 1) return
    const usedCount = s.txs.filter((t) => t.type === kind && t.cat === c.name).length
    const msg = usedCount
      ? `دستهٔ «${c.name}» در ${fa(usedCount)} تراکنش استفاده شده است. فقط از فهرست دسته‌ها حذف شود؟`
      : `دستهٔ «${c.name}» حذف شود؟`
    if (!confirm(msg)) return
    set((x) => {
      const nextBudgets = { ...x.budgets }
      delete nextBudgets[c.name]
      return { ...x, finCats: removeFinCat(x.finCats, c.id), budgets: nextBudgets }
    })
  }

  return (
    <div style={{ marginTop: 8 }}>
      <button type="button" className="mini" onClick={() => setOpen((v) => !v)}>
        {open ? '▲ بستن مدیریت دسته‌ها' : `⚙️ ${title || (kind === 'out' ? 'مدیریت دسته‌های هزینه / بودجه' : 'مدیریت دسته‌های درآمد')}`}
      </button>
      {open && (
        <div className="card" style={{ marginTop: 8, background: 'rgba(255,255,255,0.05)' }}>
          <small className="muted">
            {kind === 'out'
              ? 'می‌توانی دستهٔ جدید اضافه کنی، نام یا آیکن دسته‌های قبلی را تغییر بدهی یا موارد اضافی را حذف کنی:'
              : 'دسته‌های درآمد را برای ثبت دقیق‌تر ویرایش یا کم‌وزیاد کن:'}
          </small>
          <div className="row" style={{ marginTop: 6, flexWrap: 'wrap' }}>
            <input
              style={{ width: 52, textAlign: 'center' }}
              value={emoji}
              onChange={(e) => setEmoji(e.target.value)}
              aria-label="ایموجی دسته"
            />
            <input
              style={{ flex: 1, minWidth: 140 }}
              placeholder={kind === 'out' ? 'نام دسته جدید (مثلاً حیوان خانگی، کافه)' : 'نام منبع درآمد جدید'}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <button type="button" onClick={handleAdd}>
              ＋ افزودن دسته
            </button>
          </div>
          <div className="chips" style={{ marginTop: 6 }}>
            {CAT_EMOJIS.slice(0, 14).map((em) => (
              <button key={em} type="button" className={emoji === em ? 'on' : ''} onClick={() => setEmoji(em)}>
                {em}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
            {cats.map((c) => (
              <div className="item" key={c.id} style={{ gap: 6, flexWrap: 'wrap' }}>
                {editId === c.id ? (
                  <>
                    <input
                      style={{ width: 46, textAlign: 'center' }}
                      value={editEmoji}
                      onChange={(e) => setEditEmoji(e.target.value)}
                    />
                    <input
                      style={{ flex: 1, minWidth: 120 }}
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                    />
                    <button type="button" onClick={() => handleRename(c)}>✓ ذخیره</button>
                    <button type="button" onClick={() => setEditId(null)}>لغو</button>
                  </>
                ) : (
                  <>
                    <span style={{ flex: 1 }}>
                      {c.emoji} {c.name}
                    </span>
                    <button
                      type="button"
                      className="mini"
                      onClick={() => {
                        setEditId(c.id)
                        setEditName(c.name)
                        setEditEmoji(c.emoji)
                      }}
                    >
                      ✏️
                    </button>
                    <button type="button" className="mini" onClick={() => handleRemove(c)}>
                      🗑
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function LoansTab({ hide }: { hide: boolean }) {
  const { s, set } = useS()
  const money = (n: number) => (hide ? '••••' : moneyRaw(n))
  const today = todayIso()
  const loans = s.loans || []
  const activeLoans = loans.filter(isLoanActive)
  const monthlyTotal = monthlyLoanCommitment(loans)
  const remTotal = totalRemainingLoanDebt(loans)
  const sorted = [...loans].sort((a, b) => {
    const aa = isLoanActive(a) ? 0 : 1
    const bb = isLoanActive(b) ? 0 : 1
    if (aa !== bb) return aa - bb
    return (a.nextDueDate || '9999').localeCompare(b.nextDueDate || '9999')
  })

  const [editId, setEditId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [lender, setLender] = useState('')
  const [totalAmount, setTotalAmount] = useState(0)
  const [installmentAmount, setInstallmentAmount] = useState(0)
  const [totalInstallments, setTotalInstallments] = useState('12')
  const [paidInstallments, setPaidInstallments] = useState('0')
  const [dueDay, setDueDay] = useState('5')
  const [note, setNote] = useState('')
  const [logTxOnPay, setLogTxOnPay] = useState(true)

  const resetForm = () => {
    setEditId(null)
    setTitle('')
    setLender('')
    setTotalAmount(0)
    setInstallmentAmount(0)
    setTotalInstallments('12')
    setPaidInstallments('0')
    setDueDay('5')
    setNote('')
  }

  const startEdit = (l: Loan) => {
    setEditId(l.id)
    setTitle(l.title)
    setLender(l.lender)
    setTotalAmount(l.totalAmount)
    setInstallmentAmount(l.installmentAmount)
    setTotalInstallments(String(l.totalInstallments))
    setPaidInstallments(String(l.paidInstallments))
    setDueDay(String(l.dueDay))
    setNote(l.note)
  }

  const saveLoan = () => {
    const cleanTitle = title.trim()
    const totN = Math.max(1, Math.round(num(totalInstallments) || 1))
    const paidN = Math.max(0, Math.min(totN, Math.round(num(paidInstallments) || 0)))
    const dDay = Math.min(30, Math.max(1, Math.round(num(dueDay) || 1)))
    const instAmt =
      installmentAmount > 0 ? installmentAmount : totalAmount > 0 ? Math.round(totalAmount / totN) : 0
    if (!cleanTitle || instAmt <= 0) return

    const totAmt = totalAmount > 0 ? totalAmount : instAmt * totN
    const existing = editId ? loans.find((x) => x.id === editId) : undefined
    const nextDue =
      existing && existing.dueDay === dDay && existing.nextDueDate
        ? existing.nextDueDate
        : initialDueIso(today, dDay)

    const payload: Loan = {
      id: existing ? existing.id : uid(),
      title: cleanTitle,
      lender: lender.trim(),
      totalAmount: totAmt,
      installmentAmount: instAmt,
      totalInstallments: totN,
      paidInstallments: paidN,
      dueDay: dDay,
      nextDueDate: nextDue,
      startDate: existing ? existing.startDate : today,
      note: note.trim(),
    }

    set((x) => ({
      ...x,
      loans: existing
        ? (x.loans || []).map((k) => (k.id === existing.id ? payload : k))
        : [...(x.loans || []), payload],
    }))
    resetForm()
  }

  const handlePay = (l: Loan) => {
    if (!isLoanActive(l)) return
    const updated = payLoanInstallment(l, today)
    if (updated.paidInstallments >= updated.totalInstallments) confetti()
    set((x) => ({
      ...x,
      loans: (x.loans || []).map((k) => (k.id === l.id ? updated : k)),
      txs: logTxOnPay
        ? [
            ...x.txs,
            {
              id: uid(),
              date: today,
              type: 'out',
              amount: l.installmentAmount,
              cat: 'وام و قسط',
              note: `قسط ${fa(updated.paidInstallments)}/${fa(l.totalInstallments)} — ${l.title}`,
            },
          ]
        : x.txs,
    }))
  }

  const nextDueLoan = activeLoans.sort((a, b) => (a.nextDueDate || '9999').localeCompare(b.nextDueDate || '9999'))[0]
  const nextDueDays = nextDueLoan ? daysUntilIso(nextDueLoan.nextDueDate, today) : null

  return (
    <div>
      <Stats>
        <Stat icon="🏦" label="وام‌های فعال" value={fa(activeLoans.length)} />
        <Stat icon="📆" label="تعهد ماهانه اقساط" value={money(monthlyTotal)} />
        <Stat icon="💳" label="ماندهٔ کل وام‌ها" value={money(remTotal)} />
        <Stat
          icon="⏰"
          label="سررسید بعدی"
          value={
            nextDueDays === null
              ? '—'
              : nextDueDays < 0
                ? `${fa(Math.abs(nextDueDays))} روز معوق`
                : nextDueDays === 0
                  ? 'امروز'
                  : `${fa(nextDueDays)} روز دیگر`
          }
        />
      </Stats>

      <div className="card">
        <h3>{editId ? '✏️ ویرایش وام / قسط' : '🏦 افزودن وام یا خرید قسطی'}</h3>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <input
            style={{ flex: 1, minWidth: 160 }}
            placeholder="عنوان (مثلاً وام مسکن، قسط لپ‌تاپ، اسنپ‌پی)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <input
            style={{ flex: 1, minWidth: 140 }}
            placeholder="بانک / فروشنده (اختیاری)"
            value={lender}
            onChange={(e) => setLender(e.target.value)}
          />
        </div>
        <AmtInput
          label="مبلغ هر قسط"
          value={installmentAmount}
          onChange={setInstallmentAmount}
          chips={[500e3, 1e6, 2e6, 5e6, 10e6, 20e6]}
        />
        <AmtInput
          label="مبلغ کل وام / بازپرداخت (اختیاری)"
          value={totalAmount}
          onChange={setTotalAmount}
          chips={[10e6, 50e6, 100e6, 200e6, 500e6]}
        />
        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
          <label style={{ flex: 1, minWidth: 100 }}>
            <small className="muted">تعداد کل قسط</small>
            <input inputMode="numeric" value={totalInstallments} onChange={(e) => setTotalInstallments(e.target.value)} />
          </label>
          <label style={{ flex: 1, minWidth: 100 }}>
            <small className="muted">پرداخت‌شده تا الان</small>
            <input inputMode="numeric" value={paidInstallments} onChange={(e) => setPaidInstallments(e.target.value)} />
          </label>
          <label style={{ flex: 1, minWidth: 100 }}>
            <small className="muted">روز سررسید هر ماه</small>
            <input inputMode="numeric" placeholder="۱ تا ۳۰" value={dueDay} onChange={(e) => setDueDay(e.target.value)} />
          </label>
        </div>
        <input placeholder="یادداشت (مثلاً شماره وام یا حساب برداشت)" value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="row" style={{ marginTop: 6 }}>
          <button type="button" onClick={saveLoan}>
            {editId ? '✓ ذخیرهٔ تغییرات' : '＋ ثبت وام / قسط'}
          </button>
          {editId && (
            <button type="button" onClick={resetForm}>
              انصراف
            </button>
          )}
        </div>
      </div>

      {loans.length > 0 && (
        <label className="item" style={{ marginBottom: 8 }}>
          <input
            type="checkbox"
            checked={logTxOnPay}
            onChange={(e) => setLogTxOnPay(e.target.checked)}
          />
          <small>با ثبت پرداخت هر قسط، یک تراکنش هزینه در دستهٔ «وام و قسط» هم خودکار ثبت شود</small>
        </label>
      )}

      {sorted.length === 0 && <Empty icon="🏦" text="هنوز وام یا قسطی ثبت نشده. اولی را همین بالا اضافه کن." />}

      {sorted.map((l) => {
        const active = isLoanActive(l)
        const remCount = loanRemainingInstallments(l)
        const remAmt = loanRemainingAmount(l)
        const pct = loanProgressPct(l)
        const dLeft = active ? daysUntilIso(l.nextDueDate, today) : 0
        const statusColor = !active ? '#a8f0c0' : dLeft < 0 ? '#ff6b81' : dLeft <= 5 ? '#ffb347' : '#8fd0ff'
        const statusText = !active
          ? '✅ تسویه شده'
          : dLeft < 0
            ? `⚠️ ${fa(Math.abs(dLeft))} روز معوق`
            : dLeft === 0
              ? '⏰ سررسید امروز'
              : `سررسید ${fa(dLeft)} روز دیگر`
        const sched = active ? upcomingSchedule(l, 3) : []

        return (
          <div className="card" key={l.id} style={{ borderColor: active && dLeft <= 3 ? 'rgba(255,107,129,0.55)' : undefined }}>
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
              <div>
                <h4 style={{ margin: 0 }}>
                  🏦 {l.title} {l.lender ? <small className="muted">· {l.lender}</small> : null}
                </h4>
                <small style={{ color: statusColor }}>
                  {statusText}
                  {active && l.nextDueDate ? ` (${faDate(l.nextDueDate)})` : ''}
                </small>
              </div>
              <b style={{ whiteSpace: 'nowrap' }}>{money(l.installmentAmount)} / ماه</b>
            </div>

            <div className="pbar" style={{ margin: '10px 0 6px' }}>
              <i style={{ width: `${pct}%`, background: active ? '#c79bff' : '#a8f0c0' }} />
            </div>
            <div className="row" style={{ justifyContent: 'space-between', fontSize: 12 }}>
              <small>
                پرداخت‌شده: {fa(l.paidInstallments)} از {fa(l.totalInstallments)} قسط ({fa(pct)}٪)
              </small>
              <small>
                باقی‌مانده: {fa(remCount)} قسط · {money(remAmt)} تومان
              </small>
            </div>

            {sched.length > 0 && (
              <div style={{ marginTop: 8, fontSize: 12, opacity: 0.85 }}>
                <small className="muted">سررسیدهای بعدی: </small>
                {sched.map((sc, i) => (
                  <small key={sc.index}>
                    {i > 0 ? ' · ' : ''}
                    قسط {fa(sc.index)}: {faDate(sc.date)}
                  </small>
                ))}
              </div>
            )}

            {l.note && <small className="muted" style={{ display: 'block', marginTop: 4 }}>{l.note}</small>}

            <div className="row" style={{ marginTop: 10, gap: 6, flexWrap: 'wrap' }}>
              {active && (
                <button type="button" className="on" onClick={() => handlePay(l)}>
                  ✓ ثبت پرداخت قسط {fa(l.paidInstallments + 1)}
                </button>
              )}
              <button type="button" className="mini" onClick={() => startEdit(l)}>
                ✏️ ویرایش
              </button>
              <button
                type="button"
                className="mini"
                onClick={() => {
                  if (confirm(`وام «${l.title}» حذف شود؟`)) {
                    set((x) => ({ ...x, loans: (x.loans || []).filter((k) => k.id !== l.id) }))
                  }
                }}
              >
                🗑 حذف
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
