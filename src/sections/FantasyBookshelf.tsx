import { useEffect, useMemo, useRef, useState } from 'react'
import { Book } from '../store'
import { fa } from '../jalali'
import { BookCover } from '../art'
import { blip } from '../sound'
import { CURATED_PERSIAN_BOOKS } from '../persianMedia'
import grandHallImg from '../assets/images/grand_fantasy_library_hall_1798273925545.jpg'

type GroupMode = 'category' | 'status' | 'all'
type PullPhase = 'idle' | 'pull' | 'turn' | 'open'

const STATUS_META: Record<Book['status'], { label: string; plaque: string }> = {
  reading: { label: 'در حال خواندن', plaque: 'در حال مطالعه' },
  toread: { label: 'برای خواندن', plaque: 'در صف خواندن' },
  done: { label: 'تمام‌شده', plaque: 'خوانده‌شده' },
}

const SPINE_PALETTES = [
  { a: '#612239', b: '#2b0d19', accent: '#9e3e5d', gold: '#f5d78e', text: '#fff7e5', head: '#f0b868' }, // Royal crimson
  { a: '#492a70', b: '#1e1033', accent: '#7c4eb8', gold: '#ecd4ff', text: '#fbf4ff', head: '#c699ff' }, // Amethyst velvet
  { a: '#1e5245', b: '#0d2620', accent: '#36806c', gold: '#f2d896', text: '#f4fcf5', head: '#7fd6ba' }, // Forest emerald
  { a: '#223b6e', b: '#0f1b38', accent: '#3f62ad', gold: '#f0d79c', text: '#f0f5ff', head: '#8eb6ff' }, // Midnight sapphire
  { a: '#6d3920', b: '#33180b', accent: '#a15c36', gold: '#f7d894', text: '#fff5e4', head: '#f2b872' }, // Burnished mahogany
  { a: '#205161', b: '#0e262e', accent: '#377c91', gold: '#f2d89c', text: '#f0fbff', head: '#84d8eb' }, // Deep peacock teal
  { a: '#692d5c', b: '#30122a', accent: '#a14c8f', gold: '#f7d4ee', text: '#fff2fc', head: '#f29ce0' }, // Plum silk
  { a: '#63491c', b: '#2c1f0a', accent: '#9c7530', gold: '#ffe399', text: '#fffaeb', head: '#f5d06c' }, // Antique gold-ochre
]

const DECOR_PALETTES = [
  { a: '#3d1c2b', b: '#1d0b14', gold: '#d8b66c' },
  { a: '#2a1d44', b: '#120b21', gold: '#c9b0e8' },
  { a: '#1a362f', b: '#0b1916', gold: '#d1b775' },
  { a: '#1c2b4a', b: '#0c1424', gold: '#d4ba7e' },
  { a: '#422518', b: '#1f1009', gold: '#dfbd75' },
  { a: '#392e18', b: '#1a1409', gold: '#e3c77c' },
]

type CrestKind = 'moon' | 'star' | 'compass' | 'diamond' | 'sun' | 'vine'
const CRESTS: CrestKind[] = ['moon', 'star', 'compass', 'diamond', 'sun', 'vine']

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
  const width = Math.round(42 + pageFactor * 20)
  const height = Math.round(168 + ((h >> 8) % 30))
  const bands = (h % 3) + 2
  const tilt = ((h >> 12) % 3) - 1
  const crest = CRESTS[(h >> 6) % CRESTS.length]
  return { pal, width, height, bands, tilt, crest }
}

