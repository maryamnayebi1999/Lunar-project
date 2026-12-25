import OnlineLookup from '../OnlineLookup'
import AiDiscover, { DiscoverItem } from '../AiDiscover'
import { useEffect, useRef, useState } from 'react'
import { useS, uid, Media } from '../store'
import { fa } from '../jalali'
import { confetti } from '../ui'
import { blip } from '../sound'
import { Poster, posterStyle, genreEmoji } from '../art'

const GEN = ['درام', 'کمدی', 'عاشقانه', 'اکشن', 'فانتزی', 'علمی‌تخیلی', 'ترسناک', 'انیمیشن', 'مستند', 'جنایی']
let introShown = false
const shrink = (f: File): Promise<string> =>
  new Promise((res) => {
    const r = new FileReader()
    r.onload = () => {
      const im = new Image()
      im.onload = () => {
        const c = document.createElement('canvas')
        const k = Math.min(1, 500 / Math.max(im.width, im.height))
        c.width = Math.round(im.width * k)
        c.height = Math.round(im.height * k)
        c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height)
        res(c.toDataURL('image/jpeg', 0.8))
      }
      im.src = String(r.result)
    }
    r.readAsDataURL(f)
  })

const SEED: Partial<Media>[] = [
  { title: 'Dune', kind: 'movie', genre: 'علمی‌تخیلی', year: '2021' },
  { title: 'Stranger Things', kind: 'series', genre: 'علمی‌تخیلی', year: '2016', total: 34 },
  { title: 'Spirited Away', kind: 'movie', genre: 'انیمیشن', year: '2001' },
  { title: 'The Crown', kind: 'series', genre: 'درام', year: '2016', total: 60 },
  { title: 'Harry Potter', kind: 'movie', genre: 'فانتزی', year: '2001' },
  { title: 'Wednesday', kind: 'series', genre: 'فانتزی', year: '2022', total: 8 },
]

