import {
  dedupeMediaResults,
  hasPersian,
  pickCuratedPersianBooks,
  resolvePersianToEnglish,
  searchGoogleBooksPersian,
  searchPersianWikipediaBooks,
  searchPersianWikipediaMovies,
} from './persianMedia'
import { isMostlyEnglish, quickDictTranslateFaToEn, translateBatchToPersian, translateTextToEnglish } from './translate'
import { apiFetchJson } from './api'
import { BEAUTY_ORIGIN_LABEL, isForbiddenBrand, searchBeautyCatalog, type BeautyOrigin } from './beautyCatalog'
import {
  BEAUTY_SOURCE_LABELS,
  computeBeautySourceStats,
  dedupeAndFilterBeautyItems,
  matchMakeupProductType,
  safeHttpsUrl,
  type BeautySearchItem,
  type BeautySearchSourceId,
  type BeautySourceCitation,
} from './beautySearchUtils'

export type Res = {
  id: string
  title: string
  sub: string
  year: string
  pages?: number
  cover?: string
  desc?: string
  genre?: string
  kind?: 'movie' | 'series'
  translator?: string
  hasPersian?: boolean
  src: string
  skin?: string
  howto?: string
  origin?: BeautyOrigin | ''
  url?: string
  why?: string
  sourceId?: Exclude<BeautySearchSourceId, 'all'>
  aiPowered?: boolean
}

export type BeautySearchClientResult = {
  items: Res[]
  aiSummary?: string
  sources: BeautySourceCitation[]
  sourceStats: Record<string, number>
  aiUsed: boolean
  aiNote?: string
  translatedQuery?: string
}
export type SourceMode = 'all' | 'fa' | 'global'
export type Keys = { tmdb: string; gbooks: string }

const KK = 'lunar-keys'
export const loadKeys = (): Keys => {
  try {
    const v = JSON.parse(localStorage.getItem(KK) || '{}')
    return { tmdb: String(v.tmdb || ''), gbooks: String(v.gbooks || '') }
  } catch {
    return { tmdb: '', gbooks: '' }
  }
}
export const saveKeys = (k: Keys) => {
  try {
    localStorage.setItem(KK, JSON.stringify(k))
  } catch {}
}

async function jget(url: string, ms = 9000): Promise<any> {
  const ac = typeof AbortController !== 'undefined' ? new AbortController() : null
  const t = window.setTimeout(() => ac?.abort(), ms)
  try {
    const r = await fetch(url, { signal: ac?.signal })
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return await r.json()
  } finally {
    window.clearTimeout(t)
  }
}