function SpineCrest({ kind, color }: { kind: CrestKind; color: string }) {
  return (
    <svg className="fbs-crest" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      {kind === 'moon' && (
        <path
          d="M15.5 4.2 A8 8 0 1 0 19.8 16.5 A6.3 6.3 0 1 1 15.5 4.2 Z"
          fill={color}
        />
      )}
      {kind === 'star' && (
        <path
          d="M12 2.5 L14.4 9.2 L21.5 11.8 L14.4 14.4 L12 21.5 L9.6 14.4 L2.5 11.8 L9.6 9.2 Z"
          fill={color}
        />
      )}
      {kind === 'compass' && (
        <g stroke={color} fill="none" strokeWidth="1.4">
          <circle cx="12" cy="12" r="7.5" />
          <path d="M12 3.5 L14 12 L12 20.5 L10 12 Z" fill={color} stroke="none" />
          <path d="M3.5 12 L12 10 L20.5 12 L12 14 Z" fill={color} stroke="none" opacity="0.65" />
        </g>
      )}
      {kind === 'diamond' && (
        <g>
          <path d="M12 3 L19 12 L12 21 L5 12 Z" fill="none" stroke={color} strokeWidth="1.5" />
          <path d="M12 6.8 L15.8 12 L12 17.2 L8.2 12 Z" fill={color} opacity="0.88" />
        </g>
      )}
      {kind === 'sun' && (
        <g fill={color} stroke={color} strokeWidth="1.4" strokeLinecap="round">
          <circle cx="12" cy="12" r="4.2" />
          <line x1="12" y1="2.5" x2="12" y2="5.5" />
          <line x1="12" y1="18.5" x2="12" y2="21.5" />
          <line x1="2.5" y1="12" x2="5.5" y2="12" />
          <line x1="18.5" y1="12" x2="21.5" y2="12" />
        </g>
      )}
      {kind === 'vine' && (
        <g fill="none" stroke={color} strokeWidth="1.4" strokeLinecap="round">
          <path d="M12 20 C12 14 12 10 12 4" />
          <path d="M12 14 Q7 13 6 9 Q10 9 12 14 Z" fill={color} stroke="none" />
          <path d="M12 11 Q17 10 18 6 Q14 6 12 11 Z" fill={color} stroke="none" />
          <circle cx="12" cy="4.2" r="1.5" fill={color} stroke="none" />
        </g>
      )}
    </svg>
  )
}

/** Decorative non-clickable graphic antique grimoire so shelves feel richly packed like a grand library room */
function DecorBook({ seed, lean }: { seed: number; lean?: 'left' | 'right' }) {
  const pal = DECOR_PALETTES[seed % DECOR_PALETTES.length]
  const w = 18 + (seed % 4) * 5
  const h = 118 + (seed % 5) * 11
  const rot = lean === 'left' ? -11 : lean === 'right' ? 10 : ((seed % 3) - 1) * 1.2
  return (
    <span
      className="fbs-decor-book"
      aria-hidden="true"
      style={{
        width: w,
        height: h,
        background: `linear-gradient(90deg, ${pal.b} 0%, ${pal.a} 28%, ${pal.a} 72%, ${pal.b} 100%)`,
        transform: `rotate(${rot}deg)`,
        ['--d-gold' as string]: pal.gold,
      } as React.CSSProperties}
    >
      <i className="b1" />
      <i className="b2" />
      <i className="em" />
    </span>
  )
}

function ShelfCandle() {
  return (
    <div className="fbs-prop fbs-candle" aria-hidden="true">
      <svg viewBox="0 0 46 92" width="46" height="92">
        <defs>
          <radialGradient id="fbsFlameGlow" cx="50%" cy="30%" r="55%">
            <stop offset="0%" stopColor="#fff6c4" stopOpacity="0.98" />
            <stop offset="40%" stopColor="#ffb342" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#ff881b" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="fbsBrass" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#7a541e" />
            <stop offset="45%" stopColor="#f7d88a" />
            <stop offset="100%" stopColor="#593c12" />
          </linearGradient>
          <linearGradient id="fbsWax" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#d8cab0" />
            <stop offset="50%" stopColor="#fff8e8" />
            <stop offset="100%" stopColor="#b5a387" />
          </linearGradient>
        </defs>
        <circle cx="23" cy="20" r="21" fill="url(#fbsFlameGlow)" className="fbs-flame-halo" />
        <path d="M23 5 C27 14 28 19 23 25 C18 19 19 14 23 5 Z" fill="#ffe894" className="fbs-flame" />
        <rect x="22.1" y="24" width="1.8" height="5" fill="#2a1d14" />
        <rect x="14" y="28" width="18" height="45" rx="3" fill="url(#fbsWax)" />
        <path d="M14 31 Q17 40 20 33 Q23 43 26 32 Q29 39 32 31" fill="#fffaf0" />
        <ellipse cx="23" cy="74" rx="16" ry="4.5" fill="url(#fbsBrass)" />
        <rect x="18" y="75" width="10" height="8" rx="2" fill="url(#fbsBrass)" />
        <ellipse cx="23" cy="84" rx="19" ry="5" fill="url(#fbsBrass)" />
      </svg>
    </div>
  )
}

