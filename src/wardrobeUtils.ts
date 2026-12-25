import type { WardrobeItem, WardrobeCat, WardrobeSeason, Outfit } from './store'

export const WARDROBE_CATS: Array<{
  id: WardrobeCat
  label: string
  slotLabel: string
  colorHint: string
}> = [
  { id: 'outer', label: 'مانتو و کت', slotLabel: 'لایه رویی / مانتو و کت', colorHint: '#b794f6' },
  { id: 'top', label: 'بالاتنه', slotLabel: 'بالاتنه و بلوز', colorHint: '#ff9ed2' },
  { id: 'bottom', label: 'پایین‌تنه', slotLabel: 'شلوار و دامن', colorHint: '#8fd0ff' },
  { id: 'dress', label: 'پیراهن و یکسره', slotLabel: 'پیراهن / ست یکسره', colorHint: '#f7b4d4' },
  { id: 'shoes', label: 'کفش', slotLabel: 'کفش و بوت', colorHint: '#ffd29a' },
  { id: 'bag', label: 'کیف', slotLabel: 'کیف', colorHint: '#9de8c8' },
  { id: 'acc', label: 'اکسسوری و شال', slotLabel: 'شال، جواهرات و اکسسوری', colorHint: '#ffe49e' },
]

export const WARDROBE_SEASONS: Array<{ id: WardrobeSeason; label: string }> = [
  { id: 'all', label: 'چهارفصل' },
  { id: 'spring', label: 'بهار' },
  { id: 'summer', label: 'تابستان' },
  { id: 'autumn', label: 'پاییز' },
  { id: 'winter', label: 'زمستان' },
]

export const WARDROBE_OCCASIONS: string[] = [
  'روزمره و کژوال',
  'بیمارستان و شیفت',
  'کلینیک زیبایی (شیک)',
  'دانشگاه و ارائه',
  'دارک آکادمیا',
  'مهمانی و رسمی',
  'ورزش و پیاده‌روی',
  'سفر',
]

export const WARDROBE_COLORS: Array<{ name: string; hex: string }> = [
  { name: 'مشکی', hex: '#231f2e' },
  { name: 'سفید / شیری', hex: '#f4efe6' },
  { name: 'بژ / کرم', hex: '#d8c3a5' },
  { name: 'قهوه‌ای / شکلاتی', hex: '#6f4e37' },
  { name: 'طوسی / نوک‌مدادی', hex: '#7c8194' },
  { name: 'سرمه‌ای', hex: '#233966' },
  { name: 'زرشکی / شرابی', hex: '#7b233d' },
  { name: 'زمردی / سبز یشمی', hex: '#266957' },
  { name: 'بنفش / یاسی', hex: '#8b63c9' },
  { name: 'صورتی / رز', hex: '#e284ad' },
  { name: 'آبی جین', hex: '#4f7bb5' },
  { name: 'طلایی / شتری', hex: '#c89b54' },
]

export const COLOR_HEX_MAP: Record<string, string> = Object.fromEntries(
  WARDROBE_COLORS.map((c) => [c.name, c.hex])
)

export function colorHexOf(colorName: string): string {
  const clean = (colorName || '').trim()
  if (COLOR_HEX_MAP[clean]) return COLOR_HEX_MAP[clean]
  const low = clean.toLowerCase()
  if (low.includes('مشکی') || low.includes('سیاه') || low.includes('black')) return '#231f2e'
  if (low.includes('سفید') || low.includes('شیری') || low.includes('white')) return '#f4efe6'
  if (low.includes('کرم') || low.includes('بژ') || low.includes('beige')) return '#d8c3a5'
  if (low.includes('قهوه') || low.includes('شکلات') || low.includes('brown')) return '#6f4e37'
  if (low.includes('طوسی') || low.includes('خاکستر') || low.includes('gray')) return '#7c8194'
  if (low.includes('سرمه') || low.includes('navy')) return '#233966'
  if (low.includes('زرشک') || low.includes('شراب') || low.includes('قرمز') || low.includes('burgundy')) return '#7b233d'
  if (low.includes('سبز') || low.includes('یشم') || low.includes('زیتون') || low.includes('green')) return '#266957'
  if (low.includes('بنفش') || low.includes('یاس') || low.includes('purple')) return '#8b63c9'
  if (low.includes('صورتی') || low.includes('رز') || low.includes('pink')) return '#e284ad'
  if (low.includes('آبی') || low.includes('جین') || low.includes('blue')) return '#4f7bb5'
  if (low.includes('طلا') || low.includes('شتر') || low.includes('خردل') || low.includes('gold')) return '#c89b54'
  return '#9a74d6'
}

export function catLabelOf(cat: WardrobeCat): string {
  return WARDROBE_CATS.find((c) => c.id === cat)?.label || 'لباس'
}

export function seasonLabelOf(season: WardrobeSeason): string {
  return WARDROBE_SEASONS.find((s) => s.id === season)?.label || 'چهارفصل'
}

