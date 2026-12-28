import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth'
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase'
import { empty, useS } from './store'
import {
  BUCKET_KEYS,
  applyBucketData,
  computeBucketHash,
  detectDeviceLabel,
  extractBucketData,
  isBucketPopulated,
  prepareBucketForCloud,
  reconcileBucket,
  sanitizeDeviceId,
  type BucketKey,
  type SyncMeta,
} from './cloudSync'

export type SyncStatus = 'signed-out' | 'offline' | 'syncing' | 'synced' | 'error'

interface CloudSyncValue {
  authReady: boolean
  user: User | null
  syncStatus: SyncStatus
  syncError: string
  syncErrorCode: string
  lastSyncedAt: number | null
  trimmedWarning: boolean
  signInWithGoogle: () => Promise<void>
  signInWithGoogleCredential: (idToken: string) => Promise<void>
  signOutCloud: () => Promise<void>
  syncNow: () => Promise<void>
}

const SYNC_META_KEY = 'lunar-sync-meta-v1'
const DEVICE_ID_KEY = 'lunar-device-id'

const DEFAULT_BUCKET_HASHES: Record<BucketKey, string> = Object.fromEntries(
  BUCKET_KEYS.map((bk) => [
    bk,
    computeBucketHash(prepareBucketForCloud(extractBucketData(empty, bk)).data),
  ])
) as Record<BucketKey, string>

function getDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY)
    if (existing) return sanitizeDeviceId(existing)
    const created = sanitizeDeviceId('d-' + Math.random().toString(36).slice(2, 12))
    localStorage.setItem(DEVICE_ID_KEY, created)
    return created
  } catch {
    return 'd-browser'
  }
}

function readSyncMeta(): SyncMeta {
  try {
    const raw = localStorage.getItem(SYNC_META_KEY)
    if (!raw) return { timestamps: {}, hashes: {}, dirty: {} }
    const parsed = JSON.parse(raw)
    return {
      uid: typeof parsed?.uid === 'string' ? parsed.uid : undefined,
      timestamps: parsed?.timestamps && typeof parsed.timestamps === 'object' ? parsed.timestamps : {},
      hashes: parsed?.hashes && typeof parsed.hashes === 'object' ? parsed.hashes : {},
      dirty: parsed?.dirty && typeof parsed.dirty === 'object' ? parsed.dirty : {},
    }
  } catch {
    return { timestamps: {}, hashes: {}, dirty: {} }
  }
}

function writeSyncMeta(meta: SyncMeta): void {
  try {
    localStorage.setItem(SYNC_META_KEY, JSON.stringify(meta))
  } catch {
    // ignore storage limits for metadata cache
  }
}

function hasDirtyBuckets(meta: SyncMeta): boolean {
  return BUCKET_KEYS.some((bk) => (meta.dirty[bk] || 0) > 0)
}

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err)
  return /quota exceeded|resource-exhausted/i.test(msg)
}

