import { useEffect, useMemo, useRef, useState } from 'react'
import { Book } from '../store'
import { fa } from '../jalali'
import { BookCover } from '../art'
import { blip } from '../sound'
import { CURATED_PERSIAN_BOOKS } from '../persianMedia'
import shelfWallImg from '../assets/images/fantasy_bookshelf_wall_1798272401829.jpg'

type GroupMode = 'category' | 'status' | 'all'
type PullPhase = 'idle' | 'pull' | 'turn' | 'open'

const STATUS_META: Record<Book['status'], { label: string; plaque: string }> = {
  reading: { label: 'در حال خواندن', plaque: 'در حال مطالعه' },
  toread: { label: 'برای خواندن', plaque: 'در صف خواندن' },
  done: { label: 'تمام‌شده', plaque: 'خوانده‌شده' },
}

const SPINE_PALETTES = [
  { a: '#4a1d2f', b: '#2b0f1b', gold: '#f0cf88', text: '#fff5df' }, // Burgundy leather
  { a: '#3b2459', b: '#1f1233', gold: '#e5c8ff', text: '#f8f0ff' }, // Royal plum
  { a: '#1b3f36', b: '#0e241f', gold: '#ebd08f', text: '#f4faef' }, // Forest emerald
  { a: '#1e2f56', b: '#101a33', gold: '#e9cf96', text: '#eef4ff' }, // Midnight sapphire
  { a: '#572f1e', b: '#30180e', gold: '#f3d494', text: '#fff4e3' }, // Burnished mahogany
  { a: '#213f4d', b: '#11222b', gold: '#edd399', text: '#eff9fc' }, // Antique teal
  { a: '#54264e', b: '#2d122a', gold: '#f0c9e8', text: '#fdf0fb' }, // Plum velvet
  { a: '#4e3c1b', b: '#291f0c', gold: '#f7de9a', text: '#fff9e6' }, // Bronze ochre
]

function hashStr(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h)
}

function getBookStyle(b: Book) {
  const h = hashStr(b.id + b.title)
  const pal = SPINE_PALETTES[h % SPINE_PALETTES.length]
  const pageFactor = b.pages ? Math.max(0, Math.min(1, (b.pages - 90) / 520)) : ((h >> 4) % 100) / 100
  const width = Math.round(38 + pageFactor * 20)
  const height = Math.round(166 + ((h >> 8) % 30))
  const bands = (h % 3) + 2
  const tilt = ((h >> 12) % 3) - 1 // subtle -1, 0, 1 deg organic feel
  return { pal, width, height, bands, tilt }
}

function ShelfCandle() {
  return (
    <div className="fbs-prop fbs-candle" aria-hidden="true">
      <svg viewBox="0 0 42 86" width="42" height="86">
        <defs>
          <radialGradient id="fbsFlameGlow" cx="50%" cy="35%" r="55%">
            <stop offset="0%" stopColor="#fff4b8" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#ffaf40" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#ff881b" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="fbsBrass" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#7a5620" />
            <stop offset="45%" stopColor="#f2d282" />
            <stop offset="100%" stopColor="#5d3f14" />
          </linearGradient>
          <linearGradient id="fbsWax" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#d9cbb0" />
            <stop offset="50%" stopColor="#fff5e2" />
            <stop offset="100%" stopColor="#baa88c" />
          </linearGradient>
        </defs>
        <circle cx="21" cy="20" r="19" fill="url(#fbsFlameGlow)" className="fbs-flame-halo" />
        <path
          d="M21 6 C25 14 26 19 21 24 C16 19 17 14 21 6 Z"
          fill="#ffe690"
          className="fbs-flame"
        />
        <rect x="20.2" y="23" width="1.6" height="5" fill="#2a1d14" />
        <rect x="13" y="27" width="16" height="42" rx="3" fill="url(#fbsWax)" />
        <path d="M13 30 Q16 37 18 32 Q21 40 24 31 Q27 36 29 30" fill="#fff7e8" />
        <ellipse cx="21" cy="70" rx="15" ry="4" fill="url(#fbsBrass)" />
        <rect x="16" y="71" width="10" height="8" rx="2" fill="url(#fbsBrass)" />
        <ellipse cx="21" cy="80" rx="17" ry="4.5" fill="url(#fbsBrass)" />
      </svg>
    </div>
  )
}

