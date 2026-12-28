import type { State } from './store'

export const BUCKET_KEYS = [
  'tasks',
  'books',
  'media',
  'lists',
  'journal',
  'beauty',
  'wellness',
  'finance',
  'goals',
  'wardrobe',
  'life',
  'canvas',
  'notes',
  'settings',
] as const

export type BucketKey = (typeof BUCKET_KEYS)[number]

export const BUCKET_FIELDS: Record<BucketKey, Array<keyof State>> = {
  tasks: ['tasks', 'reminders', 'habits'],
  books: ['books', 'readLog'],
  media: ['media'],
  lists: ['lists'],
  journal: ['journal', 'sessions'],
  beauty: ['products', 'routines', 'routineLog'],
  wellness: ['rest', 'cycles', 'cycleLogs', 'weights', 'workouts', 'meds'],
  finance: ['txs', 'budgets', 'savings', 'subs', 'debts', 'loans', 'finCats'],
  goals: ['goals'],
  wardrobe: ['wardrobe', 'outfits'],
  life: ['life'],
  canvas: ['placed', 'favStickers', 'customStickers', 'ink'],
  notes: ['dayNotes', 'notified', 'hot'],
  settings: ['settings'],
}

export const CLOUD_BUCKET_MAX_BYTES = 820 * 1024
const LARGE_DATA_URL_THRESHOLD = 30 * 1024

export function stripUndefined<T>(value: T): T {
  if (value === null || typeof value !== 'object') return value
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefined(item)) as unknown as T
  }
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (v === undefined) continue
    out[k] = stripUndefined(v)
  }
  return out as T
}

export function extractBucketData(state: State, bucket: BucketKey): Record<string, unknown> {
  const fields = BUCKET_FIELDS[bucket]
  const raw: Record<string, unknown> = {}
  for (const f of fields) {
    raw[f] = state[f]
  }
  return stripUndefined(raw)
}

export function estimateJsonBytes(value: unknown): number {
  try {
    const str = JSON.stringify(value)
    return str ? str.length * 2 : 0
  } catch {
    return 0
  }
}

function scrubLargeDataUrls(value: unknown, state: { trimmed: boolean }): unknown {
  if (typeof value === 'string') {
    if (value.startsWith('data:image/') && value.length > LARGE_DATA_URL_THRESHOLD) {
      state.trimmed = true
      return ''
    }
    return value
  }
  if (Array.isArray(value)) {
    return value.map((item) => scrubLargeDataUrls(item, state))
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = scrubLargeDataUrls(v, state)
    }
    return out
  }
  return value
}

export function prepareBucketForCloud(data: Record<string, unknown>): {
  data: Record<string, unknown>
  trimmed: boolean
  tooLarge: boolean
} {
  const cleaned = stripUndefined(data)
  if (estimateJsonBytes(cleaned) <= CLOUD_BUCKET_MAX_BYTES) {
    return { data: cleaned, trimmed: false, tooLarge: false }
  }
  const tracker = { trimmed: false }
  const scrubbed = scrubLargeDataUrls(cleaned, tracker) as Record<string, unknown>
  const tooLarge = estimateJsonBytes(scrubbed) > CLOUD_BUCKET_MAX_BYTES
  return { data: scrubbed, trimmed: tracker.trimmed, tooLarge }
}

export function applyBucketData(state: State, bucket: BucketKey, data: Record<string, unknown>): State {
  const allowed = BUCKET_FIELDS[bucket]
  const next: Record<string, unknown> = { ...state }
  for (const field of allowed) {
    if (Object.prototype.hasOwnProperty.call(data, field) && data[field] !== undefined) {
      next[field] = data[field]
    }
  }
  return next as unknown as State
}

export function computeBucketHash(data: Record<string, unknown>): string {
  try {
    return JSON.stringify(stripUndefined(data))
  } catch {
    return ''
  }
}

export function isBucketPopulated(data: Record<string, unknown>, bucket: BucketKey): boolean {
  if (bucket === 'settings') return true
  for (const [key, val] of Object.entries(data)) {
    if (Array.isArray(val) && val.length > 0) return true
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      if (key === 'life') {
        const lf = val as {
          applied?: boolean
          goals?: unknown[]
          pipe?: unknown[]
          papers?: unknown[]
          errors?: unknown[]
          body?: unknown[]
          refl?: Record<string, unknown>
          learn?: Record<string, unknown>
          name?: string
        }
        if (
          lf.applied ||
          (lf.name && lf.name.trim()) ||
          (lf.goals && lf.goals.length > 0) ||
          (lf.pipe && lf.pipe.length > 0) ||
          (lf.papers && lf.papers.length > 0) ||
          (lf.errors && lf.errors.length > 0) ||
          (lf.body && lf.body.length > 0) ||
          (lf.refl && Object.keys(lf.refl).length > 0) ||
          (lf.learn && Object.keys(lf.learn).length > 0)
        ) {
          return true
        }
      } else if (Object.keys(val as Record<string, unknown>).length > 0) {
        return true
      }
    }
  }
  return false
}

export function detectDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'دستگاه ناشناس'
  const ua = navigator.userAgent || ''
  if (/iPad/i.test(ua)) return 'تبلت iPad'
  if (/iPhone/i.test(ua)) return 'گوشی iPhone'
  if (/Android/i.test(ua) && /Mobile/i.test(ua)) return 'گوشی اندروید'
  if (/Android/i.test(ua)) return 'تبلت اندروید'
  if (/Macintosh|Mac OS X/i.test(ua)) return 'لپ‌تاپ Mac'
  if (/Windows/i.test(ua)) return 'لپ‌تاپ Windows'
  if (/Linux/i.test(ua)) return 'لپ‌تاپ Linux'
  return 'مرورگر وب'
}

export function sanitizeDeviceId(raw: string): string {
  const clean = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48)
  return clean || 'dev-web'
}