function Row({ title, items, top, open }: { title: string; items: Media[]; top?: boolean; open: (id: string) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  if (!items.length) return null
  return (
    <section className="nfrow">
      <h4>{title}</h4>
      <div className="nfwrap">
        <button className="nfarr l" onClick={() => ref.current?.scrollBy({ left: -300, behavior: 'smooth' })}>
          ‹
        </button>
        <div className="nfscroll" ref={ref}>
          {items.map((m, i) => (
            <div key={m.id} className={'nfcard' + (top ? ' top' : '')} onClick={() => open(m.id)}>
              {top && <span className="topnum">{fa(i + 1)}</span>}
              <div className="nfpost">
                <Poster title={m.title} genre={m.genre} poster={m.poster} />
                {m.status === 'watching' && m.kind === 'series' && m.total > 0 && (
                  <div className="nfprog">
                    <i style={{ width: Math.min(100, (m.ep / m.total) * 100) + '%' }} />
                  </div>
                )}
                <div className="nfhover">
                  <b>{m.title}</b>
                  <small>▶ ＋ 👍 · {m.rating ? fa(m.rating * 20) + '٪ مطابقت' : m.genre}</small>
                </div>
              </div>
            </div>
          ))}
        </div>
        <button className="nfarr r" onClick={() => ref.current?.scrollBy({ left: 300, behavior: 'smooth' })}>
          ›
        </button>
      </div>
    </section>
  )
}

export default function Cinema() {
  const { s, set } = useS()
  const [nav, setNav] = useState<'home' | 'series' | 'movie' | 'list' | 'discover'>('home')
  const [q, setQ] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const [hi, setHi] = useState(0)
  const [gf, setGf] = useState('')
  const [spin, setSpin] = useState('')
  const [adding, setAdding] = useState(false)
  const [intro, setIntro] = useState(!introShown)
  const [f, setF] = useState({
    title: '',
    kind: 'movie' as 'movie' | 'series',
    year: '',
    genre: 'درام',
    total: '',
    blurb: '',
    poster: '',
    status: 'want' as Media['status'],
  })

  useEffect(() => {
    if (!intro) return
    introShown = true
    const t = setTimeout(() => setIntro(false), 2400)
    return () => clearTimeout(t)
  }, [intro])

  const upd = (id: string, p: Partial<Media>) =>
    set((x) => ({ ...x, media: x.media.map((m) => (m.id === id ? { ...m, ...p } : m)) }))

  const all = s.media.filter(
    (m) =>
      (nav === 'series'
        ? m.kind === 'series'
        : nav === 'movie'
          ? m.kind === 'movie'
          : nav === 'list'
            ? m.status === 'want'
            : true) &&
      (m.title + m.genre).toLowerCase().includes(q.toLowerCase()) &&
      (!gf || m.genre === gf)
  )
  const cands = [
    ...all.filter((m) => m.status === 'watching'),
    ...[...all].filter((m) => m.status !== 'watching').sort((a, b) => b.rating - a.rating).slice(0, 4),
  ]
  useEffect(() => {
    if (cands.length < 2) return
    const i = setInterval(() => setHi((h) => h + 1), 7000)
    return () => clearInterval(i)
  }, [cands.length])
  const feat = cands[hi % Math.max(1, cands.length)]

  const rnd = () => {
    const pool = s.media.filter((m) => m.status === 'want')
    if (!pool.length) {
      setNav('discover')
      blip(560)
      return
    }
    let n = 0
    const iv = setInterval(() => {
      setSpin(pool[Math.floor(Math.random() * pool.length)].title)
      blip(440 + n * 24)
      if (++n > 16) {
        clearInterval(iv)
        const w = pool[Math.floor(Math.random() * pool.length)]
        setSpin('')
        setOpenId(w.id)
        confetti()
      }
    }, 85)
  }

  const cur = s.media.find((m) => m.id === openId)
  const play = (m: Media) => {
    if (m.kind === 'series') {
      const ep = m.ep + 1
      if (m.total > 0 && ep >= m.total) confetti()
      upd(m.id, { ep, status: m.total > 0 && ep >= m.total ? 'done' : 'watching' })
    } else {
      if (m.status !== 'done') confetti()
      upd(m.id, { status: 'done' })
    }
  }

  const addM = () => {
    if (!f.title.trim()) return
    set((x) => ({
      ...x,
      media: [
        ...x.media,
        {
          id: uid(),
          title: f.title,
          kind: f.kind,
          year: f.year,
          genre: f.genre,
          status: f.status,
          rating: 0,
          ep: 0,
          total: +f.total || 0,
          notes: '',
          blurb: f.blurb,
          fav: false,
          poster: f.poster || undefined,
        },
      ],
    }))
    setF({ ...f, title: '', year: '', total: '', blurb: '', poster: '' })
    setAdding(false)
  }

  const addFromAi = (it: DiscoverItem) => {
    const isAnime = it.kind === 'anime'
    const mappedKind: 'movie' | 'series' =
      it.kind === 'series' ? 'series' : isAnime && it.total > 1 ? 'series' : 'movie'
    const genre = isAnime ? 'انیمیشن' : GEN.includes(it.genre) ? it.genre : 'درام'
    set((x) => ({
      ...x,
      media: [
        ...x.media,
        {
          id: uid(),
          title: it.title,
          kind: mappedKind,
          year: it.year,
          genre,
          status: 'want',
          rating: 0,
          ep: 0,
          total: mappedKind === 'series' ? it.total || 0 : 0,
          notes: [it.rating ? 'امتیاز: ' + it.rating : '', it.why ? 'چرا پیشنهاد شد: ' + it.why : '']
            .filter(Boolean)
            .join('\n'),
          blurb: it.blurb,
          poster: it.poster || undefined,
          fav: false,
        },
      ],
    }))
  }

  const seed = () =>
    set((x) => ({
      ...x,
      media: [
        ...x.media,
        ...SEED.map(
          (m) =>
            ({
              id: uid(),
              title: '',
              kind: 'movie' as const,
              year: '',
              genre: 'درام',
              status: 'want' as const,
              rating: 0,
              ep: 0,
              total: 0,
              notes: '',
              blurb: '',
              fav: false,
              ...m,
            }) as Media
        ),
      ],
    }))

  const genres = Array.from(new Set(all.map((m) => m.genre)))
  const favTitles = s.media
    .filter((m) => m.fav || m.rating >= 4)
    .sort((a, b) => b.rating - a.rating)
    .map((m) => m.title)
  const favGenres = Array.from(new Set(s.media.map((m) => m.genre).filter(Boolean)))

  return (
    <div className="nf">
      {intro && (
        <div className="nfintro">
          <span>LUNARFLIX</span>
        </div>
      )}
      <div className="nfnav">
        <b className="nflogo">LUNARFLIX</b>
        {(
          [
            ['home', 'خانه'],
            ['discover', '✨ کشف AI و شانسی'],
            ['series', 'سریال‌ها'],
            ['movie', 'فیلم‌ها'],
            ['list', 'لیست من'],
          ] as const
        ).map(([k, l]) => (
          <button key={k} className={nav === k ? 'on' : ''} onClick={() => setNav(k)}>
            {l}
          </button>
        ))}
        <input placeholder="🔍 جست‌وجو" value={q} onChange={(e) => setQ(e.target.value)} />
        <button onClick={rnd}>🎲 امشب چی ببینم؟</button>
        <button className="nfred" onClick={() => setAdding(true)}>
          ＋ افزودن
        </button>
      </div>

      {nav === 'discover' ? (
        <div className="nf-discover">
          <div className="art-hero cin-hero">
            <img src="art/cinema.jpg" alt="سینمای شبانه لونارفلیکس" referrerPolicy="no-referrer" />
            <div className="art-hero-scrim" />
            <div className="art-hero-body">
              <small className="art-hero-eyebrow">✦ LUNARFLIX · AI CURATOR</small>
              <h2>امشب چه شاهکاری ببینیم؟</h2>
              <p>فیلم، سریال، انیمیشن و انیمهٔ باامتیاز بالا را از وب زنده پیدا کن یا دکمهٔ شانسی را بزن!</p>
            </div>
          </div>
          <AiDiscover modeScope="cinema" favorites={favTitles} genres={favGenres} onAdd={addFromAi} />
        </div>
      ) : (
        <>
          <div className="chips nfchips">
            {['', ...Array.from(new Set(s.media.map((m) => m.genre)))].map((g) => (
              <button key={g} className={gf === g ? 'on' : ''} onClick={() => setGf(g)}>
                {g ? genreEmoji(g) + ' ' + g : 'همه'}
              </button>
            ))}
          </div>
          {spin && (
            <div className="nfspin">
              <span>{spin}</span>
            </div>
          )}
          {feat ? (
            <div
              key={feat.id}
              className="nfhero"
              style={
                feat.poster
                  ? {
                      backgroundImage: `linear-gradient(90deg,#141414f0 10%,#14141466),url("${feat.poster}")`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center top',
                    }
                  : posterStyle(feat.title)
              }
            >
              <img className="nfhero-art" src="art/cinema.jpg" alt="" aria-hidden="true" referrerPolicy="no-referrer" />
              <span className="heroemo">{genreEmoji(feat.genre)}</span>
              <div className="herotxt">
                <small className="nfbadge">{feat.kind === 'series' ? 'سریال' : 'فیلم'} · LUNARFLIX</small>
                <h1>{feat.title}</h1>
                <p>{feat.blurb || `${feat.genre}${feat.year ? ' · ' + fa(feat.year) : ''}`}</p>
                <div className="row">
                  <button className="nfplay" onClick={() => play(feat)}>
                    ▶ {feat.status === 'watching' ? 'ادامه' : 'شروع'}
                  </button>
                  <button className="nfinfo" onClick={() => setOpenId(feat.id)}>
                    ⓘ اطلاعات بیشتر
                  </button>
                  <button className="nfinfo" onClick={() => setNav('discover')}>
                    ✨ پیشنهاد AI
                  </button>
                </div>
              </div>
              <div className="herofade" />
            </div>
          ) : (
            <div className="nfhero empty art-backed">
              <img className="nfhero-art full" src="art/cinema.jpg" alt="سینمای شبانه لونارفلیکس" referrerPolicy="no-referrer" />
              <div className="herotxt">
                <small className="nfbadge">LUNARFLIX CINEMA</small>
                <h1>اولین فیلم یا سریالت را انتخاب کن 🍿</h1>
                <p>با هوش مصنوعی و جست‌وجوی وب فیلم، سریال و انیمیشن باامتیاز بالا پیدا کن یا چند نمونه اضافه کن.</p>
                <div className="row">
                  <button className="nfplay" onClick={() => setNav('discover')}>
                    ✨ کشف هوشمند و شانسی
                  </button>
                  <button className="nfinfo" onClick={() => setAdding(true)}>
                    ＋ افزودن دستی
                  </button>
                  <button className="nfinfo" onClick={seed}>
                    چند نمونه اضافه کن
                  </button>
                </div>
              </div>
              <div className="herofade" />
            </div>
          )}

          <div className="nfrows">
            <Row title="ادامه تماشا" items={all.filter((m) => m.status === 'watching')} open={setOpenId} />
            <Row
              title="Top ۱۰ من"
              items={[...all].filter((m) => m.rating > 0).sort((a, b) => b.rating - a.rating).slice(0, 10)}
              top
              open={setOpenId}
            />
            <Row title="در لیست من" items={all.filter((m) => m.status === 'want')} open={setOpenId} />
            <Row title="دیده‌شده" items={all.filter((m) => m.status === 'done')} open={setOpenId} />
            <Row title="💜 علاقه‌مندی‌ها" items={all.filter((m) => m.fav)} open={setOpenId} />
            {genres.map((g) => (
              <Row key={g} title={genreEmoji(g) + ' ' + g} items={all.filter((m) => m.genre === g)} open={setOpenId} />
            ))}
          </div>
        </>
      )}

      {adding && (
        <div
          className="modal"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAdding(false)
          }}
        >
          <div className="mbox nfm">
            <div className="row">
              <b>افزودن به LUNARFLIX</b>
              <button onClick={() => setAdding(false)}>✕</button>
            </div>
            <OnlineLookup
              kind="movie"
              onPick={(r) =>
                setF({
                  ...f,
                  title: r.title,
                  year: r.year || f.year,
                  kind: r.kind || f.kind,
                  genre: GEN.includes(r.genre || '') ? (r.genre as string) : f.genre,
                  blurb: r.desc || f.blurb,
                  poster: r.cover || f.poster,
                })
              }
            />
            <div className="row">
              <button className={f.kind === 'movie' ? 'on' : ''} onClick={() => setF({ ...f, kind: 'movie' })}>
                🎬 فیلم
              </button>
              <button className={f.kind === 'series' ? 'on' : ''} onClick={() => setF({ ...f, kind: 'series' })}>
                📺 سریال
              </button>
            </div>
            <input placeholder="عنوان" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
            <div className="row">
              <input
                placeholder="سال"
                value={f.year}
                onChange={(e) => setF({ ...f, year: e.target.value })}
                style={{ width: 90 }}
              />
              <select value={f.genre} onChange={(e) => setF({ ...f, genre: e.target.value })}>
                {GEN.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
              {f.kind === 'series' && (
                <input
                  placeholder="تعداد قسمت"
                  inputMode="numeric"
                  value={f.total}
                  onChange={(e) => setF({ ...f, total: e.target.value })}
                  style={{ width: 110 }}
                />
              )}
            </div>
            <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as Media['status'] })}>
              <option value="want">می‌خواهم ببینم</option>
              <option value="watching">در حال تماشا</option>
              <option value="done">دیده‌ام</option>
            </select>
            <textarea
              placeholder="خلاصهٔ داستان"
              value={f.blurb}
              onChange={(e) => setF({ ...f, blurb: e.target.value })}
            />
            <label className="btn">
              🖼 پوستر (اختیاری)
              <input
                hidden
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const fl = e.target.files?.[0]
                  if (fl) setF({ ...f, poster: await shrink(fl) })
                  e.target.value = ''
                }}
              />
            </label>
            {f.poster && <img src={f.poster} alt="پوستر انتخاب‌شده" height={90} />}
            <button className="nfred" onClick={addM}>
              افزودن
            </button>
          </div>
        </div>
      )}

      {cur && (
        <div
          className="modal"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpenId(null)
          }}
        >
          <div className="mbox nfm nfdetail">
            <div
              className="dhero"
              style={
                cur.poster
                  ? {
                      backgroundImage: `linear-gradient(0deg,#181818,#18181800 60%),url("${cur.poster}")`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                    }
                  : posterStyle(cur.title)
              }
            >
              <button className="dclose" onClick={() => setOpenId(null)}>
                ✕
              </button>
              <span className="heroemo">{genreEmoji(cur.genre)}</span>
              <div className="dtxt">
                <h2>{cur.title}</h2>
                <div className="row">
                  <button className="nfplay" onClick={() => play(cur)}>
                    ▶ {cur.kind === 'series' ? 'قسمت بعد' : 'دیدم'}
                  </button>
                  <button
                    className="nfround"
                    onClick={() => upd(cur.id, { status: cur.status === 'want' ? 'watching' : 'want' })}
                  >
                    {cur.status === 'want' ? '＋' : '✓'}
                  </button>
                  <button className="nfround" onClick={() => upd(cur.id, { fav: !cur.fav })}>
                    {cur.fav ? '💜' : '🤍'}
                  </button>
                </div>
              </div>
            </div>
            <div className="dbody">
              <div className="row">
                <b className="match">{fa(cur.rating ? cur.rating * 20 : 0)}٪ مطابقت</b>
                <span>{cur.year && fa(cur.year)}</span>
                <span className="age">{cur.kind === 'series' ? 'سریال' : 'فیلم'}</span>
                <span>
                  {genreEmoji(cur.genre)} {cur.genre}
                </span>
              </div>
              <div className="stars">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    className={cur.rating >= n ? 'on' : ''}
                    onClick={() => upd(cur.id, { rating: cur.rating === n ? 0 : n })}
                  >
                    ★
                  </button>
                ))}
              </div>
              {cur.kind === 'series' && (
                <div className="row">
                  <b>
                    قسمت {fa(cur.ep)} از {cur.total ? fa(cur.total) : '؟'}
                  </b>
                  <button onClick={() => upd(cur.id, { ep: Math.max(0, cur.ep - 1) })}>－</button>
                  <button onClick={() => play(cur)}>＋</button>
                  <input
                    style={{ width: 90 }}
                    inputMode="numeric"
                    placeholder="کل قسمت‌ها"
                    value={cur.total || ''}
                    onChange={(e) => upd(cur.id, { total: +e.target.value || 0 })}
                  />
                </div>
              )}
              <select value={cur.status} onChange={(e) => upd(cur.id, { status: e.target.value as Media['status'] })}>
                <option value="want">می‌خواهم ببینم</option>
                <option value="watching">در حال تماشا</option>
                <option value="done">دیده‌ام</option>
              </select>
              <input value={cur.title} onChange={(e) => upd(cur.id, { title: e.target.value })} />
              <textarea placeholder="خلاصه" value={cur.blurb} onChange={(e) => upd(cur.id, { blurb: e.target.value })} />
              <textarea
                placeholder="نظر و یادداشت من"
                value={cur.notes}
                onChange={(e) => upd(cur.id, { notes: e.target.value })}
              />
              <div className="row">
                <label className="btn">
                  🖼 تغییر پوستر
                  <input
                    hidden
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const fl = e.target.files?.[0]
                      if (fl) upd(cur.id, { poster: await shrink(fl) })
                      e.target.value = ''
                    }}
                  />
                </label>
                <button
                  onClick={() => {
                    if (confirm('حذف شود؟')) {
                      set((x) => ({ ...x, media: x.media.filter((k) => k.id !== cur.id) }))
                      setOpenId(null)
                    }
                  }}
                >
                  🗑 حذف
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
