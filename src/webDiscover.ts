import type { DiscoverItem, DiscoverKind } from './AiDiscover'

type Source = { url: string; title: string }

const GENRE_MAP_FA: Record<string, string> = {
  drama: 'درام',
  comedy: 'کمدی',
  romance: 'عاشقانه',
  action: 'اکشن',
  adventure: 'اکشن',
  fantasy: 'فانتزی',
  'sci-fi': 'علمی‌تخیلی',
  'science fiction': 'علمی‌تخیلی',
  horror: 'ترسناک',
  animation: 'انیمیشن',
  anime: 'انیمیشن',
  documentary: 'مستند',
  crime: 'جنایی',
  mystery: 'جنایی',
  thriller: 'جنایی',
  psychological: 'روانشناسی',
  history: 'تاریخ',
  fiction: 'رمان',
  literature: 'رمان',
  science: 'علمی',
  kids: 'انیمیشن',
  family: 'درام',
  supernatural: 'فانتزی',
  'slice of life': 'درام',
}

function mapGenreFa(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback
  const low = raw.toLowerCase()
  for (const [k, v] of Object.entries(GENRE_MAP_FA)) {
    if (low.includes(k)) return v
  }
  return fallback
}

function stripHtml(text: unknown, maxLen = 260): string {
  return String(text || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen)
}

function moodToMovieGenre(mood: string): string {
  if (/آرام|حال‌خوب/.test(mood)) return 'Comedy'
  if (/هیجان/.test(mood)) return 'Action'
  if (/عمیق|تأمل/.test(mood)) return 'Drama'
  if (/فانتزی|جادو/.test(mood)) return 'Fantasy'
  if (/عاشقانه/.test(mood)) return 'Romance'
  if (/رازآلود|جنایی/.test(mood)) return 'Mystery'
  return ''
}

function moodToAnimeGenre(mood: string): string {
  if (/آرام|حال‌خوب/.test(mood)) return 'Slice of Life'
  if (/هیجان/.test(mood)) return 'Action'
  if (/عمیق|تأمل/.test(mood)) return 'Drama'
  if (/فانتزی|جادو/.test(mood)) return 'Fantasy'
  if (/عاشقانه/.test(mood)) return 'Romance'
  if (/رازآلود|جنایی/.test(mood)) return 'Mystery'
  return ''
}

function moodToSeriesTerm(mood: string): string {
  if (/آرام|حال‌خوب/.test(mood)) return 'comedy'
  if (/هیجان/.test(mood)) return 'action'
  if (/عمیق|تأمل/.test(mood)) return 'drama'
  if (/فانتزی|جادو/.test(mood)) return 'fantasy'
  if (/عاشقانه/.test(mood)) return 'romance'
  if (/رازآلود|جنایی/.test(mood)) return 'mystery'
  return ''
}

function moodToSubject(mood: string): string {
  if (/آرام|حال‌خوب/.test(mood)) return 'cozy_mystery'
  if (/هیجان/.test(mood)) return 'adventure'
  if (/عمیق|تأمل/.test(mood)) return 'philosophy'
  if (/فانتزی|جادو/.test(mood)) return 'fantasy'
  if (/عاشقانه/.test(mood)) return 'romance'
  if (/رازآلود|جنایی/.test(mood)) return 'mystery'
  return ['fantasy', 'science_fiction', 'classic_literature', 'psychology', 'fiction', 'history'][
    Math.floor(Math.random() * 6)
  ]
}

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

async function fetchJson(url: string, init?: RequestInit, ms = 7500): Promise<unknown> {
  const ac = new AbortController()
  const t = window.setTimeout(() => ac.abort(), ms)
  try {
    const r = await fetch(url, { ...init, signal: ac.signal })
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return await r.json()
  } finally {
    window.clearTimeout(t)
  }
}

