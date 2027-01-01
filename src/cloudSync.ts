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
  tasks: ['tasks', 'reminders', 'habits', 'occasions'],
  books: ['books', 'readLog'],
  media: ['media'],
  lists: ['lists', 'gifts'],
  journal: ['journal', 'sessions'],
  beauty: ['products', 'routines', 'routineLog', 'academyLessons'],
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

function sortDeep(value: unknown): unknown {
  if (value === null || typeof value !== 'object') return value
  if (Array.isArray(value)) {
    return value.filter((item) => item !== undefined).map(sortDeep)
  }
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  const out: Record<string, unknown> = {}
  for (const [k, v] of entries) {
    out[k] = sortDeep(v)
  }
  return out
}

export function computeBucketHash(data: Record<string, unknown>): string {
  try {
    return JSON.stringify(sortDeep(data))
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

export interface SyncMeta {
  uid?: string
  timestamps: Partial<Record<BucketKey, number>>
  hashes: Partial<Record<BucketKey, string>>
  dirty: Partial<Record<BucketKey, number>>
}

function mergeStringArrays(localArr: unknown, remoteArr: unknown): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  const push = (arr: unknown) => {
    if (!Array.isArray(arr)) return
    for (const item of arr) {
      if (typeof item !== 'string' || seen.has(item)) continue
      seen.add(item)
      out.push(item)
    }
  }
  push(localArr)
  push(remoteArr)
  return out
}

function mergeObjectArrays(
  localArr: unknown,
  remoteArr: unknown,
  keyFn: (item: Record<string, unknown>, idx: number) => string,
  mergeMatched?: (localItem: Record<string, unknown>, remoteItem: Record<string, unknown>) => Record<string, unknown>
): Array<Record<string, unknown>> {
  const lList = Array.isArray(localArr) ? localArr.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object') : []
  const rList = Array.isArray(remoteArr) ? remoteArr.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object') : []
  const remoteByKey = new Map<string, Record<string, unknown>>()
  rList.forEach((item, idx) => {
    remoteByKey.set(keyFn(item, idx), item)
  })
  const seen = new Set<string>()
  const out: Array<Record<string, unknown>> = []
  lList.forEach((localItem, idx) => {
    const k = keyFn(localItem, idx)
    seen.add(k)
    const remoteItem = remoteByKey.get(k)
    if (remoteItem && mergeMatched) {
      out.push(mergeMatched(localItem, remoteItem))
    } else {
      out.push(localItem)
    }
  })
  rList.forEach((remoteItem, idx) => {
    const k = keyFn(remoteItem, idx)
    if (!seen.has(k)) {
      seen.add(k)
      out.push(remoteItem)
    }
  })
  return out
}

const byId = (item: Record<string, unknown>, idx: number) =>
  typeof item.id === 'string' && item.id ? `id:${item.id}` : `raw:${idx}:${JSON.stringify(sortDeep(item))}`

const byDate = (item: Record<string, unknown>, idx: number) =>
  typeof item.date === 'string' && item.date ? `date:${item.date}` : byId(item, idx)

const asObj = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {}

export function mergeBucketData(
  bucket: BucketKey,
  localRaw: Record<string, unknown>,
  remoteRaw: Record<string, unknown>
): Record<string, unknown> {
  const local = asObj(localRaw)
  const remote = asObj(remoteRaw)

  switch (bucket) {
    case 'tasks':
      return stripUndefined({
        tasks: mergeObjectArrays(local.tasks, remote.tasks, byId, (l, r) => ({
          ...r,
          ...l,
          doneDates: l.doneDates || r.doneDates ? mergeStringArrays(l.doneDates, r.doneDates) : undefined,
        })),
        reminders: mergeObjectArrays(local.reminders, remote.reminders, byId),
        habits: mergeObjectArrays(local.habits, remote.habits, byId, (l, r) => ({
          ...r,
          ...l,
          days: mergeStringArrays(l.days, r.days),
        })),
        occasions: mergeObjectArrays(local.occasions, remote.occasions, byId),
      })
    case 'books': {
      const lLog = asObj(local.readLog)
      const rLog = asObj(remote.readLog)
      const readLog: Record<string, number> = {}
      for (const k of new Set([...Object.keys(rLog), ...Object.keys(lLog)])) {
        const lv = typeof lLog[k] === 'number' ? (lLog[k] as number) : 0
        const rv = typeof rLog[k] === 'number' ? (rLog[k] as number) : 0
        readLog[k] = Math.max(lv, rv)
      }
      return stripUndefined({
        books: mergeObjectArrays(local.books, remote.books, byId),
        readLog,
      })
    }
    case 'media':
      return stripUndefined({ media: mergeObjectArrays(local.media, remote.media, byId) })
    case 'lists':
      return stripUndefined({
        lists: mergeObjectArrays(local.lists, remote.lists, byId, (l, r) => ({
          ...r,
          ...l,
          items: mergeObjectArrays(l.items, r.items, byId),
        })),
        gifts: mergeObjectArrays(local.gifts, remote.gifts, byId),
      })
    case 'journal':
      return stripUndefined({
        journal: mergeObjectArrays(local.journal, remote.journal, byId),
        sessions: mergeObjectArrays(local.sessions, remote.sessions, byId),
      })
    case 'beauty': {
      const lLog = asObj(local.routineLog)
      const rLog = asObj(remote.routineLog)
      const routineLog: Record<string, string[]> = {}
      for (const k of new Set([...Object.keys(rLog), ...Object.keys(lLog)])) {
        routineLog[k] = mergeStringArrays(lLog[k], rLog[k])
      }
      return stripUndefined({
        products: mergeObjectArrays(local.products, remote.products, byId),
        routines: mergeObjectArrays(local.routines, remote.routines, byId, (l, r) => ({
          ...r,
          ...l,
          items: mergeStringArrays(l.items, r.items),
        })),
        routineLog,
      })
    }
    case 'wellness':
      return stripUndefined({
        rest: mergeObjectArrays(local.rest, remote.rest, byDate),
        cycles: mergeObjectArrays(local.cycles, remote.cycles, byId),
        cycleLogs: { ...asObj(remote.cycleLogs), ...asObj(local.cycleLogs) },
        weights: mergeObjectArrays(local.weights, remote.weights, byId),
        workouts: mergeObjectArrays(local.workouts, remote.workouts, byId),
        meds: mergeObjectArrays(local.meds, remote.meds, byId, (l, r) => ({
          ...r,
          ...l,
          taken: mergeStringArrays(l.taken, r.taken),
        })),
      })
    case 'finance':
      return stripUndefined({
        txs: mergeObjectArrays(local.txs, remote.txs, byId),
        budgets: { ...asObj(remote.budgets), ...asObj(local.budgets) },
        savings: mergeObjectArrays(local.savings, remote.savings, byId),
        subs: mergeObjectArrays(local.subs, remote.subs, byId),
        debts: mergeObjectArrays(local.debts, remote.debts, byId),
        loans: mergeObjectArrays(local.loans, remote.loans, byId),
        finCats: mergeObjectArrays(local.finCats, remote.finCats, byId),
      })
    case 'goals':
      return stripUndefined({
        goals: mergeObjectArrays(local.goals, remote.goals, byId, (l, r) => ({
          ...r,
          ...l,
          steps: mergeObjectArrays(l.steps, r.steps, byId),
        })),
      })
    case 'wardrobe':
      return stripUndefined({
        wardrobe: mergeObjectArrays(local.wardrobe, remote.wardrobe, byId),
        outfits: mergeObjectArrays(local.outfits, remote.outfits, byId),
      })
    case 'life': {
      const lLife = asObj(local.life)
      const rLife = asObj(remote.life)
      return stripUndefined({
        life: {
          name: (typeof lLife.name === 'string' && lLife.name.trim() ? lLife.name : rLife.name) || '',
          applied: Boolean(lLife.applied || rLife.applied),
          goals: mergeObjectArrays(lLife.goals, rLife.goals, byId),
          pipe: mergeObjectArrays(lLife.pipe, rLife.pipe, byId),
          papers: mergeObjectArrays(lLife.papers, rLife.papers, byId),
          refl: { ...asObj(rLife.refl), ...asObj(lLife.refl) },
          learn: { ...asObj(rLife.learn), ...asObj(lLife.learn) },
          errors: mergeObjectArrays(lLife.errors, rLife.errors, byId),
          body: mergeObjectArrays(lLife.body, rLife.body, byId),
        },
      })
    }
    case 'canvas': {
      const lPlaced = asObj(local.placed)
      const rPlaced = asObj(remote.placed)
      const placed: Record<string, Array<Record<string, unknown>>> = {}
      for (const k of new Set([...Object.keys(rPlaced), ...Object.keys(lPlaced)])) {
        placed[k] = mergeObjectArrays(lPlaced[k], rPlaced[k], byId)
      }
      return stripUndefined({
        placed,
        favStickers: mergeStringArrays(local.favStickers, remote.favStickers),
        customStickers: mergeObjectArrays(local.customStickers, remote.customStickers, byId),
        ink: { ...asObj(remote.ink), ...asObj(local.ink) },
      })
    }
    case 'notes':
      return stripUndefined({
        dayNotes: { ...asObj(remote.dayNotes), ...asObj(local.dayNotes) },
        notified: { ...asObj(remote.notified), ...asObj(local.notified) },
        hot: { ...asObj(remote.hot), ...asObj(local.hot) },
      })
    case 'settings':
      return stripUndefined({
        settings: { ...asObj(remote.settings), ...asObj(local.settings) },
      })
  }
}

export interface ReconcileInput {
  bucket: BucketKey
  localData: Record<string, unknown>
  localHash: string
  localPop: boolean
  localIsDefault?: boolean
  dirtyAt: number
  syncedHash?: string
  syncedTs: number
  remoteData?: Record<string, unknown>
  remoteHash?: string
  remoteTs?: number
  forcePushLocal?: boolean
  now: number
}

export type ReconcileResult =
  | { action: 'noop' }
  | { action: 'synced'; hash: string; ts: number }
  | { action: 'pull'; data: Record<string, unknown>; hash: string; ts: number }
  | { action: 'push'; data: Record<string, unknown>; ts: number }
  | { action: 'merge'; data: Record<string, unknown>; ts: number }

export function reconcileBucket(input: ReconcileInput): ReconcileResult {
  const {
    bucket,
    localData,
    localHash,
    localPop,
    localIsDefault = false,
    dirtyAt,
    syncedHash,
    syncedTs,
    remoteData,
    remoteHash = '',
    remoteTs = 0,
    forcePushLocal = false,
    now,
  } = input

  // Bucket is locally diverged if user explicitly modified it while offline/unsynced
  // OR if our hash differs from the last hash we agreed on with cloud.
  const isLocallyDirty = dirtyAt > 0 || (syncedHash !== undefined && localHash !== syncedHash)

  if (!remoteData) {
    if (localPop || (isLocallyDirty && syncedHash !== undefined)) {
      return {
        action: 'push',
        data: localData,
        ts: Math.max(dirtyAt, syncedTs + 1, now),
      }
    }
    return { action: 'noop' }
  }

  if (remoteHash === localHash) {
    return {
      action: 'synced',
      hash: remoteHash,
      ts: Math.max(syncedTs, remoteTs),
    }
  }

  if (forcePushLocal) {
    return {
      action: 'push',
      data: localData,
      ts: Math.max(dirtyAt, syncedTs + 1, remoteTs + 1, now),
    }
  }

  if (isLocallyDirty) {
    const remoteChangedSinceSync =
      (syncedHash !== undefined && remoteHash !== syncedHash && remoteTs > syncedTs) ||
      (syncedHash === undefined && remoteTs > syncedTs && syncedTs > 0)

    if (!remoteChangedSinceSync) {
      // Only this device edited the bucket (e.g., while offline). Never let old cloud overwrite offline edits.
      return {
        action: 'push',
        data: localData,
        ts: Math.max(dirtyAt, syncedTs + 1, remoteTs + 1, now),
      }
    }

    // Both this device offline AND another device changed this bucket independently: merge instead of losing either.
    return {
      action: 'merge',
      data: mergeBucketData(bucket, localData, remoteData),
      ts: Math.max(dirtyAt, syncedTs + 1, remoteTs + 1, now),
    }
  }

  // Device has no prior sync baseline with this account, yet already holds non-default local data (e.g. used offline before signing in).
  if (syncedHash === undefined && localPop && !localIsDefault) {
    return {
      action: 'merge',
      data: mergeBucketData(bucket, localData, remoteData),
      ts: Math.max(remoteTs + 1, now),
    }
  }

  // Do not downgrade clean local state if a stale cache/snapshot reports an older timestamp than what we already synced.
  if (syncedTs > 0 && remoteTs > 0 && remoteTs < syncedTs) {
    return { action: 'noop' }
  }

  return {
    action: 'pull',
    data: remoteData,
    hash: remoteHash,
    ts: Math.max(syncedTs, remoteTs),
  }
}
