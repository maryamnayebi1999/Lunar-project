import OnlineLookup from '../OnlineLookup'
import AiDiscover, { DiscoverItem } from '../AiDiscover'
import { useEffect, useState } from 'react'
import Gauge from '../Gauge'
import { useS, uid, Book, Tabs, Goal } from '../store'
import { todayIso, fa, faDate } from '../jalali'
import { Ring, Stat, Stats, Empty, confetti, QuickChips, Stepper, fileToDataURL } from '../ui'
import { BookCover, OrnateBook } from '../art'
import BookSheet, { PRESET_CATS } from './BookSheet'
import ReadPomo, { fmtMin } from './ReadPomo'
import FantasyBookshelf from './FantasyBookshelf'
import { CURATED_PERSIAN_BOOKS } from '../persianMedia'

const ST = { toread: 'برای خواندن', reading: 'در حال خواندن', done: 'تمام‌شده' }

export default function Library({
  sub,
  go,
  opn,
}: {
  sub: string
  go?: (z: string, sb?: string) => void
  opn?: (x: string) => void
}) {
  const { s, set } = useS()
  const [tab, setTab] = useState(sub || 'shelf')
  useEffect(() => setTab(sub || 'shelf'), [sub])
  const [q, setQ] = useState('')
  const [cf, setCf] = useState('')
  const [openB, setOpenB] = useState<string | null>(null)
  const [skipBookIntro, setSkipBookIntro] = useState(false)
  const [stage, setStage] = useState(0)
  const [t, setT] = useState('')
  const [a, setA] = useState('')
  const [c, setC] = useState('')
  const [img, setImg] = useState('')
  const [bd, setBd] = useState('')
  const [gt, setGt] = useState('')
  const [gn, setGn] = useState(12)
  const [pg, setPg] = useState(10)
  const [np, setNp] = useState(0)
  const [ns, setNs] = useState<'toread' | 'reading' | 'done'>('toread')

  const upd = (id: string, p: Partial<Book>) => {
    const ob = s.books.find((b) => b.id === id)
    if (ob && ob.status !== 'done' && (p.status === 'done' || p.progress === 100)) confetti()
    updRaw(id, p)
  }
  const updRaw = (id: string, p: Partial<Book>) =>
    set((x) => ({ ...x, books: x.books.map((b) => (b.id === id ? { ...b, ...p } : b)) }))

  const today = todayIso()
  const add = () => {
    if (!t.trim()) return
    set((x) => ({
      ...x,
      books: [
        ...x.books,
        {
          id: uid(),
          title: t.trim(),
          author: a,
          category: c,
          status: ns,
          progress: ns === 'done' ? 100 : 0,
          fav: false,
          notes: bd,
          photo: img || undefined,
          pages: np || undefined,
          page: ns === 'done' ? np : 0,
          readMin: 0,
          startDate: ns === 'toread' ? undefined : today,
          endDate: ns === 'done' ? today : undefined,
        },
      ],
    }))
    setImg('')
    setBd('')
    setT('')
    setA('')
    setC('')
    setNp(0)
    setTab(ns)
  }

  const addFromAi = (it: DiscoverItem) => {
    set((x) => ({
      ...x,
      books: [
        ...x.books,
        {
          id: uid(),
          title: it.title,
          author: it.author,
          category: it.genre || 'رمان',
          status: 'toread',
          progress: 0,
          fav: false,
          notes: [
            it.translator ? 'مترجم / ناشر: ' + it.translator : '',
            it.blurb,
            it.why ? 'چرا پیشنهاد شد: ' + it.why : '',
            it.rating ? 'امتیاز: ' + it.rating : '',
          ]
            .filter(Boolean)
            .join('\n'),
          pages: it.pages > 0 ? it.pages : undefined,
          cover: it.poster || undefined,
          page: 0,
          readMin: 0,
        },
      ],
    }))
  }

  const seedPersianBooks = (items: typeof CURATED_PERSIAN_BOOKS) => {
    set((x) => ({
      ...x,
      books: [
        ...x.books,
        ...items.map((it, idx) => ({
          id: uid(),
          title: it.title,
          author: it.author,
          category: it.category,
          status: (idx === 0 ? 'reading' : idx === 1 ? 'done' : 'toread') as Book['status'],
          progress: idx === 0 ? 42 : idx === 1 ? 100 : 0,
          fav: idx < 2,
          notes: [`مترجم / ناشر: ${it.translator} — ${it.publisher}`, it.blurb, `چرا پیشنهاد شد: ${it.why}`].join('\n'),
          pages: it.pages,
          page: idx === 0 ? Math.round(it.pages * 0.42) : idx === 1 ? it.pages : 0,
          readMin: idx === 0 ? 65 : idx === 1 ? 240 : 0,
          startDate: idx <= 1 ? today : undefined,
          endDate: idx === 1 ? today : undefined,
        })),
      ],
    }))
    confetti()
  }

  const list = s.books.filter(
    (b) =>
      (tab === 'fav' ? b.fav : tab === 'notes' ? true : b.status === tab) &&
      (b.title + b.author + b.category).includes(q) &&
      (!cf || b.category === cf)
  )
  const cur = s.books.find((b) => b.id === openB)
  useEffect(() => {
    if (!openB) {
      setStage(0)
      setSkipBookIntro(false)
      return
    }
    if (skipBookIntro) {
      setStage(2)
      return
    }
    setStage(0)
    const a1 = setTimeout(() => setStage(1), 800),
      b1 = setTimeout(() => setStage(2), 1800)
    return () => {
      clearTimeout(a1)
      clearTimeout(b1)
    }
  }, [openB, skipBookIntro])

  const goals = s.goals.filter((g) => g.area === 'library')
  const hist = Object.entries(s.readLog)
    .sort((x, y) => y[0].localeCompare(x[0]))
    .slice(0, 7)
  const upG = (id: string, p: Partial<Goal>) =>
    set((x) => ({ ...x, goals: x.goals.map((g) => (g.id === id ? { ...g, ...p } : g)) }))
  const cats = Array.from(new Set([...PRESET_CATS, ...s.books.map((b) => b.category).filter(Boolean)]))
  const authors = Array.from(new Set(s.books.map((b) => b.author).filter(Boolean))).slice(0, 8)
  const favBooks = s.books
    .filter((b) => b.fav || (b.rating && b.rating >= 4) || b.status === 'done')
    .sort((x, y) => (y.rating || 0) - (x.rating || 0))
    .map((b) => b.title)
  const favGenres = Array.from(new Set(s.books.map((b) => b.category).filter(Boolean)))
  const specials: [string, string, string, () => void][] = [
    ['ژورنال من', '📓', 'journal', () => { if (go) go('study', 'journal') }],
    ['تقویم من', '📅', 'calendar', () => { if (go) go('study', 'calendar') }],
    ['چرخهٔ من', '🌸', 'cycle', () => { if (opn) opn('cycle') }],
  ]
  const showShelf = tab !== 'add' && tab !== 'goals' && tab !== 'pomo' && tab !== 'discover' && tab !== 'shelf'

  return (
    <div className="lib-wrap">
      <div className="art-hero lib-hero">
        <img src="art/library.jpg" alt="کتابخانه شبانه لونار" referrerPolicy="no-referrer" />
        <div className="art-hero-scrim" />
        <div className="art-hero-body">
          <small className="art-hero-eyebrow">✦ LUNAR LIBRARY</small>
          <h2>کتابخانهٔ ماهتابی</h2>
          <p>کتاب‌هایت را در قفسه بچین یا با هوش مصنوعی و جست‌وجوی وب، شاهکار بعدی‌ات را کشف کن.</p>
          <div className="row">
            <button type="button" className="art-hero-btn pri" onClick={() => setTab('shelf')}>
              🏛 نمای قفسهٔ فانتزی
            </button>
            <button type="button" className="art-hero-btn" onClick={() => setTab('discover')}>
              ✨ کشف و پیشنهاد فارسی
            </button>
            <button type="button" className="art-hero-btn" onClick={() => setTab('add')}>
              ＋ افزودن کتاب
            </button>
          </div>
        </div>
      </div>

      <Stats>
        <Ring value={s.books.filter((b) => b.status === 'done').length} max={s.books.length} label="تمام‌شده" />
        <Stat icon="📚" label="کتاب" value={fa(s.books.length)} />
        <Stat icon="📖" label="در حال خواندن" value={fa(s.books.filter((b) => b.status === 'reading').length)} />
        <Stat icon="📄" label="صفحهٔ امروز" value={fa(s.readLog[today] || 0)} />
      </Stats>

      <Tabs
        v={tab}
        on={setTab}
        items={[
          ['shelf', '🏛 قفسهٔ فانتزی'],
          ['discover', '✨ پیشنهاد فارسی'],
          ['reading', 'در حال خواندن'],
          ['pomo', '⏱ پومودورو'],
          ['toread', 'برای خواندن'],
          ['done', 'تمام‌شده'],
          ['fav', 'علاقه‌مندی'],
          ['add', 'افزودن'],
          ['notes', 'یادداشت‌ها'],
          ['goals', 'اهداف و ردیاب'],
        ]}
      />

      {tab === 'shelf' && (
        <FantasyBookshelf
          books={s.books}
          onSelectBook={(id) => {
            setSkipBookIntro(true)
            setOpenB(id)
          }}
          onOpenAdd={() => setTab('add')}
          onOpenDiscover={() => setTab('discover')}
          onSeedPersian={seedPersianBooks}
        />
      )}

      {tab === 'discover' && (
        <AiDiscover
          modeScope="book"
          favorites={favBooks}
          genres={favGenres}
          categories={cats}
          onAdd={addFromAi}
        />
      )}

      {tab === 'pomo' && (
        <div>
          <ReadPomo />
          {s.books
            .filter((b) => b.status === 'reading')
            .map((b) => (
              <div className="card pbk" key={b.id} onClick={() => setOpenB(b.id)}>
                <div className="row">
                  <b>📖 {b.title}</b>
                  <small>{fmtMin(b.readMin || 0)}</small>
                </div>
                <div className="pbar">
                  <i style={{ width: b.progress + '%' }} />
                </div>
                <small className="muted">
                  {fa(b.progress)}٪{b.pages ? ` · صفحهٔ ${fa(b.page || 0)} از ${fa(b.pages)}` : ''}
                </small>
              </div>
            ))}
        </div>
      )}

      {tab === 'reading' && <ReadPomo />}

      {tab === 'add' && (
        <div className="card">
          <OnlineLookup
            kind="book"
            onPick={(r) => {
              setT(r.title)
              setA(r.sub)
              if (r.pages) setNp(r.pages)
              if (r.cover) setImg(r.cover)
              if (r.genre && !c) setC(r.genre)
              setBd(r.desc || '')
            }}
          />
          <input placeholder="عنوان" value={t} onChange={(e) => setT(e.target.value)} />
          <input placeholder="نویسنده" value={a} onChange={(e) => setA(e.target.value)} />
          {authors.length > 0 && <QuickChips label="نویسنده‌های قبلی:" opts={authors} onPick={setA} />}
          <input placeholder="دسته" value={c} onChange={(e) => setC(e.target.value)} />
          <QuickChips label="دسته:" opts={cats} onPick={setC} />
          <small className="muted">تعداد صفحه</small>
          <Stepper value={np} onChange={setNp} steps={[50, 10, 1]} unit="صفحه" />
          <QuickChips
            opts={['۱۰۰', '۱۵۰', '۲۰۰', '۲۵۰', '۳۰۰', '۴۰۰', '۵۰۰']}
            onPick={(o) => setNp(+o.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))))}
          />
          <div className="row">
            {(['toread', 'reading', 'done'] as const).map((k) => (
              <button key={k} className={ns === k ? 'on' : ''} onClick={() => setNs(k)}>
                {ST[k]}
              </button>
            ))}
          </div>
          <label className="btn">
            📷 عکس واقعی کتاب (اختیاری؛ داخل صفحهٔ کتاب نشان داده می‌شود)
            <input
              hidden
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void fileToDataURL(f, 900, 0.82).then(setImg)
              }}
            />
          </label>
          {img ? (
            <img src={img} alt="پیش‌نمایش جلد کتاب" height={120} />
          ) : (
            t.trim() && (
              <div style={{ width: 110 }}>
                <BookCover title={t} author={a || c} />
              </div>
            )
          )}
          <small className="muted">
            روی قفسه یک جلد تزیینی خودکار ساخته می‌شود؛ با لمس آن، عکس واقعی و اطلاعات کتاب باز می‌شود.
          </small>
          <button className="pbig" onClick={add}>
            افزودن کتاب
          </button>
        </div>
      )}

      {showShelf && (
        <>
          <div className="spshelf">
            <small className="muted">قفسهٔ ویژه — با لمس باز می‌شوند</small>
            <div className="spbooks">
              {specials.map(([nm, em, k, fn]) => (
                <button key={k} className="spbook" onClick={fn}>
                  <div className="bwrap">
                    <OrnateBook title={nm} emblem={em} />
                  </div>
                  <small>{nm}</small>
                </button>
              ))}
            </div>
          </div>
          <input placeholder="جست‌وجو در کتابخانه" value={q} onChange={(e) => setQ(e.target.value)} />
          {list.length === 0 && (
            <Empty icon="📚" text="کتابی در این بخش نیست؛ از تب «✨ کشف AI» یا «افزودن» شروع کنید." />
          )}
          <div className="chips">
            {['', ...Array.from(new Set(s.books.map((b) => b.category).filter(Boolean)))].map((c2) => (
              <button key={c2} className={cf === c2 ? 'on' : ''} onClick={() => setCf(c2)}>
                {c2 || 'همه'}
              </button>
            ))}
          </div>
          <div className="shelf2">
            {list.map((b) => (
              <div className="bookcard" key={b.id} onClick={() => setOpenB(b.id)}>
                <div className="bwrap">
                  {b.cover ? (
                    <img className="bcover" src={b.cover} alt={b.title} />
                  ) : (
                    <BookCover title={b.title} author={b.author || b.category} />
                  )}
                  {b.fav && <span className="bheart">💜</span>}
                  {b.photo && <span className="bphoto">📷</span>}
                </div>
                <div className="bpbar">
                  <i style={{ width: b.progress + '%' }} />
                </div>
                <small>{b.title}</small>
              </div>
            ))}
          </div>
        </>
      )}

      {cur && (
        <div
          className="cine"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpenB(null)
          }}
        >
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} className="spark2" style={{ left: ((6 + i * 7) % 96) + '%', animationDelay: i * 0.3 + 's' }}>
              ✦
            </span>
          ))}
          {stage < 2 ? (
            <div className={'bk3d' + (stage >= 1 ? ' open' : '')}>
              <div className="bkpage" />
              <div className="bkcover">
                <div className="bkfront">
                  {cur.cover ? (
                    <img className="bcover" src={cur.cover} alt={cur.title} />
                  ) : (
                    <BookCover title={cur.title} author={cur.author || cur.category} />
                  )}
                </div>
                <div className="bkback" />
              </div>
            </div>
          ) : (
            <BookSheet
              b={cur}
              upd={upd}
              del={() => {
                if (confirm('حذف شود؟')) {
                  set((x) => ({ ...x, books: x.books.filter((k) => k.id !== cur.id) }))
                  setOpenB(null)
                }
              }}
              onClose={() => setOpenB(null)}
            />
          )}
        </div>
      )}

      {tab === 'goals' && (
        <div>
          <div className="card">
            <h3>ردیاب مطالعهٔ امروز</h3>
            <div className="row">
              <Gauge
                tone="good"
                sm
                label="صفحهٔ امروز"
                icon="📄"
                min={1}
                max={Math.max(300, pg)}
                step={5}
                fine={1}
                value={pg}
                onChange={setPg}
              />
              <button
                onClick={() =>
                  set((x) => ({ ...x, readLog: { ...x.readLog, [today]: (x.readLog[today] || 0) + pg } }))
                }
              >
                ثبت صفحه
              </button>
              <b>امروز: {fa(s.readLog[today] || 0)} صفحه</b>
            </div>
            {hist.map(([d, n]) => (
              <div className="item" key={d}>
                {faDate(d)} — {fa(n)} صفحه
              </div>
            ))}
          </div>
          <div className="card">
            <h3>هدف مطالعه</h3>
            <div className="row">
              <input placeholder="مثلاً ۱۲ کتاب امسال" value={gt} onChange={(e) => setGt(e.target.value)} />
              <Gauge sm label="تعداد هدف" icon="🎯" min={0} max={Math.max(60, gn)} step={1} value={gn} onChange={setGn} />
              <button
                onClick={() => {
                  if (gt.trim()) {
                    set((x) => ({
                      ...x,
                      goals: [
                        ...x.goals,
                        { id: uid(), title: gt, area: 'library', target: gn, progress: 0, due: today, steps: [] },
                      ],
                    }))
                    setGt('')
                  }
                }}
              >
                افزودن
              </button>
            </div>
            {goals.map((g) => (
              <div className="item" key={g.id}>
                {g.title}: {fa(g.progress)}/{fa(g.target)}
                <button onClick={() => upG(g.id, { progress: Math.min(g.target, g.progress + 1) })}>＋</button>
                <button onClick={() => upG(g.id, { progress: Math.max(0, g.progress - 1) })}>－</button>
                <button onClick={() => set((x) => ({ ...x, goals: x.goals.filter((k) => k.id !== g.id) }))}>🗑</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