const https = (u?: string) => (u ? u.replace(/^http:\/\//, 'https://') : undefined)
const strip = (h?: string) => (h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

export async function searchBooks(q: string, k: Keys, mode: SourceMode = 'all'): Promise<Res[]> {
  const rawQ = q.trim()
  const out: Res[] = []
  const errs: string[] = []
  const isFa = hasPersian(rawQ)
  const useFa = mode === 'fa' || mode === 'all'
  const useGlobal = mode === 'global' || mode === 'all'

  // Resolve Persian title/author to English so Open Library & Google Books hit global editions too
  let resolvedEn = rawQ
  if (isFa && useGlobal) {
    const tr = await translateTextToEnglish(rawQ)
    if (tr && tr !== rawQ) resolvedEn = tr
    else {
      const r = await resolvePersianToEnglish(rawQ)
      if (r.en) resolvedEn = r.en
    }
  }

  const tasks: Promise<void>[] = []

  if (useFa) {
    tasks.push(
      (async () => {
        try {
          const faWiki = await searchPersianWikipediaBooks(rawQ, 6)
          for (const it of faWiki) {
            out.push({
              id: it.id,
              title: it.title,
              sub: it.translator ? `${it.sub} · ترجمه: ${it.translator}` : it.sub,
              year: it.year,
              pages: it.pages,
              cover: it.cover,
              desc: it.desc,
              genre: it.genre,
              translator: it.translator,
              hasPersian: true,
              src: it.src,
            })
          }
        } catch {
          errs.push('faw')
        }
      })()
    )
    tasks.push(
      (async () => {
        try {
          const faGb = await searchGoogleBooksPersian(rawQ, { apiKey: k.gbooks, limit: 6 })
          for (const it of faGb) {
            out.push({
              id: it.id,
              title: it.title,
              sub: it.sub,
              year: it.year,
              pages: it.pages,
              cover: it.cover,
              desc: it.desc,
              genre: it.genre,
              hasPersian: true,
              src: it.src,
            })
          }
        } catch {
          errs.push('gfa')
        }
      })()
    )
    // Match curated Persian-translated catalog when searching Persian or title/author
    const curated = pickCuratedPersianBooks({ query: rawQ, limit: 4 })
    if (isFa) {
      for (const b of curated) {
        if (
          (b.title + ' ' + b.author + ' ' + b.originalTitle)
            .toLowerCase()
            .includes(rawQ.toLowerCase().trim()) ||
          rawQ.length >= 2 && b.title.includes(rawQ.trim())
        ) {
          out.push({
            id: 'cur-' + b.originalTitle.replace(/\s+/g, '-'),
            title: b.title,
            sub: `${b.author} · ترجمه: ${b.translator}`,
            year: b.year,
            pages: b.pages,
            desc: `${b.blurb} (${b.publisher})`,
            genre: b.category,
            translator: b.translator,
            hasPersian: true,
            src: 'بانک کتاب فارسی',
          })
        }
      }
    }
  }

  if (useGlobal) {
    const gq = resolvedEn || rawQ
    tasks.push(
      (async () => {
        try {
          const j = await jget(
            'https://www.googleapis.com/books/v1/volumes?maxResults=6&printType=books&q=' +
              encodeURIComponent(gq) +
              (k.gbooks ? '&key=' + encodeURIComponent(k.gbooks) : '')
          )
          for (const it of j.items || []) {
            const v = it.volumeInfo || {}
            if (!v.title) continue
            out.push({
              id: 'g' + it.id,
              title: v.title + (v.subtitle ? ': ' + v.subtitle : ''),
              sub: (v.authors || []).join('، '),
              year: String(v.publishedDate || '').slice(0, 4),
              pages: v.pageCount || undefined,
              cover: https(v.imageLinks?.thumbnail || v.imageLinks?.smallThumbnail)?.replace('&edge=curl', ''),
              desc: strip(v.description).slice(0, 500),
              genre: (v.categories || [])[0],
              src: 'Google Books',
            })
          }
        } catch {
          errs.push('g')
        }
      })()
    )
    tasks.push(
      (async () => {
        try {
          const j = await jget(
            'https://openlibrary.org/search.json?limit=6&fields=key,title,author_name,first_publish_year,number_of_pages_median,cover_i,subject&q=' +
              encodeURIComponent(gq)
          )
          for (const d of j.docs || []) {
            if (!d.title) continue
            out.push({
              id: 'o' + d.key,
              title: d.title,
              sub: (d.author_name || []).slice(0, 2).join('، '),
              year: d.first_publish_year ? String(d.first_publish_year) : '',
              pages: d.number_of_pages_median || undefined,
              cover: d.cover_i ? 'https://covers.openlibrary.org/b/id/' + d.cover_i + '-L.jpg' : undefined,
              genre: (d.subject || [])[0],
              src: 'Open Library',
            })
          }
        } catch {
          errs.push('o')
        }
      })()
    )
  }

  await Promise.allSettled(tasks)
  const deduped = dedupeMediaResults(out).slice(0, 14)
  if (!deduped.length && errs.length >= 2) throw new Error('offline')
  // Auto-translate English descriptions to Persian
  const descs = deduped.map((r) => r.desc || '')
  if (descs.some((d) => isMostlyEnglish(d))) {
    const tr = await translateBatchToPersian(descs).catch(() => descs)
    deduped.forEach((r, i) => { if (tr[i]) r.desc = tr[i] })
  }
  return deduped
}

const TG: Record<number, string> = {
  28: 'اکشن',
  12: 'ماجراجویی',
  16: 'انیمیشن',
  35: 'کمدی',
  80: 'جنایی',
  99: 'مستند',
  18: 'درام',
  10751: 'خانوادگی',
  14: 'فانتزی',
  36: 'تاریخی',
  27: 'ترسناک',
  10402: 'موسیقی',
  9648: 'معمایی',
  10749: 'عاشقانه',
  878: 'علمی‌تخیلی',
  53: 'هیجانی',
  10752: 'جنگی',
  37: 'وسترن',
  10759: 'اکشن',
  10765: 'علمی‌تخیلی',
  10768: 'سیاسی',
}
const GENRE_FA = ['درام', 'کمدی', 'اکشن', 'عاشقانه', 'علمی‌تخیلی', 'ترسناک', 'مستند', 'انیمیشن', 'فانتزی', 'هیجانی']

export async function searchMovies(q: string, k: Keys, mode: SourceMode = 'all'): Promise<Res[]> {
  const rawQ = q.trim()
  const out: Res[] = []
  let ok = false
  const isFa = hasPersian(rawQ)
  const useFa = mode === 'fa' || mode === 'all'
  const useGlobal = mode === 'global' || mode === 'all'

  let resolvedEn = rawQ
  if (isFa && useGlobal) {
    const tr = await translateTextToEnglish(rawQ)
    if (tr && tr !== rawQ) resolvedEn = tr
    else {
      const r = await resolvePersianToEnglish(rawQ)
      if (r.en) resolvedEn = r.en
    }
  }

  const tasks: Promise<void>[] = []

  if (useFa) {
    tasks.push(
      (async () => {
        try {
          const faMovies = await searchPersianWikipediaMovies(rawQ, 6)
          ok = true
          for (const it of faMovies) {
            out.push({
              id: it.id,
              title: it.title,
              sub: it.originalTitle ? `${it.sub} · ${it.originalTitle}` : it.sub,
              year: it.year,
              cover: it.cover,
              desc: it.desc,
              genre: it.genre,
              kind: it.kind === 'series' ? 'series' : 'movie',
              hasPersian: true,
              src: it.src,
            })
          }
        } catch {}
      })()
    )
  }

  if (useGlobal) {
    const gq = resolvedEn || rawQ
    if (k.tmdb) {
      tasks.push(
        (async () => {
          try {
            const j = await jget(
              'https://api.themoviedb.org/3/search/multi?include_adult=false&language=fa-IR&query=' +
                encodeURIComponent(rawQ) +
                '&api_key=' +
                encodeURIComponent(k.tmdb)
            )
            ok = true
            for (const d of j.results || []) {
              if (d.media_type !== 'movie' && d.media_type !== 'tv') continue
              out.push({
                id: 't' + d.id,
                title: d.title || d.name || '',
                sub: d.original_title || d.original_name || '',
                year: String(d.release_date || d.first_air_date || '').slice(0, 4),
                cover: d.poster_path ? 'https://image.tmdb.org/t/p/w500' + d.poster_path : undefined,
                desc: (d.overview || '').slice(0, 500),
                genre:
                  (d.genre_ids || []).map((x: number) => TG[x]).find((x: string | undefined) => x && GENRE_FA.includes(x)) ||
                  TG[(d.genre_ids || [])[0]],
                kind: d.media_type === 'tv' ? 'series' : 'movie',
                hasPersian: true,
                src: 'TMDB فارسی',
              })
            }
          } catch {}
        })()
      )
    }

    // Live IMDb / Cinemeta movie search (no key required!)
    tasks.push(
      (async () => {
        try {
          const j = await jget(
            'https://v3-cinemeta.strem.io/catalog/movie/top/search=' + encodeURIComponent(gq) + '.json'
          )
          ok = true
          for (const m of (j?.metas || []).slice(0, 5)) {
            if (!m.name) continue
            const id = m.imdb_id || m.id || ''
            out.push({
              id: 'cm-' + id,
              title: String(m.name),
              sub: m.imdbRating ? `IMDb ${m.imdbRating}` : 'IMDb / Cinemeta',
              year: String(m.year || m.releaseInfo || '').slice(0, 4),
              cover: /^tt\d+$/.test(id)
                ? `https://images.metahub.space/poster/medium/${id}/img`
                : https(m.poster),
              desc: strip(m.description).slice(0, 400),
              genre: undefined,
              kind: 'movie',
              src: 'IMDb / Cinemeta',
            })
          }
        } catch {}
      })()
    )

    tasks.push(
      (async () => {
        try {
          const j = await jget('https://api.tvmaze.com/search/shows?q=' + encodeURIComponent(gq))
          ok = true
          for (const r of (j || []).slice(0, 5)) {
            const d = r.show
            if (!d) continue
            out.push({
              id: 'v' + d.id,
              title: d.name,
              sub: (d.genres || []).join('، '),
              year: String(d.premiered || '').slice(0, 4),
              cover: https(d.image?.original || d.image?.medium),
              desc: strip(d.summary).slice(0, 500),
              kind: 'series',
              src: 'TVMaze',
            })
          }
        } catch {}
      })()
    )

    // Live IMDb / Cinemeta series search
    tasks.push(
      (async () => {
        try {
          const j = await jget(
            'https://v3-cinemeta.strem.io/catalog/series/top/search=' + encodeURIComponent(gq) + '.json'
          )
          ok = true
          for (const m of (j?.metas || []).slice(0, 8)) {
            if (!m.name) continue
            const id = m.imdb_id || m.id || ''
            out.push({
              id: 'cs-' + id,
              title: String(m.name),
              sub: m.imdbRating ? `سریال · IMDb ${m.imdbRating}` : 'سریال · IMDb / Cinemeta',
              year: String(m.year || m.releaseInfo || '').slice(0, 4),
              cover: /^tt\d+$/.test(id)
                ? `https://images.metahub.space/poster/medium/${id}/img`
                : https(m.poster),
              desc: strip(m.description).slice(0, 400),
              kind: 'series',
              src: 'IMDb سریال',
            })
          }
        } catch {}
      })()
    )

    // Live AniList & Kitsu anime search
    tasks.push(
      (async () => {
        try {
          const r = await fetch('https://graphql.anilist.co', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
              query: `query ($search: String) { Page(page: 1, perPage: 6) { media(type: ANIME, search: $search, sort: [SEARCH_MATCH, POPULARITY_DESC], isAdult: false) { id title { english romaji } averageScore seasonYear episodes description(asHtml: false) coverImage { large } } } }`,
              variables: { search: gq },
            }),
          })
          if (r.ok) {
            const j = await r.json()
            ok = true
            for (const m of j?.data?.Page?.media || []) {
              const title = m.title?.english || m.title?.romaji || ''
              if (!title) continue
              out.push({
                id: 'al-' + m.id,
                title,
                sub: m.averageScore ? `انیمه · ${m.averageScore}%` : 'انیمه · AniList',
                year: m.seasonYear ? String(m.seasonYear) : '',
                cover: m.coverImage?.large,
                desc: strip(m.description).slice(0, 360),
                genre: 'انیمیشن',
                kind: 'series',
                src: 'AniList انیمه',
              })
            }
          }
        } catch {}
      })()
    )

    tasks.push(
      (async () => {
        try {
          const j = await jget(`https://kitsu.io/api/edge/anime?filter[text]=${encodeURIComponent(gq)}&page[limit]=5`)
          ok = true
          for (const row of j?.data || []) {
            const a = row.attributes || {}
            const title = a.titles?.en || a.canonicalTitle || ''
            if (!title) continue
            out.push({
              id: 'ki-' + row.id,
              title,
              sub: a.averageRating ? `انیمه · ${(Number(a.averageRating) / 10).toFixed(1)}/10` : 'انیمه · Kitsu',
              year: String(a.startDate || '').slice(0, 4),
              cover: a.posterImage?.medium || a.posterImage?.large,
              desc: strip(a.synopsis).slice(0, 360),
              genre: 'انیمیشن',
              kind: 'series',
              src: 'Kitsu انیمه',
            })
          }
        } catch {}
      })()
    )

    tasks.push(
      (async () => {
        try {
          const j = await jget(
            'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=4&prop=pageimages%7Cextracts&piprop=thumbnail&pithumbsize=480&exintro=1&explaintext=1&exchars=420&gsrsearch=' +
              encodeURIComponent(gq + ' film')
          )
          ok = true
          const pages = Object.values((j.query && j.query.pages) || {}) as any[]
          pages.sort((a, b) => (a.index || 0) - (b.index || 0))
          for (const p of pages) {
            const ex = String(p.extract || '')
            const y = (ex.match(/\b(19|20)\d{2}\b/) || [''])[0]
            out.push({
              id: 'w' + p.pageid,
              title: String(p.title || '').replace(/\s*\((?:\d{4} )?(?:film|TV series)\)/i, ''),
              sub: 'ویکی‌پدیا',
              year: y,
              cover: https(p.thumbnail && p.thumbnail.source),
              desc: ex.slice(0, 400),
              kind: /television series|TV series/i.test(ex) ? 'series' : 'movie',
              src: 'Wikipedia',
            })
          }
        } catch {}
      })()
    )
  }

  await Promise.allSettled(tasks)
  const deduped = dedupeMediaResults(out).slice(0, 16)
  if (!deduped.length && !ok) throw new Error('offline')
  const descs = deduped.map((r) => r.desc || '')
  if (descs.some((d) => isMostlyEnglish(d))) {
    const tr = await translateBatchToPersian(descs).catch(() => descs)
    deduped.forEach((r, i) => { if (tr[i]) r.desc = tr[i] })
  }
  return deduped
}

