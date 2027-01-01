import { useState } from 'react'
import { fa } from './jalali'
import { confetti } from './ui'
import { blip } from './sound'
import { discoverWebDirect } from './webDiscover'
import { apiFetchJson } from './api'
import { PERSIAN_BOOK_CATEGORIES } from './persianMedia'

export type DiscoverKind = 'book' | 'movie' | 'series' | 'anime' | 'any'
export type DiscoverItem = {
  title: string
  originalTitle: string
  kind: 'book' | 'movie' | 'series' | 'anime'
  author: string
  translator?: string
  year: string
  genre: string
  rating: string
  pages: number
  total: number
  blurb: string
  why: string
  poster?: string
  url?: string
  source?: string
  hasPersian?: boolean
}
type Source = { url: string; title: string }

const KIND_META: Record<DiscoverItem['kind'], { label: string; icon: string }> = {
  book: { label: 'کتاب', icon: '📚' },
  movie: { label: 'فیلم', icon: '🎬' },
  series: { label: 'سریال', icon: '📺' },
  anime: { label: 'انیمیشن / انیمه', icon: '✨' },
}

const MOODS = ['آرام و حال‌خوب‌کن', 'هیجان‌انگیز', 'عمیق و تأمل‌برانگیز', 'فانتزی و جادویی', 'عاشقانه', 'رازآلود و جنایی']