function ShelfPotions() {
  return (
    <div className="fbs-prop fbs-potions" aria-hidden="true">
      <svg viewBox="0 0 68 78" width="68" height="78">
        <defs>
          <radialGradient id="fbsPot1" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#f2c9ff" />
            <stop offset="55%" stopColor="#9e4dff" />
            <stop offset="100%" stopColor="#3c116b" />
          </radialGradient>
          <radialGradient id="fbsPot2" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#c4ffea" />
            <stop offset="55%" stopColor="#2dc794" />
            <stop offset="100%" stopColor="#0f4736" />
          </radialGradient>
        </defs>
        <circle cx="22" cy="54" r="20" fill="#a25cff" opacity="0.22" className="fbs-orb-aura" />
        {/* Round amethyst flask */}
        <rect x="17" y="20" width="10" height="12" rx="2" fill="rgba(225,240,255,0.42)" />
        <rect x="16" y="16" width="12" height="5" rx="2" fill="#8b5a2b" />
        <circle cx="22" cy="52" r="16" fill="url(#fbsPot1)" stroke="rgba(255,235,255,0.55)" strokeWidth="1.2" />
        <ellipse cx="16" cy="46" rx="4.5" ry="2.2" fill="#fff" opacity="0.58" transform="rotate(-30 16 46)" />
        {/* Tall emerald vial */}
        <rect x="44" y="28" width="8" height="11" rx="2" fill="rgba(225,240,255,0.42)" />
        <rect x="43" y="24" width="10" height="4.5" rx="1.5" fill="#7c5222" />
        <path d="M40 39 L56 39 L60 66 Q48 72 36 66 Z" fill="url(#fbsPot2)" stroke="rgba(220,255,240,0.52)" strokeWidth="1.2" />
        <circle cx="44" cy="52" r="2" fill="#fff" opacity="0.45" />
      </svg>
    </div>
  )
}

function ShelfOrb() {
  return (
    <div className="fbs-prop fbs-orb" aria-hidden="true">
      <svg viewBox="0 0 60 80" width="60" height="80">
        <defs>
          <radialGradient id="fbsOrbGrad" cx="38%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#fff0ff" />
            <stop offset="35%" stopColor="#b57dff" />
            <stop offset="78%" stopColor="#43187a" />
            <stop offset="100%" stopColor="#18082e" />
          </radialGradient>
          <linearGradient id="fbsStand" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6b4a1b" />
            <stop offset="50%" stopColor="#f5d588" />
            <stop offset="100%" stopColor="#4a310f" />
          </linearGradient>
        </defs>
        <circle cx="30" cy="31" r="26" fill="#a25cff" opacity="0.28" className="fbs-orb-aura" />
        <circle cx="30" cy="31" r="20" fill="url(#fbsOrbGrad)" />
        <ellipse cx="22" cy="23" rx="6.5" ry="3.2" fill="#fff" opacity="0.6" transform="rotate(-24 22 23)" />
        <path d="M27 33 L28 29 L29 33 L33 34 L29 35 L28 39 L27 35 L23 34 Z" fill="#fff5c8" opacity="0.9" />
        <path d="M14 50 Q30 59 46 50 L43 68 Q30 74 17 68 Z" fill="url(#fbsStand)" />
        <ellipse cx="30" cy="70" rx="19" ry="5" fill="url(#fbsStand)" />
      </svg>
    </div>
  )
}

