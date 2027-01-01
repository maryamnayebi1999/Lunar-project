import type { Product } from '../store'

export type BottleKind = 'serum' | 'cream' | 'spray' | 'foam' | 'mask' | 'lip' | 'sun' | 'other'
export type DeskArrangeMode = 'curved' | 'routine' | 'serums_front'

export interface BottlePalette {
  glassHex: number
  liquidHex: number
  capHex: number
  accentHex: number
  labelBg: string
  labelAccent: string
  labelInk: string
  isOpaqueBody: boolean
}

export interface DeskPlacement {
  x: number
  z: number
  rotY: number
  scale: number
}

export const DESK_BOUNDS = {
  minX: -2.45,
  maxX: 2.45,
  minZ: -0.92,
  maxZ: 0.96,
} as const

export function kindOfProduct(p: Pick<Product, 'name' | 'cat'>): BottleKind {
  const t = `${p.name || ''} ${p.cat || ''}`.toLowerCase()
  if (/سرم|serum|ampoule|آمپول|دراپر/.test(t)) return 'serum'
  if (/عطر|اسپری|spray|perfume|میست|mist|تونر|toner|میسلار|micellar/.test(t)) return 'spray'
  if (/ضدآفتاب|ضد آفتاب|sun|spf/.test(t)) return 'sun'
  if (/کرم|cream|مرطوب|moistur|لوسیون|lotion|بالم|balm/.test(t)) return 'cream'
  if (/شوینده|فوم|foam|clean|ژل|gel|صابون|شامپو/.test(t)) return 'foam'
  if (/ماسک|mask/.test(t)) return 'mask'
  if (/رژ|lip|لب/.test(t)) return 'lip'
  return 'other'
}

export function clampDeskPosition(x: number, z: number): { x: number; z: number } {
  const cx = Number.isFinite(x) ? Math.max(DESK_BOUNDS.minX, Math.min(DESK_BOUNDS.maxX, x)) : 0
  const cz = Number.isFinite(z) ? Math.max(DESK_BOUNDS.minZ, Math.min(DESK_BOUNDS.maxZ, z)) : 0
  return { x: Number(cx.toFixed(3)), z: Number(cz.toFixed(3)) }
}

export function inferBottlePalette(p: Pick<Product, 'name' | 'cat' | 'actives'>): BottlePalette {
  const text = `${p.name} ${p.cat} ${p.actives}`.toLowerCase()
  const kind = kindOfProduct(p)

  if (/ویتامین\s*c|vitamin\s*c|اسکوربیک|ascorb/.test(text)) {
    return {
      glassHex: 0xffe0a8,
      liquidHex: 0xffa630,
      capHex: 0xd49b54,
      accentHex: 0xffd27a,
      labelBg: '#fff8ec',
      labelAccent: '#d97706',
      labelInk: '#2a1808',
      isOpaqueBody: false,
    }
  }
  if (/رتینول|آداپالین|retinol|adapalene|retinal/.test(text)) {
    return {
      glassHex: 0x7c4dff,
      liquidHex: 0x512da8,
      capHex: 0xc59b6d,
      accentHex: 0xe6c38d,
      labelBg: '#1c1230',
      labelAccent: '#d8b4fe',
      labelInk: '#f8f2ff',
      isOpaqueBody: kind === 'cream',
    }
  }
  if (/هیالورونیک|hyaluronic|آبرسان|b5/.test(text)) {
    return {
      glassHex: 0xd8f3ff,
      liquidHex: 0x7dd3fc,
      capHex: 0xe2e8f0,
      accentHex: 0x93c5fd,
      labelBg: '#f4fbff',
      labelAccent: '#0284c7',
      labelInk: '#0f172a',
      isOpaqueBody: false,
    }
  }
  if (/نیاسینامید|niacinamide|زینک|zinc|سالیسیلیک|salicylic|گلیکولیک|glycolic|aha|bha/.test(text)) {
    return {
      glassHex: 0xf1e8ff,
      liquidHex: 0xc4b5fd,
      capHex: 0xb7846b,
      accentHex: 0xddd6fe,
      labelBg: '#faf7ff',
      labelAccent: '#7c3aed',
      labelInk: '#1e1035',
      isOpaqueBody: false,
    }
  }
  if (/ترانکسامیک|tranexamic|گلوتاتیون|رز|rose|pdrn|مدیکیوب|medicube/.test(text)) {
    return {
      glassHex: 0xffe4f0,
      liquidHex: 0xf472b6,
      capHex: 0xd49b72,
      accentHex: 0xfbcfe8,
      labelBg: '#fff5f9',
      labelAccent: '#be185d',
      labelInk: '#2f0e1e',
      isOpaqueBody: kind === 'cream',
    }
  }
  if (kind === 'sun') {
    return {
      glassHex: 0xfff5dc,
      liquidHex: 0xfde68a,
      capHex: 0xd9a15b,
      accentHex: 0xf59e0b,
      labelBg: '#fffdf5',
      labelAccent: '#b45309',
      labelInk: '#261708',
      isOpaqueBody: true,
    }
  }
  if (kind === 'cream') {
    return {
      glassHex: 0xf8e7ee,
      liquidHex: 0xfbcfe8,
      capHex: 0xd49b6a,
      accentHex: 0xf472b6,
      labelBg: '#fff8fb',
      labelAccent: '#9d174d',
      labelInk: '#2c1020',
      isOpaqueBody: true,
    }
  }
  if (kind === 'foam') {
    return {
      glassHex: 0xdcfce7,
      liquidHex: 0x6ee7b7,
      capHex: 0xf1f5f9,
      accentHex: 0x34d399,
      labelBg: '#f6fffb',
      labelAccent: '#047857',
      labelInk: '#0c261c',
      isOpaqueBody: false,
    }
  }
  if (kind === 'lip') {
    return {
      glassHex: 0x3b1838,
      liquidHex: 0xec4899,
      capHex: 0xe6b86a,
      accentHex: 0xf472b6,
      labelBg: '#2b1028',
      labelAccent: '#f9a8d4',
      labelInk: '#fff1f7',
      isOpaqueBody: true,
    }
  }
  return {
    glassHex: 0xe9dcff,
    liquidHex: 0xc084fc,
    capHex: 0xc98d6b,
    accentHex: 0xe9d5ff,
    labelBg: '#faf5ff',
    labelAccent: '#6d28d9',
    labelInk: '#1f1035',
    isOpaqueBody: false,
  }
}