async function resolvePersianQuery(query: string): Promise<string> {
  const q = query.trim()
  if (!q || !/[\u0600-\u06FF]/.test(q)) return q
  try {
    const d = (await fetchJson(
      `https://fa.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrlimit=1&prop=langlinks&lllang=en&format=json&origin=*`,
      undefined,
      4500
    )) as { query?: { pages?: Record<string, { langlinks?: Array<{ '*': string }> }> } }
    const p = Object.values(d?.query?.pages || {})[0]
    const en = p?.langlinks?.[0]?.['*']
    if (en) return en.replace(/\s*\([^)]*\)\s*$/, '').trim() || q
  } catch {
    // Keep original query
  }
  return q
}

type CinemetaMovie = {
  id?: string
  imdb_id?: string
  name?: string
  releaseInfo?: string
  year?: string
  imdbRating?: string
  genres?: string[]
  genre?: string[]
  director?: string[]
  description?: string
  awards?: string
  poster?: string
}

function mapMovie(m: CinemetaMovie, isSearch: boolean): DiscoverItem {
  const id = m.imdb_id || m.id || ''
  const genres = m.genres || m.genre || []
  return {
    title: String(m.name || ''),
    originalTitle: '',
    kind: 'movie',
    author: (m.director || []).slice(0, 2).join('، '),
    year: String(m.year || m.releaseInfo || '').slice(0, 4),
    genre: mapGenreFa(genres[0], 'درام'),
    rating: m.imdbRating ? `${m.imdbRating}/10 IMDb` : '',
    pages: 0,
    total: 0,
    blurb: stripHtml(m.description, 250),
    why: m.awards
      ? m.awards.slice(0, 120)
      : isSearch
        ? 'یافت‌شده به‌صورت زنده از پایگاه IMDb / Cinemeta'
        : m.imdbRating
          ? `فیلم تحسین‌شده با امتیاز ${m.imdbRating} در IMDb`
          : 'انتخاب‌شده به‌صورت زنده از برترین‌های IMDb / Cinemeta',
    poster: /^tt\d+$/.test(id) ? `https://images.metahub.space/poster/medium/${id}/img` : m.poster || undefined,
    url: /^tt\d+$/.test(id) ? `https://www.imdb.com/title/${id}/` : undefined,
    source: 'IMDb / Cinemeta',
  }
}

async function discoverMoviesDirect(query: string, mode: string, mood: string): Promise<DiscoverItem[]> {
  const isSearch = mode === 'search' && query.length > 0
  const limit = mode === 'surprise' ? 2 : 5
  try {
    if (isSearch) {
      const data = (await fetchJson(
        `https://v3-cinemeta.strem.io/catalog/movie/top/search=${encodeURIComponent(query)}.json`
      )) as { metas?: CinemetaMovie[] }
      const hits = (data?.metas || []).filter((m) => m.name && (m.id || m.imdb_id)).slice(0, 5)
      if (hits.length) {
        const enriched = await Promise.all(
          hits.map(async (h) => {
            const id = h.imdb_id || h.id || ''
            if (!/^tt\d+$/.test(id)) return h
            try {
              const det = (await fetchJson(`https://v3-cinemeta.strem.io/meta/movie/${id}.json`, undefined, 4000)) as {
                meta?: CinemetaMovie
              }
              return det?.meta ? { ...h, ...det.meta } : h
            } catch {
              return h
            }
          })
        )
        return enriched.map((m) => mapMovie(m, true)).filter((x) => x.title.length > 0)
      }
    } else {
      const genre = moodToMovieGenre(mood)
      const url = genre
        ? `https://cinemeta-catalogs.strem.io/top/catalog/movie/top/genre=${encodeURIComponent(genre)}.json`
        : 'https://cinemeta-catalogs.strem.io/top/catalog/movie/top.json'
      const data = (await fetchJson(url)) as { metas?: CinemetaMovie[] }
      let rows = (data?.metas || []).filter((m) => m.name && (m.id || m.imdb_id))
      const rated = rows.filter((m) => parseFloat(m.imdbRating || '0') >= 7.2)
      if (rated.length >= limit) rows = rated
      if (rows.length) return shuffle(rows).slice(0, limit).map((m) => mapMovie(m, false))
    }
  } catch {
    // Fall back to iTunes Top RSS
  }

  const rss = (await fetchJson('https://itunes.apple.com/us/rss/topmovies/limit=25/json')) as {
    feed?: {
      entry?: Array<{
        'im:name'?: { label?: string }
        'im:artist'?: { label?: string }
        'im:releaseDate'?: { label?: string }
        'im:image'?: Array<{ label?: string }>
        category?: { attributes?: { label?: string } }
        summary?: { label?: string }
        id?: { label?: string }
      }>
    }
  }
  const entries = (rss?.feed?.entry || []).filter((e) => e['im:name']?.label)
  return shuffle(entries).slice(0, limit).map((e) => {
    const imgs = e['im:image'] || []
    const best = imgs[imgs.length - 1]?.label
    return {
      title: String(e['im:name']?.label || ''),
      originalTitle: '',
      kind: 'movie' as const,
      author: e['im:artist']?.label || '',
      year: String(e['im:releaseDate']?.label || '').slice(0, 4),
      genre: mapGenreFa(e.category?.attributes?.label, 'درام'),
      rating: e.category?.attributes?.label || 'Top Chart',
      pages: 0,
      total: 0,
      blurb: stripHtml(e.summary?.label, 250),
      why: 'از فیلم‌های محبوب روز در جدول جهانی iTunes',
      poster: best ? best.replace(/\d+x\d+bb/, '600x600bb') : undefined,
      url: e.id?.label || undefined,
      source: 'iTunes Top',
    }
  })
}