export default function AiDiscover({
  modeScope,
  favorites,
  genres,
  categories,
  onAdd,
  compact,
}: {
  modeScope: 'book' | 'cinema'
  favorites: string[]
  genres: string[]
  categories?: string[]
  onAdd: (it: DiscoverItem) => void
  compact?: boolean
}) {
  const [engine, setEngine] = useState<'fa' | 'web' | 'ai'>(modeScope === 'book' ? 'fa' : 'web')
  const [kind, setKind] = useState<DiscoverKind>(modeScope === 'book' ? 'book' : 'any')
  const [category, setCategory] = useState<string>(modeScope === 'book' ? 'رمان' : '')
  const [persianOnly, setPersianOnly] = useState<boolean>(modeScope === 'book')
  const [query, setQuery] = useState('')
  const [mood, setMood] = useState('')
  const [busy, setBusy] = useState<'' | 'recommend' | 'search' | 'surprise'>('')
  const [err, setErr] = useState('')
  const [errCanFallback, setErrCanFallback] = useState(false)
  const [items, setItems] = useState<DiscoverItem[]>([])
  const [rawText, setRawText] = useState('')
  const [sources, setSources] = useState<Source[]>([])
  const [added, setAdded] = useState<Record<string, boolean>>({})
  const [lastMode, setLastMode] = useState<'recommend' | 'search' | 'surprise' | ''>('')
  const [lastEngine, setLastEngine] = useState<'fa' | 'web' | 'ai'>(modeScope === 'book' ? 'fa' : 'web')
  const [seenKeys, setSeenKeys] = useState<string[]>([])
  const [translatedQuery, setTranslatedQuery] = useState('')

  const catList = Array.from(new Set([...PERSIAN_BOOK_CATEGORIES, ...(categories || [])]))

  const run = async (
    mode: 'recommend' | 'search' | 'surprise',
    engineOverride?: 'fa' | 'web' | 'ai',
    categoryOverride?: string,
    opts?: { appendFresh?: boolean }
  ) => {
    const useEng = engineOverride || engine
    const activeCat = categoryOverride !== undefined ? categoryOverride : category
    if (mode === 'search' && !query.trim()) {
      setErr('لطفاً نام یا موضوع موردنظرت را بنویس.')
      setErrCanFallback(false)
      return
    }
    setBusy(mode)
    setErr('')
    setErrCanFallback(false)
    setLastMode(mode)
    setLastEngine(useEng)
    setRawText('')
    if (!opts?.appendFresh) setTranslatedQuery('')
    const activeExclude = seenKeys.slice(-60)
    try {
      const targetKind: DiscoverKind = modeScope === 'book' ? 'book' : kind
      const isDirectFa = useEng === 'fa'
      const usePersianBooks = modeScope === 'book' && (persianOnly || isDirectFa)

      let list: DiscoverItem[] = []
      let raw = ''
      let srcs: Source[] = []
      let trQuery = ''

      if (useEng === 'ai') {
        const res = await apiFetchJson<{
          items?: DiscoverItem[]
          rawText?: string
          sources?: Source[]
          error?: string
        }>(
          '/api/discover',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              kind: targetKind,
              mode,
              query: query.trim(),
              mood,
              category: activeCat,
              persianOnly: usePersianBooks,
              favorites: favorites.slice(0, 12),
              genres: genres.slice(0, 8),
            }),
          },
          32000
        )
        if (res.ok && res.data) {
          list = Array.isArray(res.data.items) ? res.data.items : []
          raw = res.data.rawText || ''
          srcs = Array.isArray(res.data.sources) ? res.data.sources : []
        } else if (res.unavailable) {
          // On GitHub Pages without a backend API server, immediately switch to live public-web discovery
          const direct = await discoverWebDirect({
            kind: targetKind,
            mode,
            query: query.trim(),
            mood,
            category: activeCat,
            persianOnly: usePersianBooks,
            sourcePref: 'all',
            excludeTitles: activeExclude,
          })
          list = direct.items
          srcs = direct.sources
          trQuery = direct.translatedQuery || ''
          setErr('سرور هوش مصنوعی روی GitHub Pages متصل نیست؛ نتایج زندهٔ زیر مستقیماً از منابع عمومی وب (Wikipedia / Open Library / iTunes / TVmaze / Kitsu) دریافت شدند.')
        } else {
          setItems([])
          setSources([])
          setErr(res.error || 'دریافت پیشنهاد هوش مصنوعی انجام نشد.')
          setErrCanFallback(true)
          return
        }
      } else {
        // First try server proxy (when configured), gracefully falling back to direct client web fetch (GitHub Pages)
        let handled = false
        const res = await apiFetchJson<{
          items?: DiscoverItem[]
          rawText?: string
          sources?: Source[]
          translatedQuery?: string
        }>(
          '/api/discover/web',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              kind: targetKind,
              mode,
              query: query.trim(),
              mood,
              category: activeCat,
              persianOnly: usePersianBooks,
              sourcePref: isDirectFa ? 'fa' : 'all',
              excludeTitles: activeExclude,
            }),
          },
          15000
        )
        if (res.ok && res.data && Array.isArray(res.data.items) && res.data.items.length > 0) {
          list = res.data.items
          raw = res.data.rawText || ''
          srcs = Array.isArray(res.data.sources) ? res.data.sources : []
          trQuery = res.data.translatedQuery || ''
          handled = true
        }
        if (!handled) {
          const direct = await discoverWebDirect({
            kind: targetKind,
            mode,
            query: query.trim(),
            mood,
            category: activeCat,
            persianOnly: usePersianBooks,
            sourcePref: isDirectFa ? 'fa' : 'all',
            excludeTitles: activeExclude,
          })
          list = direct.items
          srcs = direct.sources
          trQuery = direct.translatedQuery || ''
        }
      }

      if (trQuery) setTranslatedQuery(trQuery)
      if (list.length) {
        const newKeys = list.map((it) => `${it.title}|${it.year || ''}`)
        setSeenKeys((prev) => Array.from(new Set([...prev, ...newKeys])).slice(-80))
      }
      setItems((prev) => (opts?.appendFresh ? [...prev, ...list.filter((it) => !prev.some((p) => p.title === it.title && p.year === it.year))] : list))
      setRawText(raw)
      setSources(srcs)
      if (mode === 'surprise' && list.length) {
        blip(740)
        confetti()
      } else if (list.length) {
        blip(620)
      } else if (!raw) {
        setErr('نتیجه‌ای پیدا نشد؛ دسته‌بندی یا عبارت دیگری را امتحان کن.')
      }
    } catch {
      setErr('اتصال به سرویس‌های اینترنتی برقرار نشد. دوباره تلاش کن.')
      setErrCanFallback(useEng === 'ai')
    } finally {
      setBusy('')
    }
  }

  const pick = (it: DiscoverItem) => {
    const key = it.title + '|' + it.year + '|' + it.kind
    if (added[key]) return
    onAdd(it)
    setAdded((a) => ({ ...a, [key]: true }))
    blip(780)
    confetti()
  }

  const kindTabs: [DiscoverKind, string][] =
    modeScope === 'book'
      ? [['book', 'کتاب']]
      : [
          ['any', 'همه'],
          ['movie', 'فیلم'],
          ['series', 'سریال'],
          ['anime', 'انیمیشن / انیمه'],
        ]

  return (
    <div className={'aid-box' + (compact ? ' compact' : '')}>
      <div className="aid-head">
        <div>
          <h3>{modeScope === 'book' ? 'پیشنهاد و جست‌وجوی کتاب (ترجمهٔ فارسی)' : 'پیشنهاد و جست‌وجوی هوشمند فیلم و سریال'}</h3>
          <small className="muted">
            {engine === 'fa'
              ? 'ویکی‌پدیای فارسی، نسخهٔ فارسی Google Books و آثار معتبر ترجمه‌شده در ایران'
              : engine === 'web'
                ? 'جست‌وجوی زنده در ویکی‌پدیای فارسی، IMDb / Cinemeta، AniList، TVMaze و Open Library'
                : 'متصل به هوش مصنوعی و جست‌وجوی گوگل برای پیشنهاد دقیق کتاب‌های ترجمه‌شده و فیلم‌ها'}
          </small>
        </div>
        <div className="aid-engine" role="group" aria-label="منبع جست‌وجو">
          <button
            type="button"
            className={engine === 'fa' ? 'on' : ''}
            onClick={() => {
              setEngine('fa')
              setErr('')
              blip(590)
            }}
          >
            منبع فارسی
          </button>
          <button
            type="button"
            className={engine === 'web' ? 'on' : ''}
            onClick={() => {
              setEngine('web')
              setErr('')
              blip(560)
            }}
          >
            اینترنت زنده
          </button>
          <button
            type="button"
            className={engine === 'ai' ? 'on' : ''}
            onClick={() => {
              setEngine('ai')
              setErr('')
              blip(640)
            }}
          >
            هوش مصنوعی
          </button>
        </div>
      </div>

      {modeScope === 'book' && (
        <div className="aid-cat-block">
          <div className="aid-cat-head">
            <small>دسته‌بندی کتاب برای پیشنهاد ترجمهٔ فارسی</small>
            <label className="aid-fa-check">
              <input
                type="checkbox"
                checked={persianOnly}
                onChange={(e) => setPersianOnly(e.target.checked)}
              />
              <span>فقط آثار دارای ترجمهٔ فارسی / فارسی</span>
            </label>
          </div>
          <div className="aid-cats" role="group" aria-label="انتخاب دسته‌بندی کتاب">
            {catList.map((catName) => (
              <button
                key={catName}
                type="button"
                className={category === catName ? 'on' : ''}
                onClick={() => {
                  setCategory(catName)
                  blip(500)
                }}
              >
                {catName}
              </button>
            ))}
          </div>
        </div>
      )}

      {modeScope === 'cinema' && (
        <div className="aid-kinds">
          {kindTabs.map(([k, l]) => (
            <button key={k} type="button" className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>
              {l}
            </button>
          ))}
        </div>
      )}

      <div className="aid-moods">
        {MOODS.map((m) => (
          <button
            key={m}
            type="button"
            className={mood === m ? 'on' : ''}
            onClick={() => setMood(mood === m ? '' : m)}
          >
            {m}
          </button>
        ))}
      </div>

      <form
        className="aid-form"
        onSubmit={(e) => {
          e.preventDefault()
          void run(query.trim() ? 'search' : 'recommend')
        }}
      >
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            modeScope === 'book'
              ? 'نام کتاب، نویسنده یا موضوع (فارسی یا انگلیسی، مثلاً کتابخانه نیمه‌شب یا سمفونی مردگان)…'
              : 'نام فیلم، سریال یا انیمه (فارسی یا انگلیسی، مثلاً میان‌ستاره‌ای، جدایی نادر یا Interstellar)…'
          }
          enterKeyHint="search"
        />
      </form>

      <div className="aid-actions">
        <button
          type="button"
          className="aid-btn pri"
          disabled={!!busy}
          onClick={() => void run('recommend')}
        >
          {busy === 'recommend'
            ? 'در حال انتخاب…'
            : modeScope === 'book'
              ? `پیشنهاد کتاب «${category || 'رمان'}»`
              : engine === 'ai'
                ? 'پیشنهاد برای سلیقهٔ من'
                : engine === 'fa'
                  ? 'برگزیده‌های فارسی'
                  : 'برترین‌های اینترنت'}
        </button>
        <button
          type="button"
          className="aid-btn luck"
          disabled={!!busy}
          onClick={() => void run('surprise', engine === 'ai' ? 'ai' : engine)}
        >
          {busy === 'surprise' ? 'در حال چرخش…' : 'پیشنهاد شانسی'}
        </button>
        <button
          type="button"
          className="aid-btn web"
          disabled={!!busy || !query.trim()}
          onClick={() => void run('search')}
        >
          {busy === 'search' ? 'در حال جست‌وجو…' : 'جست‌وجوی نام'}
        </button>
      </div>

      {busy && (
        <div className="aid-loading">
          <i className="aid-orb" />
          <span>
            {busy === 'surprise'
              ? 'در حال انتخاب یک پیشنهاد جذاب و خواندنی…'
              : modeScope === 'book'
                ? `در حال یافتن کتاب‌های ترجمه‌شده به فارسی در دستهٔ «${category || 'رمان'}»…`
                : 'در حال جست‌وجو در منابع فارسی و پایگاه‌های جهانی…'}
          </span>
        </div>
      )}

      {err && (
        <div className="aid-err">
          <span>{err}</span>
          {errCanFallback && (
            <button
              type="button"
              className="aid-err-btn"
              onClick={() => {
                setEngine('fa')
                void run(lastMode || 'recommend', 'fa')
              }}
            >
              جست‌وجو با منبع فارسی بدون نیاز به کلید
            </button>
          )}
        </div>
      )}

      {translatedQuery && items.length > 0 && (
        <div className="muted" style={{ fontSize: 12, marginTop: 8 }}>
          🌐 جست‌وجوی جهانی خودکار با معادل: <b dir="ltr">{translatedQuery}</b> (خلاصه‌ها خودکار به فارسی ترجمه شدند)
        </div>
      )}

      {items.length > 0 && (
        <>
          <div className={'aid-grid' + (lastMode === 'surprise' ? ' surprise' : '')}>
            {items.map((it, idx) => {
              const key = it.title + '|' + it.year + '|' + it.kind
              const meta = KIND_META[it.kind] || KIND_META.movie
              const isAdded = !!added[key]
              return (
                <article
                  className={'aid-card' + (it.poster ? ' with-poster' : '') + (lastMode === 'surprise' ? ' gold' : '')}
                  key={key + '-' + idx}
                  style={{ animationDelay: Math.min(idx, 10) * 45 + 'ms' }}
                >
                  {it.poster && (
                    <div className="aid-poster">
                      <img src={it.poster} alt={it.title} loading="lazy" referrerPolicy="no-referrer" />
                      <div className="aid-poster-fade" />
                    </div>
                  )}
                  <div className="aid-card-body">
                    <div className="aid-top-line">
                      <span>{meta.label}</span>
                      {it.hasPersian && <span>· ترجمه/نسخهٔ فارسی</span>}
                      {it.rating && <span>· امتیاز {it.rating}</span>}
                    </div>
                    <h4 className="aid-title">{it.title}</h4>
                    {it.originalTitle && it.originalTitle !== it.title && (
                      <small className="aid-orig" dir="ltr">
                        {it.originalTitle}
                      </small>
                    )}
                    <div className="aid-meta">
                      {[
                        it.author,
                        it.year ? fa(it.year) : '',
                        it.genre,
                        it.kind === 'book' && it.pages > 0 ? `${fa(it.pages)} صفحه` : '',
                        (it.kind === 'series' || it.kind === 'anime') && it.total > 0 ? `${fa(it.total)} قسمت` : '',
                        it.source,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                    {it.translator && <small className="aid-trans">ترجمه / ناشر: {it.translator}</small>}
                    {it.blurb && <p className="aid-blurb">{it.blurb}</p>}
                    {it.why && <p className="aid-why">{it.why}</p>}
                    <div className="aid-card-foot">
                      <button
                        type="button"
                        className={'aid-add' + (isAdded ? ' done' : '')}
                        disabled={isAdded}
                        onClick={() => pick(it)}
                      >
                        {isAdded
                          ? 'اضافه شد'
                          : modeScope === 'book'
                            ? 'افزودن به کتابخانه'
                            : 'افزودن به LUNARFLIX'}
                      </button>
                      {it.url && (
                        <a
                          className="aid-ext"
                          href={it.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="مشاهده منبع"
                        >
                          ↗
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
          {engine !== 'ai' && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="aid-btn web"
                disabled={!!busy}
                onClick={() => void run(lastMode || 'recommend', undefined, undefined, { appendFresh: true })}
              >
                {busy ? 'در حال دریافت…' : '✨ نتایج تازه و غیرتکراری بیشتر'}
              </button>
              <button
                type="button"
                className="aid-btn"
                disabled={!!busy}
                onClick={() => {
                  setSeenKeys([])
                  void run(lastMode || 'recommend')
                }}
              >
                ↺ بازنشانی فهرست دیده‌شده‌ها
              </button>
            </div>
          )}
        </>
      )}

      {rawText && !items.length && <div className="aid-raw">{rawText}</div>}

      {sources.length > 0 && (
        <div className="aid-sources">
          <small>
            {lastEngine === 'fa'
              ? 'منابع فارسی:'
              : lastEngine === 'web'
                ? 'منابع زندهٔ اینترنت:'
                : 'منابع جست‌وجوی گوگل:'}
          </small>
          <div>
            {sources.map((src) => (
              <a key={src.url} href={src.url} target="_blank" rel="noopener noreferrer">
                {src.title.length > 42 ? src.title.slice(0, 42) + '…' : src.title} ↗
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
