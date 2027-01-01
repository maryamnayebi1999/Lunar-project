import { useState } from 'react'
import { useS, uid, Task, isDoneOn } from './store'
import { d2j, j2d, monthLen, MONTHS, WEEKDAYS, fa, isoOf, dnOfIso, todayIso, weekdayIdx, faDate } from './jalali'
import { catIc } from './profile'
import { moonPhase } from './moonbrain'
import { blip } from './sound'
import { Sprig, MoonStars, Tape, Ribbon, Stars } from './ScrapDeco'
import { occasionsOnIso, occasionsInJalaliMonth, GIFT_DIR_META, yearsLabel } from './occasions'
import { fmt } from './finlib'

export type CalView = 'year' | 'month' | 'week' | 'day'
type Props = {
  y: number
  m: number
  setYM: (y: number, m: number) => void
  view: CalView
  setView: (v: CalView) => void
  sel: string
  setSel: (s: string) => void
  onOpen: (iso: string) => void
  tasksOn: (iso: string) => Task[]
  inPeriod: (iso: string) => boolean
}

const TAPE = ['#f7c6dc', '#c9e8d5', '#fde7b0', '#cde1f5', '#e3d4f5']
const PEN = ['#3a2a4a', '#c0284f', '#3b5bb5', '#2f8a5c']
const VIEWS: [CalView, string][] = [
  ['year', 'سالانه'],
  ['month', 'ماهانه'],
  ['week', 'هفتگی'],
  ['day', 'روزانه'],
]

