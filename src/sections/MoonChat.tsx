import { useEffect, useRef, useState } from 'react'
import { useS, uid, Task, occurs, isDoneOn } from '../store'
import { AREAS, catOf } from '../profile'
import { buildProfileAiSnapshot } from '../profileApply'
import { clean, parseWhen, areaOf, moodOf, moonPhase, affirm, parseToman, finCatOf, incCatOf, parseJalaliDate, parseJalaliOccasion, parseNavigationIntent } from '../moonbrain'
import { advice, monthStats, fmt as fmtT } from '../finlib'
import { cachedWx, getWx, wxInfo, wxTip, Wx } from '../weather'
import { phaseOn, timeline, segments, addPeriod, PHN } from '../cyclelib'
import { todayIso, faDate, fa, dnOfIso, isoOf, d2j, MONTHS } from '../jalali'
import { blip } from '../sound'
import { apiFetchJson, shouldSkipRelativeApi } from '../api'

type Act = { l: string; id: string; payload?: AiAction }
type AiAction = {
  type:
    | 'add_task'
    | 'add_reminder'
    | 'add_occasion'
    | 'add_gift'
    | 'log_water'
    | 'log_sleep'
    | 'log_weight'
    | 'log_tx'
    | 'add_note'
    | 'set_mood'
    | 'check_habit'
    | 'open_section'
    | 'open_zone'
    | 'fetch_weather'
  label: string
  autoApply?: boolean
  title?: string
  date?: string
  time?: string
  mins?: number
  prio?: number
  cat?: string
  amount?: number
  txType?: 'in' | 'out'
  value?: number
  mood?: string
  note?: string
  section?: string
  zone?: string
  sub?: string
  habitName?: string
  person?: string
  occasionTitle?: string
  giftDir?: 'idea' | 'given' | 'received'
  month?: number
  day?: number
  year?: number
  kind?: 'birthday' | 'anniversary' | 'celebration' | 'memorial' | 'other'
  calendar?: 'jalali' | 'gregorian'
  emoji?: string
}
type Msg = {
  r: 'u' | 'a'
  t: string
  items?: string[]
  acts?: Act[]
  stats?: [string, string, string][]
  err?: boolean
  ai?: boolean
}
type Nav = { go?: (s: string, sub?: string) => void; opn?: (s: string) => void; tab?: (t: string) => void }

const CHIPS = [
  '☀️ برنامهٔ امروز',
  '✨ قدم بعدی',
  '☁️ هوا',
  '💰 وضع مالی',
  '🔮 فاز من',
  '📊 گزارش هفته',
  '💧 یک لیوان آب',
  '🧘 حالم خسته است',
  '🎯 جمع‌بندی اهداف',
  '❓ راهنما',
]

const tm = (m: number) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')
const toM = (s: string) => {
  const [h, m] = s.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}
const isIso = (v?: string): v is string => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v)
const isHm = (v?: string): v is string => !!v && /^\d{2}:\d{2}$/.test(v)

