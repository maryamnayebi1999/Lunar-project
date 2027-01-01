import { useState } from 'react'
import {
  Res,
  SourceMode,
  loadKeys,
  searchBeautyEnhanced,
  searchBooks,
  searchMovies,
  toData,
} from './online'
import { getProxyImageUrl } from './beautyImageSearch'
import type { BeautySearchSourceId, BeautySourceCitation } from './beautySearchUtils'

const BEAUTY_SOURCE_CHIPS: Array<{ id: BeautySearchSourceId; label: string }> = [
  { id: 'all', label: 'همه منابع' },
  { id: 'catalog', label: 'بانک تخصصی' },
  { id: 'ai', label: 'هوش مصنوعی' },
  { id: 'obf', label: 'Open Beauty Facts' },
  { id: 'wiki_fa', label: 'ویکی‌پدیا فارسی' },
  { id: 'wiki_en', label: 'ویکی‌پدیا انگلیسی' },
  { id: 'makeup', label: 'Makeup API' },
]

export default function OnlineLookup({
  kind,
  onPick,
}: {
  kind: 'book' | 'movie' | 'beauty'
  onPick: (r: Res) => void
}) {
  const [q, setQ] = useState('')
  const [srcMode, setSrcMode] = useState<SourceMode>('all')
  const [beautyOrigin, setBeautyOrigin] = useState<'all' | 'iran' | 'intl'>('all')
  const [beautySrc, setBeautySrc] = useState<BeautySearchSourceId>('all')
  const [aiAuto, setAiAuto] = useState(false)
  const [aiSummary, setAiSummary] = useState('')
  const [aiNote, setAiNote] = useState('')
  const [aiSources, setAiSources] = useState<BeautySourceCitation[]>([])
  const [sourceStats, setSourceStats] = useState<Record<string, number>>({})
  const [mediaFilter, setMediaFilter] = useState<'all' | 'movie' | 'series' | 'anime'>('all')
  const [res, setRes] = useState<Res[] | null>(null)
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')

  const run = async (opts?: {
    overrideMode?: SourceMode
    overrideOrigin?: 'all' | 'iran' | 'intl'
    overrideBeautySrc?: BeautySearchSourceId
    forceAi?: boolean
  }) => {
    const v = q.trim()
    if (!v && kind !== 'beauty') return
    const m = opts?.overrideMode || srcMode
    const org = opts?.overrideOrigin || beautyOrigin
    const bSrc = opts?.overrideBeautySrc || beautySrc
    const useAi = kind === 'beauty' && (opts?.forceAi || aiAuto || bSrc === 'ai')

    setBusy(useAi ? 'ai' : 's')
    setErr('')
    setRes(null)
    setAiSummary('')
    setAiNote('')
    setAiSources([])
    if (!opts?.overrideBeautySrc) setSourceStats({})

    try {
      if (kind === 'beauty') {
        const out = await searchBeautyEnhanced(v, org, {
          includeAi: useAi,
          sourceFilter: bSrc,
        })
        setRes(out.items)
        setAiSummary(out.aiSummary || '')
        setAiNote(out.aiNote || '')
        setAiSources(out.sources || [])
        setSourceStats(out.sourceStats || {})
        if (!out.items.length) {
          setErr('چیزی پیدا نشد؛ نام فارسی یا انگلیسی را کامل‌تر بنویس یا دکمهٔ «هوش مصنوعی + وب» را بزن.')
        }
      } else {
        const keys = loadKeys()
        const r =
          kind === 'book'
            ? await searchBooks(v, keys, m)
            : await searchMovies(v, keys, m)
        setRes(r)
        if (!r.length) setErr('چیزی پیدا نشد؛ نام فارسی یا انگلیسی را کامل‌تر بنویس یا منبع را تغییر بده.')
      }
    } catch {
      setErr('اتصال به اینترنت یا سرویس برقرار نشد.')
    } finally {
      setBusy('')
    }
  }

  const pick = async (r: Res) => {
    setBusy(r.id)
    const cover = await toData(r.cover)
    onPick({ ...r, cover })
    setBusy('')
    setRes(null)
    setQ('')
  }

  const visibleRes =
    kind === 'movie' && res
      ? res.filter((r) => {
          if (mediaFilter === 'all') return true
          if (mediaFilter === 'anime') return /انیمه|AniList|Kitsu/.test(r.src) || r.genre === 'انیمیشن'
          if (mediaFilter === 'series') return r.kind === 'series'
          return r.kind !== 'series'
        })
      : res

  const hasAnyStats = Object.values(sourceStats).some((n) => n > 0)

  return (
    <div className="olk" data-kind={kind}>
      <div className="olh">
        <b>
          جست‌وجوی سریع {kind === 'book' ? 'کتاب' : kind === 'movie' ? 'فیلم، سریال و انیمه' : 'محصول پوستی و آرایشی'}
        </b>
        {kind !== 'beauty' ? (
          <div className="ol-src-sw" role="group" aria-label="منبع جست‌وجو">
            {(
              [
                ['all', 'همه'],
                ['fa', 'منبع فارسی'],
                ['global', 'جهانی'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                className={srcMode === k ? 'on' : ''}
                onClick={() => {
                  setSrcMode(k)
                  if (q.trim()) void run({ overrideMode: k })
                }}
              >
                {lbl}
              </button>
            ))}
          </div>
        ) : (
          <div className="ol-src-sw" role="group" aria-label="مبدا محصول">
            {(
              [
                ['all', 'همه'],
                ['iran', 'ایرانی'],
                ['intl', 'خارجی'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                className={beautyOrigin === k ? 'on' : ''}
                onClick={() => {
                  setBeautyOrigin(k)
                  void run({ overrideOrigin: k })
                }}
              >
                {lbl}
              </button>
            ))}
          </div>
        )}
      </div>

      {kind === 'beauty' && (
        <div className="ol-b-sources" role="group" aria-label="فیلتر منابع جست‌وجوی محصولات پوستی">
          {BEAUTY_SOURCE_CHIPS.map((chip) => {
            const count =
              chip.id === 'all'
                ? Object.values(sourceStats).reduce((a, b) => a + b, 0)
                : sourceStats[chip.id] || 0
            return (
              <button
                key={chip.id}
                type="button"
                className={'ol-b-chip' + (beautySrc === chip.id ? ' on' : '') + (chip.id === 'ai' ? ' ai' : '')}
                onClick={() => {
                  setBeautySrc(chip.id)
                  if (res !== null || q.trim() || chip.id === 'catalog') {
                    void run({ overrideBeautySrc: chip.id, forceAi: chip.id === 'ai' && Boolean(q.trim()) })
                  }
                }}
              >
                <span>{chip.id === 'ai' ? '✨ ' : ''}{chip.label}</span>
                {hasAnyStats && count > 0 && <em>{count}</em>}
              </button>
            )
          })}
        </div>
      )}

      {kind === 'movie' && (
        <div className="ol-src-sw" style={{ marginBottom: 8 }} role="group" aria-label="فیلتر نوع اثر">
          {(
            [
              ['all', 'همه'],
              ['movie', 'فیلم'],
              ['series', 'سریال'],
              ['anime', 'انیمه'],
            ] as const
          ).map(([k, lbl]) => (
            <button key={k} type="button" className={mediaFilter === k ? 'on' : ''} onClick={() => setMediaFilter(k)}>
              {lbl}
            </button>
          ))}
        </div>
      )}

      <form
        className="olf"
        onSubmit={(e) => {
          e.preventDefault()
          void run()
        }}
      >
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={
            kind === 'book'
              ? 'نام کتاب یا نویسنده (فارسی یا انگلیسی — با ترجمه خودکار)'
              : kind === 'movie'
                ? 'نام فیلم، سریال یا انیمه (فارسی یا انگلیسی — مثلاً حمله به تایتان)'
                : 'نام محصول، برند یا اکتیو (مثلاً سرم نیاسینامید، ضدآفتاب لافارر، رژ لب)'
          }
          enterKeyHint="search"
          aria-label="عبارت جست‌وجو"
        />
        <button type="submit" disabled={(kind !== 'beauty' && !q.trim()) || busy === 's' || busy === 'ai'}>
          {busy === 's' ? '…' : 'جست‌وجو'}
        </button>
        {kind === 'beauty' && (
          <button
            type="button"
            className="ol-ai-btn"
            disabled={!q.trim() || busy === 's' || busy === 'ai'}
            onClick={() => void run({ forceAi: true })}
            title="جست‌وجوی هم‌زمان در منابع وب و هوش مصنوعی"
          >
            {busy === 'ai' ? '⏳ AI…' : '✨ هوش مصنوعی + وب'}
          </button>
        )}
      </form>

      {kind === 'beauty' && (
        <div className="ol-b-meta">
          <label className="ol-ai-toggle">
            <input type="checkbox" checked={aiAuto} onChange={(e) => setAiAuto(e.target.checked)} />
            <span>اتصال خودکار به هوش مصنوعی در هر جست‌وجو</span>
          </label>
          <small className="muted">۶ منبع: بانک تخصصی، هوش مصنوعی + وب، Open Beauty Facts، ویکی‌پدیا فارسی/انگلیسی، Makeup API</small>
        </div>
      )}

      {busy === 'ai' && (
        <div className="ol-ai-loading">
          <span>در حال جست‌وجو در منابع تخصصی، ویکی‌پدیا، Open Beauty Facts و هوش مصنوعی…</span>
        </div>
      )}

      {aiNote && <small className="ol-ai-note">ℹ️ {aiNote}</small>}

      {aiSummary && (
        <div className="ol-ai-summary">
          <b>✨ جمع‌بندی هوشمند</b>
          <p>{aiSummary}</p>
          {aiSources.length > 0 && (
            <div className="ol-ai-cites">
              {aiSources.map((s) => (
                <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.title || s.url}
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {err && <small className="olerr">{err}</small>}

      {visibleRes && visibleRes.length > 0 && (
        <div className="olres" data-testid="lookup-results">
          {visibleRes.map((r) => (
            <div className={'olc' + (r.aiPowered ? ' ai-hit' : '')} key={r.id}>
              {r.cover ? (
                <img
                  src={kind === 'beauty' ? getProxyImageUrl(r.cover) : r.cover}
                  alt={r.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    if (r.cover && e.currentTarget.src !== r.cover) e.currentTarget.src = r.cover
                  }}
                />
              ) : (
                <span className="olno">{kind === 'book' ? '📕' : kind === 'movie' ? '🎬' : '🧴'}</span>
              )}
              <div className="olt">
                <b>{r.title}</b>
                <small>{[r.sub, r.genre, r.year, r.pages ? r.pages + ' ص' : ''].filter(Boolean).join(' · ')}</small>
                {kind === 'beauty' && (r.desc || r.why) && (
                  <small className="ol-desc">{(r.why || r.desc || '').slice(0, 120)}</small>
                )}
                <div className="ol-badges">
                  <span className={'ol-badge' + (r.aiPowered ? ' ai' : r.sourceId === 'catalog' ? ' cat' : '')}>
                    {r.aiPowered ? '✨ ' : ''}
                    {r.src}
                  </span>
                  {r.origin && (
                    <span className="ol-badge org">{r.origin === 'iran' ? '🇮🇷 ایرانی' : '🌍 خارجی'}</span>
                  )}
                  {r.url && (
                    <a
                      className="ol-ext"
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="مشاهده منبع"
                    >
                      منبع ↗
                    </a>
                  )}
                </div>
              </div>
              <button type="button" onClick={() => void pick(r)} disabled={!!busy}>
                {busy === r.id ? '…' : 'انتخاب'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
