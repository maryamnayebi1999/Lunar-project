import { apiFetchJson, apiUrl, shouldSkipRelativeApi } from './api'
import { isForbiddenBrand } from './beautyCatalog'
import { hasPersian } from './persianMedia'
import { quickDictTranslateFaToEn, translateTextToEnglish } from './translate'

export interface OnlineBeautyImageCandidate {
  url: string
  title: string
  source: string
}

const httpsUrl = (u?: string) => (u ? u.replace(/^http:\/\//i, 'https://').trim() : '')

/**
 * Resolves a CORS-safe image URL that can be drawn onto HTML5 Canvas / WebGL textures.
 * Data URLs pass through untouched; external HTTPS URLs go through `/api/beauty/image-proxy`
 * when an API backend is available, or try direct CORS fetch fallback on static GitHub Pages.
 */
export function getProxyImageUrl(imgUrl: string): string {
  const clean = imgUrl.trim()
  if (!clean) return ''
  if (clean.startsWith('data:') || clean.startsWith('blob:')) return clean
  if (!/^https?:\/\//i.test(clean)) return clean
  if (shouldSkipRelativeApi()) return clean
  return apiUrl(`/api/beauty/image-proxy?url=${encodeURIComponent(clean)}`)
}

export async function searchProductImagesOnline(
  name: string,
  brand = '',
  cat = ''
): Promise<{ candidates: OnlineBeautyImageCandidate[]; viaServer: boolean }> {
  const q = [brand, name].filter(Boolean).join(' ').trim() || cat.trim()
  if (!q) return { candidates: [], viaServer: false }

  const srv = await apiFetchJson<{ candidates?: OnlineBeautyImageCandidate[] }>(
    '/api/beauty/image',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, brand, cat }),
    },
    14000
  )

  if (srv.ok && srv.data && Array.isArray(srv.data.candidates)) {
    const clean = srv.data.candidates.filter(
      (c) => c && typeof c.url === 'string' && c.url.startsWith('http') && !isForbiddenBrand(`${c.title} ${c.url}`)
    )
    if (clean.length > 0) return { candidates: clean.slice(0, 8), viaServer: true }
  }

  // Static / direct browser fallback (Open Beauty Facts + Wikimedia Commons + Wikipedia)
  const out: OnlineBeautyImageCandidate[] = []
  const enTerm = hasPersian(q)
    ? (await translateTextToEnglish(q).catch(() => '')) || quickDictTranslateFaToEn(q) || q
    : q

  try {
    const r = await fetch(
      `https://world.openbeautyfacts.org/cgi/search.pl?search_simple=1&action=process&json=1&page_size=10&fields=product_name,brands,image_front_url,image_front_small_url&search_terms=${encodeURIComponent(
        enTerm
      )}`
    )
    if (r.ok) {
      const d = (await r.json()) as {
        products?: Array<{
          product_name?: string
          brands?: string
          image_front_url?: string
          image_front_small_url?: string
        }>
      }
      for (const p of d.products || []) {
        const img = httpsUrl(p.image_front_url || p.image_front_small_url)
        if (!img || isForbiddenBrand(`${p.product_name || ''} ${p.brands || ''}`)) continue
        out.push({
          url: img,
          title: [p.brands, p.product_name].filter(Boolean).join(' — ') || q,
          source: 'Open Beauty Facts',
        })
      }
    }
  } catch {}

  if (out.length < 4) {
    try {
      const r = await fetch(
        `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=5&prop=pageimages&piprop=thumbnail&pithumbsize=480&gsrsearch=${encodeURIComponent(
          `${enTerm} skincare`
        )}`
      )
      if (r.ok) {
        const d = (await r.json()) as {
          query?: { pages?: Record<string, { title?: string; thumbnail?: { source?: string } }> }
        }
        for (const p of Object.values(d.query?.pages || {})) {
          const img = httpsUrl(p.thumbnail?.source)
          if (!img || isForbiddenBrand(p.title || '')) continue
          out.push({
            url: img,
            title: String(p.title || q),
            source: 'Wikipedia',
          })
        }
      }
    } catch {}
  }

  const seen = new Set<string>()
  const deduped = out.filter((c) => {
    if (!c.url || seen.has(c.url)) return false
    seen.add(c.url)
    return true
  })

  return { candidates: deduped.slice(0, 8), viaServer: false }
}