function mapSyncErrorMessage(err: unknown): { msg: string; code: string } {
  const rawMsg = err instanceof Error ? err.message : String(err)
  const code = (err as { code?: string })?.code || ''
  console.error('[FIREBASE_AUTH_ERROR]', code, rawMsg, err)
  if (typeof window !== 'undefined') {
    ;(window as unknown as { __lastAuthError?: unknown }).__lastAuthError = { code, message: rawMsg }
  }
  if (isQuotaError(err)) {
    return {
      msg: 'سهمیهٔ روزانهٔ همگام‌سازی ابری پر شده است؛ فردا دوباره آزاد می‌شود و داده‌های آفلاین شما کاملاً محفوظ است.',
      code,
    }
  }
  if (/popup-closed-by-user/i.test(rawMsg) || code === 'auth/popup-closed-by-user') {
    return { msg: '', code }
  }
  if (/popup-blocked/i.test(rawMsg) || code === 'auth/popup-blocked') {
    return {
      msg: 'مرورگر پنجرهٔ ورود گوگل را مسدود کرد. لطفاً اجازهٔ باز شدن پاپ‌آپ (Pop-up) را در تنظیمات مرورگر فعال کنید.',
      code,
    }
  }
  if (code === 'auth/unauthorized-domain' || /unauthorized domain/i.test(rawMsg)) {
    const domain = typeof window !== 'undefined' ? window.location.hostname : 'این دامنه'
    return {
      msg: `دامنهٔ فعلی (${domain}) در لیست دامنه‌های مجاز Firebase قرار ندارد.`,
      code: 'auth/unauthorized-domain',
    }
  }
  if (code === 'auth/operation-not-allowed' || /operation not allowed/i.test(rawMsg)) {
    return {
      msg: 'ورود با گوگل در کنسول Firebase هنوز فعال نشده است. لطفاً در Firebase Console بخش Authentication > Sign-in method گزینه Google را فعال کنید.',
      code,
    }
  }
  if (/network-request-failed|offline/i.test(rawMsg) || code === 'auth/network-request-failed') {
    return {
      msg: 'اتصال اینترنت برقرار نیست؛ تغییرات روی دستگاه ذخیره می‌شوند و با اتصال بعدی همگام خواهند شد.',
      code,
    }
  }
  if (/missing or insufficient permissions/i.test(rawMsg)) {
    return {
      msg: 'دسترسی امنیتی همگام‌سازی رد شد. لطفاً دوباره با حساب گوگل وارد شوید.',
      code,
    }
  }
  return {
    msg: `خطا در ورود به حساب (${code || 'AUTH_ERROR'}): ${rawMsg || 'خطای نامشخص'}`,
    code: code || 'auth/unknown',
  }
}

const CloudSyncCtx = createContext<CloudSyncValue>({
  authReady: false,
  user: null,
  syncStatus: 'signed-out',
  syncError: '',
  syncErrorCode: '',
  lastSyncedAt: null,
  trimmedWarning: false,
  signInWithGoogle: async () => {},
  signInWithGoogleCredential: async () => {},
  signOutCloud: async () => {},
  syncNow: async () => {},
})