export async function toData(url?: string, max = 480): Promise<string | undefined> {
  if (!url) return undefined
  try {
    const r = await fetch(url, { mode: 'cors' })
    if (!r.ok) throw new Error('x')
    const b = await r.blob()
    const bmp = await createImageBitmap(b)
    const sc = Math.min(1, max / Math.max(bmp.width, bmp.height))
    const c = document.createElement('canvas')
    c.width = Math.round(bmp.width * sc)
    c.height = Math.round(bmp.height * sc)
    const g = c.getContext('2d')
    if (!g) throw new Error('x')
    g.drawImage(bmp, 0, 0, c.width, c.height)
    return c.toDataURL('image/jpeg', 0.82)
  } catch {
    return url
  }
}

function beautyItemToRes(it: BeautySearchItem, idx: number): Res {
  return {
    id: `bw-${it.sourceId}-${idx}-${(it.url || it.name).slice(-20)}`,
    title: it.name,
    sub: it.brand || '',
    year: '',
    cover: safeHttpsUrl(it.img),
    desc: it.actives || '',
    genre: it.cat || '',
    skin: it.skin || '',
    howto: it.howto || '',
    origin: it.origin || '',
    url: safeHttpsUrl(it.url),
    why: it.why || '',
    sourceId: it.sourceId,
    aiPowered: Boolean(it.aiPowered),
    hasPersian: hasPersian(`${it.name} ${it.actives} ${it.cat}`),
    src: it.src || BEAUTY_SOURCE_LABELS[it.sourceId],
  }
}

