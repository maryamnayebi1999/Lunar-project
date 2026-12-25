import { useState } from 'react'
import { fa } from './jalali'
import { confetti } from './ui'
import { blip } from './sound'
import { discoverWebDirect } from './webDiscover'

export type DiscoverKind = 'book' | 'movie' | 'series' | 'anime' | 'any'
export type DiscoverItem = {
  title: string
  originalTitle: string
  kind: 'book' | 'movie' | 'series' | 'anime'
  author: string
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
  onAdd,
  compact,
}: {
  modeScope: 'book' | 'cinema'
  favorites: string[]
  genres: string[]
  onAdd: (it: DiscoverItem) => void
  compact?: boolean
}) {
  const [engine, setEngine] = useState<'web' | 'ai'>('web')
  const [kind, setKind] = useState<DiscoverKind>(modeScope === 'book' ? 'book' : 'any')
  const [query, setQuery] = useState('')
  const [mood, setMood] = useState('')
  const [busy, setBusy] = useState<'' | 'recommend' | 'search' | 'surprise'>('')
  const [err, setErr] = useState('')
  const [errCanWeb, setErrCanWeb] = useState(false)
  const [items, setItems] = useState<DiscoverItem[]>([])
  const [rawText, setRawText] = useState('')
  const [sources, setSources] = useState<Source[]>([])
  const [added, setAdded] = useState<Record<string, boolean>>({})
  const [lastMode, setLastMode] = useState<'recommend' | 'search' | 'surprise' | ''>('')
  const [lastEngine, setLastEngine] = useState<'web' | 'ai'>('web')

  const run = async (mode: 'recommend' | 'search' | 'surprise', engineOverride?: 'web' | 'ai') => {
    const useEng = engineOverride || engine
    if (mode === 'search' && !query.trim()) {
      setErr('لطفاً نام یا موضوع موردنظرت را بنویس.')
      setErrCanWeb(false)
      return
    }
    setBusy(mode)
    setErr('')
    setErrCanWeb(false)
    setLastMode(mode)
    setLastEngine(useEng)
    setRawText('')
    try {
      const targetKind: DiscoverKind = modeScope === 'book' ? 'book' : kind
      const endpoint = useEng === 'web' ? '/api/discover/web' : '/api/discover'
      let list: DiscoverItem[] = []
      let raw = ''
      let srcs: Source[] = []

      try {
        const r = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kind: targetKind,
            mode,
            query: query.trim(),
            mood,
            favorites: favorites.slice(0, 12),
            genres: genres.slice(0, 8),
          }),
        })
        const data = (await r.json().catch(() => ({}))) as {
          items?: DiscoverItem[]
          rawText?: string
          sources?: Source[]
          error?: string
        }
        if (!r.ok) {
          if (useEng === 'web') {
            const direct = await discoverWebDirect({ kind: targetKind, mode, query: query.trim(), mood })
            list = direct.items
            srcs = direct.sources
          } else {
            setItems([])
            setSources([])
            setErr(data.error || 'دریافت پیشنهاد انجام نشد.')
            setErrCanWeb(true)
            return
          }
        } else {
          list = Array.isArray(data.items) ? data.items : []
          raw = data.rawText || ''
          srcs = Array.isArray(data.sources) ? data.sources : []
        }
      } catch {
        if (useEng === 'web') {
          const direct = await discoverWebDirect({ kind: targetKind, mode, query: query.trim(), mood })
          list = direct.items
          srcs = direct.sources
        } else {
          setErr('ارتباط با سرور برقرار نشد. اینترنت یا اتصال را بررسی کن.')
          setErrCanWeb(true)
          return
        }
      }

      setItems(list)
      setRawText(raw)
      setSources(srcs)
      if (mode === 'surprise' && list.length) {
        blip(740)
        confetti()
      } else if (list.length) {
        blip(620)
      } else if (!raw) {
        setErr('نتیجه‌ای پیدا نشد؛ عبارت یا حال‌وهوای دیگری را امتحان کن.')
      }
    } catch {
      setErr('اتصال به سرویس‌های اینترنتی برقرار نشد. دوباره تلاش کن.')
      setErrCanWeb(useEng === 'ai')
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
      ? [['book', '📚 کتاب']]
      : [
          ['any', '✨ همه'],
          ['movie', '🎬 فیلم'],
          ['series', '📺 سریال'],
          ['anime', '🌸 انیمیشن / انیمه'],
        ]

  return (
    <div className={'aid-box' + (compact ? ' compact' : '')}>
      <div className="aid-head">
        <div>
          <h3>{modeScope === 'book' ? '✨ کشف و پیشنهاد شانسی کتاب' : '✨ پیشنهاد هوشمند و شانسی'}</h3>
          <small className="muted">
            {engine === 'web'
              ? 'جست‌وجوی زنده در IMDb / Cinemeta، AniList، TVMaze و Open Library با پوستر واقعی'
              : 'متصل به هوش مصنوعی و جست‌وجوی گوگل بر اساس سلیقهٔ شخصی تو'}
          </small>
        </div>
        <div className="aid-engine" role="group" aria-label="منبع جست‌وجو">
          <button
            type="button"
            className={engine === 'web' ? 'on' : ''}
            onClick={() => { setEngine('web'); setErr(''); blip(560) }}
          >
            🌐 اینترنت زنده
          </button>
          <button
            type="button"
            className={engine === 'ai' ? 'on' : ''}
            onClick={() => { setEngine('ai'); setErr(''); blip(640) }}
          >
            ✨ هوش مصنوعی
          </button>
        </div>
      </div>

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
              ? 'نام کتاب، نویسنده یا موضوع (فارسی یا انگلیسی)…'
              : 'نام فیلم، سریال یا انیمه (فارسی یا انگلیسی، مثلاً Interstellar یا شازده کوچولو)…'
          }
          enterKeyHint="search"
        />
      </form>

      <div className="aid-actions">
        <button
          type="button"
          className="aid-btn luck"
          disabled={!!busy}
          onClick={() => void run('surprise', 'web')}
        >
          {busy === 'surprise' ? '🎲 در حال چرخش…' : '🎲 پیشنهاد شانسی اینترنتی!'}
        </button>
        <button
          type="button"
          className="aid-btn pri"
          disabled={!!busy}
          onClick={() => void run('recommend')}
        >
          {busy === 'recommend' ? '⏳ در حال انتخاب…' : engine === 'ai' ? '✨ پیشنهاد برای سلیقهٔ من' : '🌟 برترین‌های اینترنت'}
        </button>
        <button
          type="button"
          className="aid-btn web"
          disabled={!!busy || !query.trim()}
          onClick={() => void run('search')}
        >
          {busy === 'search' ? '⏳ در حال جست‌وجو…' : '🔎 جست‌وجوی وب'}
        </button>
      </div>

      {busy && (
        <div className="aid-loading">
          <i className="aid-orb" />
          <span>
            {busy === 'surprise'
              ? 'در حال چرخاندن گردونهٔ اینترنت و پیدا کردن یک اثر باامتیاز بالا…'
              : 'در حال جست‌وجوی زنده در پایگاه‌های جهانی و دریافت پوسترها…'}
          </span>
        </div>
      )}

      {err && (
        <div className="aid-err">
          <span>⚠️ {err}</span>
          {errCanWeb && (
            <button
              type="button"
              className="aid-err-btn"
              onClick={() => {
                setEngine('web')
                void run(lastMode || 'surprise', 'web')
              }}
            >
              🌐 همین‌الان با اینترنت زنده امتحان کن
            </button>
          )}
        </div>
      )}

      {items.length > 0 && (
        <div className={'aid-grid' + (lastMode === 'surprise' ? ' surprise' : '')}>
          {items.map((it, idx) => {
            const key = it.title + '|' + it.year + '|' + it.kind
            const meta = KIND_META[it.kind] || KIND_META.movie
            const isAdded = !!added[key]
            return (
              <article
                className={'aid-card with-poster' + (lastMode === 'surprise' ? ' gold' : '')}
                key={key + '-' + idx}
                style={{ animationDelay: idx * 70 + 'ms' }}
              >
                {it.poster && (
                  <div className="aid-poster">
                    <img src={it.poster} alt={it.title} loading="lazy" referrerPolicy="no-referrer" />
                    <div className="aid-poster-fade" />
                    <span className="aid-kind-float">
                      {meta.icon} {meta.label}
                    </span>
                    {it.rating && <span className="aid-rate-float">⭐ {it.rating}</span>}
                  </div>
                )}
                <div className="aid-card-body">
                  {!it.poster && (
                    <div className="aid-top">
                      <span className="aid-kind">
                        {meta.icon} {meta.label}
                      </span>
                      {it.rating && <span className="aid-rate">⭐ {it.rating}</span>}
                    </div>
                  )}
                  <h4 className="aid-title">{it.title}</h4>
                  {it.originalTitle && it.originalTitle !== it.title && (
                    <small className="aid-orig" dir="ltr">
                      {it.originalTitle}
                    </small>
                  )}
                  <div className="aid-meta">
                    {it.author && <span>✍️ {it.author}</span>}
                    {it.year && <span>{fa(it.year)}</span>}
                    {it.genre && <span>{it.genre}</span>}
                    {it.kind === 'book' && it.pages > 0 && <span>{fa(it.pages)} صفحه</span>}
                    {(it.kind === 'series' || it.kind === 'anime') && it.total > 0 && (
                      <span>{fa(it.total)} قسمت</span>
                    )}
                    {it.source && <span className="aid-src-tag">{it.source}</span>}
                  </div>
                  {it.blurb && <p className="aid-blurb">{it.blurb}</p>}
                  {it.why && <p className="aid-why">💡 {it.why}</p>}
                  <div className="aid-card-foot">
                    <button
                      type="button"
                      className={'aid-add' + (isAdded ? ' done' : '')}
                      disabled={isAdded}
                      onClick={() => pick(it)}
                    >
                      {isAdded
                        ? '✓ اضافه شد'
                        : modeScope === 'book'
                          ? '＋ افزودن به کتابخانه'
                          : '＋ افزودن به LUNARFLIX'}
                    </button>
                    {it.url && (
                      <a className="aid-ext" href={it.url} target="_blank" rel="noopener noreferrer" aria-label="مشاهده منبع">
                        ↗
                      </a>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {rawText && !items.length && <div className="aid-raw">{rawText}</div>}

      {sources.length > 0 && (
        <div className="aid-sources">
          <small>
            {lastEngine === 'web' ? '🌐 منابع زندهٔ اینترنت:' : '🌐 منابع جست‌وجوی گوگل:'}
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