function ShelfOrb() {
  return (
    <div className="fbs-prop fbs-orb" aria-hidden="true">
      <svg viewBox="0 0 58 76" width="58" height="76">
        <defs>
          <radialGradient id="fbsOrbGrad" cx="38%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#f5e7ff" />
            <stop offset="35%" stopColor="#b07cff" />
            <stop offset="78%" stopColor="#431a75" />
            <stop offset="100%" stopColor="#1b0a33" />
          </radialGradient>
          <linearGradient id="fbsStand" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6b4a1b" />
            <stop offset="50%" stopColor="#ecd084" />
            <stop offset="100%" stopColor="#4a310f" />
          </linearGradient>
        </defs>
        <circle cx="29" cy="30" r="24" fill="#9a5cff" opacity="0.22" className="fbs-orb-aura" />
        <circle cx="29" cy="30" r="19" fill="url(#fbsOrbGrad)" />
        <ellipse cx="22" cy="22" rx="6" ry="3.2" fill="#fff" opacity="0.55" transform="rotate(-24 22 22)" />
        <path d="M26 32 L27 29 L28 32 L31 33 L28 34 L27 37 L26 34 L23 33 Z" fill="#fff3c4" opacity="0.82" />
        <path d="M14 48 Q29 56 44 48 L41 64 Q29 70 17 64 Z" fill="url(#fbsStand)" />
        <ellipse cx="29" cy="67" rx="18" ry="5" fill="url(#fbsStand)" />
      </svg>
    </div>
  )
}

function ShelfHourglass() {
  return (
    <div className="fbs-prop fbs-hg" aria-hidden="true">
      <svg viewBox="0 0 44 76" width="44" height="76">
        <defs>
          <linearGradient id="fbsHgFrame" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#68491b" />
            <stop offset="50%" stopColor="#f0d188" />
            <stop offset="100%" stopColor="#4f3510" />
          </linearGradient>
        </defs>
        <rect x="6" y="6" width="32" height="5" rx="2" fill="url(#fbsHgFrame)" />
        <rect x="6" y="65" width="32" height="5" rx="2" fill="url(#fbsHgFrame)" />
        <rect x="8" y="11" width="2.6" height="54" fill="url(#fbsHgFrame)" />
        <rect x="33.4" y="11" width="2.6" height="54" fill="url(#fbsHgFrame)" />
        <path
          d="M12 11 C12 28 21 34 22 38 C23 34 32 28 32 11 Z"
          fill="rgba(220,235,255,0.22)"
          stroke="rgba(240,210,145,0.55)"
        />
        <path
          d="M12 65 C12 48 21 42 22 38 C23 42 32 48 32 65 Z"
          fill="rgba(220,235,255,0.22)"
          stroke="rgba(240,210,145,0.55)"
        />
        <path d="M15 24 Q22 28 29 24 Q26 32 22 36 Q18 32 15 24 Z" fill="#ebd08c" opacity="0.88" />
        <line x1="22" y1="37" x2="22" y2="57" stroke="#f0d797" strokeWidth="1.2" opacity="0.85" />
        <path d="M13 64 Q22 51 31 64 Z" fill="#e6c474" opacity="0.92" />
      </svg>
    </div>
  )
}

function ShelfStackedTomes() {
  return (
    <div className="fbs-prop fbs-stack" aria-hidden="true">
      <div className="fbs-flat-book b1" />
      <div className="fbs-flat-book b2" />
      <div className="fbs-flat-book b3" />
    </div>
  )
}

function TrailingIvy() {
  return (
    <svg className="fbs-ivy" viewBox="0 0 110 170" aria-hidden="true">
      <path d="M8 -4 Q24 38 14 78 Q8 112 24 146" fill="none" stroke="#3c6e46" strokeWidth="2.5" />
      <path d="M16 14 Q42 18 48 42 Q26 42 16 14 Z" fill="#4f8b58" />
      <path d="M18 42 Q-2 52 2 76 Q22 68 18 42 Z" fill="#3a6e44" />
      <path d="M15 72 Q40 76 46 98 Q22 98 15 72 Z" fill="#5b9c64" />
      <path d="M12 104 Q-4 118 4 138 Q22 128 12 104 Z" fill="#437a4c" />
      <path d="M22 130 Q44 136 46 156 Q26 154 22 130 Z" fill="#63a86b" />
    </svg>
  )
}