export function computeDeskLayout(
  products: Product[],
  mode: DeskArrangeMode,
  amIds: string[] = [],
  pmIds: string[] = [],
  respectCustomPos = true
): Record<string, DeskPlacement> {
  const out: Record<string, DeskPlacement> = {}
  if (!products.length) return out

  const amSet = new Set(amIds)
  const pmSet = new Set(pmIds)

  if (mode === 'routine') {
    const amList: Product[] = []
    const pmList: Product[] = []
    const otherList: Product[] = []
    for (const p of products) {
      if (amSet.has(p.id) && !pmSet.has(p.id)) amList.push(p)
      else if (pmSet.has(p.id)) pmList.push(p)
      else if (amSet.has(p.id)) amList.push(p)
      else otherList.push(p)
    }

    const placeGroup = (list: Product[], xCenter: number, xSpread: number, zBase: number) => {
      const cols = Math.max(1, Math.min(4, Math.ceil(Math.sqrt(list.length * 1.3))))
      list.forEach((p, idx) => {
        if (respectCustomPos && p.deskPos) {
          const c = clampDeskPosition(p.deskPos.x, p.deskPos.z)
          out[p.id] = { ...c, rotY: -c.x * 0.08, scale: 1 }
          return
        }
        const row = Math.floor(idx / cols)
        const col = idx % cols
        const inRow = Math.min(cols, list.length - row * cols)
        const dx = inRow > 1 ? ((col - (inRow - 1) / 2) * xSpread) / Math.max(1, cols - 1) : 0
        const c = clampDeskPosition(xCenter + dx, zBase - row * 0.52)
        out[p.id] = { ...c, rotY: -c.x * 0.09, scale: 1 }
      })
    }

    placeGroup(amList, 1.32, 1.65, 0.52)
    placeGroup(pmList, -1.32, 1.65, 0.52)
    placeGroup(otherList, 0, 1.4, -0.25)
    return out
  }

  // Sort: serums front, then creams/lip/sun, then sprays/foams/tall items in back
  const rank = (p: Product): number => {
    const k = kindOfProduct(p)
    if (mode === 'serums_front') {
      if (k === 'serum') return 0
      if (k === 'lip' || k === 'cream') return 1
      if (k === 'sun' || k === 'mask') return 2
      return 3
    }
    if (k === 'serum') return 0
    if (k === 'cream' || k === 'lip') return 1
    if (k === 'sun' || k === 'mask') return 2
    return 3
  }

  const ordered = [...products].sort((a, b) => rank(a) - rank(b))
  const perRow = ordered.length <= 3 ? ordered.length : Math.min(6, Math.ceil(ordered.length / 2))

  ordered.forEach((p, idx) => {
    if (respectCustomPos && p.deskPos) {
      const c = clampDeskPosition(p.deskPos.x, p.deskPos.z)
      out[p.id] = { ...c, rotY: -c.x * 0.08, scale: 1 }
      return
    }
    const row = Math.floor(idx / perRow)
    const col = idx % perRow
    const countInRow = Math.min(perRow, ordered.length - row * perRow)
    const span = Math.min(4.2, Math.max(0.85, (countInRow - 1) * 0.72))
    const x = countInRow > 1 ? -span / 2 + (col / (countInRow - 1)) * span : 0
    // Front arc curves gently closer at center, taller foams/sprays step back
    const arcCurve = x * x * -0.04
    const tierOffset = rank(p) * 0.08
    const z = 0.56 - row * 0.56 - tierOffset + arcCurve
    const clamped = clampDeskPosition(x, z)
    const scale = mode === 'serums_front' && kindOfProduct(p) === 'serum' ? 1.12 : 1
    out[p.id] = {
      x: clamped.x,
      z: clamped.z,
      rotY: Number((-clamped.x * 0.11).toFixed(3)),
      scale,
    }
  })

  return out
}
