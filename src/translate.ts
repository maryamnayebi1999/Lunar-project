import { apiUrl, shouldSkipRelativeApi } from './api.ts'

export function hasPersianScript(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text)
}

export function isMostlyEnglish(text: string): boolean {
  const s = text.trim()
  if (!s) return false
  const latin = (s.match(/[A-Za-z]/g) || []).length
  const persian = (s.match(/[\u0600-\u06FF]/g) || []).length
  return latin >= 3 && latin > persian * 2
}

export function normalizeMediaKey(title: string, year?: string): string {
  const t = String(title || '')
    .replace(/\u200c/g, ' ')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
  const y = String(year || '').slice(0, 4)
  return y ? `${t}|${y}` : t
}

export function filterExcludedItems<T extends { title: string; originalTitle?: string; year?: string }>(
  items: T[],
  excludeKeys: string[]
): T[] {
  if (!excludeKeys.length) return items
  const blocked = new Set(
    excludeKeys
      .map((k) => normalizeMediaKey(k))
      .filter(Boolean)
  )
  const blockedNoYear = new Set(
    excludeKeys
      .map((k) => normalizeMediaKey(String(k).split('|')[0]))
      .filter(Boolean)
  )
  return items.filter((it) => {
    const k1 = normalizeMediaKey(it.title, it.year)
    const kTitle = normalizeMediaKey(it.title)
    const kOrig = it.originalTitle ? normalizeMediaKey(it.originalTitle) : ''
    if (blocked.has(k1) || blockedNoYear.has(kTitle)) return false
    if (kOrig && blockedNoYear.has(kOrig)) return false
    return true
  })
}

export const QUICK_FA_TO_EN_FOOD: Record<string, string> = {
  پاستا: 'pasta',
  اسپاگتی: 'spaghetti',
  پیتزا: 'pizza',
  لازانیا: 'lasagna',
  سوشی: 'sushi',
  رامن: 'ramen',
  مرغ: 'chicken',
  سالمون: 'salmon',
  ماهی: 'fish',
  استیک: 'steak',
  برگر: 'burger',
  تاکو: 'taco',
  بوریتو: 'burrito',
  سالاد: 'salad',
  سوپ: 'soup',
  کاری: 'curry',
  برنج: 'rice',
  میگو: 'shrimp',
  تخم‌مرغ: 'egg',
  املت: 'omelette',
  پنکیک: 'pancake',
  کیک: 'cake',
  دسر: 'dessert',
  آووکادو: 'avocado',
  کینوا: 'quinoa',
  گوشت: 'beef',
  بره: 'lamb',
  سبزیجات: 'vegetable',
  گیاهی: 'vegan',
  کتو: 'keto',
  توفو: 'tofu',
  نودل: 'noodle',
  ریزوتو: 'risotto',
  کباب: 'kebab',
  حمص: 'hummus',
  فلافل: 'falafel',
  شاورما: 'shawarma',
  پلو: 'pilaf',
  بامیه: 'okra',
  قارچ: 'mushroom',
  بادمجان: 'eggplant',
  اسفناج: 'spinach',
  سیب‌زمینی: 'potato',
  کدو: 'zucchini',
  عدس: 'lentil',
  نخود: 'chickpea',
  لوبیا: 'bean',
  بشامل: 'bechamel',
  ساندویچ: 'sandwich',
  صبحانه: 'breakfast',
  شام: 'dinner',
}

export function quickDictTranslateFaToEn(query: string): string | null {
  const clean = query.trim().replace(/\u200c/g, ' ')
  if (!clean) return null
  if (QUICK_FA_TO_EN_FOOD[clean]) return QUICK_FA_TO_EN_FOOD[clean]
  const words = clean.split(/\s+/)
  const hits: string[] = []
  for (const w of words) {
    if (QUICK_FA_TO_EN_FOOD[w]) hits.push(QUICK_FA_TO_EN_FOOD[w])
  }
  return hits.length ? hits.join(' ') : null
}

const clientCache = new Map<string, string>()

async function fetchJsonSafe(url: string, init?: RequestInit, ms = 6000): Promise<any | null> {
  const ac = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = typeof setTimeout !== 'undefined' ? setTimeout(() => ac?.abort(), ms) : null
  try {
    const r = await fetch(url, { ...init, signal: ac?.signal })
    if (!r.ok) return null
    return await r.json()
  } catch {
    return null
  } finally {
    if (timer !== null) clearTimeout(timer)
  }
}

