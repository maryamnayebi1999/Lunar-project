import { useState } from 'react'
import { Res, SourceMode, loadKeys, searchBooks, searchMovies, searchBeauty, toData } from './online'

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
  const [mediaFilter, setMediaFilter] = useState<'all' | 'movie' | 'series' | 'anime'>('all')
  const [res, setRes] = useState<Res[] | null>(null)
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')

  const run = async (overrideMode?: SourceMode, overrideOrigin?: 'all' | 'iran' | 'intl') => {
    const v = q.trim()
    if (!v && kind !== 'beauty') return
    const m = overrideMode || srcMode
    const org = overrideOrigin || beautyOrigin
    setBusy('s')
    setErr('')
    setRes(null)
    try {
      const keys = loadKeys()
      const r =
        kind === 'book'
          ? await searchBooks(v, keys, m)
          : kind === 'movie'
            ? await searchMovies(v, keys, m)
            : await searchBeauty(v, org)
      setRes(r)
      if (!r.length) setErr('چیزی پیدا نشد؛ نام فارسی یا انگلیسی را کامل‌تر بنویس یا منبع را تغییر بده.')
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

  return (
    <div className="olk">
      <div className="olh">
        <b>
          جست‌وجوی سریع {kind === 'book' ? 'کتاب' : kind === 'movie' ? 'فیلم، سریال و انیمه' : 'محصول آرایشی'}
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
                  if (q.trim()) void run(k)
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
                  void run(undefined, k)
                }}
              >
                {lbl}
              </button>
            ))}
          </div>
        )}
      </div>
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
                : 'نام محصول یا برند (فارسی یا انگلیسی — مثلاً ضدآفتاب لافارر، سرم نیاسینامید)'
          }
          enterKeyHint="search"
        />
        <button type="submit" disabled={(kind !== 'beauty' && !q.trim()) || busy === 's'}>
          {busy === 's' ? '…' : 'جست‌وجو'}
        </button>
      </form>
      {err && <small className="olerr">{err}</small>}
      {visibleRes && visibleRes.length > 0 && (
        <div className="olres">
          {visibleRes.map((r) => (
            <div className="olc" key={r.id}>
              {r.cover ? (
                <img src={r.cover} alt={r.title} loading="lazy" referrerPolicy="no-referrer" />
              ) : (
                <span className="olno">{kind === 'book' ? '📕' : kind === 'movie' ? '🎬' : '🧴'}</span>
              )}
              <div className="olt">
                <b>{r.title}</b>
                <small>{[r.sub, r.year, r.pages ? r.pages + ' ص' : ''].filter(Boolean).join(' · ')}</small>
                <small className="muted">
                  {[r.src, r.hasPersian ? 'فارسی' : ''].filter(Boolean).join(' · ')}
                </small>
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