export default function PlannerCal({ y, m, setYM, view, setView, sel, setSel, onOpen, tasksOn, inPeriod }: Props) {
  const { s, set } = useS()
  const [qt, setQt] = useState('')
  const [showBuiltin, setShowBuiltin] = useState(true)
  const today = todayIso()
  const tj = d2j(dnOfIso(today))
  const ph = moonPhase()
  const first = j2d(y, m, 1),
    off = weekdayIdx(first),
    len = monthLen(y, m)
  const cells: (number | null)[] = [...Array(off).fill(null), ...Array.from({ length: len }, (_, i) => first + i)]
  while (cells.length % 7) cells.push(null)
  const selJ = dnOfIso(sel)
  const wk = selJ - weekdayIdx(selJ)

  const nav = (d: number) => {
    blip(500 + d * 40)
    if (view === 'year') return setYM(y + d, m)
    if (view === 'week' || view === 'day') {
      const n = selJ + (view === 'week' ? 7 * d : d)
      const j = d2j(n)
      setSel(isoOf(n))
      setYM(j.jy, j.jm)
      return
    }
    let mm = m + d,
      yy = y
    if (mm > 12) {
      mm = 1
      yy++
    }
    if (mm < 1) {
      mm = 12
      yy--
    }
    setYM(yy, mm)
  }

  const noteKey = 'mnote:' + y + '-' + m
  const note = s.dayNotes[noteKey] || ''

  const cell = (c: number | null, i: number, tall?: boolean) => {
    if (c === null) return <div key={'e' + i} className="pl-c pl-blank" />
    const iso = isoOf(c)
    const list = tasksOn(iso)
    const occs = occasionsOnIso(iso, s.occasions, showBuiltin)
    const dayGifts = s.gifts.filter((g) => g.date === iso)
    const isHoliday = occs.some((o) => o.holiday)
    const hasPersonalOcc = occs.some((o) => !o.builtin)
    const doneCount = list.filter((k) => isDoneOn(k, iso)).length
    const pl = s.placed['cal:' + iso] || []
    const ink = s.ink['sk:cal:' + iso]
    const fri = weekdayIdx(c) === 6
    const per = inPeriod(iso)
    const isT = iso === today
    const tp = list.length ? TAPE[(c * 7) % TAPE.length] : ''
    const lim = tall ? 9 : Math.max(1, 3 - Math.min(occs.length, 2))
    const pct = list.length ? Math.round((doneCount / list.length) * 100) : 0
    return (
      <button
        key={c}
        type="button"
        className={
          'pl-c pl-cell-anim' +
          (isT ? ' pl-today' : '') +
          (per ? ' pl-per' : '') +
          (fri || isHoliday ? ' pl-fri' : '') +
          (isHoliday ? ' pl-holiday' : '') +
          (hasPersonalOcc ? ' pl-has-occ' : '') +
          (iso === sel && !isT ? ' pl-sel' : '') +
          (tall ? ' pl-tall' : '') +
          (list.length >= 3 ? ' pl-busy' : '')
        }
        onClick={() => {
          setSel(iso)
          onOpen(iso)
          blip(580)
        }}
      >
        {tp && <i className="pl-tape" style={{ background: tp, transform: `rotate(${(c % 5) * 3 - 6}deg)` }} />}
        <div className="pl-chead">
          <b className="pl-n">{fa(d2j(c).jd)}</b>
          <span className="pl-badges">
            {dayGifts.length > 0 && (
              <span className="pl-gmark" title={`${fa(dayGifts.length)} کادو`}>
                🎁
              </span>
            )}
            {list.length > 0 && (
              <span className="pl-dots-mini" aria-label={fa(list.length) + ' برنامه'}>
                {list.slice(0, 3).map((k) => (
                  <i
                    key={k.id}
                    style={{ background: isDoneOn(k, iso) ? '#9ddbb8' : PEN[k.prio] }}
                  />
                ))}
              </span>
            )}
          </span>
        </div>
        {per && <span className="pl-drop">🩸</span>}
        {list.length > 0 && !per && !dayGifts.length && <span className="pl-star">✦</span>}
        {ink && <img className="pl-ink" src={ink} alt="" />}
        {pl.map((p) =>
          p.kind === 'img' ? (
            <img
              key={p.id}
              className="pl-s"
              src={p.src}
              alt=""
              style={{
                left: p.x + '%',
                top: p.y + '%',
                width: (p.size / 340) * 100 + 'cqw',
                transform: `translate(-50%,-50%) rotate(${p.rot}deg)`,
              }}
            />
          ) : (
            <span
              key={p.id}
              className="pl-s"
              style={{
                left: p.x + '%',
                top: p.y + '%',
                fontSize: (p.size / 340) * 100 * (p.kind === 'text' ? 0.5 : 1) + 'cqw',
                transform: `translate(-50%,-50%) rotate(${p.rot}deg)`,
              }}
            >
              {p.src}
            </span>
          )
        )}
        <div className="pl-t">
          {occs.slice(0, tall ? 4 : 2).map((o) => (
            <span
              key={o.id}
              className={'pl-occ' + (o.holiday ? ' hol' : o.builtin ? ' bi' : ' per')}
            >
              {o.emoji || '🎉'} {o.title}
            </span>
          ))}
          {list.slice(0, lim).map((k) => (
            <span key={k.id} className={isDoneOn(k, iso) ? 'pl-dn' : ''} style={{ color: isDoneOn(k, iso) ? '#a99bb5' : PEN[k.prio] }}>
              {k.start ? fa(k.start) + ' ' : ''}
              {catIc(k.cat)} {k.title}
            </span>
          ))}
          {list.length > lim && <em>+{fa(list.length - lim)}</em>}
        </div>
        {list.length > 0 && (
          <span className="pl-cp" aria-hidden="true">
            <i style={{ width: pct + '%' }} />
          </span>
        )}
      </button>
    )
  }

  let sum = 0,
    doneSum = 0,
    stk = 0
  for (let i = 0; i < len; i++) {
    const iso = isoOf(first + i)
    const ts = tasksOn(iso)
    sum += ts.length
    doneSum += ts.filter((k) => isDoneOn(k, iso)).length
    stk += (s.placed['cal:' + iso] || []).length
  }
  const monthOccs = occasionsInJalaliMonth(y, m, s.occasions, showBuiltin)
  let monthGifts = 0
  for (let i = 0; i < len; i++) {
    const iso = isoOf(first + i)
    monthGifts += s.gifts.filter((g) => g.date === iso).length
  }
  const monthPct = sum ? Math.round((doneSum / sum) * 100) : 0

  return (
    <div className="pl-desk pl-desk-lux pl-desk-art">
      <img className="pl-desk-bg" src="art/calendar.jpg" alt="" aria-hidden="true" referrerPolicy="no-referrer" />
      <div className="pl-dev">
        <i className="pl-cam" />
        <div className="pl-page">
          <div className="pl-deco" aria-hidden="true">
            <Sprig cls="pl-d1" a="#eaa7c8" b="#c4b0ee" />
            <MoonStars cls="pl-d2" />
            <Stars n={12} />
            <Tape c="#f7c6dc" r={-8} cls="pl-d3" />
          </div>
          <div className="pl-ribbon">
            <Ribbon />
            <b>{fa(m)}</b>
          </div>
          <div className="pl-tabs">
            {VIEWS.map(([k, l]) => (
              <button
                key={k}
                className={view === k ? 'on' : ''}
                onClick={() => {
                  setView(k)
                  blip(540)
                }}
              >
                {l}
              </button>
            ))}
            <button
              type="button"
              className={'pl-occtog' + (showBuiltin ? ' on' : '')}
              onClick={() => {
                setShowBuiltin((v) => !v)
                blip(520)
              }}
              title="نمایش یا مخفی کردن مناسبت‌های رسمی و فرهنگی"
            >
              🎉 مناسبت‌ها
            </button>
            <span className="pl-moonpill">
              {ph.emoji} {ph.name}
            </span>
          </div>
          <div className="pl-head">
            <div className="pl-title">
              <span className="pl-mn">{fa(String(m).padStart(2, '0'))}</span>
              <span className="pl-slash">/</span>
              <h2>{MONTHS[m - 1]}</h2>
            </div>
            <div className="pl-sub">
              <small>YOUR MONTH · YOUR MAGIC</small>
              <span className="pl-yr">
                {fa(y)} · {fa(doneSum)}/{fa(sum)} انجام‌شده ({fa(monthPct)}٪)
              </span>
            </div>
            <div className="pl-nav">
              <button onClick={() => nav(1)} aria-label="ماه بعد">
                ‹
              </button>
              <button
                onClick={() => {
                  setSel(today)
                  setYM(tj.jy, tj.jm)
                  blip(660)
                }}
              >
                🌙 امروز
              </button>
              <button onClick={() => nav(-1)} aria-label="ماه قبل">
                ›
              </button>
            </div>
          </div>

          <div className="pl-mbar">
            <i style={{ width: monthPct + '%' }} />
          </div>

          <div className="pl-body">
            <div className="pl-main">
              {view === 'month' && (
                <>
                  <div className="pl-wd">
                    {WEEKDAYS.map((d) => (
                      <div key={d}>{d}</div>
                    ))}
                  </div>
                  <div className="pl-grid pl-anim" key={y + '-' + m}>
                    {cells.map((c, i) => cell(c, i))}
                  </div>
                </>
              )}
              {view === 'week' && (
                <>
                  <div className="pl-wd">
                    {WEEKDAYS.map((d) => (
                      <div key={d}>{d}</div>
                    ))}
                  </div>
                  <div className="pl-grid pl-wk pl-anim" key={wk}>
                    {Array.from({ length: 7 }, (_, i) => cell(wk + i, i, true))}
                  </div>
                </>
              )}
              {view === 'day' && (
                <div className="pl-dayv pl-anim" key={sel}>
                  <div className="pl-dhead">
                    <span className="pl-big">{fa(d2j(selJ).jd)}</span>
                    <div>
                      <b>{WEEKDAYS[weekdayIdx(selJ)]}</b>
                      <small>
                        {MONTHS[d2j(selJ).jm - 1]} {fa(d2j(selJ).jy)}
                      </small>
                    </div>
                    <button onClick={() => onOpen(sel)}>✍️ باز کردن صفحه</button>
                  </div>
                  {occasionsOnIso(sel, s.occasions, showBuiltin).map((o) => {
                    const yl = o.builtin ? '' : yearsLabel(o, sel)
                    return (
                      <div className={'pl-row pl-row-occ' + (o.holiday ? ' hol' : o.builtin ? ' bi' : ' per')} key={o.id}>
                        <span className="pl-time">{o.emoji || '🎉'}</span>
                        <span>
                          <b>{o.title}</b>
                          {yl ? ` · ${yl}` : ''}
                          {o.holiday ? ' (تعطیل رسمی)' : ''}
                          {o.person ? ` · ${o.person}` : ''}
                        </span>
                      </div>
                    )
                  })}
                  {s.gifts
                    .filter((g) => g.date === sel)
                    .map((g) => (
                      <div className="pl-row pl-row-gift" key={g.id}>
                        <span className="pl-time">{GIFT_DIR_META[g.dir].emoji}</span>
                        <span>
                          {g.title} ({GIFT_DIR_META[g.dir].label})
                          {g.person ? ` · ${g.dir === 'received' ? 'از' : 'برای'} ${g.person}` : ''}
                          {g.price ? ` · ${fmt(g.price)} تومان` : ''}
                        </span>
                      </div>
                    ))}
                  {tasksOn(sel).length === 0 &&
                    occasionsOnIso(sel, s.occasions, showBuiltin).length === 0 &&
                    s.gifts.filter((g) => g.date === sel).length === 0 && (
                      <p className="pl-empty">برنامه‌ای برای این روز نیست؛ «باز کردن صفحه» را بزن ✨</p>
                    )}
                  {tasksOn(sel).map((k) => (
                    <div className="pl-row" key={k.id}>
                      <span className="pl-time">{k.start ? fa(k.start) : '✦'}</span>
                      <span
                        style={{ color: isDoneOn(k, sel) ? '#a99bb5' : PEN[k.prio] }}
                        className={isDoneOn(k, sel) ? 'pl-dn' : ''}
                      >
                        {catIc(k.cat)} {k.title}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {view === 'year' && (
                <div className="pl-year pl-anim" key={y}>
                  {Array.from({ length: 12 }, (_, mi) => {
                    const f = j2d(y, mi + 1, 1),
                      o = weekdayIdx(f),
                      l = monthLen(y, mi + 1)
                    const cs: (number | null)[] = [...Array(o).fill(null), ...Array.from({ length: l }, (_, i) => f + i)]
                    return (
                      <div key={mi} className={'pl-mini' + (mi + 1 === m ? ' pl-cur' : '')}>
                        <button
                          className="pl-mh"
                          onClick={() => {
                            setYM(y, mi + 1)
                            setView('month')
                            blip(560)
                          }}
                        >
                          {MONTHS[mi]}
                        </button>
                        <div className="pl-mg">
                          {cs.map((c, i) =>
                            c === null ? (
                              <i key={'b' + i} />
                            ) : (
                              <button
                                key={c}
                                className={
                                  (isoOf(c) === today ? 'pl-tt ' : '') +
                                  (tasksOn(isoOf(c)).length ? 'pl-dd ' : '') +
                                  (occasionsOnIso(isoOf(c), s.occasions, showBuiltin).some((o) => o.holiday) ? 'pl-hh ' : '') +
                                  (occasionsOnIso(isoOf(c), s.occasions, showBuiltin).some((o) => !o.builtin) ? 'pl-oo' : '')
                                }
                                onClick={() => {
                                  setSel(isoOf(c))
                                  setYM(y, mi + 1)
                                  setView('month')
                                }}
                              >
                                {fa(d2j(c).jd)}
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
            {view === 'month' && (
              <aside className="pl-notes">
                <div className="pl-nh">✎ یادداشت‌های ماه</div>
                <textarea
                  placeholder="هدف‌ها و رؤیاهای این ماه…"
                  value={note}
                  onChange={(e) => set((x) => ({ ...x, dayNotes: { ...x.dayNotes, [noteKey]: e.target.value } }))}
                />
                <div className="pl-nh">🎉 مناسبت‌های این ماه ({fa(monthOccs.length)})</div>
                <div className="pl-moccs">
                  {monthOccs.length === 0 ? (
                    <small>مناسبتی در این ماه ثبت نشده.</small>
                  ) : (
                    monthOccs.slice(0, 7).map((item) => (
                      <button
                        key={item.occ.id + item.iso}
                        type="button"
                        className={'pl-mocc' + (item.occ.holiday ? ' hol' : item.occ.builtin ? ' bi' : ' per')}
                        onClick={() => {
                          setSel(item.iso)
                          onOpen(item.iso)
                        }}
                      >
                        <b>{fa(item.jd)}</b>
                        <span>
                          {item.occ.emoji || '🎉'} {item.occ.title}
                        </span>
                      </button>
                    ))
                  )}
                </div>
                <div className="pl-nh">✦ آمار ماه</div>
                <small>
                  {fa(sum)} برنامه · {fa(doneSum)} تکمیل
                  <br />
                  {fa(monthOccs.length)} مناسبت · {fa(monthGifts)} کادو
                  <br />
                  {fa(stk)} استیکر و عکس
                </small>
              </aside>
            )}
            <nav className="pl-mt">
              {MONTHS.map((n, i) => (
                <button
                  key={n}
                  className={i + 1 === m ? 'on' : ''}
                  onClick={() => {
                    setYM(y, i + 1)
                    blip(480 + i * 18)
                  }}
                >
                  {n.slice(0, 3)}
                </button>
              ))}
            </nav>
          </div>
          <form
            className="pl-quick"
            onSubmit={(e) => {
              e.preventDefault()
              const v = qt.trim()
              if (!v) return
              set((x) => ({
                ...x,
                tasks: [
                  ...x.tasks,
                  { id: uid(), title: v, cat: 'کارها و پروژه‌ها', date: sel, mins: 30, prio: 2, done: false, repeat: 'none' },
                ],
              }))
              setQt('')
              blip(720)
            }}
          >
            <span>✦</span>
            <input value={qt} onChange={(e) => setQt(e.target.value)} placeholder={'افزودن سریع برای ' + faDate(sel) + '…'} />
            <button type="submit" disabled={!qt.trim()}>
              ＋
            </button>
          </form>
          <div className="pl-legend">
            <span style={{ color: PEN[1] }}>● مهم</span>
            <span style={{ color: PEN[2] }}>● متوسط</span>
            <span style={{ color: '#c0284f' }}>● تعطیل</span>
            <span>🎂 مناسبت</span>
            <span>🎁 کادو</span>
            <span>🩸 پریود</span>
            <span>✦ دارای برنامه</span>
          </div>
          <div className="pl-foot">
            <small>{faDate(sel)}</small>
            <span className="pl-pencil" aria-hidden="true" />
          </div>
        </div>
      </div>
    </div>
  )
}
