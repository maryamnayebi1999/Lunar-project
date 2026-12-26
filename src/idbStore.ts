const DB_NAME = 'lunar-planner-db'
const STORE_NAME = 'kv'
const STATE_KEY = 'lunar-v1'
const LOCAL_MIRROR_LIMIT = 3_800_000 // ~3.8M UTF-16 chars cap guard before skipping localStorage mirror

export type StorageSummary = {
  backend: 'indexeddb' | 'localstorage'
  usedBytes: number
  quotaBytes: number
  persisted: boolean
  pct: number
}

export function estimateStringBytes(s: string): number {
  return s.length * 2
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '۰ B'
  if (bytes < 1024) return `${Math.round(bytes)} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

export function shouldMirrorLocal(serialized: string): boolean {
  return serialized.length > 0 && serialized.length <= LOCAL_MIRROR_LIMIT
}

export function computeStoragePct(usedBytes: number, quotaBytes: number): number {
  if (!Number.isFinite(quotaBytes) || quotaBytes <= 0) return 0
  return Math.max(0, Math.min(100, (usedBytes / quotaBytes) * 100))
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'))
      return
    }
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'))
  })
}

export async function idbReadState(): Promise<string | null> {
  try {
    const db = await openDb()
    return await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const req = tx.objectStore(STORE_NAME).get(STATE_KEY)
      req.onsuccess = () => {
        const val = req.result
        resolve(typeof val === 'string' ? val : val ? JSON.stringify(val) : null)
      }
      req.onerror = () => reject(req.error || new Error('IDB read failed'))
    })
  } catch {
    return null
  }
}

export async function idbWriteState(serialized: string): Promise<boolean> {
  try {
    const db = await openDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).put(serialized, STATE_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error || new Error('IDB write failed'))
      tx.onabort = () => reject(tx.error || new Error('IDB write aborted'))
    })
    return true
  } catch {
    return false
  }
}

export async function idbSaveMeta(key: string, value: string): Promise<void> {
  try {
    const db = await openDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).put(value, key)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error || new Error('IDB meta failed'))
    })
  } catch {}
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      return await navigator.storage.persist()
    }
  } catch {}
  return false
}

export async function getStorageSummary(serializedFallback = ''): Promise<StorageSummary> {
  let persisted = false
  let usedBytes = estimateStringBytes(serializedFallback)
  let quotaBytes = 5 * 1024 * 1024
  let backend: StorageSummary['backend'] = typeof indexedDB !== 'undefined' ? 'indexeddb' : 'localstorage'

  try {
    if (navigator.storage && typeof navigator.storage.persisted === 'function') {
      persisted = await navigator.storage.persisted()
    }
    if (navigator.storage && typeof navigator.storage.estimate === 'function') {
      const est = await navigator.storage.estimate()
      if (typeof est.quota === 'number' && est.quota > 0) {
        quotaBytes = est.quota
      }
      if (typeof est.usage === 'number' && est.usage > usedBytes) {
        usedBytes = est.usage
      }
    } else if (backend === 'indexeddb') {
      quotaBytes = 250 * 1024 * 1024
    }
  } catch {
    if (backend === 'indexeddb') quotaBytes = 250 * 1024 * 1024
  }

  return {
    backend,
    usedBytes,
    quotaBytes,
    persisted,
    pct: computeStoragePct(usedBytes, quotaBytes),
  }
}