function ShelfGlobe() {
  return (
    <div className="fbs-prop fbs-globe" aria-hidden="true">
      <svg viewBox="0 0 62 84" width="62" height="84">
        <defs>
          <radialGradient id="fbsGlobeFill" cx="35%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#6ab8c2" />
            <stop offset="58%" stopColor="#26546e" />
            <stop offset="100%" stopColor="#122336" />
          </radialGradient>
        </defs>
        <path d="M16 14 A22 22 0 1 1 46 54" fill="none" stroke="#e8c77b" strokeWidth="2.8" />
        <circle cx="31" cy="34" r="17" fill="url(#fbsGlobeFill)" />
        <path d="M20 30 Q26 24 31 32 Q38 26 42 36 Q34 44 26 40 Z" fill="#d9c08a" opacity="0.62" />
        <ellipse cx="25" cy="26" rx="5" ry="2.2" fill="#fff" opacity="0.32" transform="rotate(-25 25 26)" />
        <rect x="29" y="54" width="4" height="16" fill="#d9b76a" />
        <ellipse cx="31" cy="73" rx="15" ry="4.5" fill="#9c7330" />
        <ellipse cx="31" cy="71" rx="12" ry="3" fill="#f0d388" />
      </svg>
    </div>
  )
}

function ShelfHourglass() {
  return (
    <div className="fbs-prop fbs-hg" aria-hidden="true">
      <svg viewBox="0 0 46 78" width="46" height="78">
        <defs>
          <linearGradient id="fbsHgFrame" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#68491b" />
            <stop offset="50%" stopColor="#f5d588" />
            <stop offset="100%" stopColor="#4f3510" />
          </linearGradient>
        </defs>
        <rect x="6" y="6" width="34" height="5.5" rx="2" fill="url(#fbsHgFrame)" />
        <rect x="6" y="66.5" width="34" height="5.5" rx="2" fill="url(#fbsHgFrame)" />
        <rect x="8.5" y="11" width="2.8" height="56" fill="url(#fbsHgFrame)" />
        <rect x="34.7" y="11" width="2.8" height="56" fill="url(#fbsHgFrame)" />
        <path d="M12.5 11.5 C12.5 29 22 35 23 39 C24 35 33.5 29 33.5 11.5 Z" fill="rgba(225,240,255,0.24)" stroke="rgba(245,214,145,0.6)" />
        <path d="M12.5 66.5 C12.5 49 22 43 23 39 C24 43 33.5 49 33.5 66.5 Z" fill="rgba(225,240,255,0.24)" stroke="rgba(245,214,145,0.6)" />
        <path d="M15.5 24 Q23 28 30.5 24 Q27 33 23 37 Q19 33 15.5 24 Z" fill="#efd28c" opacity="0.9" />
        <line x1="23" y1="38" x2="23" y2="58" stroke="#f5dc99" strokeWidth="1.2" opacity="0.9" />
        <path d="M13.5 65.5 Q23 51 32.5 65.5 Z" fill="#e8c674" opacity="0.94" />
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

function HangingLantern({ side }: { side: 'left' | 'right' }) {
  return (
    <svg className={'fbs-lantern ' + side} viewBox="0 0 44 86" aria-hidden="true">
      <line x1="22" y1="0" x2="22" y2="26" stroke="#c89e50" strokeWidth="2" />
      <circle cx="22" cy="52" r="22" fill="rgba(255, 198, 92, 0.25)" className="fbs-flame-halo" />
      <path d="M12 30 Q22 18 32 30 Z" fill="#5e4017" stroke="#f0d188" strokeWidth="1" />
      <polygon points="11,30 33,30 30,62 14,62" fill="rgba(255, 224, 146, 0.72)" stroke="#7a541e" strokeWidth="2" />
      <ellipse cx="22" cy="48" rx="6" ry="9" fill="#fff6c8" className="fbs-flame" />
      <rect x="11" y="62" width="22" height="6" rx="2" fill="#5e4017" stroke="#f0d188" strokeWidth="0.8" />
    </svg>
  )
}

function TrailingIvy({ flip }: { flip?: boolean }) {
  return (
    <svg className={'fbs-ivy' + (flip ? ' flip' : '')} viewBox="0 0 110 170" aria-hidden="true">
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
  const [ladderShift, setLadderShift] = useState(0)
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

  // Always show a grand multi-tier bookcase (at least 3 full illustrated mahogany tiers + lower sanctuary tier)
  const shelves = useMemo(() => {
    if (groupMode === 'status') {
      const base = (['reading', 'toread', 'done'] as const).map((st) => ({
        key: st,
        title: STATUS_META[st].plaque,
        items: filtered.filter((b) => b.status === st),
      }))
      return base
    }
    if (groupMode === 'category') {
      const map = new Map<string, Book[]>()
      filtered.forEach((b) => {
        const cat = (b.category || 'رمان و عمومی').trim()
        if (!map.has(cat)) map.set(cat, [])
        map.get(cat)!.push(b)
      })
      const entries = Array.from(map.entries()).map(([cat, items]) => ({
        key: cat,
        title: cat,
        items,
      }))
      return entries.length ? entries : [{ key: 'main', title: 'تالار اصلی کتابخانه', items: [] }]
    }
    // 'all' — lush grand multi-tier hall layout
    const perShelf = 8
    const rows: { key: string; title: string; items: Book[] }[] = []
    for (let i = 0; i < filtered.length; i += perShelf) {
      rows.push({
        key: `tier-${rows.length}`,
        title:
          rows.length === 0
            ? 'تالار اصلی · کتاب‌های من'
            : rows.length === 1
              ? 'طبقهٔ دوم · گنجینهٔ مطالعه'
              : `طبقهٔ ${fa(rows.length + 1)}`,
        items: filtered.slice(i, i + perShelf),
      })
    }
    const minTiers = 3
    while (rows.length < minTiers) {
      rows.push({
        key: `decor-tier-${rows.length}`,
        title:
          rows.length === 0
            ? 'تالار اصلی · کتاب‌های من'
            : rows.length === 1
              ? 'طبقهٔ جادویی · آثار کهن'
              : 'گالری پایین · نسخه‌های کلکسیونی',
        items: [],
      })
    }
    return rows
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

  const translatorLine = useMemo(() => {
    if (!hovered?.notes) return ''
    const m = hovered.notes.match(/مترجم\s*\/?\s*ناشر\s*:\s*([^\n]+)/)
    return m ? m[1].trim() : ''
  }, [hovered])

  return (
    <section className="fbs-wrap" aria-label="اتاق کتابخانه فانتزی چندطبقه">
      {/* Compact Top Controls */}
      <div className="fbs-toolbar">
        <div className="fbs-group-sw" role="group" aria-label="نحوهٔ چیدمان قفسه‌ها">
          {(
            [
              ['all', 'چندطبقه یکجا'],
              ['category', 'بر اساس دسته'],
              ['status', 'بر اساس وضعیت'],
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
          placeholder="یافتن کتاب در تالار…"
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

      {/* Grand Illustrated Fantasy Library Room */}
      <div
        className="fbs-alcove fbs-grand"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          const rel = (e.clientX - r.left) / Math.max(1, r.width)
          setLadderShift(Math.round((rel - 0.5) * 44))
        }}
        onMouseLeave={() => setLadderShift(0)}
      >
        <img
          src={grandHallImg}
          alt="تالار بزرگ کتابخانه فانتزی ماهتابی"
          className="fbs-wall-bg"
          referrerPolicy="no-referrer"
        />
        <div className="fbs-wall-scrim" aria-hidden="true" />
        <div className="fbs-moon-ray" aria-hidden="true" />

        {/* Ambient floating golden motes */}
        <div className="fbs-motes" aria-hidden="true">
          {Array.from({ length: 22 }, (_, i) => (
            <i
              key={i}
              style={{
                left: `${(i * 17 + 5) % 95}%`,
                top: `${(i * 21 + 8) % 90}%`,
                animationDelay: `${(i * 0.55).toFixed(2)}s`,
                animationDuration: `${(6.5 + (i % 5) * 1.4).toFixed(1)}s`,
              }}
            />
          ))}
        </div>

        {/* Glowing warm sconces + swaying hanging brass lanterns */}
        <div className="fbs-sconce left" aria-hidden="true" />
        <div className="fbs-sconce right" aria-hidden="true" />
        <HangingLantern side="left" />
        <HangingLantern side="right" />

        {/* Ornate Grand Carved Mahogany Multi-Tier Bookcase */}
        <div className="fbs-case fbs-case-grand">
          <div className="fbs-pilaster left" aria-hidden="true" />
          <div className="fbs-pilaster right" aria-hidden="true" />

          {/* Arch Crown & Ivy */}
          <div className="fbs-crown">
            <TrailingIvy />
            <TrailingIvy flip />
            <div className="fbs-crown-plaque">
              <span className="fbs-orn" aria-hidden="true">☾</span>
              <b>تالار بزرگ کتابخانهٔ ماهتابی</b>
              <span className="fbs-orn" aria-hidden="true">✦</span>
            </div>
            <small className="fbs-crown-sub">
              {books.length === 0
                ? 'روی «چیدن کتاب‌های نمونهٔ فارسی» بزن یا کتاب دلخواهت را به این تالار بیافزا'
                : `${fa(filtered.length)} کتاب شخصی در ${fa(shelves.length)} طبقه — برای بیرون کشیدن کتاب روی آن بزن`}
            </small>
          </div>

          {/* Horizontal Brass Rolling Ladder Rail */}
          <div className="fbs-rail" aria-hidden="true">
            <div className="fbs-rail-glint" />
          </div>

          {/* Rolling Wooden Library Ladder gliding gently behind shelf edges */}
          <div
            className="fbs-ladder"
            aria-hidden="true"
            style={{ transform: `translate3d(${ladderShift}px, 0, 0)` }}
          >
            <div className="fbs-lad-hook l" />
            <div className="fbs-lad-hook r" />
            <div className="fbs-lad-rail l" />
            <div className="fbs-lad-rail r" />
            {Array.from({ length: 8 }, (_, i) => (
              <span key={i} className="fbs-lad-rung" style={{ top: 44 + i * 58 }} />
            ))}
          </div>

          {/* Live Ornate Book Hover Preview Plate */}
          <div className={'fbs-caption fbs-preview' + (hovered ? ' show' : '')} aria-live="polite">
            {hovered ? (
              <>
                <span className="fbs-prev-thumb" aria-hidden="true">
                  {hovered.cover ? (
                    <img src={hovered.cover} alt="" />
                  ) : (
                    <BookCover title={hovered.title} author={hovered.author || hovered.category} />
                  )}
                </span>
                <div className="fbs-prev-info">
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
                  {translatorLine && <small>{translatorLine}</small>}
                </div>
              </>
            ) : (
              <span>کتابخانهٔ فانتزی چندطبقه · با حرکت روی جلدها، مشخصات کتاب نمایش داده می‌شود</span>
            )}
          </div>

          {/* Quick empty helper bar right under crown when library has no books yet */}
          {books.length === 0 && !search.trim() && (
            <div className="fbs-seed-strip">
              <span>قفسه‌های چوبی آماده‌اند! با یک لمس شاهکارهای ترجمه‌شده به فارسی را روی طبقه‌ها بچین:</span>
              <div className="fbs-empty-acts">
                <button type="button" className="fbs-seed-btn" onClick={seedSamples}>
                  چیدن کتاب‌های نمونهٔ فارسی روی قفسه
                </button>
                <button type="button" className="fbs-mini-btn" onClick={onOpenDiscover}>
                  کشف با ترجمهٔ فارسی
                </button>
              </div>
            </div>
          )}

          {/* Stacked Grand Wooden Tiers */}
          <div className="fbs-shelves">
            {shelves.map((shelf, sIdx) => {
              const userCount = shelf.items.length
              const leftDecorCount = userCount === 0 ? 5 : Math.max(1, Math.min(3, Math.floor((8 - userCount) / 2) + 1))
              const rightDecorCount = userCount === 0 ? 5 : Math.max(1, Math.min(3, Math.ceil((8 - userCount) / 2) + 1))

              return (
                <div className="fbs-shelf" key={shelf.key}>
                  <div className="fbs-plaque-row">
                    <span className="fbs-brass-plaque">
                      {shelf.title}
                      {userCount > 0 && <em>{fa(userCount)}</em>}
                    </span>
                  </div>

                  <div className="fbs-shelf-back">
                    <div className="fbs-row">
                      {/* Left illustrated prop & antique grimoire cluster */}
                      {sIdx % 3 === 0 && <ShelfCandle />}
                      {sIdx % 3 === 1 && <ShelfPotions />}
                      {sIdx % 3 === 2 && <ShelfGlobe />}

                      <div className="fbs-decor-cluster" aria-hidden="true">
                        {Array.from({ length: leftDecorCount }, (_, d) => (
                          <DecorBook
                            key={`l-${sIdx}-${d}`}
                            seed={sIdx * 17 + d * 7 + 3}
                            lean={d === leftDecorCount - 1 && userCount > 0 ? 'left' : undefined}
                          />
                        ))}
                      </div>

                      {/* Real Interactive User Books */}
                      {shelf.items.map((b) => {
                        const { pal, width, height, bands, tilt, crest } = getBookStyle(b)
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
                                'fbs-spine fbs-spine-ornate' +
                                (isPulling && pullPhase === 'pull' ? ' pulling' : '') +
                                (isPulling && (pullPhase === 'turn' || pullPhase === 'open') ? ' gone' : '')
                              }
                              style={
                                {
                                  width,
                                  height,
                                  background: `linear-gradient(90deg, ${pal.b} 0%, ${pal.a} 18%, ${pal.accent} 46%, ${pal.a} 78%, ${pal.b} 100%)`,
                                  color: pal.text,
                                  ['--spine-gold' as string]: pal.gold,
                                  ['--spine-head' as string]: pal.head,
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
                              {/* Woven headband strip */}
                              <span className="fbs-headband" aria-hidden="true" />
                              {/* Gilded frame outline */}
                              <span className="fbs-gilt-frame" aria-hidden="true" />
                              {/* Raised gold binding bands */}
                              <span className="fbs-band top" aria-hidden="true" />
                              {bands >= 3 && <span className="fbs-band mid" aria-hidden="true" />}
                              <span className="fbs-band bot" aria-hidden="true" />
                              {/* Specular curved leather sheen */}
                              <span className="fbs-spine-sheen" aria-hidden="true" />

                              {/* Illustrated fantasy crest emblem */}
                              <SpineCrest kind={crest} color={pal.gold} />

                              {/* Favorite glinting gem */}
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

                              {/* Progress bar inside brass plate at base */}
                              {b.progress > 0 && (
                                <span className="fbs-spine-prog" aria-hidden="true">
                                  <i style={{ width: `${Math.min(100, b.progress)}%` }} />
                                </span>
                              )}

                              {/* Silk bookmark ribbon draping down for actively reading books */}
                              {b.status === 'reading' && <span className="fbs-ribbon" aria-hidden="true" />}
                            </button>

                            {isPulling && (
                              <span className="fbs-slot-spark" aria-hidden="true">
                                ✦
                              </span>
                            )}
                          </div>
                        )
                      })}

                      {/* Right antique grimoire & prop cluster */}
                      <div className="fbs-decor-cluster" aria-hidden="true">
                        {Array.from({ length: rightDecorCount }, (_, d) => (
                          <DecorBook
                            key={`r-${sIdx}-${d}`}
                            seed={sIdx * 23 + d * 11 + 19}
                            lean={d === 0 && userCount > 0 ? 'right' : undefined}
                          />
                        ))}
                      </div>

                      {sIdx % 3 === 0 && <ShelfStackedTomes />}
                      {sIdx % 3 === 1 && <ShelfOrb />}
                      {sIdx % 3 === 2 && <ShelfHourglass />}
                    </div>
                  </div>

                  {/* Thick carved mahogany plank with gilded trim */}
                  <div className="fbs-plank" aria-hidden="true" />
                </div>
              )
            })}
          </div>

          {/* Ground Base Molding & Warm Library Rug Edge */}
          <div className="fbs-plinth" aria-hidden="true" />
          <div className="fbs-rug-edge" aria-hidden="true" />
        </div>
      </div>

      {/* Stage 2 & 3: Spotlight 3D Book Rotation & Parchment Cover Opening Overlay */}
      {pullBook && (pullPhase === 'turn' || pullPhase === 'open') && (
        <div className="fbs-spotlight" role="dialog" aria-label={`در حال باز کردن ${pullBook.title}`}>
          <div className="fbs-sp-aura" aria-hidden="true" />
          <div className="fbs-sp-sparks" aria-hidden="true">
            {Array.from({ length: 14 }, (_, i) => (
              <span
                key={i}
                style={{
                  left: `${10 + ((i * 7.1) % 80)}%`,
                  top: `${12 + ((i * 16) % 74)}%`,
                  animationDelay: `${(i * 0.12).toFixed(2)}s`,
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