export function filterWardrobeItems(
  items: WardrobeItem[],
  opts: {
    cat?: WardrobeCat | 'all'
    season?: WardrobeSeason | 'all'
    favOnly?: boolean
    query?: string
  }
): WardrobeItem[] {
  const q = (opts.query || '').trim().toLowerCase()
  return items.filter((item) => {
    if (opts.cat && opts.cat !== 'all' && item.cat !== opts.cat) return false
    if (opts.season && opts.season !== 'all' && item.season !== 'all' && item.season !== opts.season) return false
    if (opts.favOnly && !item.fav) return false
    if (q) {
      const hay = `${item.name} ${item.color} ${item.occasion} ${item.brand} ${item.notes} ${catLabelOf(item.cat)}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
}

const NEUTRAL_COLORS = new Set([
  'مشکی',
  'سفید / شیری',
  'بژ / کرم',
  'قهوه‌ای / شکلاتی',
  'طوسی / نوک‌مدادی',
  'سرمه‌ای',
])

export function isNeutralColor(color: string): boolean {
  if (NEUTRAL_COLORS.has(color)) return true
  return /مشکی|سفید|شیری|کرم|بژ|طوسی|سرمه|قهوه|black|white|beige|gray|navy/i.test(color)
}

/**
 * Picks a cohesive smart outfit combination from available wardrobe items,
 * prioritizing matching season/occasion and neutral-friendly harmony.
 */
export function pickSmartOutfitIds(
  items: WardrobeItem[],
  opts: { season?: WardrobeSeason; occasion?: string; seed?: number } = {}
): string[] {
  if (!items.length) return []
  const seasonFilter = opts.season && opts.season !== 'all' ? opts.season : null
  const pool = items.filter((it) => {
    if (seasonFilter && it.season !== 'all' && it.season !== seasonFilter) return false
    return true
  })
  const source = pool.length ? pool : items

  const scoreItem = (it: WardrobeItem, idx: number): number => {
    let sc = 0
    if (opts.occasion && it.occasion === opts.occasion) sc += 6
    if (it.fav) sc += 2
    if (isNeutralColor(it.color)) sc += 1
    // Light deterministic perturbation when seed changes
    const s = (opts.seed ?? 1) + idx * 17
    sc += ((s * 9301 + 49297) % 233280) / 233280 * 2.5
    return sc
  }

  const pickOne = (cat: WardrobeCat): WardrobeItem | undefined => {
    const candidates = source.filter((it) => it.cat === cat)
    if (!candidates.length) return undefined
    const ranked = candidates
      .map((it, idx) => ({ it, sc: scoreItem(it, idx) }))
      .sort((a, b) => b.sc - a.sc)
    return ranked[0]?.it
  }

  const chosen: string[] = []
  const hasDress = source.some((it) => it.cat === 'dress')
  const hasTopAndBottom = source.some((it) => it.cat === 'top') && source.some((it) => it.cat === 'bottom')

  const preferDress = hasDress && (!hasTopAndBottom || ((opts.seed ?? 0) % 3 === 2))
  if (preferDress) {
    const dr = pickOne('dress')
    if (dr) chosen.push(dr.id)
  } else {
    const top = pickOne('top')
    const bot = pickOne('bottom')
    if (top) chosen.push(top.id)
    if (bot) chosen.push(bot.id)
  }

  const outer = pickOne('outer')
  if (outer) chosen.push(outer.id)
  const shoes = pickOne('shoes')
  if (shoes) chosen.push(shoes.id)
  const bag = pickOne('bag')
  if (bag) chosen.push(bag.id)
  const acc = pickOne('acc')
  if (acc) chosen.push(acc.id)

  return chosen
}

export function resolveOutfitItems(outfit: Pick<Outfit, 'itemIds'>, items: WardrobeItem[]): WardrobeItem[] {
  const map = new Map(items.map((it) => [it.id, it]))
  return outfit.itemIds.map((id) => map.get(id)).filter((x): x is WardrobeItem => Boolean(x))
}

export function summarizeClosetForAi(items: WardrobeItem[], limit = 45): Array<{
  id: string
  name: string
  cat: string
  color: string
  season: string
  occasion: string
  wears: number
}> {
  return items.slice(0, limit).map((it) => ({
    id: it.id,
    name: it.name,
    cat: catLabelOf(it.cat),
    color: it.color,
    season: seasonLabelOf(it.season),
    occasion: it.occasion,
    wears: it.wears,
  }))
}

export function wardrobeStats(items: WardrobeItem[], outfits: Outfit[]): {
  totalItems: number
  withPhoto: number
  totalOutfits: number
  favItems: number
  topWorn: WardrobeItem | null
} {
  let withPhoto = 0
  let favItems = 0
  let topWorn: WardrobeItem | null = null
  for (const it of items) {
    if (it.img) withPhoto++
    if (it.fav) favItems++
    if (!topWorn || it.wears > topWorn.wears) topWorn = it
  }
  return {
    totalItems: items.length,
    withPhoto,
    totalOutfits: outfits.length,
    favItems,
    topWorn: topWorn && topWorn.wears > 0 ? topWorn : null,
  }
}

export function parseDataUrlImage(dataUrl: string): { mimeType: string; base64: string } | null {
  const m = /^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/i.exec((dataUrl || '').trim())
  if (!m) return null
  return {
    mimeType: m[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : m[1].toLowerCase(),
    base64: m[2],
  }
}
