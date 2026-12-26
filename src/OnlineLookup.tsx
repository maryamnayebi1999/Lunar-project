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
  const [res, setRes] = useState<Res[] | null>(null)
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')

  const run = async (overrideMode?: SourceMode) => {
    const v = q.trim()
    if (!v) return
    const m = overrideMode || srcMode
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
            : await searchBeauty(v)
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

  return (
    <div className="olk">
      <div className="olh">
        <b>
          جست‌وجوی سریع {kind === 'book' ? 'کتاب' : kind === 'movie' ? 'فیلم و سریال' : 'محصول آرایشی'}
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
          <small className="muted">منابع آزاد وب</small>
        )}
      </div>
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
              ? 'نام کتاب یا نویسنده (فارسی یا انگلیسی، مثلاً شازده کوچولو)'
              : kind === 'movie'
                ? 'نام فیلم یا سریال (فارسی یا انگلیسی، مثلاً میان‌ستاره‌ای یا جدایی نادر)'
                : 'نام و برند محصول (انگلیسی)'
          }
          enterKeyHint="search"
        />
        <button type="submit" disabled={!q.trim() || busy === 's'}>
          {busy === 's' ? '…' : 'جست‌وجو'}
        </button>
      </form>
      {err && <small className="olerr">{err}</small>}
      {res && res.length > 0 && (
        <div className="olres">
          {res.map((r) => (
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
