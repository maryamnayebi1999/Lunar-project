import { useEffect, useState } from 'react'
import { Ico, menuIconKey } from './Icons'
import { fa, faDate, todayIso } from './jalali'
import { State, uid } from './store'
import { blip } from './sound'
import { confetti } from './ui'

const MOOD_LIST = [
  { id: 'happy', icon: '😊', label: 'شاد' },
  { id: 'calm', icon: '😌', label: 'آرام' },
  { id: 'focus', icon: '🔥', label: 'پر انرژی' },
  { id: 'tired', icon: '😴', label: 'خسته' },
  { id: 'low', icon: '🌧️', label: 'کم‌حوصله' },
]

const ROOM_CARDS = [
  { id: 'study', kind: 'zone' as const, title: 'میز مطالعه', sub: 'ژورنال و تقویم', color: '#9fd0ff' },
  { id: 'workspace', kind: 'zone' as const, title: 'فضای کار', sub: 'کارها و پومودورو', color: '#ffd27a' },
  { id: 'focusroom', kind: 'sec' as const, title: 'اتاق تمرکز', sub: 'اتاق انیمه‌ای و صداها', color: '#ff9ed2' },
  { id: 'library', kind: 'zone' as const, title: 'کتابخانه ماه', sub: 'کتاب‌ها و کشف کتاب', color: '#ffb870' },
  { id: 'beauty', kind: 'zone' as const, title: 'استودیو زیبایی', sub: 'روتین و محصولات', color: '#f6a8e0' },
  { id: 'rest', kind: 'zone' as const, title: 'تخت و چرخه', sub: 'خواب، خلق و چرخه', color: '#8fb4ff' },
]

const BREATH_PHASES = [
  { label: 'دم عمیق از بینی…', secs: 4, scale: 1.28 },
  { label: 'نفس را آرام نگه دار…', secs: 7, scale: 1.28 },
  { label: 'بازدم آرام از دهان…', secs: 8, scale: 0.86 },
]