export async function searchBeautyEnhanced(
  q: string,
  origin: 'all' | BeautyOrigin = 'all',
  opts: { includeAi?: boolean; sourceFilter?: BeautySearchSourceId } = {}
): Promise<BeautySearchClientResult> {
  const rawQ = q.trim()
  const sourceFilter: BeautySearchSourceId = opts.sourceFilter || 'all'
  const includeAi = opts.includeAi === true

  // 1) Try server-side multi-source + AI grounded search first
  const srv = await apiFetchJson<{
    items?: BeautySearchItem[]
    aiSummary?: string
    sources?: BeautySourceCitation[]
    sourceStats?: Record<string, number>
    aiUsed?: boolean
    aiNote?: string
    translatedQuery?: string
  }>(
    '/api/beauty/web',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: rawQ, origin, sourceFilter, includeAi }),
    },
    includeAi ? 35000 : 14000
  )

  if (srv.ok && srv.data && Array.isArray(srv.data.items)) {
    const clean = dedupeAndFilterBeautyItems(srv.data.items, origin, sourceFilter, 28)
    return {
      items: clean.map(beautyItemToRes),
      aiSummary: srv.data.aiSummary || '',
      sources: Array.isArray(srv.data.sources) ? srv.data.sources.filter((s) => safeHttpsUrl(s.url)) : [],
      sourceStats: srv.data.sourceStats || computeBeautySourceStats(clean),
      aiUsed: Boolean(srv.data.aiUsed),
      aiNote: srv.data.aiNote,
      translatedQuery: srv.data.translatedQuery,
    }
  }

  // 2) Static / offline-capable direct multi-source browser fallback (GitHub Pages without Express)
  const gathered: BeautySearchItem[] = []

  // Source A: Local curated Iranian & international catalog
  if (sourceFilter === 'all' || sourceFilter === 'catalog') {
    for (const c of searchBeautyCatalog(rawQ, origin, rawQ ? 16 : 24)) {
      gathered.push({
        name: c.name,
        brand: c.brand,
        cat: c.cat,
        skin: c.skin,
        actives: c.actives,
        howto: c.howto,
        origin: c.origin,
        src: `${BEAUTY_ORIGIN_LABEL[c.origin]} · ${BEAUTY_SOURCE_LABELS.catalog}`,
        sourceId: 'catalog',
      })
    }
  }

  if (rawQ && sourceFilter !== 'catalog') {
    const enTerms = hasPersian(rawQ)
      ? (await translateTextToEnglish(rawQ).catch(() => '')) || quickDictTranslateFaToEn(rawQ) || rawQ
      : rawQ

    const tasks: Promise<void>[] = []

    // Source B: Open Beauty Facts
    if ((sourceFilter === 'all' || sourceFilter === 'obf') && (origin !== 'iran' || gathered.length < 4)) {
      tasks.push(
        (async () => {
          try {
            const j = await jget(
              `https://world.openbeautyfacts.org/cgi/search.pl?search_simple=1&action=process&json=1&page_size=12&fields=code,product_name,brands,image_front_url,image_front_small_url,ingredients_text,categories&search_terms=${encodeURIComponent(enTerms)}`,
              7500
            )
            for (const p of j.products || []) {
              if (!p.product_name || isForbiddenBrand(`${p.product_name} ${p.brands || ''}`)) continue
              gathered.push({
                name: String(p.product_name).trim(),
                brand: String(p.brands || '').split(',')[0].trim(),
                cat: String(p.categories || '').split(',')[0].trim(),
                skin: '',
                actives: String(p.ingredients_text || '').replace(/\s+/g, ' ').trim().slice(0, 220),
                howto: '',
                img: safeHttpsUrl(p.image_front_url || p.image_front_small_url),
                url: p.code ? `https://world.openbeautyfacts.org/product/${p.code}` : undefined,
                origin: 'intl',
                src: BEAUTY_SOURCE_LABELS.obf,
                sourceId: 'obf',
              })
            }
          } catch {}
        })()
      )
    }

    // Source C: Makeup API
    const makeupType = matchMakeupProductType(rawQ) || matchMakeupProductType(enTerms)
    if ((sourceFilter === 'all' || sourceFilter === 'makeup') && origin !== 'iran' && (makeupType || sourceFilter === 'makeup')) {
      tasks.push(
        (async () => {
          try {
            const url = makeupType
              ? `https://makeup-api.herokuapp.com/api/v1/products.json?product_type=${encodeURIComponent(makeupType)}`
              : `https://makeup-api.herokuapp.com/api/v1/products.json?brand=${encodeURIComponent(enTerms.split(/\s+/)[0].toLowerCase())}`
            const data = await jget(url, 7000)
            if (Array.isArray(data)) {
              for (const p of data.slice(0, 6)) {
                if (!p?.name || isForbiddenBrand(`${p.name} ${p.brand || ''}`)) continue
                const rawImg = p.api_featured_image
                  ? p.api_featured_image.startsWith('//')
                    ? `https:${p.api_featured_image}`
                    : p.api_featured_image
                  : p.image_link
                gathered.push({
                  name: String(p.name).trim(),
                  brand: String(p.brand || '').trim(),
                  cat: String(p.product_type || 'آرایشی').replace(/_/g, ' '),
                  skin: '',
                  actives: strip(p.description).slice(0, 200),
                  howto: '',
                  img: safeHttpsUrl(rawImg),
                  url: safeHttpsUrl(p.product_link),
                  origin: 'intl',
                  src: BEAUTY_SOURCE_LABELS.makeup,
                  sourceId: 'makeup',
                })
              }
            }
          } catch {}
        })()
      )
    }

    // Source D: Persian Wikipedia
    if (sourceFilter === 'all' || sourceFilter === 'wiki_fa') {
      tasks.push(
        (async () => {
          try {
            const j = await jget(
              `https://fa.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=4&prop=pageimages|extracts|info&inprop=url&exintro=1&explaintext=1&exchars=200&piprop=thumbnail&pithumbsize=320&gsrsearch=${encodeURIComponent(
                `${rawQ} پوست OR آرایشی OR بهداشتی`
              )}`,
              6000
            )
            for (const p of Object.values(j?.query?.pages || {}) as Array<{
              title?: string
              extract?: string
              fullurl?: string
              thumbnail?: { source?: string }
            }>) {
              if (!p.title || isForbiddenBrand(p.title)) continue
              gathered.push({
                name: String(p.title).trim(),
                brand: 'مرجع علمی فارسی',
                cat: 'اطلاعات پوستی',
                skin: '',
                actives: String(p.extract || '').replace(/\s+/g, ' ').trim().slice(0, 200),
                howto: '',
                img: safeHttpsUrl(p.thumbnail?.source),
                url: safeHttpsUrl(p.fullurl),
                origin: '',
                src: BEAUTY_SOURCE_LABELS.wiki_fa,
                sourceId: 'wiki_fa',
              })
            }
          } catch {}
        })()
      )
    }

    // Source E: English Wikipedia
    if ((sourceFilter === 'all' || sourceFilter === 'wiki_en') && origin !== 'iran') {
      tasks.push(
        (async () => {
          try {
            const j = await jget(
              `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=4&prop=pageimages|extracts|info&inprop=url&exintro=1&explaintext=1&exchars=200&piprop=thumbnail&pithumbsize=320&gsrsearch=${encodeURIComponent(
                `${enTerms} skincare OR cosmetic`
              )}`,
              6000
            )
            for (const p of Object.values(j?.query?.pages || {}) as Array<{
              title?: string
              extract?: string
              fullurl?: string
              thumbnail?: { source?: string }
            }>) {
              if (!p.title || isForbiddenBrand(p.title)) continue
              gathered.push({
                name: String(p.title).trim(),
                brand: 'مرجع علمی انگلیسی',
                cat: 'اطلاعات پوستی / برند',
                skin: '',
                actives: String(p.extract || '').replace(/\s+/g, ' ').trim().slice(0, 200),
                howto: '',
                img: safeHttpsUrl(p.thumbnail?.source),
                url: safeHttpsUrl(p.fullurl),
                origin: 'intl',
                src: BEAUTY_SOURCE_LABELS.wiki_en,
                sourceId: 'wiki_en',
              })
            }
          } catch {}
        })()
      )
    }

    await Promise.allSettled(tasks)
  }

  const allDeduped = dedupeAndFilterBeautyItems(gathered, origin, 'all', 36)
  const filtered = dedupeAndFilterBeautyItems(gathered, origin, sourceFilter, 28)

  return {
    items: filtered.map(beautyItemToRes),
    aiSummary: '',
    sources: [],
    sourceStats: computeBeautySourceStats(allDeduped),
    aiUsed: false,
    aiNote: includeAi
      ? 'در این حالت (بدون سرور فعال) جست‌وجوی مستقیم در بانک تخصصی، Open Beauty Facts، ویکی‌پدیا و Makeup API انجام شد.'
      : undefined,
  }
}

export async function searchBeauty(q: string, origin: 'all' | BeautyOrigin = 'all'): Promise<Res[]> {
  const res = await searchBeautyEnhanced(q, origin, { includeAi: false })
  return res.items.slice(0, 20)
}
