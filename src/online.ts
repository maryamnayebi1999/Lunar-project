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
import { BEAUTY_ORIGIN_LABEL, isForbiddenBrand, searchBeautyCatalog, type BeautyOrigin } from './beautyCatalog'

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

export async function searchBeauty(q: string, origin: 'all' | BeautyOrigin = 'all'): Promise<Res[]> {
  const rawQ = q.trim()
  const out: Res[] = []

  // 1) Instant curated Iranian + popular international hits (works offline & in Persian!)
  const localHits = searchBeautyCatalog(rawQ, origin, 14)
  for (const c of localHits) {
    out.push({
      id: 'cat-' + c.id,
      title: c.name,
      sub: c.brand,
      year: '',
      desc: [c.actives, c.howto ? `مصرف: ${c.howto}` : ''].filter(Boolean).join(' · '),
      genre: c.cat,
      hasPersian: true,
      src: `${BEAUTY_ORIGIN_LABEL[c.origin]} · بانک تخصصی`,
    })
  }

  // 2) Try server-side merged search (catalog + translated Open Beauty Facts)
  let serverOk = false
  try {
    const r = await fetch('/api/beauty/web', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: rawQ, origin }),
    })
    if (r.ok) {
      const data = (await r.json()) as {
        items?: Array<{
          name: string
          brand: string
          cat: string
          skin: string
          actives: string
          howto: string
          img?: string
          url?: string
          origin?: 'iran' | 'intl'
          src?: string
        }>
      }
      serverOk = true
      for (const p of data.items || []) {
        if (!p.name || isForbiddenBrand(`${p.name} ${p.brand}`)) continue
        out.push({
          id: 'bw-' + (p.url || p.name).slice(-28),
          title: p.name,
          sub: p.brand || '',
          year: '',
          cover: https(p.img),
          desc: [p.actives, p.howto ? `مصرف: ${p.howto}` : ''].filter(Boolean).join(' · '),
          genre: p.cat || '',
          hasPersian: hasPersian(p.name + p.actives),
          src: p.src || (p.origin === 'iran' ? 'ایرانی' : 'Open Beauty Facts'),
        })
      }
    }
  } catch {}

  // 3) Static/offline-capable direct fallback to Open Beauty Facts (for GitHub Pages builds without Express)
  if (!serverOk && (origin !== 'iran' || localHits.length < 3)) {
    try {
      const searchTerms = hasPersian(rawQ)
        ? (await translateTextToEnglish(rawQ).catch(() => '')) || quickDictTranslateFaToEn(rawQ) || rawQ
        : rawQ
      const j = await jget(
        'https://world.openbeautyfacts.org/cgi/search.pl?search_simple=1&action=process&json=1&page_size=12&fields=code,product_name,brands,image_front_url,image_front_small_url,ingredients_text,categories&search_terms=' +
          encodeURIComponent(searchTerms)
      )
      for (const p of j.products || []) {
        if (!p.product_name || isForbiddenBrand(`${p.product_name} ${p.brands || ''}`)) continue
        out.push({
          id: 'b' + p.code,
          title: String(p.product_name),
          sub: String(p.brands || '').split(',')[0].trim(),
          year: '',
          cover: https(p.image_front_url || p.image_front_small_url),
          desc: String(p.ingredients_text || '').slice(0, 220),
          genre: String(p.categories || '').split(',')[0].trim(),
          src: 'Open Beauty Facts',
        })
      }
    } catch {}
  }

  // Dedupe & enforce brand exclusion
  const seen = new Set<string>()
  return out
    .filter((r) => {
      const key = `${r.title} ${r.sub}`.toLowerCase().replace(/\s+/g, ' ').trim()
      if (!key || seen.has(key) || isForbiddenBrand(key)) return false
      seen.add(key)
      return true
    })
    .slice(0, 20)
}
