import { useEffect, useMemo, useState } from 'react'
import { useS, uid } from '../store'
import { d2j, dnOfIso, fa, faDate, MONTHS, todayIso } from '../jalali'
import { Empty, num, Stat, Stats, confetti } from '../ui'
import { fmt, words } from '../finlib'
import { blip } from '../sound'
import {
  computeGiftStats,
  countdownLabel,
  filterGifts,
  getUpcomingOccasions,
  GIFT_DIR_META,
  GREGORIAN_MONTHS,
  gregorianMonthLen,
  nextOccasionIso,
  OCCASION_KIND_META,
  occasionDateLabel,
  occasionDraftFromIso,
  subtractDaysIso,
  type Gift,
  type GiftDir,
  type Occasion,
  type OccasionCalendar,
  type OccasionKind,
} from '../occasions'

export type OccasionsPrefill = {
  sub?: 'occasions' | 'gifts'
  iso?: string
  occasionId?: string
  person?: string
  occasionTitle?: string
  dir?: GiftDir
  seq: number
}

const PERSONAL_KINDS: Array<Exclude<OccasionKind, 'national' | 'cultural'>> = [
  'birthday',
  'anniversary',
  'celebration',
  'memorial',
  'other',
]

export default function Occasions({
  prefill,
  onClearPrefill,
  onJumpToDate,
}: {
  prefill?: OccasionsPrefill | null
  onClearPrefill?: () => void
  onJumpToDate?: (iso: string) => void
}) {
  const { s, set } = useS()
  const today = todayIso()
  const todayJ = d2j(dnOfIso(today))

  const [sub, setSub] = useState<'occasions' | 'gifts'>('occasions')
  const [notice, setNotice] = useState('')

  // Occasion form state
  const [occFormOpen, setOccFormOpen] = useState(false)
  const [editingOccId, setEditingOccId] = useState<string | null>(null)
  const [oTitle, setOTitle] = useState('')
  const [oPerson, setOPerson] = useState('')
  const [oKind, setOKind] = useState<Exclude<OccasionKind, 'national' | 'cultural'>>('birthday')
  const [oCal, setOCal] = useState<OccasionCalendar>('jalali')
  const [oMonth, setOMonth] = useState(todayJ.jm)
  const [oDay, setODay] = useState(todayJ.jd)
  const [oYear, setOYear] = useState('')
  const [oYearly, setOYearly] = useState(true)
  const [oRemind, setORemind] = useState(3)
  const [oEmoji, setOEmoji] = useState('')
  const [oNote, setONote] = useState('')
  const [builtinFilter, setBuiltinFilter] = useState<'month' | 'soon' | 'all'>('soon')

  // Gift form state
  const [giftFormOpen, setGiftFormOpen] = useState(false)
  const [editingGiftId, setEditingGiftId] = useState<string | null>(null)
  const [gDir, setGDir] = useState<GiftDir>('idea')
  const [gTitle, setGTitle] = useState('')
  const [gPerson, setGPerson] = useState('')
  const [gDate, setGDate] = useState(today)
  const [gOccId, setGOccId] = useState('')
  const [gOccTitle, setGOccTitle] = useState('')
  const [gPrice, setGPrice] = useState('')
  const [gNote, setGNote] = useState('')
  const [gLogTx, setGLogTx] = useState(false)
  const [giftFilter, setGiftFilter] = useState<'all' | GiftDir>('all')
  const [giftQuery, setGiftQuery] = useState('')

  const flash = (msg: string) => {
    setNotice(msg)
    window.setTimeout(() => {
      setNotice((cur) => (cur === msg ? '' : cur))
    }, 2800)
  }

  const resetOccForm = (isoSeed?: string) => {
    const draft = occasionDraftFromIso(isoSeed || today)
    setEditingOccId(null)
    setOTitle('')
    setOPerson('')
    setOKind('birthday')
    setOCal(draft.calendar)
    setOMonth(draft.month)
    setODay(draft.day)
    setOYear('')
    setOYearly(true)
    setORemind(3)
    setOEmoji('')
    setONote('')
  }

  const resetGiftForm = (opts?: { iso?: string; occasionId?: string; person?: string; occasionTitle?: string; dir?: GiftDir }) => {
    setEditingGiftId(null)
    setGDir(opts?.dir || 'idea')
    setGTitle('')
    setGPerson(opts?.person || '')
    setGDate(opts?.iso || today)
    setGOccId(opts?.occasionId || '')
    setGOccTitle(opts?.occasionTitle || '')
    setGPrice('')
    setGNote('')
    setGLogTx(false)
  }

  useEffect(() => {
    if (!prefill) return
    if (prefill.sub === 'gifts') {
      setSub('gifts')
      resetGiftForm({
        iso: prefill.iso || today,
        occasionId: prefill.occasionId,
        person: prefill.person,
        occasionTitle: prefill.occasionTitle,
        dir: prefill.dir || 'idea',
      })
      setGiftFormOpen(true)
      setOccFormOpen(false)
    } else {
      setSub('occasions')
      resetOccForm(prefill.iso || today)
      setOccFormOpen(true)
      setGiftFormOpen(false)
    }
    onClearPrefill?.()
  }, [prefill?.seq])

  const upcomingPersonal = useMemo(
    () => getUpcomingOccasions(s.occasions, today, false, 366),
    [s.occasions, today]
  )

  const upcomingBuiltin = useMemo(() => {
    const all = getUpcomingOccasions([], today, true, 366)
    if (builtinFilter === 'soon') return all.filter((x) => x.daysLeft <= 60)
    if (builtinFilter === 'month') {
      return all.filter((x) => d2j(dnOfIso(x.nextIso)).jm === todayJ.jm)
    }
    return all
  }, [today, builtinFilter, todayJ.jm])

  const nextPersonal = upcomingPersonal[0] || null
  const giftStats = useMemo(() => computeGiftStats(s.gifts), [s.gifts])
  const filteredGifts = useMemo(
    () => filterGifts(s.gifts, giftFilter, giftQuery),
    [s.gifts, giftFilter, giftQuery]
  )

  const maxDayForPicker = oCal === 'jalali' ? (oMonth <= 6 ? 31 : 30) : gregorianMonthLen(2024, oMonth)
  useEffect(() => {
    if (oDay > maxDayForPicker) setODay(maxDayForPicker)
  }, [oCal, oMonth, maxDayForPicker, oDay])

  const saveOccasion = () => {
    const title = oTitle.trim()
    if (!title) return
    const yr = num(oYear)
    const cleanYear = yr >= 1200 && yr <= 2200 ? Math.round(yr) : undefined
    const occ: Occasion = {
      id: editingOccId || uid(),
      title,
      person: oPerson.trim() || undefined,
      kind: oKind,
      calendar: oCal,
      month: oMonth,
      day: Math.min(maxDayForPicker, Math.max(1, oDay)),
      year: cleanYear,
      yearly: oYearly,
      remindDays: Math.max(0, Math.min(60, Math.round(oRemind) || 0)),
      emoji: oEmoji.trim() || OCCASION_KIND_META[oKind].emoji,
      note: oNote.trim() || undefined,
    }
    set((x) => ({
      ...x,
      occasions: editingOccId
        ? x.occasions.map((it) => (it.id === editingOccId ? occ : it))
        : [occ, ...x.occasions],
    }))
    flash(editingOccId ? `✓ مناسبت «${occ.title}» ویرایش شد.` : `✓ مناسبت «${occ.title}» در تقویم ثبت شد.`)
    blip(740)
    if (!editingOccId) confetti()
    resetOccForm()
    setOccFormOpen(false)
  }

  const editOccasion = (occ: Occasion) => {
    setEditingOccId(occ.id)
    setOTitle(occ.title)
    setOPerson(occ.person || '')
    setOKind(
      occ.kind === 'national' || occ.kind === 'cultural' ? 'other' : occ.kind
    )
    setOCal(occ.calendar)
    setOMonth(occ.month)
    setODay(occ.day)
    setOYear(occ.year ? String(occ.year) : '')
    setOYearly(occ.yearly)
    setORemind(occ.remindDays ?? 3)
    setOEmoji(occ.emoji || '')
    setONote(occ.note || '')
    setSub('occasions')
    setOccFormOpen(true)
  }

  const deleteOccasion = (occ: Occasion) => {
    if (!confirm(`مناسبت «${occ.title}» حذف شود؟`)) return
    set((x) => ({ ...x, occasions: x.occasions.filter((it) => it.id !== occ.id) }))
    flash(`🗑 «${occ.title}» حذف شد.`)
  }

  const addOccasionReminder = (occ: Occasion) => {
    const nextIso = nextOccasionIso(occ, today)
    if (!nextIso) {
      flash('تاریخ این مناسبت گذشته است.')
      return
    }
    const lead = occ.remindDays ?? 0
    const remDate = subtractDaysIso(nextIso, lead)
    const label = lead > 0 ? `${occ.emoji || '🎉'} ${occ.title} (${fa(lead)} روز مانده)` : `${occ.emoji || '🎉'} ${occ.title}`
    set((x) => ({
      ...x,
      reminders: [
        ...x.reminders,
        { id: uid(), title: label, date: remDate, time: '09:00', on: true, kind: 'occasion' },
      ],
    }))
    flash(`🔔 یادآور برای ${faDate(remDate)} ثبت شد.`)
    blip(680)
  }

  const openGiftForOccasion = (occ: Occasion, nextIso?: string) => {
    setSub('gifts')
    resetGiftForm({
      iso: nextIso || nextOccasionIso(occ, today) || today,
      occasionId: occ.id,
      person: occ.person || '',
      occasionTitle: occ.title,
      dir: 'idea',
    })
    setGiftFormOpen(true)
    setOccFormOpen(false)
  }

  const saveGift = () => {
    const title = gTitle.trim()
    if (!title) return
    const price = num(gPrice)
    const cleanPrice = price > 0 ? Math.round(price) : undefined
    const linkedOcc = s.occasions.find((o) => o.id === gOccId)
    const willLogTx = gDir === 'given' && gLogTx && !!cleanPrice && !editingGiftId
    const gift: Gift = {
      id: editingGiftId || uid(),
      title,
      person: gPerson.trim(),
      dir: gDir,
      date: /^\d{4}-\d{2}-\d{2}$/.test(gDate) ? gDate : today,
      occasionId: linkedOcc?.id || gOccId || undefined,
      occasionTitle: gOccTitle.trim() || linkedOcc?.title || undefined,
      price: cleanPrice,
      bought: gDir === 'given',
      txLogged: willLogTx ? true : s.gifts.find((g) => g.id === editingGiftId)?.txLogged,
      note: gNote.trim() || undefined,
    }
    set((x) => {
      const nextGifts = editingGiftId
        ? x.gifts.map((it) => (it.id === editingGiftId ? gift : it))
        : [gift, ...x.gifts]
      const nextTxs = willLogTx
        ? [
            ...x.txs,
            {
              id: uid(),
              date: gift.date,
              type: 'out' as const,
              amount: cleanPrice!,
              cat: 'خرید',
              note: `کادو: ${gift.title}${gift.person ? ` برای ${gift.person}` : ''}${gift.occasionTitle ? ` (${gift.occasionTitle})` : ''}`,
            },
          ]
        : x.txs
      return { ...x, gifts: nextGifts, txs: nextTxs }
    })
    flash(
      willLogTx
        ? `✓ کادو «${gift.title}» ثبت شد و هزینه در امور مالی افزوده شد.`
        : editingGiftId
          ? `✓ کادو «${gift.title}» ویرایش شد.`
          : `✓ کادو «${gift.title}» ثبت شد.`
    )
    blip(740)
    if (!editingGiftId && gDir !== 'idea') confetti()
    resetGiftForm()
    setGiftFormOpen(false)
  }

  const editGift = (g: Gift) => {
    setEditingGiftId(g.id)
    setGDir(g.dir)
    setGTitle(g.title)
    setGPerson(g.person)
    setGDate(g.date)
    setGOccId(g.occasionId || '')
    setGOccTitle(g.occasionTitle || '')
    setGPrice(g.price ? String(g.price) : '')
    setGNote(g.note || '')
    setGLogTx(false)
    setSub('gifts')
    setGiftFormOpen(true)
  }

  const deleteGift = (g: Gift) => {
    if (!confirm(`کادو «${g.title}» حذف شود؟`)) return
    set((x) => ({ ...x, gifts: x.gifts.filter((it) => it.id !== g.id) }))
    flash(`🗑 «${g.title}» حذف شد.`)
  }

  const markIdeaGiven = (g: Gift) => {
    set((x) => ({
      ...x,
      gifts: x.gifts.map((it) => (it.id === g.id ? { ...it, dir: 'given' as const, bought: true, date: today } : it)),
    }))
    flash(`🎁 «${g.title}» به لیست هدایای داده‌شده منتقل شد!`)
    blip(820)
    confetti()
  }

  const logGiftToFinance = (g: Gift) => {
    if (!g.price || g.price <= 0) {
      flash('برای ثبت در امور مالی ابتدا مبلغ کادو را از دکمهٔ ویرایش وارد کنید.')
      return
    }
    if (g.txLogged) return
    set((x) => ({
      ...x,
      gifts: x.gifts.map((it) => (it.id === g.id ? { ...it, txLogged: true } : it)),
      txs: [
        ...x.txs,
        {
          id: uid(),
          date: g.date,
          type: 'out',
          amount: g.price!,
          cat: 'خرید',
          note: `کادو: ${g.title}${g.person ? ` برای ${g.person}` : ''}${g.occasionTitle ? ` (${g.occasionTitle})` : ''}`,
        },
      ],
    }))
    flash(`💰 هزینهٔ «${g.title}» (${fmt(g.price)} تومان) در امور مالی ثبت شد.`)
    blip(720)
  }

  const parsedPricePreview = num(gPrice)

  return (
    <div className="occ-wrap" data-testid="occasions-panel">
      <Stats>
        <Stat
          icon={nextPersonal?.occ.emoji || '🎉'}
          label={nextPersonal ? nextPersonal.occ.title : 'مناسبت بعدی'}
          value={nextPersonal ? countdownLabel(nextPersonal.daysLeft) : '—'}
        />
        <Stat icon="🎂" label="مناسبت‌های شخصی" value={fa(s.occasions.length)} />
        <Stat icon="💡" label="ایده‌های کادو" value={fa(giftStats.ideaCount)} />
        <Stat
          icon="🎁"
          label="هزینهٔ کادوها"
          value={giftStats.totalSpent > 0 ? fmt(giftStats.totalSpent) : '۰'}
        />
      </Stats>

      {notice && <div className="occ-toast">{notice}</div>}

      <div className="occ-bar">
        <div className="occ-subtabs" role="tablist">
          <button
            type="button"
            className={sub === 'occasions' ? 'on' : ''}
            onClick={() => setSub('occasions')}
          >
            🎉 مناسبت‌ها ({fa(s.occasions.length)})
          </button>
          <button
            type="button"
            className={sub === 'gifts' ? 'on' : ''}
            onClick={() => setSub('gifts')}
          >
            🎁 دفترچهٔ کادوها ({fa(s.gifts.length)})
          </button>
        </div>

        <div className="occ-actions">
          {sub === 'occasions' ? (
            <button
              type="button"
              className="occ-addbtn"
              onClick={() => {
                if (occFormOpen && !editingOccId) {
                  setOccFormOpen(false)
                } else {
                  resetOccForm()
                  setOccFormOpen(true)
                }
              }}
            >
              {occFormOpen && !editingOccId ? '✕ بستن فرم' : '＋ مناسبت جدید'}
            </button>
          ) : (
            <button
              type="button"
              className="occ-addbtn"
              onClick={() => {
                if (giftFormOpen && !editingGiftId) {
                  setGiftFormOpen(false)
                } else {
                  resetGiftForm()
                  setGiftFormOpen(true)
                }
              }}
            >
              {giftFormOpen && !editingGiftId ? '✕ بستن فرم' : '＋ ثبت کادو'}
            </button>
          )}
        </div>
      </div>

      {sub === 'occasions' && (
        <div className="occ-sec">
          {occFormOpen && (
            <div className="card occ-form" data-testid="occasion-form">
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <h4 style={{ margin: 0 }}>
                  {editingOccId ? '✏️ ویرایش مناسبت' : '🎉 افزودن مناسبت جدید'}
                </h4>
                <button
                  type="button"
                  className="mini"
                  onClick={() => {
                    setOccFormOpen(false)
                    resetOccForm()
                  }}
                >
                  ✕
                </button>
              </div>

              <div className="occ-grid">
                <input
                  value={oTitle}
                  onChange={(e) => setOTitle(e.target.value)}
                  placeholder="عنوان مناسبت (مثلاً تولد مامان، سالگرد ازدواج…)"
                  aria-label="عنوان مناسبت"
                />
                <input
                  value={oPerson}
                  onChange={(e) => setOPerson(e.target.value)}
                  placeholder="نام شخص مرتبط (اختیاری)"
                  aria-label="نام شخص"
                />
                <select
                  value={oKind}
                  onChange={(e) => setOKind(e.target.value as Exclude<OccasionKind, 'national' | 'cultural'>)}
                  aria-label="نوع مناسبت"
                >
                  {PERSONAL_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {OCCASION_KIND_META[k].emoji} {OCCASION_KIND_META[k].label}
                    </option>
                  ))}
                </select>
                <select
                  value={oCal}
                  onChange={(e) => setOCal(e.target.value as OccasionCalendar)}
                  aria-label="نوع تقویم"
                >
                  <option value="jalali">تقویم شمسی (ایران)</option>
                  <option value="gregorian">تقویم میلادی</option>
                </select>
                <select
                  value={oMonth}
                  onChange={(e) => setOMonth(Number(e.target.value))}
                  aria-label="ماه"
                >
                  {(oCal === 'jalali' ? MONTHS : GREGORIAN_MONTHS).map((name, idx) => (
                    <option key={name} value={idx + 1}>
                      {name}
                    </option>
                  ))}
                </select>
                <select
                  value={oDay}
                  onChange={(e) => setODay(Number(e.target.value))}
                  aria-label="روز"
                >
                  {Array.from({ length: maxDayForPicker }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d}>
                      {fa(d)}
                    </option>
                  ))}
                </select>
                <input
                  value={oYear}
                  onChange={(e) => setOYear(e.target.value)}
                  placeholder={oCal === 'jalali' ? 'سال شروع/تولد (مثلاً ۱۳۶۵)' : 'سال شروع/تولد (مثلاً 2020)'}
                  inputMode="numeric"
                  aria-label="سال"
                />
                <select
                  value={oRemind}
                  onChange={(e) => setORemind(Number(e.target.value))}
                  aria-label="یادآوری"
                >
                  <option value={0}>یادآوری همان روز</option>
                  <option value={1}>یادآوری ۱ روز قبل</option>
                  <option value={3}>یادآوری ۳ روز قبل</option>
                  <option value={7}>یادآوری ۱ هفته قبل</option>
                  <option value={14}>یادآوری ۲ هفته قبل</option>
                </select>
                <input
                  value={oEmoji}
                  onChange={(e) => setOEmoji(e.target.value)}
                  placeholder={`ایموجی (پیش‌فرض ${OCCASION_KIND_META[oKind].emoji})`}
                  aria-label="ایموجی"
                />
                <label className="occ-check">
                  <input
                    type="checkbox"
                    checked={oYearly}
                    onChange={(e) => setOYearly(e.target.checked)}
                  />
                  <span>تکرار هر سال</span>
                </label>
              </div>
              <textarea
                rows={2}
                value={oNote}
                onChange={(e) => setONote(e.target.value)}
                placeholder="یادداشت یا ایدهٔ کوتاه برای جشن و کادو…"
              />
              <div className="row">
                <button type="button" className="occ-addbtn" disabled={!oTitle.trim()} onClick={saveOccasion}>
                  {editingOccId ? '✓ ذخیره تغییرات' : '✓ ثبت مناسبت'}
                </button>
              </div>
            </div>
          )}

          <div className="card">
            <h4 className="occ-h">🎂 مناسبت‌های شخصی پیش رو</h4>
            {upcomingPersonal.length === 0 ? (
              <Empty
                icon="🎉"
                text="هنوز مناسبت شخصی ثبت نشده! تولدها، سالگردها و روزهای مهم را اضافه کن تا روی تقویم نمایش داده شوند."
              />
            ) : (
              <div className="occ-list">
                {upcomingPersonal.map(({ occ, nextIso, daysLeft, yearsText }) => {
                  const linkedGifts = s.gifts.filter(
                    (g) => g.occasionId === occ.id || (occ.person && g.person && g.person === occ.person)
                  )
                  const kindMeta =
                    occ.kind === 'national' || occ.kind === 'cultural'
                      ? { label: 'مناسبت', emoji: occ.emoji || '🎉', color: '#ffd07a' }
                      : OCCASION_KIND_META[occ.kind]
                  return (
                    <div
                      key={occ.id}
                      className={'occ-item' + (daysLeft === 0 ? ' today' : daysLeft <= 7 ? ' soon' : '')}
                    >
                      <span className="occ-ico" style={{ background: kindMeta.color + '28' }}>
                        {occ.emoji || kindMeta.emoji}
                      </span>
                      <div className="occ-main">
                        <div className="occ-title-row">
                          <b>{occ.title}</b>
                          <span className={'occ-cd' + (daysLeft <= 3 ? ' hot' : '')}>
                            {countdownLabel(daysLeft)}
                          </span>
                          {yearsText && <span className="occ-yr">{yearsText}</span>}
                        </div>
                        <small className="muted">
                          {occasionDateLabel(occ)}
                          {occ.calendar === 'gregorian' ? ` (معادل ${faDate(nextIso)})` : ''}
                          {occ.person ? ` · ${occ.person}` : ''}
                          {linkedGifts.length > 0 ? ` · ${fa(linkedGifts.length)} کادو/ایده` : ''}
                        </small>
                        {occ.note && <small className="occ-note">{occ.note}</small>}
                      </div>
                      <div className="occ-item-btns">
                        <button
                          type="button"
                          className="mini"
                          title="ثبت کادو یا ایده برای این مناسبت"
                          onClick={() => openGiftForOccasion(occ, nextIso)}
                        >
                          🎁
                        </button>
                        <button
                          type="button"
                          className="mini"
                          title="افزودن یادآور"
                          onClick={() => addOccasionReminder(occ)}
                        >
                          🔔
                        </button>
                        {onJumpToDate && (
                          <button
                            type="button"
                            className="mini"
                            title="مشاهده در تقویم"
                            onClick={() => onJumpToDate(nextIso)}
                          >
                            📅
                          </button>
                        )}
                        <button type="button" className="mini" title="ویرایش" onClick={() => editOccasion(occ)}>
                          ✏️
                        </button>
                        <button type="button" className="mini" title="حذف" onClick={() => deleteOccasion(occ)}>
                          🗑
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="card">
            <div className="occ-h-row">
              <h4 className="occ-h" style={{ margin: 0 }}>🇮🇷 مناسبت‌های رسمی و فرهنگی</h4>
              <div className="occ-pills">
                {(
                  [
                    ['soon', '۶۰ روز آینده'],
                    ['month', 'این ماه'],
                    ['all', 'کل سال'],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    className={builtinFilter === k ? 'on' : ''}
                    onClick={() => setBuiltinFilter(k)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
            <div className="occ-bi-grid">
              {upcomingBuiltin.map(({ occ, nextIso, daysLeft }) => (
                <button
                  key={occ.id + nextIso}
                  type="button"
                  className={'occ-bi-card' + (occ.holiday ? ' holiday' : '')}
                  onClick={() => onJumpToDate?.(nextIso)}
                >
                  <span className="occ-bi-em">{occ.emoji || '🌙'}</span>
                  <div>
                    <b>{occ.title}</b>
                    <small>
                      {faDate(nextIso)} · {countdownLabel(daysLeft)}
                      {occ.holiday ? ' · تعطیل رسمی' : ''}
                    </small>
                  </div>
                </button>
              ))}
            </div>
            <small className="muted" style={{ display: 'block', marginTop: 8 }}>
              اعیاد و مناسبت‌های قمری متغیر (مثل فطر یا قربان) را می‌توانی با دکمهٔ «＋ مناسبت جدید» با تاریخ دقیق سال اضافه کنی.
            </small>
          </div>
        </div>
      )}

      {sub === 'gifts' && (
        <div className="occ-sec">
          {giftFormOpen && (
            <div className="card occ-form" data-testid="gift-form">
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <h4 style={{ margin: 0 }}>
                  {editingGiftId ? '✏️ ویرایش کادو' : '🎁 ثبت کادو یا ایدهٔ جدید'}
                </h4>
                <button
                  type="button"
                  className="mini"
                  onClick={() => {
                    setGiftFormOpen(false)
                    resetGiftForm()
                  }}
                >
                  ✕
                </button>
              </div>

              <div className="occ-pills">
                {(['idea', 'given', 'received'] as GiftDir[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={gDir === d ? 'on' : ''}
                    onClick={() => setGDir(d)}
                  >
                    {GIFT_DIR_META[d].emoji} {GIFT_DIR_META[d].label}
                  </button>
                ))}
              </div>

              <div className="occ-grid">
                <input
                  value={gTitle}
                  onChange={(e) => setGTitle(e.target.value)}
                  placeholder="نام کادو (مثلاً عطر، کتاب، کیف چرمی…)"
                  aria-label="نام کادو"
                />
                <input
                  value={gPerson}
                  onChange={(e) => setGPerson(e.target.value)}
                  placeholder={gDir === 'received' ? 'از طرف چه کسی؟' : 'برای چه کسی؟'}
                  aria-label="نام شخص"
                />
                <div className="occ-date-fld">
                  <input
                    type="date"
                    value={gDate}
                    onChange={(e) => e.target.value && setGDate(e.target.value)}
                    aria-label="تاریخ"
                  />
                  <small className="muted">{faDate(gDate)}</small>
                </div>
                <select
                  value={gOccId}
                  onChange={(e) => {
                    const id = e.target.value
                    setGOccId(id)
                    const found = s.occasions.find((o) => o.id === id)
                    if (found) {
                      if (!gOccTitle) setGOccTitle(found.title)
                      if (!gPerson && found.person) setGPerson(found.person)
                    }
                  }}
                  aria-label="اتصال به مناسبت"
                >
                  <option value="">اتصال به مناسبت (اختیاری)</option>
                  {s.occasions.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.emoji || '🎉'} {o.title}
                    </option>
                  ))}
                </select>
                <input
                  value={gOccTitle}
                  onChange={(e) => setGOccTitle(e.target.value)}
                  placeholder="عنوان مناسبت (مثلاً تولد، یلدا، ولنتاین)"
                  aria-label="عنوان مناسبت"
                />
                <div className="occ-price-fld">
                  <input
                    value={gPrice}
                    onChange={(e) => setGPrice(e.target.value)}
                    placeholder="مبلغ یا بودجه به تومان (اختیاری)"
                    inputMode="numeric"
                    aria-label="مبلغ کادو"
                  />
                  {parsedPricePreview > 0 && <small className="muted">{words(parsedPricePreview)}</small>}
                </div>
              </div>

              {gDir === 'given' && !editingGiftId && parsedPricePreview > 0 && (
                <label className="occ-check">
                  <input
                    type="checkbox"
                    checked={gLogTx}
                    onChange={(e) => setGLogTx(e.target.checked)}
                  />
                  <span>ثبت خودکار این هزینه در بخش امور مالی ({fmt(parsedPricePreview)} تومان)</span>
                </label>
              )}

              <textarea
                rows={2}
                value={gNote}
                onChange={(e) => setGNote(e.target.value)}
                placeholder="یادداشت (سایز، برند، رنگ دلخواه، لینک خرید یا خاطرهٔ هدیه…)"
              />

              <div className="row">
                <button type="button" className="occ-addbtn" disabled={!gTitle.trim()} onClick={saveGift}>
                  {editingGiftId ? '✓ ذخیره تغییرات' : '✓ ثبت کادو'}
                </button>
              </div>
            </div>
          )}

          <div className="card">
            <div className="occ-h-row">
              <div className="occ-pills">
                {(
                  [
                    ['all', `همه (${fa(giftStats.total)})`],
                    ['idea', `💡 ایده‌ها (${fa(giftStats.ideaCount)})`],
                    ['given', `🎁 داده‌شده (${fa(giftStats.givenCount)})`],
                    ['received', `🎀 گرفته‌شده (${fa(giftStats.receivedCount)})`],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    className={giftFilter === k ? 'on' : ''}
                    onClick={() => setGiftFilter(k)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <input
                className="occ-search"
                value={giftQuery}
                onChange={(e) => setGiftQuery(e.target.value)}
                placeholder="جست‌وجوی نام شخص یا کادو…"
                aria-label="جست‌وجوی کادو"
              />
            </div>

            {filteredGifts.length === 0 ? (
              <Empty
                icon="🎁"
                text={
                  s.gifts.length === 0
                    ? 'هنوز کادویی ثبت نشده! ایده‌های کادو، هدیه‌هایی که دادی و کادوهایی که گرفتی را اینجا نگه دار.'
                    : 'موردی با این فیلتر پیدا نشد.'
                }
              />
            ) : (
              <div className="occ-list">
                {filteredGifts.map((g) => {
                  const meta = GIFT_DIR_META[g.dir]
                  return (
                    <div key={g.id} className={'occ-item gift-' + g.dir}>
                      <span className="occ-ico" style={{ background: meta.color + '28' }}>
                        {meta.emoji}
                      </span>
                      <div className="occ-main">
                        <div className="occ-title-row">
                          <b>{g.title}</b>
                          <span className="occ-gdir" style={{ borderColor: meta.color + '88', color: meta.color }}>
                            {meta.label}
                          </span>
                          {g.price && g.price > 0 && (
                            <span className="occ-yr">{fmt(g.price)} تومان</span>
                          )}
                        </div>
                        <small className="muted">
                          {g.person ? (g.dir === 'received' ? `از ${g.person}` : `برای ${g.person}`) : 'بدون نام شخص'}
                          {' · '}
                          {faDate(g.date)}
                          {g.occasionTitle ? ` · ${g.occasionTitle}` : ''}
                          {g.txLogged ? ' · ثبت‌شده در مالی' : ''}
                        </small>
                        {g.note && <small className="occ-note">{g.note}</small>}
                      </div>
                      <div className="occ-item-btns">
                        {g.dir === 'idea' && (
                          <button
                            type="button"
                            className="mini on"
                            title="خریده شد / انتقال به داده‌شده"
                            onClick={() => markIdeaGiven(g)}
                          >
                            ✓ خریده شد
                          </button>
                        )}
                        {g.dir === 'given' && !g.txLogged && g.price && g.price > 0 && (
                          <button
                            type="button"
                            className="mini"
                            title="ثبت هزینه در امور مالی"
                            onClick={() => logGiftToFinance(g)}
                          >
                            💰
                          </button>
                        )}
                        {onJumpToDate && (
                          <button
                            type="button"
                            className="mini"
                            title="مشاهده روز در تقویم"
                            onClick={() => onJumpToDate(g.date)}
                          >
                            📅
                          </button>
                        )}
                        <button type="button" className="mini" title="ویرایش" onClick={() => editGift(g)}>
                          ✏️
                        </button>
                        <button type="button" className="mini" title="حذف" onClick={() => deleteGift(g)}>
                          🗑
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