async function discoverSeriesDirect(query: string, mode: string, mood: string): Promise<DiscoverItem[]> {
  const isSearch = mode === 'search' && query.length > 0
  if (isSearch) {
    const data = (await fetchJson(
      `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query)}`
    )) as Array<{ show?: Record<string, any> }>
    return (data || []).slice(0, 6).map((row) => {
      const s = row.show || {}
      return {
        title: String(s.name || ''),
        originalTitle: '',
        kind: 'series' as const,
        author: s.network?.name || '',
        year: String(s.premiered || '').slice(0, 4),
        genre: mapGenreFa((s.genres || [])[0], 'درام'),
        rating: s.rating?.average ? `${s.rating.average}/10 TVMaze` : '',
        pages: 0,
        total: 0,
        blurb: stripHtml(s.summary, 240),
        why: 'یافت‌شده به‌صورت زنده از پایگاه دادهٔ TVMaze',
        poster: String(s.image?.original || s.image?.medium || '').replace(/^http:\/\//, 'https://') || undefined,
        url: s.url || undefined,
        source: 'TVMaze',
      }
    }).filter((x) => x.title.length > 0)
  }

  const page = Math.floor(Math.random() * 6)
  const data = (await fetchJson(`https://api.tvmaze.com/shows?page=${page}`)) as Array<Record<string, any>>
  const term = moodToSeriesTerm(mood)
  let filtered = (data || []).filter((s) => (s.rating?.average || 0) >= 7.8 && s.image?.medium)
  if (term) {
    const byMood = filtered.filter((s) => (s.genres || []).some((g: string) => g.toLowerCase().includes(term)))
    if (byMood.length >= 2) filtered = byMood
  }
  if (filtered.length < 3) filtered = (data || []).filter((s) => (s.rating?.average || 0) >= 7 && s.image?.medium)
  return shuffle(filtered).slice(0, mode === 'surprise' ? 2 : 5).map((s) => ({
    title: String(s.name || ''),
    originalTitle: '',
    kind: 'series' as const,
    author: s.network?.name || '',
    year: String(s.premiered || '').slice(0, 4),
    genre: mapGenreFa((s.genres || [])[0], 'درام'),
    rating: s.rating?.average ? `${s.rating.average}/10 TVMaze` : '',
    pages: 0,
    total: 0,
    blurb: stripHtml(s.summary, 240),
    why: s.rating?.average ? `سریال تحسین‌شده با امتیاز ${s.rating.average} در TVMaze` : 'پیشنهاد زنده از TVMaze',
    poster: String(s.image?.original || s.image?.medium || '').replace(/^http:\/\//, 'https://') || undefined,
    url: s.url || undefined,
    source: 'TVMaze',
  }))
}

async function discoverAnimeDirect(query: string, mode: string, mood: string): Promise<DiscoverItem[]> {
  const isSearch = mode === 'search' && query.length > 0
  const genre = isSearch ? '' : moodToAnimeGenre(mood)
  const page = isSearch ? 1 : 1 + Math.floor(Math.random() * (genre ? 3 : 5))
  const gql = isSearch
    ? `query ($search: String) { Page(page: 1, perPage: 8) { media(type: ANIME, search: $search, sort: [SCORE_DESC, POPULARITY_DESC], isAdult: false) { title { english romaji } averageScore episodes seasonYear genres description(asHtml: false) coverImage { extraLarge large } siteUrl studios(isMain: true) { nodes { name } } } } }`
    : genre
      ? `query ($page: Int, $genre: String) { Page(page: $page, perPage: 16) { media(type: ANIME, genre: $genre, averageScore_greater: 74, sort: [SCORE_DESC, POPULARITY_DESC], isAdult: false) { title { english romaji } averageScore episodes seasonYear genres description(asHtml: false) coverImage { extraLarge large } siteUrl studios(isMain: true) { nodes { name } } } } }`
      : `query ($page: Int) { Page(page: $page, perPage: 16) { media(type: ANIME, averageScore_greater: 78, sort: [SCORE_DESC, POPULARITY_DESC], isAdult: false) { title { english romaji } averageScore episodes seasonYear genres description(asHtml: false) coverImage { extraLarge large } siteUrl studios(isMain: true) { nodes { name } } } } }`
  const variables = isSearch ? { search: query } : genre ? { page, genre } : { page }
  const data = (await fetchJson('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query: gql, variables }),
  })) as { data?: { Page?: { media?: Array<Record<string, any>> } } }
  const rows = data?.data?.Page?.media || []
  const pool = isSearch ? rows : shuffle(rows)
  return pool.slice(0, mode === 'surprise' ? 2 : 5).map((m) => {
    const t = m.title?.english || m.title?.romaji || ''
    const orig = m.title?.romaji || ''
    return {
      title: t,
      originalTitle: orig && orig !== t ? orig : '',
      kind: 'anime' as const,
      author: m.studios?.nodes?.[0]?.name || '',
      year: m.seasonYear ? String(m.seasonYear) : '',
      genre: mapGenreFa((m.genres || []).join(' '), 'انیمیشن'),
      rating: m.averageScore ? `${(m.averageScore / 10).toFixed(1)}/10 AniList` : '',
      pages: 0,
      total: m.episodes && m.episodes > 0 ? m.episodes : 0,
      blurb: stripHtml(m.description, 240),
      why: m.averageScore ? `امتیاز بالای ${m.averageScore}٪ در AniList` : 'انتخاب‌شده به‌صورت زنده از AniList',
      poster: m.coverImage?.extraLarge || m.coverImage?.large || undefined,
      url: m.siteUrl || undefined,
      source: 'AniList',
    }
  }).filter((x) => x.title.length > 0)
}

async function discoverBooksDirect(query: string, mode: string, mood: string): Promise<DiscoverItem[]> {
  const isSearch = mode === 'search' && query.length > 0
  if (isSearch) {
    const data = (await fetchJson(
      `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=12&fields=key,title,author_name,first_publish_year,number_of_pages_median,cover_i,subject,ratings_average`
    )) as { docs?: Array<Record<string, any>> }
    return (data?.docs || []).slice(0, 6).map((d) => ({
      title: String(d.title || ''),
      originalTitle: '',
      kind: 'book' as const,
      author: (d.author_name || []).slice(0, 2).join('، '),
      year: d.first_publish_year ? String(d.first_publish_year) : '',
      genre: mapGenreFa((d.subject || [])[0], 'رمان'),
      rating: d.ratings_average ? `${Number(d.ratings_average).toFixed(1)}/5 OpenLibrary` : '',
      pages: d.number_of_pages_median || 0,
      total: 0,
      blurb: d.subject?.length ? `موضوع‌ها: ${d.subject.slice(0, 4).join(' · ')}` : '',
      why: 'یافت‌شده به‌صورت زنده از کتابخانهٔ جهانی Open Library',
      poster: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : undefined,
      url: d.key ? `https://openlibrary.org${d.key}` : undefined,
      source: 'Open Library',
    })).filter((x) => x.title.length > 0)
  }

  const subject = moodToSubject(mood)
  const load = async (offset: number) => {
    const d = (await fetchJson(
      `https://openlibrary.org/subjects/${encodeURIComponent(subject)}.json?limit=18&offset=${offset}`
    )) as { works?: Array<Record<string, any>> }
    return (d?.works || []).filter((w) => w.title)
  }
  let works = await load(Math.floor(Math.random() * 40))
  const withCovers = works.filter((w) => w.cover_id)
  if (withCovers.length >= 2) works = withCovers
  if (!works.length) works = await load(0)

  return shuffle(works).slice(0, mode === 'surprise' ? 2 : 5).map((w) => ({
    title: String(w.title || ''),
    originalTitle: '',
    kind: 'book' as const,
    author: (w.authors || []).map((a: { name?: string }) => a.name).filter(Boolean).slice(0, 2).join('، '),
    year: w.first_publish_year ? String(w.first_publish_year) : '',
    genre: mapGenreFa(subject, 'رمان'),
    rating: '',
    pages: 0,
    total: 0,
    blurb: w.subject?.length ? `محبوب در موضوع: ${w.subject.slice(0, 3).join(' · ')}` : `از مجموعهٔ برگزیدهٔ ${subject.replace('_', ' ')}`,
    why: 'پیشنهاد شانسی زنده از آرشیو جهانی Open Library',
    poster: w.cover_id ? `https://covers.openlibrary.org/b/id/${w.cover_id}-L.jpg` : undefined,
    url: w.key ? `https://openlibrary.org${w.key}` : undefined,
    source: 'Open Library',
  }))
}

export async function discoverWebDirect(opts: {
  kind: DiscoverKind
  mode: 'recommend' | 'search' | 'surprise'
  query: string
  mood: string
}): Promise<{ items: DiscoverItem[]; sources: Source[] }> {
  const q = opts.mode === 'search' ? await resolvePersianQuery(opts.query) : opts.query.trim()
  let items: DiscoverItem[] = []
  if (opts.kind === 'book') {
    items = await discoverBooksDirect(q, opts.mode, opts.mood)
  } else if (opts.kind === 'anime') {
    items = await discoverAnimeDirect(q, opts.mode, opts.mood)
  } else if (opts.kind === 'series') {
    items = await discoverSeriesDirect(q, opts.mode, opts.mood)
  } else if (opts.kind === 'movie') {
    items = await discoverMoviesDirect(q, opts.mode, opts.mood)
  } else {
    const res = await Promise.allSettled([
      discoverMoviesDirect(q, opts.mode, opts.mood),
      discoverSeriesDirect(q, opts.mode, opts.mood),
      discoverAnimeDirect(q, opts.mode, opts.mood),
    ])
    const merged: DiscoverItem[] = []
    for (const r of res) {
      if (r.status === 'fulfilled') merged.push(...r.value)
    }
    items = opts.mode === 'surprise' ? shuffle(merged).slice(0, 3) : shuffle(merged).slice(0, 6)
  }

  const sources: Source[] = []
  const seen = new Set<string>()
  for (const it of items) {
    if (it.url && !seen.has(it.url)) {
      seen.add(it.url)
      sources.push({ url: it.url, title: `${it.source || 'Web'}: ${it.title}` })
    }
  }
  return { items, sources: sources.slice(0, 6) }
}
