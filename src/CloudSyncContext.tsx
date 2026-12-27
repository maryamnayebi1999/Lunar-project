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
import { useS } from './store'
import {
  BUCKET_KEYS,
  applyBucketData,
  computeBucketHash,
  detectDeviceLabel,
  extractBucketData,
  isBucketPopulated,
  prepareBucketForCloud,
  sanitizeDeviceId,
  type BucketKey,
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

type SyncMeta = {
  timestamps: Partial<Record<BucketKey, number>>
  hashes: Partial<Record<BucketKey, string>>
}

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
    if (!raw) return { timestamps: {}, hashes: {} }
    const parsed = JSON.parse(raw)
    return {
      timestamps: parsed?.timestamps && typeof parsed.timestamps === 'object' ? parsed.timestamps : {},
      hashes: parsed?.hashes && typeof parsed.hashes === 'object' ? parsed.hashes : {},
    }
  } catch {
    return { timestamps: {}, hashes: {} }
  }
}

function writeSyncMeta(meta: SyncMeta): void {
  try {
    localStorage.setItem(SYNC_META_KEY, JSON.stringify(meta))
  } catch {
    // ignore storage limits for metadata cache
  }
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
  const { s, set } = useS()
  const [authReady, setAuthReady] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'signed-out'
  )
  const [syncError, setSyncError] = useState('')
  const [syncErrorCode, setSyncErrorCode] = useState('')
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null)
  const [trimmedWarning, setTrimmedWarning] = useState(false)

  const latestStateRef = useRef(s)
  latestStateRef.current = s
  const deviceIdRef = useRef<string>(getDeviceId())
  const metaRef = useRef<SyncMeta>(readSyncMeta())
  const remoteExistsRef = useRef<Set<BucketKey>>(new Set())
  const initialDoneRef = useRef(false)
  const applyingRemoteRef = useRef(false)
  const pushTimerRef = useRef<number>(0)
  const profileReadyRef = useRef<string | null>(null)
  const quotaHitRef = useRef(false)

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

  useEffect(() => {
    const onOnline = () => {
      if (user) setSyncStatus('syncing')
      else setSyncStatus('signed-out')
    }
    const onOffline = () => setSyncStatus('offline')
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [user])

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
      await ensureUserProfile(u)
      const prepared = prepareBucketForCloud(rawData)
      if (prepared.trimmed) setTrimmedWarning(true)
      if (prepared.tooLarge) return

      const path = `users/${u.uid}/planner/${bucket}`
      const ref = doc(db, 'users', u.uid, 'planner', bucket)
      try {
        if (remoteExistsRef.current.has(bucket)) {
          await updateDoc(ref, {
            data: prepared.data,
            clientUpdatedAt: clientTs,
            deviceId: deviceIdRef.current,
            updatedAt: serverTimestamp(),
          })
        } else {
          await setDoc(ref, {
            ownerId: u.uid,
            bucket,
            data: prepared.data,
            clientUpdatedAt: clientTs,
            deviceId: deviceIdRef.current,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
          remoteExistsRef.current.add(bucket)
        }
        const hash = computeBucketHash(prepared.data)
        metaRef.current.hashes[bucket] = hash
        metaRef.current.timestamps[bucket] = clientTs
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
      if (!navigator.onLine) {
        setSyncStatus('offline')
        return
      }
      setSyncStatus('syncing')
      setSyncError('')
      const colPath = `users/${u.uid}/planner`
      try {
        await ensureUserProfile(u)
        const q = query(collection(db, colPath), where('ownerId', '==', u.uid), limit(20))
        const snap = await getDocs(q)
        const remoteMap = new Map<BucketKey, { data: Record<string, unknown>; clientUpdatedAt: number; deviceId: string }>()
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

        let nextState = latestStateRef.current
        let changedFromRemote = false
        const toPush: Array<{ bucket: BucketKey; data: Record<string, unknown>; ts: number }> = []
        const now = Date.now()

        for (const bk of BUCKET_KEYS) {
          const localData = extractBucketData(latestStateRef.current, bk)
          const localPrepared = prepareBucketForCloud(localData)
          const localHash = computeBucketHash(localPrepared.data)
          const localTs = metaRef.current.timestamps[bk] || 0
          const localPop = isBucketPopulated(localData, bk)
          const remote = remoteMap.get(bk)

          if (remote && !forcePushLocal) {
            const remoteHash = computeBucketHash(remote.data)
            if (remoteHash === localHash) {
              metaRef.current.hashes[bk] = remoteHash
              metaRef.current.timestamps[bk] = Math.max(localTs, remote.clientUpdatedAt)
              continue
            }
            // Pull remote if newer OR local is empty/uninitialized for this bucket
            if (remote.clientUpdatedAt >= localTs || !localPop) {
              nextState = applyBucketData(nextState, bk, remote.data)
              changedFromRemote = true
              metaRef.current.hashes[bk] = remoteHash
              metaRef.current.timestamps[bk] = remote.clientUpdatedAt
            } else {
              toPush.push({ bucket: bk, data: localData, ts: Math.max(localTs, now) })
            }
          } else if (localPop) {
            toPush.push({ bucket: bk, data: localData, ts: Math.max(localTs, now) })
          }
        }

        if (changedFromRemote) {
          applyingRemoteRef.current = true
          set(() => nextState)
          window.setTimeout(() => {
            applyingRemoteRef.current = false
          }, 800)
        }

        writeSyncMeta(metaRef.current)

        for (const item of toPush) {
          await pushBucket(u, item.bucket, item.data, item.ts)
        }

        initialDoneRef.current = true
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
        setSyncStatus(navigator.onLine ? 'error' : 'offline')
      }
    },
    [ensureUserProfile, pushBucket, set]
  )

  // Initial pull/merge + real-time listener (single bound query, clean unsubscribe)
  useEffect(() => {
    if (!authReady || !user) return
    const uid = user.uid
    void performInitialSyncAndPush(user, false)

    const colPath = `users/${uid}/planner`
    const liveQuery = query(collection(db, colPath), where('ownerId', '==', uid), limit(20))
    const unsub = onSnapshot(
      liveQuery,
      (snapshot) => {
        if (!initialDoneRef.current) return
        let nextState = latestStateRef.current
        let anyApplied = false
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
          const remoteHash = computeBucketHash(remoteData)
          const knownHash = metaRef.current.hashes[bk]
          const localTs = metaRef.current.timestamps[bk] || 0

          if (remoteDevice === deviceIdRef.current && remoteHash === knownHash) continue
          if (remoteHash === knownHash) continue
          if (remoteTs < localTs) continue

          nextState = applyBucketData(nextState, bk, remoteData)
          metaRef.current.hashes[bk] = remoteHash
          metaRef.current.timestamps[bk] = remoteTs
          anyApplied = true
        }
        if (anyApplied) {
          writeSyncMeta(metaRef.current)
          applyingRemoteRef.current = true
          set(() => nextState)
          setLastSyncedAt(Date.now())
          setSyncStatus('synced')
          window.setTimeout(() => {
            applyingRemoteRef.current = false
          }, 800)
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
        setSyncStatus(navigator.onLine ? 'error' : 'offline')
        try {
          handleFirestoreError(error, OperationType.LIST, colPath)
        } catch {
          // logged inside handleFirestoreError; avoid crashing UI
        }
      }
    )
    return unsub
  }, [authReady, user, performInitialSyncAndPush, set])

  // Debounced incremental bucket push whenever local state changes
  useEffect(() => {
    if (!authReady || !user || !initialDoneRef.current || applyingRemoteRef.current || quotaHitRef.current) return
    window.clearTimeout(pushTimerRef.current)
    pushTimerRef.current = window.setTimeout(() => {
      if (applyingRemoteRef.current || !navigator.onLine || quotaHitRef.current) {
        if (!navigator.onLine) setSyncStatus('offline')
        return
      }
      const now = Date.now()
      const changed: Array<{ bucket: BucketKey; data: Record<string, unknown> }> = []
      for (const bk of BUCKET_KEYS) {
        const localData = extractBucketData(latestStateRef.current, bk)
        const prepared = prepareBucketForCloud(localData)
        if (prepared.tooLarge) continue
        const hash = computeBucketHash(prepared.data)
        if (hash !== metaRef.current.hashes[bk]) {
          // Ignore brand-new empty buckets if never synced before
          if (!remoteExistsRef.current.has(bk) && !isBucketPopulated(localData, bk)) continue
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
          setSyncStatus(navigator.onLine ? 'error' : 'offline')
        }
      })()
    }, 1600)
    return () => window.clearTimeout(pushTimerRef.current)
  }, [s, authReady, user, pushBucket])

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