export function CloudSyncProvider({ children }: { children: ReactNode }) {
  const { s, applyRemote, hydrated, editSeq } = useS()
  const [authReady, setAuthReady] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'signed-out'
  )
  const [syncError, setSyncError] = useState('')
  const [syncErrorCode, setSyncErrorCode] = useState('')
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null)
  const [trimmedWarning, setTrimmedWarning] = useState(false)
  const [syncGen, setSyncGen] = useState(0)

  const latestStateRef = useRef(s)
  latestStateRef.current = s
  const hydratedRef = useRef(hydrated)
  hydratedRef.current = hydrated
  const userRef = useRef<User | null>(user)
  userRef.current = user

  const deviceIdRef = useRef<string>(getDeviceId())
  const metaRef = useRef<SyncMeta>(readSyncMeta())
  const prevHashesRef = useRef<Partial<Record<BucketKey, string>>>({})
  const baselineSeededRef = useRef(false)
  const lastEditSeqRef = useRef(0)

  const remoteExistsRef = useRef<Set<BucketKey>>(new Set())
  const initialDoneRef = useRef(false)
  const syncInFlightRef = useRef<Promise<void> | null>(null)
  const resyncRequestedRef = useRef(false)
  const pushTimerRef = useRef<number>(0)
  const profileReadyRef = useRef<string | null>(null)
  const quotaHitRef = useRef(false)

  // Track every local user edit immediately (works offline, across reloads, and even before sign-in)
  useEffect(() => {
    if (!hydrated) return

    if (!baselineSeededRef.current) {
      baselineSeededRef.current = true
      for (const bk of BUCKET_KEYS) {
        const prepared = prepareBucketForCloud(extractBucketData(s, bk))
        const hash = computeBucketHash(prepared.data)
        prevHashesRef.current[bk] = hash
        const syncedHash = metaRef.current.hashes[bk]
        if (syncedHash !== undefined && hash !== syncedHash && !metaRef.current.dirty[bk]) {
          metaRef.current.dirty[bk] = Math.max(Date.now(), (metaRef.current.timestamps[bk] || 0) + 1)
        }
      }
      if (editSeq > lastEditSeqRef.current) {
        lastEditSeqRef.current = editSeq
      }
      writeSyncMeta(metaRef.current)
      return
    }

    if (editSeq > lastEditSeqRef.current) {
      lastEditSeqRef.current = editSeq
      const now = Date.now()
      let dirtyChanged = false
      for (const bk of BUCKET_KEYS) {
        const prepared = prepareBucketForCloud(extractBucketData(s, bk))
        const hash = computeBucketHash(prepared.data)
        const prev = prevHashesRef.current[bk]
        const syncedHash = metaRef.current.hashes[bk]
        if (hash !== prev) {
          prevHashesRef.current[bk] = hash
          if (syncedHash !== undefined && hash === syncedHash) {
            if (metaRef.current.dirty[bk]) {
              delete metaRef.current.dirty[bk]
              dirtyChanged = true
            }
          } else {
            metaRef.current.dirty[bk] = Math.max(now, (metaRef.current.timestamps[bk] || 0) + 1)
            dirtyChanged = true
          }
        }
      }
      if (dirtyChanged) {
        writeSyncMeta(metaRef.current)
      }
    }
  }, [s, hydrated, editSeq])

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u)
      setAuthReady(true)
      if (!u) {
        initialDoneRef.current = false
        profileReadyRef.current = null
        remoteExistsRef.current.clear()
        setSyncStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'signed-out')
        setSyncError('')
        setSyncErrorCode('')
      }
    })
    return unsub
  }, [])

  const ensureUserProfile = useCallback(async (u: User) => {
    if (profileReadyRef.current === u.uid) return
    const path = `users/${u.uid}`
    const ref = doc(db, 'users', u.uid)
    try {
      const snap = await getDoc(ref)
      const payload = {
        displayName: (u.displayName || 'کاربر LUNAR').slice(0, 120),
        email: (u.email || '').slice(0, 180),
        lastDevice: detectDeviceLabel().slice(0, 120),
        schemaVersion: 1,
        updatedAt: serverTimestamp(),
      }
      if (!snap.exists()) {
        await setDoc(ref, {
          ownerId: u.uid,
          ...payload,
          createdAt: serverTimestamp(),
        })
      } else {
        await updateDoc(ref, payload)
      }
      profileReadyRef.current = u.uid
    } catch (err) {
      if (err instanceof Error && /permission/i.test(err.message)) {
        handleFirestoreError(err, OperationType.WRITE, path)
      }
      throw err
    }
  }, [])

  const pushBucket = useCallback(
    async (u: User, bucket: BucketKey, rawData: Record<string, unknown>, clientTs: number) => {
      if (quotaHitRef.current) return
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        throw new Error('offline')
      }
      await ensureUserProfile(u)
      const prepared = prepareBucketForCloud(rawData)
      if (prepared.trimmed) setTrimmedWarning(true)
      if (prepared.tooLarge) return

      const pushedHash = computeBucketHash(prepared.data)
      const effectiveTs = Math.max(clientTs, (metaRef.current.timestamps[bucket] || 0) + 1)
      const path = `users/${u.uid}/planner/${bucket}`
      const ref = doc(db, 'users', u.uid, 'planner', bucket)
      try {
        if (remoteExistsRef.current.has(bucket)) {
          await updateDoc(ref, {
            data: prepared.data,
            clientUpdatedAt: effectiveTs,
            deviceId: deviceIdRef.current,
            updatedAt: serverTimestamp(),
          })
        } else {
          await setDoc(ref, {
            ownerId: u.uid,
            bucket,
            data: prepared.data,
            clientUpdatedAt: effectiveTs,
            deviceId: deviceIdRef.current,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
          remoteExistsRef.current.add(bucket)
        }

        metaRef.current.hashes[bucket] = pushedHash
        metaRef.current.timestamps[bucket] = effectiveTs

        // Only clear dirty flag if the user has not edited this bucket again while the upload was in flight
        const currentHash = computeBucketHash(
          prepareBucketForCloud(extractBucketData(latestStateRef.current, bucket)).data
        )
        if (currentHash === pushedHash) {
          delete metaRef.current.dirty[bucket]
        }
        writeSyncMeta(metaRef.current)
      } catch (err) {
        if (isQuotaError(err)) quotaHitRef.current = true
        if (err instanceof Error && /permission/i.test(err.message)) {
          handleFirestoreError(err, OperationType.WRITE, path)
        }
        throw err
      }
    },
    [ensureUserProfile]
  )

  const performInitialSyncAndPush = useCallback(
    async (u: User, forcePushLocal = false) => {
      if (!hydratedRef.current) return
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSyncStatus('offline')
        return
      }
      if (syncInFlightRef.current) {
        resyncRequestedRef.current = true
        return syncInFlightRef.current
      }

      const run = (async () => {
        setSyncStatus('syncing')
        setSyncError('')
        setSyncErrorCode('')
        const colPath = `users/${u.uid}/planner`
        try {
          if (metaRef.current.uid && metaRef.current.uid !== u.uid) {
            metaRef.current.hashes = {}
            metaRef.current.timestamps = {}
          }
          metaRef.current.uid = u.uid

          const snapshotEditSeq = lastEditSeqRef.current
          await ensureUserProfile(u)
          const q = query(collection(db, colPath), where('ownerId', '==', u.uid), limit(20))
          const snap = await getDocs(q)
          const remoteMap = new Map<
            BucketKey,
            { data: Record<string, unknown>; clientUpdatedAt: number; deviceId: string }
          >()
          remoteExistsRef.current.clear()
          snap.forEach((docSnap) => {
            const bk = docSnap.id as BucketKey
            if (!BUCKET_KEYS.includes(bk)) return
            remoteExistsRef.current.add(bk)
            const d = docSnap.data()
            if (d && typeof d.data === 'object' && d.data !== null) {
              remoteMap.set(bk, {
                data: d.data as Record<string, unknown>,
                clientUpdatedAt: typeof d.clientUpdatedAt === 'number' ? d.clientUpdatedAt : 0,
                deviceId: typeof d.deviceId === 'string' ? d.deviceId : '',
              })
            }
          })

          const baseState = latestStateRef.current
          let nextState = baseState
          let changedFromRemote = false
          const bucketsAppliedFromRemote: Array<{ bucket: BucketKey; data: Record<string, unknown> }> = []
          const toPush: Array<{ bucket: BucketKey; data: Record<string, unknown>; ts: number }> = []
          const now = Date.now()

          for (const bk of BUCKET_KEYS) {
            const localData = extractBucketData(baseState, bk)
            const localPrepared = prepareBucketForCloud(localData)
            const localHash = computeBucketHash(localPrepared.data)
            const localPop = isBucketPopulated(localData, bk)
            const localIsDefault = localHash === DEFAULT_BUCKET_HASHES[bk]
            const dirtyAt = metaRef.current.dirty[bk] || 0
            const syncedHash = metaRef.current.hashes[bk]
            const syncedTs = metaRef.current.timestamps[bk] || 0
            const remote = remoteMap.get(bk)
            const remoteHash = remote ? computeBucketHash(prepareBucketForCloud(remote.data).data) : undefined

            const res = reconcileBucket({
              bucket: bk,
              localData,
              localHash,
              localPop,
              localIsDefault,
              dirtyAt,
              syncedHash,
              syncedTs,
              remoteData: remote?.data,
              remoteHash,
              remoteTs: remote?.clientUpdatedAt,
              forcePushLocal,
              now,
            })

            if (res.action === 'synced') {
              metaRef.current.hashes[bk] = res.hash
              metaRef.current.timestamps[bk] = res.ts
              delete metaRef.current.dirty[bk]
              prevHashesRef.current[bk] = res.hash
            } else if (res.action === 'pull') {
              // Never overwrite if the user edited this bucket while getDocs() was in flight
              const liveHash = computeBucketHash(
                prepareBucketForCloud(extractBucketData(latestStateRef.current, bk)).data
              )
              if (snapshotEditSeq !== lastEditSeqRef.current && liveHash !== localHash) {
                toPush.push({ bucket: bk, data: extractBucketData(latestStateRef.current, bk), ts: now })
                continue
              }
              nextState = applyBucketData(nextState, bk, res.data)
              bucketsAppliedFromRemote.push({ bucket: bk, data: res.data })
              changedFromRemote = true
              metaRef.current.hashes[bk] = res.hash
              metaRef.current.timestamps[bk] = res.ts
              delete metaRef.current.dirty[bk]
              prevHashesRef.current[bk] = res.hash
            } else if (res.action === 'merge') {
              const mergedData =
                snapshotEditSeq !== lastEditSeqRef.current
                  ? reconcileBucket({
                      bucket: bk,
                      localData: extractBucketData(latestStateRef.current, bk),
                      localHash: computeBucketHash(
                        prepareBucketForCloud(extractBucketData(latestStateRef.current, bk)).data
                      ),
                      localPop: true,
                      dirtyAt: now,
                      syncedHash,
                      syncedTs,
                      remoteData: remote?.data,
                      remoteHash,
                      remoteTs: remote?.clientUpdatedAt,
                      now,
                    })
                  : res
              const finalData = mergedData.action === 'merge' || mergedData.action === 'push' ? mergedData.data : res.data
              nextState = applyBucketData(nextState, bk, finalData)
              bucketsAppliedFromRemote.push({ bucket: bk, data: finalData })
              changedFromRemote = true
              const mergedHash = computeBucketHash(prepareBucketForCloud(finalData).data)
              prevHashesRef.current[bk] = mergedHash
              metaRef.current.dirty[bk] = res.ts
              toPush.push({ bucket: bk, data: finalData, ts: res.ts })
            } else if (res.action === 'push') {
              const latestBucketData = extractBucketData(latestStateRef.current, bk)
              toPush.push({ bucket: bk, data: latestBucketData, ts: Math.max(res.ts, Date.now()) })
            }
          }

          if (changedFromRemote) {
            applyRemote((cur) => {
              let updated = cur
              for (const item of bucketsAppliedFromRemote) {
                updated = applyBucketData(updated, item.bucket, item.data)
              }
              return updated
            })
          }

          writeSyncMeta(metaRef.current)

          for (const item of toPush) {
            await pushBucket(u, item.bucket, item.data, item.ts)
          }

          initialDoneRef.current = true
          setSyncGen((g) => g + 1)
          setLastSyncedAt(Date.now())
          setSyncStatus('synced')
        } catch (err) {
          const res = mapSyncErrorMessage(err)
          setSyncError(res.msg)
          setSyncErrorCode(res.code)
          if (err instanceof Error && /permission/i.test(err.message)) {
            setSyncStatus('error')
            return
          }
          setSyncStatus(typeof navigator !== 'undefined' && navigator.onLine ? 'error' : 'offline')
        }
      })()

      syncInFlightRef.current = run
      try {
        await run
      } finally {
        syncInFlightRef.current = null
        if (resyncRequestedRef.current) {
          resyncRequestedRef.current = false
          if (userRef.current?.uid === u.uid && (typeof navigator === 'undefined' || navigator.onLine)) {
            void performInitialSyncAndPush(u, false)
          }
        }
      }
    },
    [applyRemote, ensureUserProfile, pushBucket]
  )

  // Re-sync automatically when browser comes back online or returns to foreground with pending offline edits
  useEffect(() => {
    const onOnline = () => {
      const u = userRef.current
      if (!u) {
        setSyncStatus('signed-out')
        return
      }
      if (!quotaHitRef.current) {
        setSyncError('')
        setSyncErrorCode('')
      }
      setSyncStatus('syncing')
      if (hydratedRef.current) {
        void performInitialSyncAndPush(u, false)
      }
    }
    const onOffline = () => {
      setSyncStatus('offline')
    }
    const onVisibility = () => {
      if (document.visibilityState !== 'visible') return
      const u = userRef.current
      if (!u || !hydratedRef.current) return
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSyncStatus('offline')
        return
      }
      if (hasDirtyBuckets(metaRef.current) || !initialDoneRef.current) {
        void performInitialSyncAndPush(u, false)
      }
    }
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [performInitialSyncAndPush])

  // Initial pull/merge + real-time listener (waits for IndexedDB hydration first)
  useEffect(() => {
    if (!authReady || !user || !hydrated) return
    const uid = user.uid
    void performInitialSyncAndPush(user, false)

    const colPath = `users/${uid}/planner`
    const liveQuery = query(collection(db, colPath), where('ownerId', '==', uid), limit(20))
    const unsub = onSnapshot(
      liveQuery,
      (snapshot) => {
        if (!initialDoneRef.current || syncInFlightRef.current) return
        const baseState = latestStateRef.current
        const bucketsToApply: Array<{ bucket: BucketKey; data: Record<string, unknown> }> = []
        let shouldSchedulePush = false
        let metaChanged = false
        const now = Date.now()

        for (const change of snapshot.docChanges()) {
          if (change.type === 'removed') {
            remoteExistsRef.current.delete(change.doc.id as BucketKey)
            continue
          }
          const bk = change.doc.id as BucketKey
          if (!BUCKET_KEYS.includes(bk)) continue
          remoteExistsRef.current.add(bk)
          const d = change.doc.data()
          if (!d || typeof d.data !== 'object' || d.data === null) continue

          const remoteData = d.data as Record<string, unknown>
          const remoteTs = typeof d.clientUpdatedAt === 'number' ? d.clientUpdatedAt : 0
          const remoteDevice = typeof d.deviceId === 'string' ? d.deviceId : ''
          const remoteHash = computeBucketHash(prepareBucketForCloud(remoteData).data)
          const knownHash = metaRef.current.hashes[bk]

          if (remoteDevice === deviceIdRef.current && remoteHash === knownHash) continue

          const localData = extractBucketData(baseState, bk)
          const localHash = computeBucketHash(prepareBucketForCloud(localData).data)
          const dirtyAt = metaRef.current.dirty[bk] || 0

          const res = reconcileBucket({
            bucket: bk,
            localData,
            localHash,
            localPop: isBucketPopulated(localData, bk),
            localIsDefault: localHash === DEFAULT_BUCKET_HASHES[bk],
            dirtyAt,
            syncedHash: knownHash,
            syncedTs: metaRef.current.timestamps[bk] || 0,
            remoteData,
            remoteHash,
            remoteTs,
            now,
          })

          if (res.action === 'synced') {
            metaRef.current.hashes[bk] = res.hash
            metaRef.current.timestamps[bk] = res.ts
            delete metaRef.current.dirty[bk]
            prevHashesRef.current[bk] = res.hash
            metaChanged = true
          } else if (res.action === 'pull') {
            bucketsToApply.push({ bucket: bk, data: res.data })
            metaRef.current.hashes[bk] = res.hash
            metaRef.current.timestamps[bk] = res.ts
            delete metaRef.current.dirty[bk]
            prevHashesRef.current[bk] = res.hash
            metaChanged = true
          } else if (res.action === 'merge') {
            bucketsToApply.push({ bucket: bk, data: res.data })
            const mergedHash = computeBucketHash(prepareBucketForCloud(res.data).data)
            prevHashesRef.current[bk] = mergedHash
            metaRef.current.dirty[bk] = res.ts
            metaChanged = true
            shouldSchedulePush = true
          } else if (res.action === 'push') {
            metaRef.current.dirty[bk] = Math.max(dirtyAt, res.ts)
            metaChanged = true
            shouldSchedulePush = true
          }
        }

        if (metaChanged) writeSyncMeta(metaRef.current)
        if (bucketsToApply.length > 0) {
          applyRemote((cur) => {
            let updated = cur
            for (const item of bucketsToApply) {
              updated = applyBucketData(updated, item.bucket, item.data)
            }
            return updated
          })
          setLastSyncedAt(Date.now())
          if (!shouldSchedulePush) setSyncStatus('synced')
        }
        if (shouldSchedulePush && (typeof navigator === 'undefined' || navigator.onLine)) {
          setSyncGen((g) => g + 1)
        }
      },
      (error) => {
        const res = mapSyncErrorMessage(error)
        setSyncError(res.msg)
        setSyncErrorCode(res.code)
        if (isQuotaError(error)) {
          quotaHitRef.current = true
          setSyncStatus('error')
          return
        }
        setSyncStatus(typeof navigator !== 'undefined' && navigator.onLine ? 'error' : 'offline')
        try {
          handleFirestoreError(error, OperationType.LIST, colPath)
        } catch {
          // logged inside handleFirestoreError; avoid crashing UI
        }
      }
    )
    return unsub
  }, [authReady, user, hydrated, performInitialSyncAndPush, applyRemote])

  // Debounced incremental bucket push whenever local state changes or reconnect sync finishes
  useEffect(() => {
    if (!authReady || !user || !hydrated || !initialDoneRef.current || quotaHitRef.current) {
      if (authReady && user && hydrated && typeof navigator !== 'undefined' && !navigator.onLine) {
        setSyncStatus('offline')
      }
      return
    }
    window.clearTimeout(pushTimerRef.current)
    pushTimerRef.current = window.setTimeout(() => {
      if (syncInFlightRef.current || quotaHitRef.current) return
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSyncStatus('offline')
        return
      }
      const now = Date.now()
      const changed: Array<{ bucket: BucketKey; data: Record<string, unknown> }> = []
      for (const bk of BUCKET_KEYS) {
        const localData = extractBucketData(latestStateRef.current, bk)
        const prepared = prepareBucketForCloud(localData)
        if (prepared.tooLarge) continue
        const hash = computeBucketHash(prepared.data)
        const isDirty = (metaRef.current.dirty[bk] || 0) > 0
        const differsFromSynced = hash !== metaRef.current.hashes[bk]
        if (isDirty || differsFromSynced) {
          if (
            !isDirty &&
            !remoteExistsRef.current.has(bk) &&
            (!isBucketPopulated(localData, bk) || hash === DEFAULT_BUCKET_HASHES[bk]) &&
            bk !== 'settings'
          ) {
            continue
          }
          changed.push({ bucket: bk, data: localData })
        }
      }
      if (!changed.length) return
      setSyncStatus('syncing')
      void (async () => {
        try {
          for (const item of changed) {
            await pushBucket(user, item.bucket, item.data, now)
          }
          setLastSyncedAt(Date.now())
          setSyncError('')
          setSyncErrorCode('')
          setSyncStatus('synced')
        } catch (err) {
          const res = mapSyncErrorMessage(err)
          setSyncError(res.msg)
          setSyncErrorCode(res.code)
          setSyncStatus(typeof navigator !== 'undefined' && navigator.onLine ? 'error' : 'offline')
        }
      })()
    }, 1500)
    return () => window.clearTimeout(pushTimerRef.current)
  }, [s, editSeq, syncGen, authReady, user, hydrated, pushBucket])

  const signInWithGoogle = useCallback(async () => {
    setSyncError('')
    setSyncErrorCode('')
    try {
      await signInWithPopup(auth, googleProvider)
    } catch (err) {
      const res = mapSyncErrorMessage(err)
      if (res.msg) {
        setSyncError(res.msg)
        setSyncErrorCode(res.code)
        setSyncStatus('error')
      }
    }
  }, [])

  const signInWithGoogleCredential = useCallback(async (idToken: string) => {
    setSyncError('')
    setSyncErrorCode('')
    try {
      const { GoogleAuthProvider, signInWithCredential } = await import('firebase/auth')
      const cred = GoogleAuthProvider.credential(idToken)
      await signInWithCredential(auth, cred)
    } catch (err) {
      const res = mapSyncErrorMessage(err)
      if (res.msg) {
        setSyncError(res.msg)
        setSyncErrorCode(res.code)
        setSyncStatus('error')
      }
    }
  }, [])

  const signOutCloud = useCallback(async () => {
    try {
      await signOut(auth)
      metaRef.current.uid = undefined
      metaRef.current.hashes = {}
      metaRef.current.timestamps = {}
      metaRef.current.dirty = {}
      writeSyncMeta(metaRef.current)
      setSyncError('')
      setSyncErrorCode('')
    } catch (err) {
      const res = mapSyncErrorMessage(err)
      setSyncError(res.msg)
      setSyncErrorCode(res.code)
    }
  }, [])

  const syncNow = useCallback(async () => {
    if (!user) return
    quotaHitRef.current = false
    await performInitialSyncAndPush(user, false)
  }, [user, performInitialSyncAndPush])

  const value = useMemo<CloudSyncValue>(
    () => ({
      authReady,
      user,
      syncStatus,
      syncError,
      syncErrorCode,
      lastSyncedAt,
      trimmedWarning,
      signInWithGoogle,
      signInWithGoogleCredential,
      signOutCloud,
      syncNow,
    }),
    [
      authReady,
      user,
      syncStatus,
      syncError,
      syncErrorCode,
      lastSyncedAt,
      trimmedWarning,
      signInWithGoogle,
      signInWithGoogleCredential,
      signOutCloud,
      syncNow,
    ]
  )

  return <CloudSyncCtx.Provider value={value}>{children}</CloudSyncCtx.Provider>
}

export const useCloudSync = () => useContext(CloudSyncCtx)