export default function FantasyBookshelf({
  books,
  onSelectBook,
  onOpenAdd,
  onOpenDiscover,
  onSeedPersian,
}: {
  books: Book[]
  onSelectBook: (id: string) => void
  onOpenAdd: () => void
  onOpenDiscover: () => void
  onSeedPersian: (items: typeof CURATED_PERSIAN_BOOKS) => void
}) {
  const [groupMode, setGroupMode] = useState<GroupMode>('all')
  const [search, setSearch] = useState('')
  const [hovered, setHovered] = useState<Book | null>(null)
  const [pullBook, setPullBook] = useState<Book | null>(null)
  const [pullPhase, setPullPhase] = useState<PullPhase>('idle')
  const timersRef = useRef<number[]>([])

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t))
      timersRef.current = []
    }
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim()
    if (!q) return books
    return books.filter((b) => `${b.title} ${b.author} ${b.category}`.includes(q))
  }, [books, search])

  const shelves = useMemo(() => {
    if (groupMode === 'all') {
      const chunks: { key: string; title: string; items: Book[] }[] = []
      const size = 9
      for (let i = 0; i < filtered.length; i += size) {
        chunks.push({
          key: `row-${i}`,
          title: chunks.length === 0 ? 'تالار اصلی کتابخانه' : `قفسهٔ ${fa(chunks.length + 1)}`,
          items: filtered.slice(i, i + size),
        })
      }
      return chunks
    }
    if (groupMode === 'status') {
      return (['reading', 'toread', 'done'] as const)
        .map((st) => ({
          key: st,
          title: STATUS_META[st].plaque,
          items: filtered.filter((b) => b.status === st),
        }))
        .filter((g) => g.items.length > 0)
    }
    const map = new Map<string, Book[]>()
    filtered.forEach((b) => {
      const cat = (b.category || 'رمان و عمومی').trim()
      if (!map.has(cat)) map.set(cat, [])
      map.get(cat)!.push(b)
    })
    return Array.from(map.entries()).map(([cat, items]) => ({
      key: cat,
      title: cat,
      items,
    }))
  }, [filtered, groupMode])

  const startPullOut = (b: Book) => {
    if (pullPhase !== 'idle') return
    timersRef.current.forEach((t) => window.clearTimeout(t))
    timersRef.current = []
    setHovered(null)
    setPullBook(b)

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reduced) {
      onSelectBook(b.id)
      setPullBook(null)
      setPullPhase('idle')
      return
    }

    blip(520)
    setPullPhase('pull')

    timersRef.current.push(
      window.setTimeout(() => {
        setPullPhase('turn')
        blip(640)
      }, 480)
    )
    timersRef.current.push(
      window.setTimeout(() => {
        setPullPhase('open')
        blip(740)
      }, 980)
    )
    timersRef.current.push(
      window.setTimeout(() => {
        onSelectBook(b.id)
        setPullBook(null)
        setPullPhase('idle')
      }, 1520)
    )
  }

  const seedSamples = () => {
    const existing = new Set(books.map((b) => b.title.trim()))
    const picks = [
      'شازده کوچولو',
      'صد سال تنهایی',
      'کافکا در کرانه',
      'انسان در جست‌وجوی معنا',
      'عادت‌های اتمی',
      'کیمیاگر',
      'هابیت',
      'غرور و تعصب',
      'بوف کور',
    ]
    const toAdd = CURATED_PERSIAN_BOOKS.filter((b) => picks.includes(b.title) && !existing.has(b.title))
    if (toAdd.length) {
      onSeedPersian(toAdd)
      blip(720)
    }
  }

  return (
    <section className="fbs-wrap" aria-label="کتابخانه فانتزی و قفسه کتاب‌ها">
      {/* Subtle Top Controls */}
      <div className="fbs-toolbar">
        <div className="fbs-group-sw" role="group" aria-label="نحوهٔ چیدمان قفسه‌ها">
          {(
            [
              ['category', 'بر اساس دسته'],
              ['status', 'بر اساس وضعیت'],
              ['all', 'یکجا'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={groupMode === id ? 'on' : ''}
              onClick={() => {
                setGroupMode(id)
                blip(560)
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <input
          className="fbs-search"
          placeholder="یافتن کتاب روی قفسه…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="fbs-quick-acts">
          <button type="button" className="fbs-mini-btn" onClick={onOpenDiscover}>
            پیشنهاد ترجمهٔ فارسی
          </button>
          <button type="button" className="fbs-mini-btn pri" onClick={onOpenAdd}>
            ＋ افزودن کتاب
          </button>
        </div>
      </div>

      {/* Fantasy Wooden Bookcase framed inside the stained-glass moon alcove */}
      <div className="fbs-alcove">
        <img
          src={shelfWallImg}
          alt="فضای داخلی کتابخانه فانتزی ماهتابی"
          className="fbs-wall-bg"
          referrerPolicy="no-referrer"
        />
        <div className="fbs-wall-scrim" aria-hidden="true" />

        {/* Ambient floating dust motes */}
        <div className="fbs-motes" aria-hidden="true">
          {Array.from({ length: 16 }, (_, i) => (
            <i
              key={i}
              style={{
                left: `${(i * 19 + 7) % 94}%`,
                top: `${(i * 23 + 11) % 88}%`,
                animationDelay: `${(i * 0.65).toFixed(2)}s`,
                animationDuration: `${(7 + (i % 5) * 1.6).toFixed(1)}s`,
              }}
            />
          ))}
        </div>

        {/* Glowing brass wall sconces */}
        <div className="fbs-sconce left" aria-hidden="true" />
        <div className="fbs-sconce right" aria-hidden="true" />

        <div className="fbs-case">
          {/* Carved Arch Crown */}
          <div className="fbs-crown">
            <TrailingIvy />
            <div className="fbs-crown-plaque">
              <span className="fbs-orn" aria-hidden="true">✦</span>
              <b>تالار کتابخانهٔ ماهتابی</b>
              <span className="fbs-orn" aria-hidden="true">✦</span>
            </div>
            <small className="fbs-crown-sub">
              روی هر کتاب بزن تا از قفسه بیرون بیاید و باز شود
            </small>
          </div>

          {/* Live Hover Caption Plate */}
          <div className={'fbs-caption' + (hovered ? ' show' : '')} aria-live="polite">
            {hovered ? (
              <>
                <b>{hovered.title}</b>
                <span>
                  {[
                    hovered.author,
                    hovered.category,
                    STATUS_META[hovered.status].label,
                    hovered.progress > 0 ? `${fa(hovered.progress)}٪` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </>
            ) : (
              <span>{fa(filtered.length)} جلد کتاب در {fa(Math.max(1, shelves.length))} طبقه</span>
            )}
          </div>

          {/* Empty State — lets user fill the wooden shelves with gorgeous Persian-translated classics */}
          {shelves.length === 0 ? (
            <div className="fbs-shelf fbs-empty-shelf">
              <div className="fbs-shelf-back">
                <div className="fbs-empty-box">
                  <ShelfCandle />
                  <div>
                    <h3>{search.trim() ? 'کتابی با این نام در قفسه نبود' : 'قفسه‌های چوبی منتظر اولین کتاب‌های تو هستند'}</h3>
                    <p>
                      {search.trim()
                        ? 'عبارت جست‌وجو را تغییر بده یا کتاب جدیدی اضافه کن.'
                        : 'می‌توانی با یک لمس، چند شاهکار ترجمه‌شده به فارسی را روی قفسه بچینی یا کتاب‌های دلخواهت را جست‌وجو کنی.'}
                    </p>
                    <div className="fbs-empty-acts">
                      {!search.trim() && (
                        <button type="button" className="fbs-seed-btn" onClick={seedSamples}>
                          چیدن کتاب‌های نمونهٔ فارسی روی قفسه
                        </button>
                      )}
                      <button type="button" className="fbs-mini-btn pri" onClick={onOpenDiscover}>
                        کشف کتاب با ترجمهٔ فارسی
                      </button>
                    </div>
                  </div>
                  <ShelfOrb />
                </div>
              </div>
              <div className="fbs-plank" />
            </div>
          ) : (
            <div className="fbs-shelves">
              {shelves.map((shelf, sIdx) => (
                <div className="fbs-shelf" key={shelf.key}>
                  {/* Engraved brass plaque centered on top lip */}
                  <div className="fbs-plaque-row">
                    <span className="fbs-brass-plaque">
                      {shelf.title}
                      <em>{fa(shelf.items.length)}</em>
                    </span>
                  </div>

                  {/* Recessed wood shelf interior */}
                  <div className="fbs-shelf-back">
                    <div className="fbs-row">
                      {sIdx % 3 === 0 && <ShelfCandle />}
                      {sIdx % 3 === 1 && <ShelfOrb />}

                      {shelf.items.map((b) => {
                        const { pal, width, height, bands, tilt } = getBookStyle(b)
                        const isPulling = pullBook?.id === b.id
                        return (
                          <div
                            key={b.id}
                            className={
                              'fbs-slot' +
                              (isPulling ? ' is-pulled' : '') +
                              (hovered?.id === b.id ? ' is-hov' : '')
                            }
                            style={{ width }}
                          >
                            <button
                              type="button"
                              className={
                                'fbs-spine' +
                                (isPulling && pullPhase === 'pull' ? ' pulling' : '') +
                                (isPulling && (pullPhase === 'turn' || pullPhase === 'open') ? ' gone' : '')
                              }
                              style={
                                {
                                  width,
                                  height,
                                  background: `linear-gradient(90deg, ${pal.b} 0%, ${pal.a} 22%, ${pal.a} 74%, ${pal.b} 100%)`,
                                  color: pal.text,
                                  ['--spine-gold' as string]: pal.gold,
                                  ['--spine-tilt' as string]: `${tilt}deg`,
                                } as React.CSSProperties
                              }
                              onMouseEnter={() => setHovered(b)}
                              onMouseLeave={() => setHovered((cur) => (cur?.id === b.id ? null : cur))}
                              onFocus={() => setHovered(b)}
                              onBlur={() => setHovered((cur) => (cur?.id === b.id ? null : cur))}
                              onClick={() => startPullOut(b)}
                              aria-label={`${b.title}${b.author ? ' اثر ' + b.author : ''} — ${STATUS_META[b.status].label}`}
                            >
                              {/* Raised gold binding bands */}
                              <span className="fbs-band top" aria-hidden="true" />
                              {bands >= 3 && <span className="fbs-band mid" aria-hidden="true" />}
                              <span className="fbs-band bot" aria-hidden="true" />

                              {/* Leather foil sheen */}
                              <span className="fbs-spine-sheen" aria-hidden="true" />

                              {/* Favorite star */}
                              {b.fav && (
                                <span className="fbs-fav-mark" aria-hidden="true">
                                  ✦
                                </span>
                              )}

                              {/* Vertical Persian title & author */}
                              <span className="fbs-spine-txt">
                                <b className="fbs-spine-title">{b.title}</b>
                                {b.author && <small className="fbs-spine-author">{b.author}</small>}
                              </span>

                              {/* Progress glow bar at base of spine */}
                              {b.progress > 0 && (
                                <span className="fbs-spine-prog" aria-hidden="true">
                                  <i style={{ width: `${Math.min(100, b.progress)}%` }} />
                                </span>
                              )}

                              {/* Silk bookmark ribbon hanging down for actively reading books */}
                              {b.status === 'reading' && <span className="fbs-ribbon" aria-hidden="true" />}
                            </button>

                            {/* Soft sparkles appearing inside the recessed gap when book slides out */}
                            {isPulling && (
                              <span className="fbs-slot-spark" aria-hidden="true">
                                ✦
                              </span>
                            )}
                          </div>
                        )
                      })}

                      {sIdx % 3 === 0 && <ShelfStackedTomes />}
                      {sIdx % 3 === 2 && <ShelfHourglass />}
                    </div>
                  </div>

                  {/* Thick carved dark walnut shelf plank */}
                  <div className="fbs-plank" aria-hidden="true" />
                </div>
              ))}
            </div>
          )}

          {/* Ground Base Molding */}
          <div className="fbs-plinth" aria-hidden="true" />
        </div>
      </div>

      {/* Stage 2 & 3: Spotlight 3D Book Rotation & Cover Opening Overlay */}
      {pullBook && (pullPhase === 'turn' || pullPhase === 'open') && (
        <div className="fbs-spotlight" role="dialog" aria-label={`در حال باز کردن ${pullBook.title}`}>
          <div className="fbs-sp-aura" aria-hidden="true" />
          <div className="fbs-sp-sparks" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <span
                key={i}
                style={{
                  left: `${12 + ((i * 7.2) % 76)}%`,
                  top: `${14 + ((i * 17) % 70)}%`,
                  animationDelay: `${(i * 0.14).toFixed(2)}s`,
                }}
              >
                ✦
              </span>
            ))}
          </div>

          <div className={'fbs-3d-book' + (pullPhase === 'turn' ? ' turning' : '') + (pullPhase === 'open' ? ' opening' : '')}>
            <div className="fbs-3d-pages">
              <div className="fbs-page-inner">
                <small>{pullBook.category || 'کتابخانهٔ ماهتابی'}</small>
                <h4>{pullBook.title}</h4>
                {pullBook.author && <p>{pullBook.author}</p>}
              </div>
            </div>
            <div className="fbs-3d-cover">
              <div className="fbs-3d-front">
                {pullBook.cover ? (
                  <img className="bcover" src={pullBook.cover} alt={pullBook.title} />
                ) : (
                  <BookCover title={pullBook.title} author={pullBook.author || pullBook.category} />
                )}
              </div>
              <div className="fbs-3d-back" />
            </div>
          </div>

          <div className="fbs-sp-label">در حال برداشتن «{pullBook.title}» از قفسه…</div>
        </div>
      )}
    </section>
  )
}
