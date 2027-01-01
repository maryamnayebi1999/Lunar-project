import { isForbiddenBrand, type BeautyOrigin } from './beautyCatalog.ts'

export type BeautySearchSourceId = 'all' | 'catalog' | 'obf' | 'wiki_fa' | 'wiki_en' | 'makeup' | 'ai'

export interface BeautySourceCitation {
  url: string
  title: string
}

export interface BeautySearchItem {
  name: string
  brand: string
  cat: string
  skin: string
  actives: string
  howto: string
  img?: string
  url?: string
  origin: BeautyOrigin | ''
  src: string
  sourceId: Exclude<BeautySearchSourceId, 'all'>
  why?: string
  aiPowered?: boolean
}

export interface BeautySearchResponse {
  items: BeautySearchItem[]
  aiSummary?: string
  sources: BeautySourceCitation[]
  sourceStats: Record<string, number>
  aiUsed: boolean
  aiNote?: string
}

export const BEAUTY_SOURCE_LABELS: Record<Exclude<BeautySearchSourceId, 'all'>, string> = {
  catalog: 'بانک تخصصی LUNAR',
  obf: 'Open Beauty Facts',
  wiki_fa: 'ویکی‌پدیا فارسی',
  wiki_en: 'ویکی‌پدیا انگلیسی',
  makeup: 'Makeup API',
  ai: 'هوش مصنوعی + وب',
}

const normDedupeKey = (name: string, brand: string) =>
  `${name} ${brand}`
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u200c\-_.,/()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/**
 * Deduplicates beauty search results across multiple sources while preserving
 * richer entries (e.g., keeping an image or actives text from a duplicate hit)
 * and strictly excluding forbidden brands (The Ordinary).
 */
export function dedupeAndFilterBeautyItems(
  items: BeautySearchItem[],
  origin: 'all' | BeautyOrigin = 'all',
  sourceFilter: BeautySearchSourceId = 'all',
  limit = 32
): BeautySearchItem[] {
  const byKey = new Map<string, BeautySearchItem>()

  for (const raw of items) {
    const name = String(raw.name || '').trim()
    const brand = String(raw.brand || '').trim()
    if (!name) continue
    if (isForbiddenBrand(`${name} ${brand} ${raw.url || ''}`)) continue
    if (origin !== 'all' && raw.origin && raw.origin !== origin) continue
    if (sourceFilter !== 'all' && raw.sourceId !== sourceFilter) continue

    const key = normDedupeKey(name, brand)
    if (!key) continue

    const existing = byKey.get(key)
    if (!existing) {
      byKey.set(key, { ...raw, name, brand })
    } else {
      // Merge useful fields (image, actives, howto, skin, url) into the higher-priority item
      byKey.set(key, {
        ...existing,
        img: existing.img || raw.img,
        url: existing.url || raw.url,
        cat: existing.cat || raw.cat,
        skin: existing.skin || raw.skin,
        actives: existing.actives || raw.actives,
        howto: existing.howto || raw.howto,
        why: existing.why || raw.why,
        aiPowered: existing.aiPowered || raw.aiPowered,
      })
    }
  }

  return Array.from(byKey.values()).slice(0, limit)
}

export function computeBeautySourceStats(items: BeautySearchItem[]): Record<string, number> {
  const stats: Record<string, number> = {}
  for (const it of items) {
    stats[it.sourceId] = (stats[it.sourceId] || 0) + 1
  }
  return stats
}

/**
 * Maps Persian/English cosmetic search terms to a Makeup API `product_type`
 * when applicable so queries stay fast and relevant.
 */
export function matchMakeupProductType(query: string): string | null {
  const q = query.toLowerCase()
  if (/lipstick|رژ\s*لب|لیپ|lip\s*stick/.test(q)) return 'lipstick'
  if (/lip\s*gloss|lip\s*balm|برق\s*لب|لیپ\s*گلاس|لیپ\s*بالم/.test(q)) return 'lip_liner'
  if (/foundation|کرم\s*پودر|کرم‌پودر|فاندیشن/.test(q)) return 'foundation'
  if (/mascara|ریمل/.test(q)) return 'mascara'
  if (/eyeliner|خط\s*چشم/.test(q)) return 'eyeliner'
  if (/eyeshadow|سایه\s*چشم|پالت\s*سایه/.test(q)) return 'eyeshadow'
  if (/blush|رژ\s*گونه|رژگونه/.test(q)) return 'blush'
  if (/bronzer|برنزر/.test(q)) return 'bronzer'
  if (/nail|لاک/.test(q)) return 'nail_polish'
  if (/brow|ابرو/.test(q)) return 'eyebrow'
  return null
}

/**
 * Sanitizes a raw URL to allow only safe https links in UI citations and images.
 */
export function safeHttpsUrl(raw?: string): string | undefined {
  if (!raw) return undefined
  const s = String(raw).trim().replace(/^http:\/\//i, 'https://')
  try {
    const u = new URL(s)
    if (u.protocol !== 'https:') return undefined
    return u.toString()
  } catch {
    return undefined
  }
}