export default function HomeHub({
  s,
  set,
  level,
  pts,
  nextAt,
  onGoZone,
  onOpenSec,
  onOpenMenu,
}: {
  s: State
  set: (fn: (x: State) => State) => void
  level: number
  pts: number
  nextAt: number
  onGoZone: (z: string, sub?: string) => void
  onOpenSec: (sec: string) => void
  onOpenMenu: () => void
}) {
  const [open, setOpen] = useState(true)
  const [quickTask, setQuickTask] = useState('')
  const [addedHint, setAddedHint] = useState(false)
  const [breathOpen, setBreathOpen] = useState(false)
  const [breathPhase, setBreathPhase] = useState(0)
  const [breathSec, setBreathSec] = useState(BREATH_PHASES[0].secs)

  const today = todayIso()
  const water = +(s.dayNotes['water:' + today] || 0)
  const mood = s.dayNotes['mood:' + today] || ''
  const openTasks = s.tasks.filter((k) => !k.done && k.date <= today)
  const topTasks = openTasks.slice(0, 3)
  const readingCnt = s.books.filter((b) => b.status === 'reading').length
  const focusMin = s.sessions.filter((x) => x.date === today).reduce((a, b) => a + b.mins, 0)
  const habits = s.habits.slice(0, 6)
  const hasJournalToday = s.journal.some((j) => j.date === today)
  const pct = Math.min(100, Math.round((pts / Math.max(1, nextAt)) * 100))

  const hr = new Date().getHours()
  const greeting =
    hr < 11 ? 'صبح بخیر' : hr < 16 ? 'روز بخیر' : hr < 20 ? 'عصر بخیر' : 'شب بخیر'

  useEffect(() => {
    if (!breathOpen) return
    const iv = window.setInterval(() => {
      setBreathSec((sec) => {
        if (sec > 1) return sec - 1
        setBreathPhase((p) => {
          const np = (p + 1) % BREATH_PHASES.length
          setBreathSec(BREATH_PHASES[np].secs)
          return np
        })
        return 1
      })
    }, 1000)
    return () => window.clearInterval(iv)
  }, [breathOpen])

  const addQuickTask = () => {
    const title = quickTask.trim()
    if (!title) return
    set((x) => ({
      ...x,
      tasks: [...x.tasks, { id: uid(), title, cat: 'کارها و پروژه‌ها', date: today, mins: 25, prio: 2, done: false, repeat: 'none' }],
    }))
    setQuickTask('')
    setAddedHint(true)
    blip(680)
    window.setTimeout(() => setAddedHint(false), 1800)
  }

  const changeWater = (delta: number) => {
    const next = Math.max(0, Math.min(16, water + delta))
    set((x) => ({ ...x, dayNotes: { ...x.dayNotes, ['water:' + today]: String(next) } }))
    blip(delta > 0 ? 740 : 480)
    if (next === 8 && delta > 0) confetti()
  }

  const pickMood = (m: string) => {
    set((x) => ({ ...x, dayNotes: { ...x.dayNotes, ['mood:' + today]: m } }))
    blip(620)
  }

  const toggleTask = (id: string) => {
    set((x) => ({
      ...x,
      tasks: x.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    }))
    blip(780)
  }

  const toggleHabit = (id: string) => {
    set((x) => ({
      ...x,
      habits: x.habits.map((h) =>
        h.id !== id
          ? h
          : { ...h, days: h.days.includes(today) ? h.days.filter((d) => d !== today) : [...h.days, today] }
      ),
    }))
    blip(700)
  }

  const roomMeta = (id: string): string => {
    if (id === 'study') return hasJournalToday ? 'ژورنال امروز ✓' : 'آماده برای نوشتن'
    if (id === 'workspace') return openTasks.length ? `${fa(openTasks.length)} کار باز` : 'همه انجام شد!'
    if (id === 'focusroom') return focusMin ? `امروز ${fa(focusMin)} دقیقه` : 'مطالعه با باران و قهوه'
    if (id === 'library') return readingCnt ? `${fa(readingCnt)} در حال مطالعه` : `${fa(s.books.length)} کتاب`
    if (id === 'beauty') return s.products.length ? `${fa(s.products.length)} محصول` : 'روتین صبح و شب'
    return s.rest.length ? `${fa(s.rest.length)} ثبت خواب` : 'خواب و چرخه'
  }

  const curBreath = BREATH_PHASES[breathPhase]

  if (!open) {
    return (
      <div className="hhub-min">
        <button
          type="button"
          className="hhub-min-btn"
          onClick={() => {
            setOpen(true)
            blip(620)
          }}
        >
          <Ico k="moon" size={26} />
          <span>
            <b>{s.life.name ? `${greeting} ${s.life.name}` : greeting}</b>
            <small>{faDate(today)} · {fa(openTasks.length)} کار باز · سطح {fa(level)}</small>
          </span>
          <em>باز کردن میز فرمان</em>
        </button>
      </div>
    )
  }

  return (
    <>
      <aside className="hhub" aria-label="میز فرمان امروز">
        <header className="hhub-head">
          <div className="hhub-greet">
            <span className="hhub-lv-ring" style={{ '--p': pct } as React.CSSProperties}>
              <b>{fa(level)}</b>
            </span>
            <div>
              <h2>{s.life.name ? `${greeting}، ${s.life.name}` : greeting}</h2>
              <small>{faDate(today)} · {fa(pts)}/{fa(nextAt)} XP</small>
            </div>
          </div>
          <div className="hhub-hacts">
            <button type="button" className="hhub-icbtn" onClick={() => onOpenSec('companion')} title="دستیار ماه">
              <Ico k="moon" size={20} />
            </button>
            <button type="button" className="hhub-icbtn" onClick={onOpenMenu} title="همهٔ بخش‌ها">
              <Ico k="dockmenu" size={20} />
            </button>
            <button type="button" className="hhub-icbtn" onClick={() => setOpen(false)} title="کوچک کردن برای دیدن اتاق">
              −
            </button>
          </div>
        </header>

        {/* Quick Capture Task */}
        <form
          className="hhub-add"
          onSubmit={(e) => {
            e.preventDefault()
            addQuickTask()
          }}
        >
          <input
            value={quickTask}
            onChange={(e) => setQuickTask(e.target.value)}
            placeholder={addedHint ? '✓ به کارهای امروز اضافه شد!' : 'کار یا یادداشت سریع برای امروز…'}
          />
          <button type="submit" aria-label="افزودن کار">+</button>
        </form>

        {/* Daily Wellness Mini Row: Water + Breathing + Mood */}
        <div className="hhub-tools">
          <div className="hhub-water">
            <span className="hhub-tico"><Ico k="water" size={22} /></span>
            <div>
              <small>آب امروز</small>
              <b>{fa(water)}/۸ لیوان</b>
            </div>
            <div className="hhub-wbtns">
              <button type="button" onClick={() => changeWater(-1)} aria-label="کم کردن آب">−</button>
              <button type="button" onClick={() => changeWater(1)} aria-label="افزودن آب">+</button>
            </div>
          </div>
          <button
            type="button"
            className="hhub-breath-btn"
            onClick={() => {
              setBreathPhase(0)
              setBreathSec(BREATH_PHASES[0].secs)
              setBreathOpen(true)
              blip(520)
            }}
          >
            <Ico k="breath" size={22} />
            <span>تنفس آرام</span>
          </button>
        </div>

        {/* Mood Quick Check-in */}
        <div className="hhub-moods" role="group" aria-label="حال امروز">
          {MOOD_LIST.map((m) => (
            <button
              key={m.id}
              type="button"
              className={mood === m.id ? 'on' : ''}
              onClick={() => pickMood(m.id)}
              title={m.label}
            >
              <span>{m.icon}</span>
              <small>{m.label}</small>
            </button>
          ))}
        </div>

        {/* Organized Room Portals Grid */}
        <div className="hhub-rooms">
          {ROOM_CARDS.map((r) => (
            <button
              key={r.id}
              type="button"
              className="hhub-room"
              style={{ '--rc': r.color } as React.CSSProperties}
              onClick={() => {
                blip(560)
                if (r.kind === 'zone') onGoZone(r.id)
                else onOpenSec(r.id)
              }}
            >
              <span className="hhub-rmed">
                <Ico k={menuIconKey(r.id)} size={30} />
              </span>
              <div className="hhub-rtxt">
                <b>{r.title}</b>
                <small>{roomMeta(r.id)}</small>
              </div>
            </button>
          ))}
        </div>

        {/* Today's Top Tasks (interactive checkboxes) */}
        {topTasks.length > 0 && (
          <div className="hhub-list">
            <div className="hhub-lh">
              <small>کارهای اولویت‌دار امروز ({fa(openTasks.length)})</small>
              <button type="button" onClick={() => onGoZone('workspace', 'tasks')}>همه ←</button>
            </div>
            {topTasks.map((t) => (
              <button key={t.id} type="button" className="hhub-task" onClick={() => toggleTask(t.id)}>
                <i />
                <span>{t.title}</span>
                <small>{fa(t.mins)}د</small>
              </button>
            ))}
          </div>
        )}

        {/* Daily Habits Quick Check-in */}
        {habits.length > 0 && (
          <div className="hhub-hab">
            {habits.map((h) => {
              const on = h.days.includes(today)
              return (
                <button key={h.id} type="button" className={on ? 'on' : ''} onClick={() => toggleHabit(h.id)}>
                  <span>{h.emoji}</span>
                  <small>{h.name}</small>
                </button>
              )
            })}
          </div>
        )}

        {/* Quick Secondary Shortcuts */}
        <div className="hhub-foot">
          <button type="button" onClick={() => onOpenSec('cinema')}>
            <Ico k="cinema" size={18} /> <span>لونارفلیکس</span>
          </button>
          <button type="button" onClick={() => onOpenSec('finance')}>
            <Ico k="coin" size={18} /> <span>مالی</span>
          </button>
          <button type="button" onClick={() => onOpenSec('quest')}>
            <Ico k="quest" size={18} /> <span>بازی</span>
          </button>
          <button type="button" onClick={() => onOpenSec('widgets')}>
            <Ico k="widgets" size={18} /> <span>ویجت‌ها</span>
          </button>
        </div>
      </aside>

      {/* Soothing 4-7-8 Breathing Reset Modal */}
      {breathOpen && (
        <div
          className="modal hhub-bmodal"
          onClick={(e) => {
            if (e.target === e.currentTarget) setBreathOpen(false)
          }}
        >
          <div className="hhub-bcard">
            <h3>تنفس آرامش‌بخش ۴-۷-۸</h3>
            <p>چشم‌ها را آرام ببند و با دایرهٔ نور هماهنگ نفس بکش.</p>
            <div className="hhub-borb-wrap">
              <div
                className="hhub-borb"
                style={{ transform: `scale(${curBreath.scale})` }}
              >
                <b>{fa(breathSec)}</b>
              </div>
            </div>
            <strong className="hhub-blbl">{curBreath.label}</strong>
            <button type="button" className="pbig" onClick={() => setBreathOpen(false)}>
              خیالم راحت شد، بستن
            </button>
          </div>
        </div>
      )}
    </>
  )
}
