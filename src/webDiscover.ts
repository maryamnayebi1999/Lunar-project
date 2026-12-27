import type { DiscoverItem, DiscoverKind } from './AiDiscover'
import {
  CATEGORY_GBOOKS_QUERY,
  CATEGORY_WIKI_QUERY,
  dedupeMediaResults,
  hasPersian,
  pickCuratedPersianBooks,
  resolvePersianToEnglish,
  searchGoogleBooksPersian,
  searchPersianWikipediaBooks,
  searchPersianWikipediaMovies,
} from './persianMedia'
import {
  filterExcludedItems,
  isMostlyEnglish,
  translateBatchToPersian,
  translateTextToEnglish,
} from './translate'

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

function categoryToSubject(category: string, mood: string): string {
  if (category === 'فانتزی') return 'fantasy'
  if (category === 'روانشناسی') return 'psychology'
  if (category === 'تاریخ') return 'history'
  if (category === 'علمی') return 'science'
  if (category === 'فلسفه') return 'philosophy'
  if (category === 'شعر') return 'poetry'
  if (category === 'جنایی و معمایی') return 'mystery'
  if (category === 'کلاسیک') return 'classic_literature'
  if (category === 'کودک') return 'children'
  if (category === 'هنر') return 'art'
  if (category === 'آشپزی') return 'cooking'
  if (category === 'مذهبی') return 'religion'
  if (category === 'توسعهٔ فردی') return 'self-help'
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

async function fetchPersianMoviesDiscover(rawQuery: string, mode: string, kindFilter: DiscoverKind): Promise<DiscoverItem[]> {
  const q = rawQuery.trim() || (kindFilter === 'series' ? 'سریال ایرانی برتر' : kindFilter === 'anime' ? 'انیمیشن محبوب' : 'فیلم برگزیده اسکار')
  try {
    const hits = await searchPersianWikipediaMovies(q, mode === 'surprise' ? 6 : 6)
    const filtered =
      kindFilter === 'series'
        ? hits.filter((h) => h.kind === 'series' || /سریال/.test(h.desc || ''))
        : kindFilter === 'movie'
          ? hits.filter((h) => h.kind !== 'series')
          : kindFilter === 'anime'
            ? hits.filter((h) => h.genre === 'انیمیشن' || /انیمیشن|انیمه/.test(h.desc || ''))
            : hits
    const finalList = filtered.length ? filtered : hits
    const picked = mode === 'surprise' ? shuffle(finalList).slice(0, 2) : finalList.slice(0, 5)
    return picked.map((it) => ({
      title: it.title,
      originalTitle: it.originalTitle || '',
      kind: it.genre === 'انیمیشن' ? 'anime' : it.kind === 'series' ? 'series' : 'movie',
      author: it.sub.replace(/\s*·\s*ویکی‌پدیای فارسی$/, ''),
      year: it.year,
      genre: it.genre || 'درام',
      rating: '',
      pages: 0,
      total: 0,
      blurb: it.desc || '',
      why: 'یافت‌شده از ویکی‌پدیای فارسی با عنوان شناخته‌شده در ایران',
      poster: it.cover,
      url: it.url,
      source: 'ویکی‌پدیای فارسی',
      hasPersian: true,
    }))
  } catch {
    return []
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

async function discoverKitsuDirect(query: string, mode: string, offset = 0): Promise<DiscoverItem[]> {
  const isSearch = mode === 'search' && query.length > 0
  const url = isSearch
    ? `https://kitsu.io/api/edge/anime?filter[text]=${encodeURIComponent(query)}&page[limit]=14&page[offset]=${offset}`
    : `https://kitsu.io/api/edge/anime?sort=-averageRating&page[limit]=16&page[offset]=${offset || Math.floor(Math.random() * 80)}`
  const data = (await fetchJson(url, { headers: { Accept: 'application/vnd.api+json' } }, 7500)) as {
    data?: Array<{ attributes?: Record<string, any> }>
  }
  return (data?.data || [])
    .map((row) => {
      const a = row.attributes || {}
      const title = a.titles?.en || a.canonicalTitle || a.titles?.en_jp || ''
      const orig = a.titles?.en_jp || a.canonicalTitle || ''
      return {
        title: String(title),
        originalTitle: orig && orig !== title ? String(orig) : '',
        kind: 'anime' as const,
        author: 'Kitsu',
        year: String(a.startDate || '').slice(0, 4),
        genre: 'انیمیشن',
        rating: a.averageRating ? `${(Number(a.averageRating) / 10).toFixed(1)}/10 Kitsu` : '',
        pages: 0,
        total: a.episodeCount && a.episodeCount > 0 ? a.episodeCount : 0,
        blurb: stripHtml(a.synopsis, 280),
        why: a.averageRating ? `امتیاز ${Number(a.averageRating).toFixed(0)}٪ در Kitsu` : 'یافت‌شده از Kitsu',
        poster: a.posterImage?.large || a.posterImage?.medium || a.posterImage?.original || undefined,
        url: a.slug ? `https://kitsu.io/anime/${a.slug}` : undefined,
        source: 'Kitsu',
      }
    })
    .filter((x) => x.title.length > 0)
}

async function discoverSeriesDirect(query: string, mode: string, mood: string, exclude: string[] = []): Promise<DiscoverItem[]> {
  const isSearch = mode === 'search' && query.length > 0
  const limit = mode === 'surprise' ? 3 : 12

  const cinemetaTask = async (): Promise<DiscoverItem[]> => {
    const url = isSearch
      ? `https://v3-cinemeta.strem.io/catalog/series/top/search=${encodeURIComponent(query)}.json`
      : (() => {
          const g = moodToMovieGenre(mood)
          return g
            ? `https://cinemeta-catalogs.strem.io/top/catalog/series/top/genre=${encodeURIComponent(g)}.json`
            : 'https://cinemeta-catalogs.strem.io/top/catalog/series/top.json'
        })()
    const data = (await fetchJson(url, undefined, 7500)) as { metas?: CinemetaMovie[] }
    let rows = (data?.metas || []).filter((m) => m.name && (m.id || m.imdb_id))
    if (!isSearch) {
      const rated = rows.filter((m) => parseFloat(m.imdbRating || '0') >= 7.2)
      if (rated.length >= limit) rows = rated
    }
    return rows.slice(0, isSearch ? 16 : 60).map((m) => ({
      ...mapMovie(m, isSearch),
      kind: 'series' as const,
      why: isSearch ? 'سریال یافت‌شده از IMDb / Cinemeta' : 'از برترین سریال‌های IMDb / Cinemeta',
    }))
  }

  const tvmazeTask = async (): Promise<DiscoverItem[]> => {
    if (isSearch) {
      const data = (await fetchJson(
        `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query)}`
      )) as Array<{ show?: Record<string, any> }>
      return (data || []).slice(0, 12).map((row) => {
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
          blurb: stripHtml(s.summary, 280),
          why: 'یافت‌شده به‌صورت زنده از پایگاه دادهٔ TVMaze',
          poster: String(s.image?.original || s.image?.medium || '').replace(/^http:\/\//, 'https://') || undefined,
          url: s.url || undefined,
          source: 'TVMaze',
        }
      }).filter((x) => x.title.length > 0)
    }

    const page = Math.floor(Math.random() * 35)
    const data = (await fetchJson(`https://api.tvmaze.com/shows?page=${page}`)) as Array<Record<string, any>>
    const term = moodToSeriesTerm(mood)
    let filtered = (data || []).filter((s) => (s.rating?.average || 0) >= 7.2 && s.image?.medium)
    if (term) {
      const byMood = filtered.filter((s) => (s.genres || []).some((g: string) => g.toLowerCase().includes(term)))
      if (byMood.length >= 3) filtered = byMood
    }
    if (filtered.length < 4) filtered = (data || []).filter((s) => (s.rating?.average || 0) >= 6.4 && s.image?.medium)
    return shuffle(filtered).slice(0, 14).map((s) => ({
      title: String(s.name || ''),
      originalTitle: '',
      kind: 'series' as const,
      author: s.network?.name || '',
      year: String(s.premiered || '').slice(0, 4),
      genre: mapGenreFa((s.genres || [])[0], 'درام'),
      rating: s.rating?.average ? `${s.rating.average}/10 TVMaze` : '',
      pages: 0,
      total: 0,
      blurb: stripHtml(s.summary, 280),
      why: s.rating?.average ? `سریال تحسین‌شده با امتیاز ${s.rating.average} در TVMaze` : 'پیشنهاد زنده از TVMaze',
      poster: String(s.image?.original || s.image?.medium || '').replace(/^http:\/\//, 'https://') || undefined,
      url: s.url || undefined,
      source: 'TVMaze',
    }))
  }

  const [cmRes, tvRes] = await Promise.allSettled([cinemetaTask(), tvmazeTask()])
  const merged = dedupeMediaResults([
    ...(cmRes.status === 'fulfilled' ? cmRes.value : []),
    ...(tvRes.status === 'fulfilled' ? tvRes.value : []),
  ])
  const fresh = filterExcludedItems(merged, exclude)
  const pool = isSearch ? (fresh.length ? fresh : merged) : shuffle(fresh.length ? fresh : merged)
  return pool.slice(0, limit)
}

async function discoverAnimeDirect(query: string, mode: string, mood: string, exclude: string[] = []): Promise<DiscoverItem[]> {
  const isSearch = mode === 'search' && query.length > 0
  const genre = isSearch ? '' : moodToAnimeGenre(mood)
  const limit = mode === 'surprise' ? 3 : 12
  const page = isSearch ? 1 : 1 + Math.floor(Math.random() * (genre ? 7 : 12))
  const gql = isSearch
    ? `query ($search: String) { Page(page: 1, perPage: 20) { media(type: ANIME, search: $search, sort: [SEARCH_MATCH, POPULARITY_DESC], isAdult: false) { title { english romaji } averageScore episodes seasonYear genres description(asHtml: false) coverImage { extraLarge large } siteUrl studios(isMain: true) { nodes { name } } } } }`
    : genre
      ? `query ($page: Int, $genre: String) { Page(page: $page, perPage: 24) { media(type: ANIME, genre: $genre, averageScore_greater: 70, sort: [POPULARITY_DESC, SCORE_DESC], isAdult: false) { title { english romaji } averageScore episodes seasonYear genres description(asHtml: false) coverImage { extraLarge large } siteUrl studios(isMain: true) { nodes { name } } } } }`
      : `query ($page: Int) { Page(page: $page, perPage: 24) { media(type: ANIME, averageScore_greater: 74, sort: [POPULARITY_DESC, SCORE_DESC], isAdult: false) { title { english romaji } averageScore episodes seasonYear genres description(asHtml: false) coverImage { extraLarge large } siteUrl studios(isMain: true) { nodes { name } } } } }`
  const variables = isSearch ? { search: query } : genre ? { page, genre } : { page }

  const anilistTask = async (): Promise<DiscoverItem[]> => {
    const data = (await fetchJson('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query: gql, variables }),
    })) as { data?: { Page?: { media?: Array<Record<string, any>> } } }
    return (data?.data?.Page?.media || []).map((m) => {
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
        blurb: stripHtml(m.description, 280),
        why: m.averageScore ? `امتیاز بالای ${m.averageScore}٪ در AniList` : 'انتخاب‌شده به‌صورت زنده از AniList',
        poster: m.coverImage?.extraLarge || m.coverImage?.large || undefined,
        url: m.siteUrl || undefined,
        source: 'AniList',
      }
    }).filter((x) => x.title.length > 0)
  }

  const [alRes, kiRes] = await Promise.allSettled([
    anilistTask(),
    discoverKitsuDirect(query, mode, isSearch && exclude.length > 0 ? Math.min(20, exclude.length) : 0),
  ])
  const merged = dedupeMediaResults([
    ...(alRes.status === 'fulfilled' ? alRes.value : []),
    ...(kiRes.status === 'fulfilled' ? kiRes.value : []),
  ])
  const fresh = filterExcludedItems(merged, exclude)
  const pool = isSearch ? (fresh.length ? fresh : merged) : shuffle(fresh.length ? fresh : merged)
  return pool.slice(0, limit)
}

async function fetchPersianBooksDiscover(opts: {
  rawQuery: string
  category: string
  mode: 'recommend' | 'search' | 'surprise'
}): Promise<DiscoverItem[]> {
  const { rawQuery, category, mode } = opts
  const isSearch = mode === 'search' && rawQuery.trim().length > 0
  const wikiQ = isSearch ? rawQuery.trim() : CATEGORY_WIKI_QUERY[category] || `${category || 'رمان'} کتاب ترجمه فارسی`
  const gbQ = isSearch ? rawQuery.trim() : CATEGORY_GBOOKS_QUERY[category] || category || 'رمان'

  const merged: DiscoverItem[] = []

  // First include curated verified Persian-translated books for this exact category / query
  const curated = pickCuratedPersianBooks({
    category: isSearch ? undefined : category,
    query: isSearch ? rawQuery : undefined,
    limit: mode === 'surprise' ? 20 : 10,
  })
  const curatedPicked = mode === 'surprise' ? shuffle(curated).slice(0, 2) : isSearch ? curated : shuffle(curated).slice(0, 4)

  if (!isSearch || curated.some((b) => (b.title + b.author + b.originalTitle).toLowerCase().includes(rawQuery.toLowerCase().trim()))) {
    for (const b of curatedPicked) {
      merged.push({
        title: b.title,
        originalTitle: b.originalTitle,
        kind: 'book',
        author: b.author,
        translator: `${b.translator} · ${b.publisher}`,
        year: b.year,
        genre: b.category,
        rating: b.rating,
        pages: b.pages,
        total: 0,
        blurb: b.blurb,
        why: b.why,
        source: 'ترجمهٔ فارسی برگزیده',
        hasPersian: true,
      })
    }
  }

  // Query live Persian Wikipedia + Google Books (langRestrict=fa) in parallel
  const [faWikiRes, faGbRes] = await Promise.allSettled([
    searchPersianWikipediaBooks(wikiQ, 5),
    searchGoogleBooksPersian(gbQ, { limit: 5, category: category || undefined }),
  ])

  if (faWikiRes.status === 'fulfilled') {
    for (const it of faWikiRes.value) {
      merged.push({
        title: it.title,
        originalTitle: it.originalTitle || '',
        kind: 'book',
        author: it.sub === 'ویکی‌پدیای فارسی' ? '' : it.sub,
        translator: it.translator || '',
        year: it.year,
        genre: category && !isSearch ? category : it.genre || 'رمان',
        rating: '',
        pages: it.pages || 0,
        total: 0,
        blurb: it.desc || '',
        why: 'یافت‌شده از منبع زندهٔ ویکی‌پدیای فارسی',
        poster: it.cover,
        url: it.url,
        source: 'ویکی‌پدیای فارسی',
        hasPersian: true,
      })
    }
  }

  if (faGbRes.status === 'fulfilled') {
    for (const it of faGbRes.value) {
      merged.push({
        title: it.title,
        originalTitle: '',
        kind: 'book',
        author: it.sub === 'نسخهٔ فارسی' ? '' : it.sub,
        translator: '',
        year: it.year,
        genre: category && !isSearch ? category : it.genre || 'رمان',
        rating: '',
        pages: it.pages || 0,
        total: 0,
        blurb: it.desc || '',
        why: 'یافت‌شده از نسخهٔ فارسی Google Books',
        poster: it.cover,
        url: it.url,
        source: 'Google Books فارسی',
        hasPersian: true,
      })
    }
  }

  const deduped = dedupeMediaResults(merged)
  return mode === 'surprise' ? shuffle(deduped).slice(0, 2) : deduped.slice(0, 6)
}

async function discoverBooksDirect(
  query: string,
  mode: string,
  mood: string,
  category: string,
  persianOnly: boolean,
  rawQuery: string
): Promise<DiscoverItem[]> {
  if (persianOnly) {
    return fetchPersianBooksDiscover({
      rawQuery: rawQuery || query,
      category,
      mode: mode as 'recommend' | 'search' | 'surprise',
    })
  }

  const isSearch = mode === 'search' && query.length > 0
  if (isSearch) {
    const data = (await fetchJson(
      `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=12&fields=key,title,author_name,first_publish_year,number_of_pages_median,cover_i,subject,ratings_average`
    )) as { docs?: Array<Record<string, any>> }
    return (data?.docs || [])
      .slice(0, 6)
      .map((d) => ({
        title: String(d.title || ''),
        originalTitle: '',
        kind: 'book' as const,
        author: (d.author_name || []).slice(0, 2).join('، '),
        year: d.first_publish_year ? String(d.first_publish_year) : '',
        genre: category || mapGenreFa((d.subject || [])[0], 'رمان'),
        rating: d.ratings_average ? `${Number(d.ratings_average).toFixed(1)}/5 OpenLibrary` : '',
        pages: d.number_of_pages_median || 0,
        total: 0,
        blurb: d.subject?.length ? `موضوع‌ها: ${d.subject.slice(0, 4).join(' · ')}` : '',
        why: 'یافت‌شده به‌صورت زنده از کتابخانهٔ جهانی Open Library',
        poster: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : undefined,
        url: d.key ? `https://openlibrary.org${d.key}` : undefined,
        source: 'Open Library',
      }))
      .filter((x) => x.title.length > 0)
  }

  const subject = categoryToSubject(category, mood)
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
    genre: category || mapGenreFa(subject, 'رمان'),
    rating: '',
    pages: 0,
    total: 0,
    blurb: w.subject?.length
      ? `محبوب در موضوع: ${w.subject.slice(0, 3).join(' · ')}`
      : `از مجموعهٔ برگزیدهٔ ${subject.replace('_', ' ')}`,
    why: 'پیشنهاد زنده از آرشیو جهانی Open Library',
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
  category?: string
  persianOnly?: boolean
  sourcePref?: 'all' | 'fa' | 'global'
  excludeTitles?: string[]
}): Promise<{ items: DiscoverItem[]; sources: Source[]; translatedQuery?: string }> {
  const rawQuery = opts.query.trim()
  const isFaQuery = hasPersian(rawQuery)
  const exclude = opts.excludeTitles || []
  const targetLimit = opts.mode === 'surprise' ? 3 : 12
  const useFaSource = opts.sourcePref === 'fa' || (opts.kind === 'book' && opts.persianOnly)
  const resolved =
    opts.mode === 'search' && isFaQuery
      ? (await translateTextToEnglish(rawQuery)) || (await resolvePersianToEnglish(rawQuery)).en
      : rawQuery
  const category = (opts.category || '').trim()

  let items: DiscoverItem[] = []
  if (opts.kind === 'book') {
    if (useFaSource) {
      const faList = await fetchPersianBooksDiscover({ rawQuery, category, mode: opts.mode })
      items = faList
      if (opts.mode === 'search' && items.length < 6 && resolved) {
        try {
          const extra = await discoverBooksDirect(resolved, opts.mode, opts.mood, category, false, rawQuery)
          items = dedupeMediaResults([...items, ...extra])
        } catch {}
      }
      const fresh = filterExcludedItems(items, exclude)
      items = (fresh.length ? fresh : items).slice(0, targetLimit)
    } else {
      const globalItems = await discoverBooksDirect(resolved, opts.mode, opts.mood, category, false, rawQuery)
      if (opts.mode === 'search' && isFaQuery) {
        const faItems = await fetchPersianBooksDiscover({ rawQuery, category, mode: 'search' })
        items = dedupeMediaResults([...faItems, ...globalItems])
      } else {
        items = globalItems
      }
      const fresh = filterExcludedItems(items, exclude)
      items = (fresh.length ? fresh : items).slice(0, targetLimit)
    }
  } else if (opts.sourcePref === 'fa') {
    const faHits = await fetchPersianMoviesDiscover(rawQuery, opts.mode, opts.kind)
    items = faHits
    if (opts.mode === 'search' && faHits.length < 6 && resolved) {
      try {
        const extra =
          opts.kind === 'anime'
            ? await discoverAnimeDirect(resolved, opts.mode, opts.mood, exclude)
            : opts.kind === 'series'
              ? await discoverSeriesDirect(resolved, opts.mode, opts.mood, exclude)
              : await discoverMoviesDirect(resolved, opts.mode, opts.mood)
        items = dedupeMediaResults([...faHits, ...extra]).slice(0, targetLimit)
      } catch {}
    }
  } else if (opts.kind === 'anime') {
    const [globalRes, faRes] = await Promise.allSettled([
      discoverAnimeDirect(resolved, opts.mode, opts.mood, exclude),
      opts.mode === 'search' && isFaQuery ? fetchPersianMoviesDiscover(rawQuery, opts.mode, 'anime') : Promise.resolve([]),
    ])
    const merged = dedupeMediaResults([
      ...(faRes.status === 'fulfilled' ? faRes.value : []),
      ...(globalRes.status === 'fulfilled' ? globalRes.value : []),
    ])
    const fresh = filterExcludedItems(merged, exclude)
    items = (fresh.length ? fresh : merged).slice(0, targetLimit)
  } else if (opts.kind === 'series') {
    const [globalRes, faRes] = await Promise.allSettled([
      discoverSeriesDirect(resolved, opts.mode, opts.mood, exclude),
      opts.mode === 'search' && isFaQuery ? fetchPersianMoviesDiscover(rawQuery, opts.mode, 'series') : Promise.resolve([]),
    ])
    const merged = dedupeMediaResults([
      ...(faRes.status === 'fulfilled' ? faRes.value : []),
      ...(globalRes.status === 'fulfilled' ? globalRes.value : []),
    ])
    const fresh = filterExcludedItems(merged, exclude)
    items = (fresh.length ? fresh : merged).slice(0, targetLimit)
  } else if (opts.kind === 'movie') {
    const [globalRes, faRes] = await Promise.allSettled([
      discoverMoviesDirect(resolved, opts.mode, opts.mood),
      opts.mode === 'search' && isFaQuery ? fetchPersianMoviesDiscover(rawQuery, opts.mode, 'movie') : Promise.resolve([]),
    ])
    const merged = dedupeMediaResults([
      ...(faRes.status === 'fulfilled' ? faRes.value : []),
      ...(globalRes.status === 'fulfilled' ? globalRes.value : []),
    ])
    const fresh = filterExcludedItems(merged, exclude)
    items = (fresh.length ? fresh : merged).slice(0, targetLimit)
  } else {
    const res = await Promise.allSettled([
      ...(opts.mode === 'search' && isFaQuery ? [fetchPersianMoviesDiscover(rawQuery, opts.mode, 'any')] : []),
      discoverMoviesDirect(resolved, opts.mode, opts.mood),
      discoverSeriesDirect(resolved, opts.mode, opts.mood, exclude),
      discoverAnimeDirect(resolved, opts.mode, opts.mood, exclude),
    ])
    const merged: DiscoverItem[] = []
    for (const r of res) {
      if (r.status === 'fulfilled') merged.push(...r.value)
    }
    const deduped = dedupeMediaResults(merged)
    const fresh = filterExcludedItems(deduped, exclude)
    const pool = fresh.length ? fresh : deduped
    items = opts.mode === 'surprise' ? shuffle(pool).slice(0, 3) : opts.mode === 'search' ? pool.slice(0, targetLimit) : shuffle(pool).slice(0, targetLimit)
  }

  // Auto-translate English blurbs into Persian on the client too (works on static GitHub Pages!)
  const blurbs = items.map((it) => it.blurb || '')
  if (blurbs.some((b) => isMostlyEnglish(b))) {
    const translated = await translateBatchToPersian(blurbs).catch(() => blurbs)
    items = items.map((it, idx) => (translated[idx] ? { ...it, blurb: translated[idx] } : it))
  }

  const sources: Source[] = []
  const seen = new Set<string>()
  for (const it of items) {
    if (it.url && !seen.has(it.url)) {
      seen.add(it.url)
      sources.push({ url: it.url, title: `${it.source || 'Web'}: ${it.title}` })
    }
  }
  return {
    items,
    sources: sources.slice(0, 8),
    translatedQuery: isFaQuery && resolved && resolved !== rawQuery ? resolved : undefined,
  }
}