export default function MoonChat({ go, opn, tab }: Nav) {
  const { s, set } = useS()
  const today = todayIso()
  const t0 = dnOfIso(today)
  const L = s.life
  const load = (): Msg[] => {
    try {
      const j = JSON.parse(s.dayNotes['moon:chat'] || '[]')
      return Array.isArray(j) ? j.filter((m: Msg) => m && typeof m.t === 'string').slice(-30) : []
    } catch {
      return []
    }
  }
  const [msgs, setMsgs] = useState<Msg[]>(load)
  const [txt, setTxt] = useState('')
  const [busy, setBusy] = useState(false)
  const [listen, setListen] = useState(false)
  const [aiMode, setAiMode] = useState<boolean>(() => s.dayNotes['moon:ai'] !== '0')
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const pend = useRef<{ id: string; time: string; mins: number }[]>([])
  const timers = useRef<number[]>([])
  const ph = moonPhase()
  const name = L.name || 'عزیزم'
  const hr = new Date().getHours()
  const hello = hr < 5 ? 'شب‌به‌خیر' : hr < 12 ? 'صبح‌به‌خیر' : hr < 17 ? 'ظهر‌به‌خیر' : hr < 20 ? 'عصر‌به‌خیر' : 'شب‌به‌خیر'

  const open = (iso: string) =>
    s.tasks
      .filter((k) => occurs(k, iso, dnOfIso) && !isDoneOn(k, iso))
      .sort((a, b) => a.prio - b.prio || (a.start || '99').localeCompare(b.start || '99'))
  const todays = open(today)
  const overdue = s.tasks.filter((k) => (!k.repeat || k.repeat === 'none') && !k.done && k.date < today)
  const water = +(s.dayNotes['water:' + today] || 0)
  const focus = s.sessions.filter((x) => x.date === today).reduce((a, b) => a + b.mins, 0)
  const city = s.dayNotes['wx:city'] || 'تهران'

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [msgs.length, busy])
  useEffect(() => {
    const m = msgs.slice(-30)
    set((x) => ({ ...x, dayNotes: { ...x.dayNotes, 'moon:chat': JSON.stringify(m) } }))
  }, [msgs])
  useEffect(() => {
    set((x) => ({ ...x, dayNotes: { ...x.dayNotes, 'moon:ai': aiMode ? '1' : '0' } }))
  }, [aiMode])
  useEffect(() => () => {
    timers.current.forEach((t) => window.clearTimeout(t))
  }, [])
  useEffect(() => {
    if (msgs.length === 0) setMsgs([greet()])
  }, [])
  useEffect(() => {
    let alive = true
    if (shouldSkipRelativeApi()) {
      setAiConfigured(false)
      setAiMode(false)
      return () => {
        alive = false
      }
    }
    void apiFetchJson<{ configured?: boolean }>('/api/moon/status', undefined, 5000).then((res) => {
      if (!alive) return
      if (res.ok) {
        setAiConfigured(Boolean(res.data?.configured))
      } else if (res.unavailable) {
        setAiConfigured(false)
        setAiMode(false)
      } else {
        setAiConfigured(false)
      }
    })
    return () => {
      alive = false
    }
  }, [])

  const stats = (): [string, string, string][] => [
    ['📋', 'باز امروز', fa(todays.length)],
    ['⏰', 'مانده', fa(overdue.length)],
    ['💧', 'آب', fa(water) + '/۸'],
    ['🍅', 'تمرکز', fa(focus) + 'د'],
  ]

  const greet = (): Msg => ({
    r: 'a',
    t: `${hello} ${name} 💜\n${ph.emoji} ${ph.name} · ${affirm(today)}${s.cycles.length ? '\n' + PHN[phaseOn(today, s.cycles).p].ic + ' فاز ' + PHN[phaseOn(today, s.cycles).p].n + ' (تخمینی)' : ''}`,
    stats: stats(),
    acts: [
      { l: '☀️ برنامهٔ امروز', id: 'q:plan' },
      { l: '💰 وضع مالی', id: 'q:fin' },
      { l: '🔮 فاز من', id: 'q:phase' },
    ],
  })

  const addTask = (k: Partial<Task> & { title: string; date: string }) => {
    const id = uid()
    set((x) => ({
      ...x,
      tasks: [...x.tasks, { id, cat: 'کارها و پروژه‌ها', mins: 30, prio: 2, done: false, repeat: 'none', ...k } as Task],
    }))
    return id
  }

  const buildContext = () => {
    const j = d2j(t0)
    const ms = monthStats(s, j.jy, j.jm, j.jd)
    const d7 = Array.from({ length: 7 }, (_, i) => isoOf(t0 - i))
    const sl = s.rest.filter((r) => r.date >= d7[6])
    const avgSleep = sl.length ? Math.round((sl.reduce((a, b) => a + b.sleep, 0) / sl.length) * 10) / 10 : null
    const cp = s.cycles.length ? phaseOn(today, s.cycles) : null
    const wx = cachedWx(city)
    return {
      userName: L.name || '',
      todayIso: today,
      jalaliDate: faDate(today),
      localTime: `${String(new Date().getHours()).padStart(2, '0')}:${String(new Date().getMinutes()).padStart(2, '0')}`,
      city,
      moonPhase: ph.name,
      waterGlassesToday: water,
      focusMinsToday: focus,
      moodToday: s.dayNotes['mood:' + today] || null,
      openTasksToday: todays.slice(0, 10).map((k) => ({
        title: k.title,
        prio: k.prio,
        mins: k.mins,
        start: k.start || null,
        cat: k.cat,
      })),
      overdueCount: overdue.length,
      overdueTitles: overdue.slice(0, 5).map((k) => k.title),
      habitsToday: s.habits.slice(0, 8).map((h) => ({ name: h.name, done: h.days.includes(today) })),
      avgSleepLast7Days: avgSleep,
      cycleEstimate: cp ? { phase: PHN[cp.p].n, day: cp.day, len: cp.len, fertile: Boolean(cp.fertile) } : null,
      financeThisMonth: {
        month: MONTHS[j.jm - 1],
        incomeToman: ms.inc,
        expenseToman: ms.exp,
        balanceToman: ms.inc - ms.exp,
      },
      activeGoals: L.goals.filter((g) => g.status === 'current').slice(0, 6).map((g) => g.title),
      masterProfile: buildProfileAiSnapshot(s),
      upcomingDeadlines: L.pipe
        .filter((p) => p.deadline && p.deadline >= today)
        .sort((a, b) => a.deadline.localeCompare(b.deadline))
        .slice(0, 4)
        .map((p) => ({ title: p.title, deadline: p.deadline, daysLeft: dnOfIso(p.deadline) - t0 })),
      cachedWeather: wx ? { temp: wx.cur.temp, desc: wxInfo(wx.cur.code)[1] } : null,
      todayJalali: {
        jy: j.jy,
        jm: j.jm,
        jd: j.jd,
        monthName: MONTHS[j.jm - 1],
      },
      occasionsCount: s.occasions.length,
      upcomingOccasions: s.occasions.slice(0, 10).map((o) => ({
        id: o.id,
        title: o.title,
        person: o.person || null,
        kind: o.kind,
        month: o.month,
        monthName: o.calendar === 'jalali' ? MONTHS[o.month - 1] : o.month,
        day: o.day,
        year: o.year || null,
      })),
      giftsCount: s.gifts.length,
      recentGifts: s.gifts.slice(0, 8).map((g) => ({
        title: g.title,
        person: g.person,
        dir: g.dir,
        price: g.price || null,
      })),
      currentlyReading: s.books.filter((b) => b.status === 'reading').map((b) => ({ title: b.title, progress: b.progress })),
      skincareProductsCount: s.products.length,
      recentSkincare: s.products.slice(0, 8).map((p) => ({ name: p.name, brand: p.brand, cat: p.cat })),
      shoppingLists: s.lists.slice(0, 6).map((l) => ({ title: l.title, pending: l.items.filter((i) => !i.done).length })),
    }
  }

  const executeAction = (act: AiAction): Act | null => {
    switch (act.type) {
      case 'add_task': {
        const title = (act.title || '').trim()
        if (!title) return null
        const date = isIso(act.date) ? act.date : today
        const time = isHm(act.time) ? act.time : undefined
        const mins = Math.min(480, Math.max(5, Math.round(act.mins || 30)))
        const prio: 1 | 2 | 3 = act.prio === 1 ? 1 : act.prio === 3 ? 3 : 2
        const a = areaOf(title)
        const id = addTask({
          title,
          date,
          start: time,
          end: time ? tm((toM(time) + mins) % 1440) : undefined,
          mins,
          prio,
          cat: act.cat || (a ? catOf(a) : 'کارها و پروژه‌ها'),
        })
        blip(660)
        return { l: '↩ برگردان کار', id: 'u:task:' + id }
      }
      case 'add_reminder': {
        const title = (act.title || '').trim()
        if (!title) return null
        const date = isIso(act.date) ? act.date : today
        const time = isHm(act.time) ? act.time : tm(((Math.floor((new Date().getHours() * 60 + new Date().getMinutes()) / 60) + 1) * 60) % 1440)
        const id = uid()
        set((x) => ({
          ...x,
          reminders: [...x.reminders, { id, title, date, time, on: true, kind: 'general' }],
        }))
        blip(660)
        return { l: '↩ برگردان یادآور', id: 'u:rem:' + id }
      }
      case 'log_water': {
        const delta = Math.max(1, Math.min(8, Math.round(act.value || 1)))
        const next = Math.min(16, water + delta)
        set((x) => ({ ...x, dayNotes: { ...x.dayNotes, ['water:' + today]: String(next) } }))
        blip(600)
        return null
      }
      case 'log_sleep': {
        const h = Math.max(1, Math.min(16, Number(act.value) || 0))
        if (!h) return null
        set((x) => {
          const r = x.rest.find((q) => q.date === today) || { date: today, sleep: 7, quality: 3, mood: 3, energy: 3, note: '' }
          return { ...x, rest: [...x.rest.filter((q) => q.date !== today), { ...r, sleep: h }] }
        })
        return null
      }
      case 'log_weight': {
        const kg = Math.max(20, Math.min(300, Number(act.value) || 0))
        if (!kg) return null
        set((x) => ({
          ...x,
          weights: [...x.weights.filter((w) => w.date !== today), { id: uid(), date: today, kg }],
        }))
        return null
      }
      case 'log_tx': {
        const amount = Math.round(Number(act.amount) || 0)
        if (amount <= 0) return null
        const type = act.txType === 'in' ? 'in' : 'out'
        const date = isIso(act.date) ? act.date : today
        const cat = act.cat || (type === 'in' ? incCatOf(act.title || act.note || '') : finCatOf(act.title || act.note || ''))
        const id = uid()
        set((x) => ({
          ...x,
          txs: [...x.txs, { id, date, type, amount, cat, note: (act.note || act.title || '').slice(0, 60) }],
        }))
        blip(640)
        return { l: '↩ برگردان تراکنش', id: 'u:tx:' + id }
      }
      case 'add_note': {
        const note = (act.note || act.title || '').trim()
        if (!note) return null
        set((x) => ({
          ...x,
          dayNotes: { ...x.dayNotes, [today]: (x.dayNotes[today] ? x.dayNotes[today] + '\n' : '') + note },
        }))
        return null
      }
      case 'set_mood': {
        if (!act.mood) return null
        set((x) => ({ ...x, dayNotes: { ...x.dayNotes, ['mood:' + today]: act.mood! } }))
        return null
      }
      case 'check_habit': {
        const q = clean(act.habitName || act.title || '')
        const h = s.habits.find((item) => q && clean(item.name).includes(q))
        if (!h) return null
        set((x) => ({
          ...x,
          habits: x.habits.map((item) =>
            item.id === h.id && !item.days.includes(today) ? { ...item, days: [...item.days, today] } : item
          ),
        }))
        blip(760)
        return null
      }
      case 'add_occasion': {
        const title = (act.occasionTitle || act.title || '').trim()
        if (!title) return null
        let jm = act.month
        let jd = act.day
        let jy = act.year
        if (!jm || !jd) {
          const date = isIso(act.date) ? act.date : today
          const j = d2j(dnOfIso(date))
          jm = j.jm
          jd = j.jd
        }
        jm = Math.max(1, Math.min(12, jm || 1))
        jd = Math.max(1, Math.min(31, jd || 1))
        const kind = (act.kind as any) || (title.includes('تولد') ? 'birthday' : title.includes('سالگرد') ? 'anniversary' : title.includes('جشن') ? 'celebration' : 'other')
        const defaultEmoji = kind === 'birthday' ? '🎂' : kind === 'anniversary' ? '💍' : kind === 'celebration' ? '🎉' : '📅'
        const occ = {
          id: uid(),
          title,
          person: act.person?.trim() || undefined,
          kind,
          calendar: (act.calendar as any) || 'jalali',
          month: jm,
          day: jd,
          year: jy && jy > 1300 && jy < 1500 ? jy : undefined,
          yearly: true,
          remindDays: 3,
          emoji: act.emoji || defaultEmoji,
        }
        set((x) => ({ ...x, occasions: [occ, ...x.occasions] }))
        blip(740)
        return { l: '↩ برگردان مناسبت', id: 'u:occ:' + occ.id }
      }
      case 'add_gift': {
        const title = (act.title || '').trim()
        if (!title) return null
        const date = isIso(act.date) ? act.date : today
        const gift = {
          id: uid(),
          title,
          person: act.person?.trim() || '',
          dir: act.giftDir || ('idea' as const),
          date,
          occasionTitle: act.occasionTitle?.trim() || undefined,
          price: act.amount && act.amount > 0 ? Math.round(act.amount) : undefined,
          bought: act.giftDir === 'given',
        }
        set((x) => ({ ...x, gifts: [gift, ...x.gifts] }))
        blip(740)
        return { l: '↩ برگردان کادو', id: 'u:gift:' + gift.id }
      }
      case 'open_section': {
        const raw = (act.section || '').trim().toLowerCase()
        if (['calendar', 'occasions', 'journal', 'stickers', 'tasks', 'notes'].includes(raw)) {
          go?.('study', raw === 'tasks' ? 'tasks' : raw)
        } else if (raw === 'pomo' || raw === 'timer') {
          go?.('workspace', 'timer')
        } else if (raw === 'sleep' || raw === 'cycle') {
          go?.('rest', raw)
        } else if (raw === 'library' || raw === 'books') {
          go?.('library')
        } else if (raw === 'beauty' || raw === 'skincare') {
          go?.('beauty')
        } else if (raw === 'workspace' || raw === 'tasks_zone') {
          go?.('workspace')
        } else {
          opn?.(raw)
        }
        return null
      }
      case 'open_zone': {
        if (act.zone) {
          go?.(act.zone.toLowerCase(), act.sub)
        }
        return null
      }
      case 'fetch_weather':
        void getWx(city, true)
          .then((w) => pushLocal([wxMsg(w)]))
          .catch(() => pushLocal([{ r: 'a', t: 'اتصال برای آب‌وهوا برقرار نشد؛ بعداً دوباره امتحان کن.' }]))
        return null
      default:
        return null
    }
  }

  const load7 = (iso: string) => s.tasks.filter((t) => occurs(t, iso, dnOfIso)).length
  const areaAct = (id: string) => {
    const a = AREAS.find((q) => q.id === id)!
    const ds = Array.from({ length: 14 }, (_, i) => isoOf(t0 - i))
    let n = s.tasks.reduce(
      (c, k) => c + ds.filter((d) => k.cat === catOf(a) && occurs(k, d, dnOfIso) && isDoneOn(k, d)).length,
      0
    )
    if (id === 'health') n += s.workouts.filter((w) => w.date >= ds[13]).length
    if (id === 'beauty') n += ds.filter((d) => (s.routineLog[d] || []).length > 0).length
    if (id === 'finance') n += s.txs.filter((t) => t.date >= ds[13]).length
    if (id === 'library') n += ds.filter((d) => (s.readLog[d] || 0) > 0).length
    if (id === 'journal') n += s.journal.filter((j) => j.date >= ds[13]).length
    if (id === 'phd') n += L.pipe.filter((p) => p.stage !== 'جست‌وجو').length
    if (id === 'research') n += L.papers.filter((p) => p.status !== 'toread').length
    return n
  }

  const planDay = (): Msg => {
    const q = todays.filter((k) => !k.start).slice(0, 3)
    const busyT = s.tasks.filter((k) => occurs(k, today, dnOfIso) && k.start && k.end).map((k) => [toM(k.start!), toM(k.end!)])
    let t = Math.max(toM(s.settings.morning) + 30, Math.ceil((new Date().getHours() * 60 + new Date().getMinutes() + 5) / 15) * 15)
    const out: { id: string; time: string; mins: number; title: string }[] = []
    for (const k of q) {
      for (const [a, b] of busyT) {
        if (t < b && t + k.mins > a) t = b
      }
      if (t + k.mins > 21 * 60) break
      out.push({ id: k.id, time: tm(t), mins: k.mins, title: k.title })
      t += k.mins + 15
    }
    pend.current = out
    const fixed = todays.filter((k) => k.start)
    const items = [
      ...fixed.map((k) => `${fa(k.start!)} · ${k.title} (ثابت)`),
      ...out.map((p) => `${fa(p.time)} · ${p.title} (${fa(p.mins)} دقیقه)`),
    ]
    if (!items.length)
      return { r: 'a', t: 'امروز کاری برای برنامه‌ریزی نیست 🌿 می‌خواهی یکی اضافه کنم؟ مثلاً بنویس: «فردا ساعت ۱۰ مرور مقاله».' }
    const extra = todays.length - q.length - fixed.length
    return {
      r: 'a',
      t: `برنامهٔ پیشنهادی امروز (حداکثر ۳ اولویت، با استراحت بین کارها):${extra > 0 ? `\n${fa(extra)} کار دیگر برای امروز زیاد است؛ می‌توانی به فردا بروند.` : ''}`,
      items,
      acts: [
        ...(out.length ? [{ l: '✅ اعمال ساعت‌ها', id: 'a:apply' }] : []),
        ...(extra > 0 ? [{ l: '🌙 بقیه را به فردا ببر', id: 'a:tomorrow' }] : []),
      ],
    }
  }

  const nextStep = (): Msg => {
    if (todays[0])
      return {
        r: 'a',
        t: `قدم بعدی: «${todays[0].title}» ${todays[0].start ? 'ساعت ' + fa(todays[0].start) : ''}\nفقط ۲۵ دقیقه‌اش را شروع کن.`,
        acts: [{ l: '⏱ شروع پومودورو', id: 'g:workspace:timer' }],
      }
    const q = AREAS.map((a) => ({ a, n: areaAct(a.id), g: L.goals.filter((g) => g.area === a.id && g.status === 'current') }))
      .filter((x) => x.n === 0 && x.g.length)
      .sort((p, q2) => q2.g.length - p.g.length)[0]
    if (q)
      return {
        r: 'a',
        t: `امروز کار بازی نداری. حوزهٔ «${q.a.n}» مدتی آرام بوده؛ یک قدم کوچک برای «${q.g[0].title}» پیشنهاد می‌کنم.`,
        acts: [{ l: '➕ ۲۵ دقیقه امروز', id: 'a:step:' + q.a.id }],
      }
    return {
      r: 'a',
      t: 'همه‌چیز آرام است 🌙 می‌توانی استراحت کنی یا چیزی بنویسی.',
      acts: [{ l: '📖 ژورنال', id: 'g:study:journal' }],
    }
  }

  const neglected = (): Msg => {
    const rows = AREAS.map((a) => ({
      a,
      n: areaAct(a.id),
      g: L.goals.filter((g) => g.area === a.id && g.status === 'current').length,
    }))
    const q = rows.filter((x) => x.n === 0 && x.g > 0)
    if (!L.goals.length)
      return {
        r: 'a',
        t: 'برای تشخیص حوزه‌های فراموش‌شده به هدف نیاز دارم. از «جهان من ← پروفایل» اهدافت را اعمال کن.',
        acts: [{ l: '🪐 جهان من', id: 'o:universe' }],
      }
    return q.length
      ? {
          r: 'a',
          t: 'این حوزه‌ها ۱۴ روز اخیر فعالیتی نداشتند؛ بدون عذاب وجدان، فقط یادآوری:',
          items: q.slice(0, 6).map((x) => `${x.a.ic} ${x.a.n} (${fa(x.g)} هدف فعلی)`),
          acts: [{ l: '✨ قدم بعدی', id: 'q:next' }],
        }
      : { r: 'a', t: 'همهٔ حوزه‌هایی که هدف فعلی دارند در دو هفتهٔ اخیر فعالیت داشته‌اند 💜' }
  }

  const week = (): Msg => {
    const d7 = Array.from({ length: 7 }, (_, i) => isoOf(t0 - i))
    const sched = d7.reduce((c, d) => c + load7(d), 0)
    const done = s.tasks.reduce((c, k) => c + d7.filter((d) => occurs(k, d, dnOfIso) && isDoneOn(k, d)).length, 0)
    const fm = s.sessions.filter((x) => x.date >= d7[6]).reduce((a, b) => a + b.mins, 0)
    const wa = d7.reduce((a, d) => a + +(s.dayNotes['water:' + d] || 0), 0) / 7
    const hb = s.habits.length
      ? Math.round((s.habits.reduce((a, h) => a + d7.filter((d) => h.days.includes(d)).length, 0) / (s.habits.length * 7)) * 100)
      : null
    const sl = s.rest.filter((r) => r.date >= d7[6])
    const sa = sl.length ? sl.reduce((a, b) => a + b.sleep, 0) / sl.length : 0
    const jd = d7.filter((d) => s.journal.some((j) => j.date === d && (j.text || j.gratitude || j.wins.some(Boolean)))).length
    return {
      r: 'a',
      t: 'گزارش ۷ روز اخیر:',
      items: [
        `✅ ${fa(done)} از ${fa(sched)} کار انجام شد`,
        `🍅 ${fa(fm)} دقیقه تمرکز`,
        `💧 میانگین آب ${fa(Math.round(wa * 10) / 10)} لیوان`,
        hb === null ? '🔁 عادتی ثبت نشده' : `🔁 پایبندی به عادت‌ها ${fa(hb)}٪`,
        sl.length ? `😴 میانگین خواب ${fa(Math.round(sa * 10) / 10)} ساعت` : '😴 خوابی ثبت نشده',
        `📖 ژورنال در ${fa(jd)} روز`,
      ],
      acts: [{ l: '🗓 مرور کامل هفته', id: 'o:review' }],
    }
  }

  const tired = (): Msg => {
    const sl = s.rest.filter((r) => r.date >= isoOf(t0 - 3))
    const sa = sl.length ? sl.reduce((a, b) => a + b.sleep, 0) / sl.length : 0
    const load = todays.reduce((a, b) => a + b.mins, 0)
    const sig = [
      sa && sa < 6 ? `خواب اخیر کم بوده (${fa(Math.round(sa * 10) / 10)} ساعت)` : '',
      focus >= 180 ? `امروز ${fa(focus)} دقیقه تمرکز داشته‌ای` : '',
      load > 360 ? `بار کارهای امروز ${fa(Math.round(load / 60))} ساعت است` : '',
      overdue.length > 8 ? `${fa(overdue.length)} کار مانده داری` : '',
    ].filter(Boolean)
    return {
      r: 'a',
      t: `شنیدمت 💜 ${sig.length ? 'نشانه‌هایی که در داده‌هایت می‌بینم:' : 'امروز را سبک کنیم.'}`,
      items: [...sig, 'پیشنهاد: فقط یک کار مهم نگه دار و بقیه را عقب بینداز', '۱۰ دقیقه حرکت سبک یا هوای تازه، بعد آب بنوش'],
      acts: [
        { l: '🌙 کارهای کم‌اولویت به فردا', id: 'a:lighten' },
        { l: '📖 نوشتن در ژورنال', id: 'g:study:journal' },
      ],
    }
  }

  const wxMsg = (w: Wx): Msg => ({
    r: 'a',
    t: `${wxInfo(w.cur.code)[0]} ${w.city}: الان ${fa(w.cur.temp)}° (${wxInfo(w.cur.code)[1]})، امروز ${fa(w.days[0]?.min)}° تا ${fa(w.days[0]?.max)}°${w.days[0] && w.days[0].rain >= 30 ? ' · احتمال بارش ' + fa(w.days[0].rain) + '٪' : ''}\n${wxTip(w)}`,
    items: w.days.slice(1, 4).map((d) => `${wxInfo(d.code)[0]} ${d.date.slice(5)}: ${fa(d.min)}° تا ${fa(d.max)}°`),
  })

  const sd = (iso: string) => {
    const j = d2j(dnOfIso(iso))
    return fa(j.jd) + ' ' + MONTHS[j.jm - 1]
  }

  const finance = (): Msg => {
    const j = d2j(t0)
    const adv = advice(s, j.jy, j.jm, j.jd, true)
    const ms = monthStats(s, j.jy, j.jm, j.jd)
    const top = Object.entries(ms.by).sort((p, q2) => q2[1] - p[1]).slice(0, 3)
    return {
      r: 'a',
      t: `خلاصهٔ مالی ${MONTHS[j.jm - 1]}: درآمد ${fmtT(ms.inc)} · هزینه ${fmtT(ms.exp)} · تراز ${fmtT(ms.inc - ms.exp)} تومان${top.length ? '\nبیشترین هزینه: ' + top.map(([k, v]) => k + ' ' + fmtT(v)).join('، ') : ''}`,
      items: adv.slice(0, 6).map((x) => x.ic + ' ' + x.t),
      acts: [{ l: '🧭 بودجه‌بندی هوشمند', id: 'o:finance' }],
    }
  }

  const phaseMsg = (): Msg => {
    const cs = s.cycles
    if (!cs.length)
      return {
        r: 'a',
        t: 'هنوز روز شروع پریودی ثبت نشده. بگو «پریودم از ۱۰ روز پیش شروع شد» یا از صفحهٔ چرخه ثبت کن.',
        acts: [{ l: '🌸 صفحهٔ چرخه', id: 'g:rest:cycle' }],
      }
    const cp = phaseOn(today, cs)
    const tl = timeline(cs, 2)
    const cur = tl.list.filter((q) => q.start <= today).slice(-1)[0] || tl.list[0]
    const nx = tl.list.find((q) => q.start > cur.start)
    const row = (q: typeof cur) => segments(q).map((sg) => `${PHN[sg.p].ic} ${PHN[sg.p].n}: ${sd(sg.from)} تا ${sd(sg.to)}`)
    return {
      r: 'a',
      t: `الان ${PHN[cp.p].ic} ${PHN[cp.p].n}${cp.fertile ? ' (پنجرهٔ بارور تخمینی)' : ''} هستی، روز ${fa(cp.day)} از ${fa(cp.len)}.\nچرخهٔ جاری:`,
      items: [...row(cur), ...(nx ? ['—', 'چرخهٔ بعدی (پیش‌بینی):', ...row(nx)] : [])],
      acts: [{ l: '🌸 صفحهٔ چرخه', id: 'g:rest:cycle' }],
    }
  }

  const helpMsg: Msg = {
    r: 'a',
    t: 'می‌توانی خیلی طبیعی با من صحبت کنی — هم برای برنامه‌ریزی و ثبت سریع، هم برای هم‌فکری و آرامش:',
    items: [
      '«فردا ساعت ۱۰ مرور مقاله ۴۵ دقیقه مهم»',
      '«امروز خیلی خسته‌ام، برنامه‌ام رو سبک کن»',
      '«۲ میلیون و ۵۰۰ هزار خرج ناهار کردم»',
      '«دو لیوان آب خوردم» · «۷ ساعت خوابیدم»',
      '«یادآوری دارو ساعت ۱۸:۳۰»',
      '«وضعیت هفته و اهدافم رو تحلیل کن»',
    ],
    acts: [{ l: '📋 ورود متن', id: 't:import' }],
  }

  const offlineBrain = (raw: string): Msg[] => {
    const t = clean(raw)
    if (!t) return []

    // 1. Direct intelligent navigation across all app sections
    const nav = parseNavigationIntent(t)
    if (nav) {
      if (nav.type === 'zone') {
        go?.(nav.zone || 'study', nav.sub)
      } else if (nav.sec) {
        opn?.(nav.sec)
      }
      blip(520)
      return [{
        r: 'a',
        t: `به بخش ${nav.label} منتقل شدی ✨`,
        acts: nav.type === 'zone' && nav.sub
          ? [{ l: `📌 باز کردن ${nav.label}`, id: `g:${nav.zone}:${nav.sub}` }]
          : nav.type === 'zone'
          ? [{ l: `📌 باز کردن ${nav.label}`, id: `z:${nav.zone}` }]
          : [{ l: `📌 باز کردن ${nav.label}`, id: `o:${nav.sec}` }]
      }]
    }

    // 2. Direct occasion & birthday registration with Jalali parsing
    const tj = d2j(dnOfIso(today))
    const occParsed = parseJalaliOccasion(t, tj.jy)
    if (occParsed && (occParsed.month || occParsed.person || /(تولد|مناسبت|سالگرد|جشن|یادبود|عید)/.test(t))) {
      const occ = {
        id: uid(),
        title: occParsed.title,
        person: occParsed.person,
        kind: occParsed.kind,
        calendar: 'jalali' as const,
        month: occParsed.month,
        day: occParsed.day,
        year: occParsed.year,
        yearly: true,
        remindDays: 3,
        emoji: occParsed.emoji,
      }
      set((x) => ({ ...x, occasions: [occ, ...x.occasions] }))
      blip(740)
      return [{
        r: 'a',
        t: `🎉 مناسبت «${occ.title}» برای ${fa(occ.day)} ${MONTHS[occ.month - 1]}${occ.year ? ' ' + fa(occ.year) : ''} در تقویم و مناسبت‌ها ثبت شد!`,
        acts: [
          { l: '🎁 رفتن به مناسبت‌ها و کادوها', id: 'g:study:occasions' },
          { l: '📅 مشاهده در تقویم', id: 'g:study:calendar' },
          { l: '↩ برگردان مناسبت', id: 'u:occ:' + occ.id },
        ]
      }]
    }

    // 3. Direct gift registration
    if (/(کادو|هدیه)/.test(t) && !/(تولد|مناسبت|سالگرد)/.test(t)) {
      const amt = parseToman(t)
      const isGiven = /(خریدم|دادم|فرستادم|ارسال کردم)/.test(t)
      const isRecv = /(گرفتم|بهم دادن|دریافت کردم)/.test(t)
      const dir = isGiven ? 'given' as const : isRecv ? 'received' as const : 'idea' as const
      const pm = t.match(/(?:برای|واسه)\s+([^\s\d،,]+)/)
      const person = pm ? pm[1] : ''
      const cleanTitle = t.replace(/(?:برای|واسه)\s+[^\s\d،,]+/g, '').replace(/(?:کادو|هدیه|خریدم|گرفتم|ایده|ثبت کن|بذار|کن|رو|را)/g, '').trim()
      const title = cleanTitle || (person ? `کادو برای ${person}` : 'ایده کادو')
      const gift = {
        id: uid(),
        title,
        person,
        dir,
        date: today,
        price: amt > 0 ? amt : undefined,
        bought: dir === 'given',
      }
      set((x) => ({ ...x, gifts: [gift, ...x.gifts] }))
      blip(740)
      return [{
        r: 'a',
        t: `🎁 کادو «${gift.title}»${gift.person ? ` برای ${gift.person}` : ''}${amt > 0 ? ` به مبلغ ${fmtT(amt)} تومان` : ''} ثبت شد!`,
        acts: [
          { l: '🎁 مشاهده در کادوها', id: 'g:study:occasions' },
          { l: '↩ برگردان کادو', id: 'u:gift:' + gift.id },
        ]
      }]
    }

    if (/^(?:یادداشت|ژورنال)\s*[:：]\s*(.+)/.test(t)) {
      const b = t.replace(/^(?:یادداشت|ژورنال)\s*[:：]\s*/, '')
      set((x) => ({ ...x, dayNotes: { ...x.dayNotes, [today]: (x.dayNotes[today] ? x.dayNotes[today] + '\n' : '') + b } }))
      return [{ r: 'a', t: 'در یادداشت امروز ذخیره شد 📝' }]
    }
    if (/آب/.test(t) && /(خوردم|نوشیدم|اضافه|لیوان)/.test(t)) {
      const n = Math.max(1, Math.min(6, +(t.match(/(\d+)\s*لیوان/)?.[1] || 1)))
      const v = Math.min(12, water + n)
      set((x) => ({ ...x, dayNotes: { ...x.dayNotes, ['water:' + today]: String(v) } }))
      blip(600)
      return [{ r: 'a', t: `💧 ثبت شد؛ امروز ${fa(v)} لیوان${v >= 8 ? ' 🎉 به هدف رسیدی' : ' از ۸'}.` }]
    }
    const wm = t.match(/وزن(?:م)?\s*(?:امروز)?\s*(\d{2,3}(?:\.\d)?)/)
    if (wm) {
      const kg = +wm[1]
      set((x) => ({ ...x, weights: [...x.weights.filter((w) => w.date !== today), { id: uid(), date: today, kg }] }))
      return [{ r: 'a', t: `⚖️ وزن ${fa(kg)} کیلوگرم ثبت شد.`, acts: [{ l: '💪 سلامت', id: 'o:health' }] }]
    }
    const sm = t.match(/(?:خواب(?:یدم)?)\s*(\d{1,2}(?:\.\d)?)\s*ساعت/) || t.match(/(\d{1,2}(?:\.\d)?)\s*ساعت\s*(?:خوابیدم|خواب)/)
    if (sm) {
      const h = Math.min(14, +sm[1])
      set((x) => {
        const r = x.rest.find((q) => q.date === today) || { date: today, sleep: 7, quality: 3, mood: 3, energy: 3, note: '' }
        return { ...x, rest: [...x.rest.filter((q) => q.date !== today), { ...r, sleep: h }] }
      })
      return [{ r: 'a', t: `😴 ${fa(h)} ساعت خواب ثبت شد.` }]
    }
    if (/یادآور|یادم بنداز|یادم باش/.test(t)) {
      const w = parseWhen(t, today)
      if (!w.title) return [{ r: 'a', t: 'برای چه چیزی یادآوری بسازم؟ مثلاً «یادآوری دارو ساعت ۱۸:۳۰».' }]
      const time = w.time || tm(((Math.floor((new Date().getHours() * 60 + new Date().getMinutes()) / 60) + 1) * 60) % 1440)
      const id = uid()
      set((x) => ({ ...x, reminders: [...x.reminders, { id, title: w.title, date: w.iso, time, on: true, kind: 'general' }] }))
      return [{ r: 'a', t: `🔔 یادآور ساخته شد: «${w.title}» — ${faDate(w.iso)} ساعت ${fa(time)}`, acts: [{ l: '↩ برگردان', id: 'u:rem:' + id }] }]
    }
    if (/(هوا|بارون|بارش|چتر|سرده|گرمه)/.test(t) && !/(کار|یادآور|اضافه)/.test(t)) {
      const w = cachedWx(city)
      return [w && Date.now() - w.t < 3 * 3600000 ? wxMsg(w) : { r: 'a', t: `آب‌وهوای ${city} را دریافت کنم؟`, acts: [{ l: '☁️ دریافت آب‌وهوا', id: 'q:wx' }] }]
    }
    const amt = parseToman(t)
    const isIn = /(درآمد|حقوق|پاداش|واریز|گرفتم|فروختم|عیدی)/.test(t)
    const isOut = /(خرج|هزینه|خریدم|پرداخت|دادم|خرید کردم|شد)/.test(t)
    if (amt > 0 && (isIn || isOut) && !/(قسط|وام)/.test(t)) {
      const date = /دیروز/.test(t) ? isoOf(t0 - 1) : today
      const id = uid()
      const type = isIn && !/(خرج|هزینه|خریدم)/.test(t) ? 'in' : 'out'
      const cat = type === 'in' ? incCatOf(t) : finCatOf(t)
      set((x) => ({ ...x, txs: [...x.txs, { id, date, type, amount: amt, cat, note: raw.slice(0, 60) }] }))
      return [{ r: 'a', t: `${type === 'in' ? '✅ درآمد' : '✅ هزینه'} ثبت شد: ${fmtT(amt)} تومان — ${cat}`, acts: [{ l: '↩ برگردان', id: 'u:tx:' + id }] }]
    }
    const pm = t.match(/پریود(?:م)?\s*(?:از\s*)?(امروز|دیروز|پریروز|(\d+)\s*(روز|هفته|ماه)\s*(?:پیش|قبل))\s*(?:شروع|شد)/)
    if (pm) {
      const n = pm[1] === 'امروز' ? 0 : pm[1] === 'دیروز' ? 1 : pm[1] === 'پریروز' ? 2 : +pm[2] * (pm[3] === 'روز' ? 1 : pm[3] === 'هفته' ? 7 : 30)
      const d0 = isoOf(t0 - n)
      const st = timeline(s.cycles, 0).st
      const nid = uid()
      set((x) => ({ ...x, cycles: addPeriod(x.cycles, d0, st.pavg, nid) }))
      return [{ r: 'a', t: `🔴 شروع پریود برای ${faDate(d0)} ثبت شد.`, acts: [{ l: '↩ برگردان', id: 'u:per:' + nid }] }]
    }
    if (/(فاز|تخمک|لوتئال|فولیکولار|پریودم کی)/.test(t)) return [phaseMsg()]
    if (/(بودجه|مالی|خرجم|مخارج)/.test(t)) return [finance()]
    const mood = moodOf(t)
    if (mood && /(حالم|خلقم|احساس|هستم)/.test(t)) {
      set((x) => ({ ...x, dayNotes: { ...x.dayNotes, ['mood:' + today]: mood } }))
      return [{ r: 'a', t: `حال امروزت ${mood} ثبت شد.` }, ...(/😔|😴|😡/.test(mood) ? [tired()] : [])]
    }
    if (/راهنما|کمک/.test(t)) return [helpMsg]
    if (/برنامه( ?ی)? ?امروز|برنامه ?ریزی/.test(t)) return [planDay()]
    if (/قدم بعدی|بعدش چ/.test(t)) return [nextStep()]
    if (/فراموش|غافل/.test(t)) return [neglected()]
    if (/(?:مرور هفته|گزارش هفتگی|گزارش هفته|ریویو هفته)/.test(t)) return [week()]
    if (/خسته|استرس|حالم (بد|خوب نیست)/.test(t)) return [tired()]
    const w = parseWhen(t, today)
    if (w.title && (w.dateWord || w.time || /(اضافه|ثبت|بساز|بنویس|بذار|تسک)/.test(t))) {
      const a = areaOf(t)
      const id = addTask({
        title: w.title,
        date: w.iso,
        start: w.time,
        end: w.time ? tm(toM(w.time) + (w.mins || 30)) : undefined,
        mins: w.mins || 30,
        prio: w.prio || 2,
        cat: a ? catOf(a) : 'کارها و پروژه‌ها',
      })
      return [{ r: 'a', t: `✅ اضافه شد: «${w.title}» — ${faDate(w.iso)}`, acts: [{ l: '↩ برگردان', id: 'u:task:' + id }] }]
    }
    return [{ r: 'a', t: 'در حالت آفلاین متوجه نشدم 🌙 می‌توانی حالت هوش مصنوعی را بررسی کنی یا از دکمه‌های زیر استفاده کنی.', acts: [{ l: '❓ راهنما', id: 'q:help' }] }]
  }

  const pushLocal = (m: Msg[]) => {
    setBusy(true)
    const t = window.setTimeout(() => {
      setMsgs((a) => [...a, ...m].slice(-40))
      setBusy(false)
      blip(520)
    }, 320)
    timers.current.push(t)
  }

  const askAi = async (userText: string) => {
    setBusy(true)
    try {
      const history = msgs.filter((m) => !m.err).slice(-10).map((m) => ({ r: m.r, t: m.t }))
      const res = await apiFetchJson<{
        reply?: string
        items?: string[]
        actions?: AiAction[]
        error?: string
      }>(
        '/api/moon/chat',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: userText,
            history,
            context: buildContext(),
          }),
        },
        32000
      )
      if (!res.ok) {
        if (res.unavailable) {
          setAiConfigured(false)
          setAiMode(false)
          const localReplies = offlineBrain(userText)
          setMsgs((a) => [
            ...a,
            ...localReplies.map((m, idx) =>
              idx === 0
                ? {
                    ...m,
                    t: `${m.t}\n\n(نسخهٔ استاتیک GitHub Pages سرور هوش مصنوعی متصل ندارد؛ این پاسخ به‌صورت محلی روی دستگاه پردازش شد.)`,
                  }
                : m
            ),
          ].slice(-40))
          blip(520)
          return
        }
        setMsgs((a) => [
          ...a,
          {
            r: 'a',
            err: true,
            t: res.error || 'در ارتباط با هوش مصنوعی خطایی رخ داد. دوباره تلاش کنید.',
            acts: [{ l: '🔄 استفاده موقت از حالت آفلاین', id: 'm:offline' }],
          },
        ])
        return
      }
      const data = res.data || {}
      const aiActs: AiAction[] = Array.isArray(data.actions) ? data.actions : []
      const uiActs: Act[] = []
      for (const act of aiActs) {
        if (!act || typeof act.type !== 'string') continue
        const shouldAuto = act.autoApply || ['open_section', 'open_zone', 'add_occasion', 'add_gift'].includes(act.type)
        if (shouldAuto) {
          const undoAct = executeAction(act)
          if (undoAct) uiActs.push(undoAct)
        } else {
          uiActs.push({
            l: act.label || 'اجرا',
            id: 'ai:' + uid(),
            payload: act,
          })
        }
      }
      setMsgs((a) => [
        ...a,
        {
          r: 'a' as const,
          ai: true,
          t: typeof data.reply === 'string' && data.reply.trim() ? data.reply : 'پاسخی دریافت نشد.',
          items: Array.isArray(data.items) ? data.items : [],
          acts: uiActs,
        },
      ].slice(-40))
      setAiConfigured(true)
      blip(620)
    } finally {
      setBusy(false)
    }
  }

  const send = (raw: string) => {
    const v = raw.trim()
    if (!v || busy) return
    setMsgs((a) => [...a, { r: 'u' as const, t: v }].slice(-40))
    setTxt('')
    // Keep explicit cycle start phrasing instantly accurate offline if user chooses offline mode
    if (!aiMode) {
      pushLocal(offlineBrain(v))
      return
    }
    void askAi(v)
  }

  const chip = (c: string) => send(c.replace(/^[^\u0600-\u06FF]+/, ''))

  const run = (act: Act) => {
    if (act.payload) {
      const undoAct = executeAction(act.payload)
      if (undoAct) {
        pushLocal([{ r: 'a', t: `انجام شد: ${act.l} ✅`, acts: [undoAct] }])
      }
      return
    }
    const [k, a, b] = act.id.split(':')
    if (k === 'm' && a === 'offline') {
      setAiMode(false)
      pushLocal([{ r: 'a', t: 'حالت آفلاین فعال شد. هر زمان خواستی دوباره می‌توانی هوش مصنوعی را روشن کنی.' }])
      return
    }
    if (k === 'q') {
      if (a === 'wx') {
        void getWx(city, true)
          .then((w) => pushLocal([wxMsg(w)]))
          .catch(() => pushLocal([{ r: 'a', t: 'اتصال برقرار نشد؛ بعداً دوباره امتحان کن.' }]))
      } else {
        pushLocal([a === 'plan' ? planDay() : a === 'next' ? nextStep() : a === 'fin' ? finance() : a === 'phase' ? phaseMsg() : helpMsg])
      }
      return
    }
    if (k === 'g') {
      go?.(a, b)
      return
    }
    if (k === 'o') {
      opn?.(a)
      return
    }
    if (k === 't') {
      tab?.(a)
      return
    }
    if (k === 'a') {
      if (a === 'apply') {
        const p = pend.current
        if (!p.length) return
        set((x) => ({
          ...x,
          tasks: x.tasks.map((q) => {
            const z = p.find((i) => i.id === q.id)
            return z ? { ...q, date: today, start: z.time, end: tm(toM(z.time) + z.mins) } : q
          }),
        }))
        pend.current = []
        pushLocal([{ r: 'a', t: 'ساعت‌ها اعمال شد ✅' }])
      } else if (a === 'tomorrow') {
        const keep = new Set(todays.slice(0, 3).map((k2) => k2.id))
        set((x) => ({
          ...x,
          tasks: x.tasks.map((q) =>
            !keep.has(q.id) && occurs(q, today, dnOfIso) && !isDoneOn(q, today) && (!q.repeat || q.repeat === 'none') && q.date === today
              ? { ...q, date: isoOf(t0 + 1) }
              : q
          ),
        }))
        pushLocal([{ r: 'a', t: 'بقیهٔ کارها به فردا رفت 🌙 امروز سبک‌تر است.' }])
      } else if (a === 'lighten') {
        set((x) => ({
          ...x,
          tasks: x.tasks.map((q) =>
            q.date === today && q.prio === 3 && (!q.repeat || q.repeat === 'none') && !q.done ? { ...q, date: isoOf(t0 + 1) } : q
          ),
        }))
        pushLocal([{ r: 'a', t: 'کارهای کم‌اولویت به فردا رفت. امروز فقط مهم‌ها 💜' }])
      } else if (a === 'step') {
        const ar = AREAS.find((q) => q.id === b)
        const g = L.goals.find((q) => q.area === b && q.status === 'current')
        if (ar) {
          addTask({ title: 'قدم کوچک: ' + (g ? g.title : ar.n), date: today, mins: 25, cat: catOf(ar) })
          pushLocal([{ r: 'a', t: '۲۵ دقیقه برای امروز برنامه‌ریزی شد ✅' }])
        }
      }
      return
    }
    if (k === 'u') {
      if (a === 'tx') set((x) => ({ ...x, txs: x.txs.filter((q) => q.id !== b) }))
      if (a === 'per') set((x) => ({ ...x, cycles: x.cycles.filter((q) => q.id !== b) }))
      if (a === 'task') set((x) => ({ ...x, tasks: x.tasks.filter((q) => q.id !== b) }))
      if (a === 'rem') set((x) => ({ ...x, reminders: x.reminders.filter((q) => q.id !== b) }))
      if (a === 'occ') set((x) => ({ ...x, occasions: x.occasions.filter((q) => q.id !== b) }))
      if (a === 'gift') set((x) => ({ ...x, gifts: x.gifts.filter((q) => q.id !== b) }))
      pushLocal([{ r: 'a', t: 'برگردانده شد ↩' }])
    }
  }

  const mic = () => {
    const W = window as unknown as { webkitSpeechRecognition?: new () => any; SpeechRecognition?: new () => any }
    const C = W.SpeechRecognition || W.webkitSpeechRecognition
    if (!C) {
      pushLocal([{ r: 'a', t: 'این مرورگر تشخیص گفتار ندارد؛ می‌توانی متن تایپ کنی.' }])
      return
    }
    try {
      const r = new C()
      r.lang = 'fa-IR'
      r.interimResults = false
      r.onstart = () => setListen(true)
      r.onend = () => setListen(false)
      r.onerror = () => setListen(false)
      r.onresult = (e: any) => {
        const v = e.results?.[0]?.[0]?.transcript
        if (v) setTxt(v)
      }
      r.start()
    } catch {
      setListen(false)
    }
  }

  return (
    <div className="moon">
      <div className="mn-head">
        <div className={'mn-avatar' + (busy ? ' thinking' : '')} aria-hidden="true">
          <i className="m1" />
          <i className="m2" />
          <i className="m3" />
          <b>{ph.emoji}</b>
          <span className="mn-orb" />
        </div>
        <div className="mn-title">
          <b>دستیار ماه</b>
          <small>
            {ph.name} · {faDate(today)}
          </small>
        </div>
        <div className="mn-head-acts">
          <button
            type="button"
            className={'mn-mode' + (aiMode ? ' on' : '')}
            onClick={() => setAiMode((v) => !v)}
            title={aiMode ? 'روشن: دستیار هوشمند' : 'خاموش: حالت آفلاین'}
          >
            {aiMode ? 'هوش مصنوعی' : 'آفلاین'}
          </button>
          <button
            type="button"
            className="mn-clr"
            onClick={() => {
              if (confirm('گفتگو پاک شود؟')) setMsgs([greet()])
            }}
            aria-label="پاک کردن گفتگو"
          >
            🧹
          </button>
        </div>
      </div>

      {aiMode && aiConfigured === false && (
        <div className="mn-banner">
          {shouldSkipRelativeApi()
            ? 'هوش مصنوعی فقط در محیط AI Studio فعال است؛ در این نسخه می‌توانی از دستیار آفلاین استفاده کنی.'
            : 'سرور هوش مصنوعی در دسترس نیست یا کلید GEMINI_API_KEY در تنظیمات AI Studio ست نشده است؛ می‌توانی از حالت آفلاین استفاده کنی.'}
        </div>
      )}

      <div className="mn-chat">
        {msgs.map((m, i) => (
          <div key={i} className={'mn-b ' + m.r + (m.err ? ' err' : '')}>
            {m.r === 'a' && <span className="mn-dot">{m.err ? '!' : '🌙'}</span>}
            <div className="mn-body">
              {m.t.split('\n').map((l, j) => (
                <p key={j}>{l}</p>
              ))}
              {m.stats && (
                <div className="mn-stats">
                  {m.stats.map(([ic, lb, v]) => (
                    <span key={lb}>
                      <i>{ic}</i>
                      <b>{v}</b>
                      <small>{lb}</small>
                    </span>
                  ))}
                </div>
              )}
              {m.items && m.items.length > 0 && (
                <ul>
                  {m.items.map((it, j) => (
                    <li key={j}>{it}</li>
                  ))}
                </ul>
              )}
              {m.acts && m.acts.length > 0 && (
                <div className="mn-acts">
                  {m.acts.map((a) => (
                    <button key={a.id + a.l} type="button" onClick={() => run(a)}>
                      {a.l}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {busy && (
          <div className="mn-b a">
            <span className="mn-dot">🌙</span>
            <div className="mn-body mn-type">
              <i />
              <i />
              <i />
            </div>
          </div>
        )}
        <div ref={end} />
      </div>

      <div className="mn-chips">
        {CHIPS.map((c) => (
          <button key={c} type="button" onClick={() => chip(c)}>
            {c}
          </button>
        ))}
      </div>

      <form
        className="mn-form"
        onSubmit={(e) => {
          e.preventDefault()
          send(txt)
        }}
      >
        <button type="button" className={'mn-mic' + (listen ? ' on' : '')} onClick={mic} aria-label="گفتار به متن">
          🎙
        </button>
        <input
          type="text"
          className="mn-input"
          value={txt}
          onChange={(e) => setTxt(e.target.value)}
          placeholder={aiMode ? 'با دستیار ماه گفتگو کن یا کاری ثبت کن…' : 'حالت آفلاین: فردا ساعت ۱۰ مرور مقاله…'}
          enterKeyHint="send"
        />
        <button type="submit" className="mn-send" disabled={!txt.trim() || busy} aria-label="ارسال">
          ➤
        </button>
      </form>
      <small className="muted mn-note">
        {aiMode
          ? 'پاسخ‌ها با هوش مصنوعی تولید می‌شوند و ثبت کارها با امکان برگردان انجام می‌شود.'
          : 'حالت آفلاین فعال است؛ داده‌ها فقط روی همین دستگاه پردازش می‌شوند.'}
      </small>
    </div>
  )
}

export function ImportTab() {
  const { s, set } = useS()
  const today = todayIso()
  const [txt, setTxt] = useState('')
  const [date, setDate] = useState(today)
  const [cat, setCat] = useState('')
  const [mins, setMins] = useState(30)
  const [sel, setSel] = useState<number[] | null>(null)
  const [impMsg, setImpMsg] = useState('')
  const rows = txt.trim()
    ? (() => {
        let head = ''
        const out: { t: string; h: string }[] = []
        for (const l of txt
          .split(/\r?\n/)
          .map((x) => x.trim())
          .filter(Boolean)) {
          const m = l.match(/^(?:[-•*●▪☐□✅✔]|\d+\s*[.)\-–]|[۰-۹]+\s*[.)\-–])\s*(.+)$/)
          if (m) out.push({ t: m[1].trim(), h: head })
          else head = l.replace(/[:：]$/, '')
        }
        return out.slice(0, 30)
      })()
    : []
  const chosen = sel || rows.map((_, i) => i)
  const add = () => {
    const picks = rows.filter((_, i) => chosen.includes(i))
    if (!picks.length) return
    set((x) => ({
      ...x,
      tasks: [
        ...x.tasks,
        ...picks.map((p) => ({
          id: uid(),
          title: p.t,
          cat: cat || 'کارها و پروژه‌ها',
          date,
          mins,
          prio: 2 as const,
          done: false,
          repeat: 'none' as const,
        })),
      ],
    }))
    setTxt('')
    setSel(null)
    setImpMsg('✓ ' + fa(picks.length) + ' کار اضافه شد')
  }
  return (
    <div className="card">
      <h3>📋 ورود فهرست برنامه</h3>
      <p className="muted">متن یا برنامهٔ مطالعه را اینجا بچسبان تا خط‌های فهرست‌دار (-، •، ۱.) به کار تبدیل شوند.</p>
      <textarea
        rows={7}
        placeholder={'مثلاً: برنامهٔ هفتهٔ اول…\n- مرور ECG پایه\n- ۲۰ MCQ قلب'}
        value={txt}
        onChange={(e) => {
          setTxt(e.target.value)
          setSel(null)
        }}
      />
      <div className="row">
        <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
        <select value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">دسته</option>
          {AREAS.map((a) => (
            <option key={a.id} value={catOf(a)}>
              {catOf(a)}
            </option>
          ))}
        </select>
        {[15, 25, 45, 60].map((m) => (
          <button key={m} className={mins === m ? 'on' : ''} onClick={() => setMins(m)}>
            {fa(m)}د
          </button>
        ))}
      </div>
      {rows.map((r, i) => (
        <label className="item" key={i}>
          <input
            type="checkbox"
            checked={chosen.includes(i)}
            onChange={() => setSel(chosen.includes(i) ? chosen.filter((x) => x !== i) : [...chosen, i])}
          />
          {r.t}
          {r.h && <small className="muted"> · {r.h}</small>}
        </label>
      ))}
      {txt.trim() && rows.length === 0 && <p className="muted">خط فهرست‌داری پیدا نشد؛ هر کار را با «-» شروع کن.</p>}
      <div className="row">
        <button onClick={add} disabled={!rows.length}>
          ➕ افزودن {fa(chosen.length)} کار
        </button>
        <button
          onClick={() => {
            if (!txt.trim()) return
            set((x) => ({
              ...x,
              dayNotes: { ...x.dayNotes, [date]: (x.dayNotes[date] ? x.dayNotes[date] + '\n' : '') + txt },
            }))
              setTxt('')
              setImpMsg('✓ در یادداشت روز ذخیره شد')
            }}
        >
          📝 ذخیره به‌عنوان یادداشت
        </button>
      </div>
      {impMsg && <small style={{ color: '#b8ffe0' }}>{impMsg}</small>}
      <small className="muted">{fa(s.tasks.length)} کار در برنامه</small>
    </div>
  )
}