export async function translateTextToEnglish(text: string): Promise<string> {
  const q = text.trim()
  if (!q || !hasPersianScript(q)) return q
  const ck = `en:${q}`
  if (clientCache.has(ck)) return clientCache.get(ck)!

  // 1. Try server AI translator (/api/translate) — best accuracy for authors, books, movies, anime, food
  if (!shouldSkipRelativeApi()) {
    const srv = await fetchJsonSafe(apiUrl('/api/translate'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts: [q], to: 'en' }),
    }, 6500)
    if (Array.isArray(srv?.translations) && srv.translations[0] && String(srv.translations[0]).trim()) {
      const out = String(srv.translations[0]).trim()
      clientCache.set(ck, out)
      return out
    }
  }

  // 2. Try quick food/common dictionary if single/two words
  const dictHit = quickDictTranslateFaToEn(q)
  if (dictHit) {
    clientCache.set(ck, dictHit)
    return dictHit
  }

  // 3. Try Persian Wikipedia langlink (excellent for books, authors, movies, series, anime)
  const wiki = await fetchJsonSafe(
    `https://fa.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      q
    )}&gsrlimit=1&prop=langlinks&lllang=en&format=json&origin=*`,
    undefined,
    4500
  )
  const pages = Object.values((wiki?.query?.pages || {}) as Record<string, { langlinks?: Array<{ '*': string }> }>)
  const enWiki = pages[0]?.langlinks?.[0]?.['*']
  if (enWiki) {
    const out = enWiki.replace(/\s*\([^)]*\)\s*$/, '').trim()
    if (out) {
      clientCache.set(ck, out)
      return out
    }
  }

  // 4. Try MyMemory public endpoint (works directly from user browsers on GitHub Pages)
  const mm = await fetchJsonSafe(
    `https://api.mymemory.translated.net/get?q=${encodeURIComponent(q.slice(0, 200))}&langpair=fa|en`,
    undefined,
    4500
  )
  const mmOut = mm?.responseData?.translatedText
  if (typeof mmOut === 'string' && mmOut.trim() && !/MYMEMORY WARNING/i.test(mmOut)) {
    const out = mmOut.trim()
    clientCache.set(ck, out)
    return out
  }

  return q
}

export async function translateBatchToPersian(texts: string[]): Promise<string[]> {
  if (!texts.length) return []
  const out = texts.map((t) => clientCache.get(`fa:${t}`) || t)
  const pendingIdx: number[] = []
  const pendingTexts: string[] = []
  texts.forEach((t, i) => {
    const s = String(t || '').trim()
    if (!s || !isMostlyEnglish(s) || clientCache.has(`fa:${s}`)) return
    pendingIdx.push(i)
    pendingTexts.push(s.slice(0, 420))
  })
  if (!pendingTexts.length) return out

  // 1. Server Gemini batch translation (fast & natural Persian)
  if (!shouldSkipRelativeApi()) {
    const srv = await fetchJsonSafe(apiUrl('/api/translate'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts: pendingTexts, to: 'fa' }),
    }, 9000)
    if (Array.isArray(srv?.translations) && srv.translations.length === pendingTexts.length) {
      pendingIdx.forEach((origI, j) => {
        const tr = String(srv.translations[j] || '').trim()
        if (tr) {
          out[origI] = tr
          clientCache.set(`fa:${texts[origI]}`, tr)
        }
      })
      return out
    }
  }

  // 2. Fallback: MyMemory for short items on static deployments (cap to first 6 to stay snappy)
  await Promise.allSettled(
    pendingIdx.slice(0, 6).map(async (origI, j) => {
      const src = pendingTexts[j].slice(0, 260)
      const mm = await fetchJsonSafe(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(src)}&langpair=en|fa`,
        undefined,
        4500
      )
      const tr = mm?.responseData?.translatedText
      if (typeof tr === 'string' && tr.trim() && !/MYMEMORY WARNING/i.test(tr) && hasPersianScript(tr)) {
        out[origI] = tr.trim()
        clientCache.set(`fa:${texts[origI]}`, tr.trim())
      }
    })
  )

  return out
}

export type MergeableIngredient = {
  name: string
  amount: string
  category: 'خواربار' | 'پروتئین' | 'میوه و سبزیجات' | 'لبنیات'
}

export type MergedGroceryItem = {
  name: string
  amounts: string[]
  category: 'خواربار' | 'پروتئین' | 'میوه و سبزیجات' | 'لبنیات'
  count: number
}

export function mergeGroceryIngredients(groups: MergeableIngredient[][]): MergedGroceryItem[] {
  const map = new Map<string, MergedGroceryItem>()
  for (const list of groups) {
    for (const ing of list) {
      const rawName = String(ing.name || '').trim()
      if (!rawName) continue
      const key = normalizeMediaKey(rawName)
      const amt = String(ing.amount || '').trim() || 'به میزان لازم'
      const ex = map.get(key)
      if (ex) {
        ex.count += 1
        if (amt && !ex.amounts.includes(amt)) ex.amounts.push(amt)
      } else {
        map.set(key, {
          name: rawName,
          amounts: [amt],
          category: ing.category || 'خواربار',
          count: 1,
        })
      }
    }
  }
  const order: Record<string, number> = {
    'میوه و سبزیجات': 0,
    پروتئین: 1,
    لبنیات: 2,
    خواربار: 3,
  }
  return Array.from(map.values()).sort(
    (a, b) => (order[a.category] ?? 9) - (order[b.category] ?? 9) || a.name.localeCompare(b.name, 'fa')
  )
}
