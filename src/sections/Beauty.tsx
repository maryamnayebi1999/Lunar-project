import OnlineLookup from '../OnlineLookup'
import { useEffect, useState } from 'react'
import { SerumTick, TickBox } from '../Tickables'
import { useS, uid, Product, Tabs } from '../store'
import { todayIso, faDate, fa, dnOfIso } from '../jalali'
import { Ring, Stat, Stats, Empty, QuickChips, confetti } from '../ui'
import { blip } from '../sound'
import BeautyVanity3D from '../beauty3d/BeautyVanity3D'
import Product3DThumb from '../beauty3d/Product3DThumb'
import ProductFx, { kindOf } from './ProductFx'
import { SkinDiary, FavTab, Inspo, Wish, Expiry, MaskTimer, Reorder, rbOf } from './BeautyExtra'
import { ROYA_PROFILE, AESTHETIC_LIBRARY } from '../profile'
import { apiFetchJson } from '../api'
import { searchBeauty } from '../online'
import {
  AESTHETIC_CATEGORIES,
  buildLocalAiLesson,
  normalizeAcademyLesson,
  type AestheticLesson,
} from '../academyUtils'
import {
  getProxyImageUrl,
  searchProductImagesOnline,
  type OnlineBeautyImageCandidate,
} from '../beautyImageSearch'
import {
  buildLocalBeautyRoutine,
  checkLocalRoutineInteractions,
  recommendLocalBeautyProducts,
  searchBeautyCatalog,
} from '../beautyCatalog'

type AiSource = { url: string; title: string }
type AiProduct = {
  name: string
  brand: string
  cat: string
  skin: string
  actives: string
  howto: string
  why?: string
  origin?: string
  step?: string
  when?: string
}
type AiRoutine = {
  am: AiProduct[]
  pm: AiProduct[]
  weeklyTips: string[]
  hairTips: string[]
}
type BeautyAiMode = 'routine_build' | 'recommend' | 'product' | 'routine_check' | 'medical_qa'
type OriginPref = 'all' | 'iran' | 'intl'

const SKIN_TYPES = ['چرب (کومدون، منافذ و لک)', 'مختلط', 'چرب', 'مستعد آکنه', 'حساس', 'خشک', 'نرمال']
const HAIR_STEPS = [
  'شست‌وشوی متعادل پوست سر چرب (فقط ریشه)',
  'ماسک/نرم‌کنندهٔ ترمیم‌کننده فقط روی ساقهٔ دکلره',
  'سرم محافظ حرارتی و آبرسان ساقه',
  'عدم کشیدن مو با کش سفت و خشک‌کردن ملایم',
]
const MED_CHIPS = [
  'ترتیب صحیح رتینول، آداپالین و گلیکولیک اسید بدون تحریک',
  'کاهش لک جای جوش (PIH) با ترانکسامیک اسید و نیاسینامید',
  'مراقبت از موهای دکلره و آسیب‌دیده با پوست سر چرب',
  'انتخاب ژل و پروتکل ایمنی تزریق فیلر در نواحی پرخطر',
]
const REC_CHIPS = [
  'سرم برای کاهش لک جای جوش (PIH) و منافذ باز',
  'سرم کنترل چربی و کومدون سرسیاه (مناسب پوست چرب)',
  'ضدآفتاب بی‌رنگ و سبک مخصوص پوست چرب و مستعد جوش',
  'روتین ترمیم موی دکلره و آسیب‌دیده با پوست سر چرب',
]
const ROUTINE_CHIPS = [
  'روتین ضدجوش، کنترل کومدون و منافذ باز',
  'روتین ضدلک (PIH) و روشن‌کننده ملایم',
  'روتین اقتصادی داروخانه‌ای ایرانی برای پوست چرب',
  'روتین شب با رتینول / آداپالن بدون آسیب به سد پوستی',
]

const AES_AI_CHIPS = [
  'تزریق ایمن فیلر لب و شریان لبیال',
  'مقایسه رئولوژی فیلرها (G-prime و Cohesivity)',
  'پروتکل مزوژل و PRP برای پوست و ریزش مو',
  'مدیریت انسداد عروقی و پروتکل هیالورونیداز',
]
const BUILTIN_CATEGORY_MAP: Record<string, string> = {
  anatomy: 'آناتومی و ایمنی',
  mdcodes: 'فیلر و MD Codes',
  toxins: 'نوروتوکسین و بوتاکس',
  biostim: 'مزوتراپی، مزوژل و PRP',
  complications: 'آناتومی و ایمنی',
  consult: 'مدیریت کلینیک',
}

export default function Beauty({ sub }: { sub: string }) {
  const { s, set } = useS()
  const [tab, setTab] = useState(sub)
  useEffect(() => setTab(sub), [sub])
  const [n, setN] = useState('')
  const [b, setB] = useState('')
  const [pi, setPi] = useState('')
  const [pa, setPa] = useState('')
  const [pc, setPc] = useState('')
  const [ps, setPs] = useState('')
  const [ph, setPh] = useState('')
  const [sel, setSel] = useState<string | null>(null)

  // AI Skin & Beauty state
  const [aiMode, setAiMode] = useState<BeautyAiMode>('routine_build')
  const [aiOrigin, setAiOrigin] = useState<OriginPref>('all')
  const [aiQuery, setAiQuery] = useState('')
  const [aiSkin, setAiSkin] = useState('چرب (کومدون، منافذ و لک)')
  const [openAes, setOpenAes] = useState<string>(AESTHETIC_LIBRARY[0].id)
  const [aiBusy, setAiBusy] = useState(false)
  const [aiErr, setAiErr] = useState('')
  const [aiAns, setAiAns] = useState('')
  const [aiProd, setAiProd] = useState<AiProduct | null>(null)
  const [aiRoutine, setAiRoutine] = useState<AiRoutine | null>(null)
  const [aiRecs, setAiRecs] = useState<AiProduct[]>([])
  const [aiSources, setAiSources] = useState<AiSource[]>([])
  const [aiAddedKeys, setAiAddedKeys] = useState<Record<string, boolean>>({})

  // Beauty Academy Manual & AI Lesson Composer state
  const [aesComposer, setAesComposer] = useState<'none' | 'manual' | 'ai'>('none')
  const [aesCatFilter, setAesCatFilter] = useState<string>('همه')
  const [editingAesId, setEditingAesId] = useState<string | null>(null)
  const [aesTitle, setAesTitle] = useState('')
  const [aesEn, setAesEn] = useState('')
  const [aesCat, setAesCat] = useState<string>(AESTHETIC_CATEGORIES[0])
  const [aesFocus, setAesFocus] = useState('')
  const [aesPearls, setAesPearls] = useState('')
  const [aesDangers, setAesDangers] = useState('')
  const [aesAiTopic, setAesAiTopic] = useState('')
  const [aesAiCat, setAesAiCat] = useState<string>('')
  const [aesAiBusy, setAesAiBusy] = useState(false)
  const [aesErr, setAesErr] = useState('')

  // Online product photo finder state
  const [photoCands, setPhotoCands] = useState<Record<string, OnlineBeautyImageCandidate[]>>({})
  const [photoBusyId, setPhotoBusyId] = useState<string | null>(null)
  const [bulkPhotoBusy, setBulkPhotoBusy] = useState(false)
  const [photoMsg, setPhotoMsg] = useState('')
  const [addPhotoCands, setAddPhotoCands] = useState<OnlineBeautyImageCandidate[]>([])
  const [addPhotoBusy, setAddPhotoBusy] = useState(false)

  // Inline lookup for edit/add
  const [fillBusy, setFillBusy] = useState(false)

  const add = () => {
    if (!n.trim()) return
    const id = uid()
    set((x) => ({
      ...x,
      products: [
        ...x.products,
        {
          id,
          name: n,
          brand: b,
          cat: pc,
          skin: ps,
          actives: pa,
          howto: ph,
          fav: false,
          notes: '',
          img: pi || undefined,
        },
      ],
    }))
    setN('')
    setB('')
    setPi('')
    setPa('')
    setPc('')
    setPs('')
    setPh('')
    setSel(id)
    setTab('products')
  }

  const up = (id: string, p: Partial<Product>) =>
    set((x) => ({ ...x, products: x.products.map((k) => (k.id === id ? { ...k, ...p } : k)) }))

  const [fx, setFx] = useState<Product | null>(null)

  const findOnlinePhotoForProduct = async (target: Product, selectCard = true) => {
    setPhotoBusyId(target.id)
    setPhotoMsg('')
    try {
      const { candidates } = await searchProductImagesOnline(target.name, target.brand, target.cat)
      if (!candidates.length) {
        setPhotoMsg(`عکسی آنلاین برای «${target.name}» پیدا نشد؛ می‌توانی نام یا برند انگلیسی محصول را دقیق‌تر بنویسی.`)
        return
      }
      setPhotoCands((prev) => ({ ...prev, [target.id]: candidates }))
      up(target.id, { img: candidates[0].url })
      if (selectCard) setSel(target.id)
      blip(740)
    } catch {
      setPhotoMsg('ارتباط با سرویس جست‌وجوی تصویر برقرار نشد.')
    } finally {
      setPhotoBusyId(null)
    }
  }

  const findOnlinePhotosForAll = async () => {
    if (bulkPhotoBusy || !s.products.length) return
    setBulkPhotoBusy(true)
    setPhotoMsg('')
    const missing = s.products.filter((p) => !p.img)
    const targets = missing.length > 0 ? missing : s.products
    let found = 0
    try {
      for (const p of targets) {
        setPhotoBusyId(p.id)
        const { candidates } = await searchProductImagesOnline(p.name, p.brand, p.cat)
        if (candidates.length > 0) {
          found += 1
          setPhotoCands((prev) => ({ ...prev, [p.id]: candidates }))
          up(p.id, { img: candidates[0].url })
        }
        await new Promise((r) => setTimeout(r, 120))
      }
      if (found > 0) {
        setPhotoMsg(`✓ عکس آنلاین برای ${fa(found)} محصول پیدا و روی مدل‌های سه‌بعدی قرار گرفت.`)
        blip(820)
        confetti()
      } else {
        setPhotoMsg('عکسی از اینترنت برای این فهرست دریافت نشد.')
      }
    } finally {
      setPhotoBusyId(null)
      setBulkPhotoBusy(false)
    }
  }

  const resetAesForm = () => {
    setEditingAesId(null)
    setAesTitle('')
    setAesEn('')
    setAesCat(AESTHETIC_CATEGORIES[0])
    setAesFocus('')
    setAesPearls('')
    setAesDangers('')
    setAesErr('')
  }

  const saveManualAcademyLesson = () => {
    if (!aesTitle.trim()) {
      setAesErr('لطفاً عنوان درس را بنویسید.')
      return
    }
    const splitLines = (txt: string) =>
      txt
        .split(/\n+/)
        .map((line) => line.replace(/^[-•*\d.\s]+/, '').trim())
        .filter(Boolean)
    const pearlsList = splitLines(aesPearls)
    const dangerList = splitLines(aesDangers)
    const id = editingAesId || uid()
    const normalized = normalizeAcademyLesson({
      id,
      title: aesTitle.trim(),
      en: aesEn.trim(),
      category: aesCat,
      focus: aesFocus.trim() || `مطالعه و مرور بالینی در مورد «${aesTitle.trim()}»`,
      pearls: pearlsList.length ? pearlsList : ['ثبت نکات بالینی و پروتکل اجرایی'],
      dangerZones: dangerList.length ? dangerList : undefined,
      source: 'user',
      createdAt: todayIso(),
    })
    if (!normalized) return
    set((x) => {
      const exists = x.academyLessons.some((l) => l.id === id)
      return {
        ...x,
        academyLessons: exists
          ? x.academyLessons.map((l) => (l.id === id ? normalized : l))
          : [normalized, ...x.academyLessons],
      }
    })
    setOpenAes(normalized.id)
    setAesCatFilter('همه')
    setAesComposer('none')
    resetAesForm()
    blip(780)
    confetti()
  }

  const generateAcademyLessonWithAi = async (topicOverride?: string) => {
    const topic = (topicOverride !== undefined ? topicOverride : aesAiTopic).trim()
    if (!topic) {
      setAesErr('لطفاً موضوع یا پرسش درس زیبایی را بنویسید.')
      return
    }
    setAesAiBusy(true)
    setAesErr('')
    try {
      const res = await apiFetchJson<{ lesson?: Partial<AestheticLesson>; error?: string }>(
        '/api/beauty/academy-lesson',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic, category: aesAiCat || undefined }),
        },
        32000
      )
      let draft: Partial<AestheticLesson> | null = null
      if (res.ok && res.data?.lesson) {
        draft = res.data.lesson
      } else if (res.unavailable) {
        draft = buildLocalAiLesson(topic, aesAiCat)
      } else {
        setAesErr(res.error || 'تولید درس با هوش مصنوعی انجام نشد.')
        return
      }
      const id = uid()
      const normalized = normalizeAcademyLesson({
        ...draft,
        id,
        source: 'ai',
        createdAt: todayIso(),
      })
      if (!normalized) {
        setAesErr('ساختار درس دریافتی معتبر نبود.')
        return
      }
      set((x) => ({ ...x, academyLessons: [normalized, ...x.academyLessons] }))
      setOpenAes(normalized.id)
      setAesCatFilter('همه')
      setAesAiTopic('')
      setAesComposer('none')
      blip(820)
      confetti()
    } finally {
      setAesAiBusy(false)
    }
  }

  const applyUse = (p: Product) => {
    const d0 = todayIso()
    const rs = s.routines.filter((r) => r.items.includes(p.id))
    if (rs.length) {
      const r = rs.find((q) => q.id === (new Date().getHours() < 15 ? 'am' : 'pm')) || rs[0]
      set((x) => {
        const c = x.routineLog[d0] || []
        const k = r.id + ':' + p.id
        return c.includes(k) ? x : { ...x, routineLog: { ...x.routineLog, [d0]: [...c, k] } }
      })
    } else
      set((x) => {
        const k = 'used:' + d0
        let c: string[] = []
        try {
          c = JSON.parse(x.dayNotes[k] || '[]')
        } catch {}
        return c.includes(p.id) ? x : { ...x, dayNotes: { ...x.dayNotes, [k]: JSON.stringify([...c, p.id]) } }
      })
  }

  const runBeautyAi = async (modeOverride?: BeautyAiMode, queryOverride?: string, originOverride?: OriginPref) => {
    const mode = modeOverride || aiMode
    const origin = originOverride || aiOrigin
    const qVal = (queryOverride !== undefined ? queryOverride : aiQuery).trim()
    if ((mode === 'product' || mode === 'medical_qa') && !qVal) {
      setAiErr('لطفاً نام محصول یا پرسش پوستی/زیبایی خود را وارد کنید.')
      return
    }
    if (mode === 'routine_check' && s.products.length === 0 && !qVal) {
      setAiErr('هنوز محصولی در فهرستت ثبت نشده؛ نام محصولاتت را بنویس یا ابتدا از تب «ساخت روتین» استفاده کن.')
      return
    }
    setAiBusy(true)
    setAiErr('')
    setAiAns('')
    setAiProd(null)
    setAiRoutine(null)
    setAiRecs([])
    setAiSources([])
    setAiAddedKeys({})
    const currentList = s.products.map((p) => (p.brand ? `${p.brand} ${p.name}` : p.name)).slice(0, 20)
    const applyLocalBeautyFallback = () => {
      const note = ' (نسخهٔ استاتیک GitHub Pages سرور AI متصل ندارد؛ از بانک تخصصی محصولات ایرانی و خارجی LUNAR ساخته شد.)'
      if (mode === 'routine_build') {
        const built = buildLocalBeautyRoutine(aiSkin, origin, currentList)
        setAiAns(built.answer + note)
        setAiRoutine({
          am: built.am,
          pm: built.pm,
          weeklyTips: built.weeklyTips,
          hairTips: built.hairTips,
        })
        blip(660)
        return
      }
      if (mode === 'recommend') {
        const rec = recommendLocalBeautyProducts(qVal, aiSkin, origin, currentList, 6)
        setAiAns(rec.answer + note)
        setAiRecs(rec.recommendations)
        blip(660)
        return
      }
      if (mode === 'routine_check') {
        const listToCheck = currentList.length ? currentList : qVal.split(/[،,\n]+/).map((x) => x.trim()).filter(Boolean)
        setAiAns(checkLocalRoutineInteractions(listToCheck, aiSkin) + '\n\n' + note.trim())
        blip(660)
        return
      }
      if (mode === 'product') {
        const hits = searchBeautyCatalog(qVal, origin, 6)
        if (hits.length) {
          const first = hits[0]
          setAiProd({
            name: first.name,
            brand: first.brand,
            cat: first.cat,
            skin: first.skin,
            actives: first.actives,
            howto: first.howto,
            origin: first.origin,
          })
          setAiRecs(hits.slice(1).map((h) => ({ ...h, why: `مناسب برای ${h.skin}` })))
          setAiAns(`نتیجهٔ بانک تخصصی برای «${qVal}» آماده است.` + note)
          blip(660)
        } else {
          setAiErr('این محصول در بانک محلی پیدا نشد؛ دکمهٔ جست‌وجوی اینترنتی زیر را بزن تا در Open Beauty Facts هم بررسی شود.')
        }
        return
      }
      setAiErr('پاسخ تشریحی پزشکی با هوش مصنوعی فقط در محیط AI Studio فعال است؛ اینجا می‌توانی از ساخت روتین، پیشنهاد محصول و بررسی روتین محلی استفاده کنی.')
      return
    }

    try {
      const res = await apiFetchJson<{
        answer?: string
        product?: AiProduct | null
        routine?: AiRoutine | null
        recommendations?: AiProduct[]
        sources?: AiSource[]
        error?: string
      }>(
        '/api/beauty/search',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode,
            origin,
            query: qVal,
            skinType: aiSkin,
            currentProducts: currentList,
          }),
        },
        32000
      )
      if (!res.ok) {
        if (res.unavailable) {
          applyLocalBeautyFallback()
          return
        }
        setAiErr(res.error || 'ارتباط با دستیار پوست و زیبایی برقرار نشد.')
        return
      }
      const data = res.data || {}
      setAiAns(data.answer || '')
      setAiProd(data.product || null)
      setAiRoutine(data.routine || null)
      setAiRecs(Array.isArray(data.recommendations) ? data.recommendations : [])
      setAiSources(Array.isArray(data.sources) ? data.sources : [])
      blip(660)
    } finally {
      setAiBusy(false)
    }
  }

  const fillProductWithAi = async (target: Product) => {
    setFillBusy(true)
    setAiErr('')
    try {
      const qText = target.brand ? `${target.brand} ${target.name}` : target.name
      const res = await apiFetchJson<{
        answer?: string
        product?: AiProduct | null
        error?: string
      }>(
        '/api/beauty/search',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'product',
            query: qText,
            skinType: target.skin || aiSkin,
          }),
        },
        28000
      )
      if (!res.ok) {
        if (res.unavailable) {
          const hit = searchBeautyCatalog(qText, 'all', 1)[0]
          if (hit) {
            up(target.id, {
              brand: hit.brand || target.brand,
              cat: hit.cat || target.cat,
              skin: hit.skin || target.skin,
              actives: hit.actives || target.actives,
              howto: hit.howto || target.howto,
            })
            blip(740)
            confetti()
            return
          }
        }
        setAiErr(res.error || 'تکمیل خودکار با AI انجام نشد.')
        return
      }
      const data = res.data || {}
      if (data.product) {
        up(target.id, {
          brand: data.product.brand || target.brand,
          cat: data.product.cat || target.cat,
          skin: data.product.skin || target.skin,
          actives: data.product.actives || target.actives,
          howto: data.product.howto || target.howto,
          notes: target.notes ? target.notes : data.answer || '',
        })
        blip(740)
        confetti()
      }
    } finally {
      setFillBusy(false)
    }
  }

  const addAiProductToShelf = (p: AiProduct, addToRoutine?: 'am' | 'pm', keyOverride?: string) => {
    const key = keyOverride || p.name
    set((x) => {
      const existing = x.products.find(
        (k) => k.name.trim().toLowerCase() === p.name.trim().toLowerCase()
      )
      const id = existing ? existing.id : uid()
      const products = existing
        ? x.products
        : [
            ...x.products,
            {
              id,
              name: p.name,
              brand: p.brand,
              cat: p.cat,
              skin: p.skin || aiSkin,
              actives: p.actives,
              howto: p.howto,
              fav: false,
              notes: p.why || aiAns || '',
            },
          ]
      const routines = addToRoutine
        ? x.routines.map((r) =>
            r.id === addToRoutine && !r.items.includes(id) ? { ...r, items: [...r.items, id] } : r
          )
        : x.routines
      return { ...x, products, routines }
    })
    setAiAddedKeys((prev) => ({ ...prev, [key]: true }))
    blip(780)
  }

  const applyWholeRoutine = (rt: AiRoutine) => {
    set((x) => {
      const products = [...x.products]
      const amIds: string[] = []
      const pmIds: string[] = []
      const ensure = (p: AiProduct) => {
        const hit = products.find((k) => k.name.trim().toLowerCase() === p.name.trim().toLowerCase())
        if (hit) return hit.id
        const id = uid()
        products.push({
          id,
          name: p.name,
          brand: p.brand,
          cat: p.cat,
          skin: p.skin || aiSkin,
          actives: p.actives,
          howto: p.howto,
          fav: false,
          notes: p.why || '',
        })
        return id
      }
      for (const p of rt.am) amIds.push(ensure(p))
      for (const p of rt.pm) pmIds.push(ensure(p))
      const routines = x.routines.map((r) => {
        if (r.id === 'am') return { ...r, items: Array.from(new Set([...r.items, ...amIds])) }
        if (r.id === 'pm') return { ...r, items: Array.from(new Set([...r.items, ...pmIds])) }
        return r
      })
      return { ...x, products, routines }
    })
    setAiAddedKeys((prev) => ({ ...prev, __whole__: true }))
    blip(820)
    confetti()
  }

  const P = s.products.find((p) => p.id === sel)
  const d = todayIso()
  const log = s.routineLog[d] || []
  const tog = (k: string) =>
    set((x) => {
      const c = x.routineLog[d] || []
      return { ...x, routineLog: { ...x.routineLog, [d]: c.includes(k) ? c.filter((i) => i !== k) : [...c, k] } }
    })

  const fields: [keyof Product, string][] = [
    ['brand', 'برند'],
    ['cat', 'دسته'],
    ['skin', 'نوع پوست'],
    ['actives', 'مواد فعال'],
    ['howto', 'طرز استفاده'],
    ['notes', 'یادداشت'],
  ]
  const uses = (id: string) =>
    [
      ...Object.entries(s.routineLog)
        .filter(([, v]) => v.some((i) => i.endsWith(':' + id)))
        .map(([k]) => k),
      ...Object.entries(s.dayNotes)
        .filter(([k, v]) => k.startsWith('used:') && v.includes(id))
        .map(([k]) => k.slice(5)),
    ]
      .filter((v, i, a) => a.indexOf(v) === i)
      .sort()
      .reverse()

  const routineCard = (rid: string) => {
    const r = s.routines.find((q) => q.id === rid)
    if (!r) return null
    return (
      <div className="card">
        <h3>{r.name}</h3>
        {r.items.length === 0 && <p className="muted">محصولی اضافه نشده.</p>}
        {r.items.map((id) => {
          const p = s.products.find((k) => k.id === id)
          if (!p) return null
          const dn = log.includes(r.id + ':' + id)
          return (
            <div className={'item rstep' + (dn ? ' done' : '')} key={id}>
              {kindOf(p) === 'serum' ? (
                <SerumTick on={dn} onToggle={() => tog(r.id + ':' + id)} size={44} />
              ) : (
                <TickBox on={dn} onToggle={() => tog(r.id + ':' + id)} size={34} />
              )}
              <span className="rname" onClick={() => tog(r.id + ':' + id)}>
                {p.name}
              </span>
              <button
                onClick={(e) => {
                  e.preventDefault()
                  setFx(p)
                }}
              >
                ✋
              </button>
              <button
                onClick={() =>
                  set((x) => ({
                    ...x,
                    routines: x.routines.map((q) => (q.id === r.id ? { ...q, items: q.items.filter((i) => i !== id) } : q)),
                  }))
                }
              >
                ✕
              </button>
            </div>
          )
        })}
        <select
          value=""
          onChange={(e) => {
            const v = e.target.value
            if (v)
              set((x) => ({
                ...x,
                routines: x.routines.map((q) =>
                  q.id === r.id && !q.items.includes(v) ? { ...q, items: [...q.items, v] } : q
                ),
              }))
          }}
        >
          <option value="">+ افزودن محصول به روتین</option>
          {s.products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <small className="muted">
          انجام امروز: {fa(r.items.filter((i) => log.includes(r.id + ':' + i)).length)}/{fa(r.items.length)}
        </small>
      </div>
    )
  }

  const dueN = s.products.filter((p) => {
    const r = rbOf(s.dayNotes, p.id)
    return r.open && r.days - (dnOfIso(todayIso()) - dnOfIso(r.open)) <= 7
  }).length
  const totItems = s.routines.reduce((a, r) => a + r.items.length, 0)

  return (
    <div className="beauty-wrap">
      <div className="art-hero beauty-hero">
        <img src="art/beauty.jpg" alt="استودیوی مراقبت از پوست و زیبایی لونار" referrerPolicy="no-referrer" />
        <div className="art-hero-scrim" />
        <div className="art-hero-body">
          <small className="art-hero-eyebrow">✦ LUNAR APOTHECARY</small>
          <h2>مراقبت پوست و زیبایی</h2>
          <p>محصولات پوستی‌ات را با AI و منابع علمی وب بررسی کن، تداخل مواد فعال را چک کن و پرسش‌های پزشکی‌زیبایی بپرس.</p>
          <div className="row">
            <button type="button" className="art-hero-btn pri" onClick={() => { setAiMode('routine_build'); setTab('ai') }}>
              ✨ ساخت روتین با AI
            </button>
            <button type="button" className="art-hero-btn" onClick={() => { setAiMode('recommend'); setTab('ai') }}>
              💎 پیشنهاد سرم و محصول
            </button>
          </div>
        </div>
      </div>

      <Stats>
        <Ring value={log.length} max={totItems} label="روتین امروز" />
        <Stat icon="🧴" label="محصول" value={fa(s.products.length)} />
        <Stat icon="💜" label="علاقه‌مندی" value={fa(s.products.filter((p) => p.fav).length)} />
      </Stats>

      <Tabs
        v={tab}
        on={setTab}
        items={[
          ['products', 'محصولات'],
          ['ai', '✨ AI پوست و پزشکی'],
          ['hair', '💇‍♀️ مراقبت مو'],
          ['academy', '💉 کتابخانه زیبایی'],
          ['add', 'افزودن'],
          ['am', 'روتین صبح'],
          ['pm', 'روتین شب'],
          ['skin', 'پوست من'],
          ['fav', 'علاقه‌مندی‌ها'],
          ['inspo', 'الهام'],
          ['wish', 'لیست خرید'],
          ['reorder', 'تمدید خرید' + (dueN ? ' (' + fa(dueN) + ')' : '')],
          ['expiry', 'انقضا'],
          ['timer', 'تایمر ماسک'],
        ]}
      />

      {tab === 'ai' && (
        <div className="b-ai">
          <div className="b-ai-modes" style={{ flexWrap: 'wrap' }}>
            <button
              type="button"
              className={aiMode === 'routine_build' ? 'on' : ''}
              onClick={() => { setAiMode('routine_build'); setAiErr('') }}
            >
              ✨ ساخت روتین کامل
            </button>
            <button
              type="button"
              className={aiMode === 'recommend' ? 'on' : ''}
              onClick={() => { setAiMode('recommend'); setAiErr('') }}
            >
              💎 پیشنهاد سرم و محصول
            </button>
            <button
              type="button"
              className={aiMode === 'product' ? 'on' : ''}
              onClick={() => { setAiMode('product'); setAiErr('') }}
            >
              🧴 جست‌وجوی محصول
            </button>
            <button
              type="button"
              className={aiMode === 'routine_check' ? 'on' : ''}
              onClick={() => { setAiMode('routine_check'); setAiErr('') }}
            >
              🧪 بررسی تداخل روتین
            </button>
            <button
              type="button"
              className={aiMode === 'medical_qa' ? 'on' : ''}
              onClick={() => { setAiMode('medical_qa'); setAiErr('') }}
            >
              🩺 پرسش پزشکی و زیبایی
            </button>
          </div>

          <div className="b-ai-skin">
            <small className="muted">نوع پوست:</small>
            {SKIN_TYPES.map((st) => (
              <button
                key={st}
                type="button"
                className={aiSkin === st ? 'on' : ''}
                onClick={() => setAiSkin(st)}
              >
                {st}
              </button>
            ))}
          </div>

          {(aiMode === 'routine_build' || aiMode === 'recommend' || aiMode === 'product') && (
            <div className="b-ai-skin">
              <small className="muted">برندها:</small>
              {(
                [
                  ['all', 'ترکیبی (ایرانی + خارجی)'],
                  ['iran', '🇮🇷 ایرانی و داروخانه‌ای'],
                  ['intl', '🌍 خارجی (کره‌ای/اروپایی)'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  className={aiOrigin === k ? 'on' : ''}
                  onClick={() => setAiOrigin(k)}
                >
                  {lbl}
                </button>
              ))}
            </div>
          )}

          <form
            className="b-ai-form"
            onSubmit={(e) => {
              e.preventDefault()
              void runBeautyAi()
            }}
          >
            {aiMode === 'routine_check' ? (
              <div className="b-ai-routine-hint">
                <b>محصولات ثبت‌شدهٔ تو ({fa(s.products.length)}):</b>
                <p>
                  {s.products.length
                    ? s.products.map((p) => p.name).join('، ')
                    : 'هنوز محصولی ثبت نشده؛ می‌توانی نام محصولات را پایین بنویسی.'}
                </p>
                <input
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                  placeholder="محصول اضافه یا سؤال دربارهٔ ترتیب استفاده (اختیاری)…"
                />
              </div>
            ) : (
              <input
                value={aiQuery}
                onChange={(e) => setAiQuery(e.target.value)}
                placeholder={
                  aiMode === 'routine_build'
                    ? 'هدف روتین (اختیاری — مثلاً کنترل کومدون و جای لک یا روتین اقتصادی ایرانی)…'
                    : aiMode === 'recommend'
                      ? 'دنبال چه سرم یا محصولی هستی؟ (مثلاً سرم ضدلک و منافذ باز یا مراقبت موی دکلره)…'
                      : aiMode === 'product'
                        ? 'نام محصول ایرانی یا خارجی (مثلاً ضدآفتاب لافارر، سرم نیاسینامید آنوآ)…'
                        : 'پرسش پوستی، مو، زیبایی یا پزشکی تزریق خودت را بنویس…'
                }
                enterKeyHint="search"
              />
            )}
            <button type="submit" className="pbig" disabled={aiBusy}>
              {aiBusy
                ? '⏳ در حال طراحی و تحلیل علمی…'
                : aiMode === 'routine_build'
                  ? '✨ ساخت روتین صبح و شب'
                  : aiMode === 'recommend'
                    ? '💎 پیشنهاد سرم و محصول'
                    : aiMode === 'routine_check'
                      ? '🧪 تحلیل علمی روتین من'
                      : aiMode === 'product'
                        ? '🔎 جست‌وجو و تحلیل محصول'
                        : '🩺 پرسش از منابع علمی'}
            </button>
          </form>

          {aiMode === 'routine_build' && (
            <div className="qchips">
              {ROUTINE_CHIPS.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => {
                    setAiQuery(ch)
                    void runBeautyAi('routine_build', ch)
                  }}
                >
                  {ch}
                </button>
              ))}
            </div>
          )}

          {aiMode === 'recommend' && (
            <div className="qchips">
              {REC_CHIPS.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => {
                    setAiQuery(ch)
                    void runBeautyAi('recommend', ch)
                  }}
                >
                  {ch}
                </button>
              ))}
            </div>
          )}

          {aiMode === 'medical_qa' && (
            <div className="qchips">
              {MED_CHIPS.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => {
                    setAiQuery(ch)
                    void runBeautyAi('medical_qa', ch)
                  }}
                >
                  {ch}
                </button>
              ))}
            </div>
          )}

          {aiBusy && (
            <div className="aid-loading">
              <i className="aid-orb" />
              <span>در حال بررسی ترکیبات فعال، دسترسی ایران و ساخت پیشنهاد شخصی…</span>
            </div>
          )}

          {aiErr && (
            <div className="aid-err">
              <span>⚠️ {aiErr}</span>
              {(aiMode === 'product' || aiMode === 'recommend') && aiQuery.trim() && (
                <button
                  type="button"
                  className="aid-err-btn"
                  onClick={async () => {
                    setAiBusy(true)
                    setAiErr('')
                    try {
                      const rows = await searchBeauty(aiQuery.trim(), aiOrigin)
                      if (!rows.length) {
                        setAiErr('محصولی در پایگاه داده پیدا نشد.')
                      } else {
                        setAiRecs(
                          rows.slice(0, 8).map((x) => ({
                            name: x.title,
                            brand: x.sub || '',
                            cat: x.genre || '',
                            skin: aiSkin,
                            actives: x.desc || '',
                            howto: '',
                            origin: x.src?.includes('ایرانی') ? 'iran' : 'intl',
                          }))
                        )
                        setAiAns('این محصولات از بانک تخصصی، ویکی‌پدیا و منابع عمومی Open Beauty Facts و Makeup API دریافت شده‌اند.')
                        blip(680)
                      }
                    } catch {
                      setAiErr('اتصال به پایگاه داده برقرار نشد.')
                    } finally {
                      setAiBusy(false)
                    }
                  }}
                >
                  🌐 جست‌وجوی سریع در بانک محصولات ایرانی و خارجی
                </button>
              )}
            </div>
          )}

          {aiAns && (
            <div className="b-ai-ans">
              <b>
                {aiMode === 'routine_build'
                  ? '✨ منطق روتین پیشنهادی'
                  : aiMode === 'recommend'
                    ? '💎 جمع‌بندی ترکیبات پیشنهادی'
                    : aiMode === 'routine_check'
                      ? '🧪 نتیجهٔ تحلیل روتین'
                      : aiMode === 'product'
                        ? '✨ بررسی علمی محصول'
                        : '🩺 پاسخ علمی'}
              </b>
              <p>{aiAns}</p>
            </div>
          )}

          {aiRoutine && (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0 }}>✨ روتین کامل پیشنهادی (صبح و شب)</h3>
                <button
                  type="button"
                  className={'aid-add' + (aiAddedKeys.__whole__ ? ' done' : '')}
                  disabled={aiAddedKeys.__whole__}
                  onClick={() => applyWholeRoutine(aiRoutine)}
                >
                  {aiAddedKeys.__whole__ ? '✓ کل روتین اضافه شد' : '＋ افزودن همه به روتین صبح و شب'}
                </button>
              </div>
              {(['am', 'pm'] as const).map((slot) => (
                <div key={slot} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <h4 style={{ margin: '4px 0 0' }}>{slot === 'am' ? '☀️ روتین صبح (AM)' : '🌙 روتین شب (PM)'}</h4>
                  {aiRoutine[slot].map((item, idx) => {
                    const k = `${slot}:${idx}:${item.name}`
                    return (
                      <div className="b-ai-pcard" key={k}>
                        <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
                          <div>
                            <small className="muted">
                              {[item.step, item.origin === 'iran' ? '🇮🇷 ایرانی' : item.origin === 'intl' ? '🌍 خارجی' : ''].filter(Boolean).join(' · ')}
                            </small>
                            <h4 style={{ margin: '2px 0' }}>{item.name}</h4>
                            <small className="muted">{[item.brand, item.cat].filter(Boolean).join(' · ')}</small>
                          </div>
                          <button
                            type="button"
                            className={'aid-add' + (aiAddedKeys[k] ? ' done' : '')}
                            disabled={aiAddedKeys[k]}
                            onClick={() => addAiProductToShelf(item, slot, k)}
                          >
                            {aiAddedKeys[k] ? '✓ اضافه شد' : `＋ ${slot === 'am' ? 'روتین صبح' : 'روتین شب'}`}
                          </button>
                        </div>
                        {item.actives && <div className="b-ai-kv"><b>مواد فعال:</b> <span>{item.actives}</span></div>}
                        {item.howto && <div className="b-ai-kv"><b>طرز مصرف:</b> <span>{item.howto}</span></div>}
                        {item.why && <div className="b-ai-kv"><b>چرا مناسب است:</b> <span>{item.why}</span></div>}
                      </div>
                    )
                  })}
                </div>
              ))}
              {aiRoutine.weeklyTips.length > 0 && (
                <div className="b-ai-kv">
                  <b>⚠️ نکات ایمنی و فاصله‌گذاری اکتیوها:</b>
                  <ul style={{ margin: '6px 0 0', paddingInlineStart: 18 }}>
                    {aiRoutine.weeklyTips.map((t, i) => <li key={i}>{t}</li>)}
                  </ul>
                </div>
              )}
              {aiRoutine.hairTips.length > 0 && (
                <div className="b-ai-kv">
                  <b>💇‍♀️ مراقبت موی دکلره و پوست سر چرب:</b>
                  <ul style={{ margin: '6px 0 0', paddingInlineStart: 18 }}>
                    {aiRoutine.hairTips.map((t, i) => <li key={i}>{t}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}

          {aiProd && (
            <div className="b-ai-pcard">
              <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
                <div>
                  <h4>{aiProd.name}</h4>
                  <small className="muted">
                    {[aiProd.brand, aiProd.cat, aiProd.origin === 'iran' ? '🇮🇷 ایرانی' : aiProd.origin === 'intl' ? '🌍 خارجی' : '', aiProd.skin].filter(Boolean).join(' · ')}
                  </small>
                </div>
                <button
                  type="button"
                  className={'aid-add' + (aiAddedKeys[aiProd.name] ? ' done' : '')}
                  disabled={aiAddedKeys[aiProd.name]}
                  onClick={() => addAiProductToShelf(aiProd)}
                >
                  {aiAddedKeys[aiProd.name] ? '✓ به قفسه اضافه شد' : '＋ افزودن به محصولاتم'}
                </button>
              </div>
              {aiProd.actives && (
                <div className="b-ai-kv">
                  <b>مواد فعال:</b> <span>{aiProd.actives}</span>
                </div>
              )}
              {aiProd.howto && (
                <div className="b-ai-kv">
                  <b>طرز استفاده:</b> <span>{aiProd.howto}</span>
                </div>
              )}
            </div>
          )}

          {aiRecs.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h4 style={{ margin: '4px 0 0' }}>
                {aiMode === 'product' ? '🔄 گزینه‌های مشابه در دسترس' : '💎 سرم‌ها و محصولات پیشنهادی'}
              </h4>
              {aiRecs.map((rec, idx) => {
                const k = `rec:${idx}:${rec.name}`
                return (
                  <div className="b-ai-pcard" key={k}>
                    <div className="row" style={{ justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                      <div style={{ flex: 1, minWidth: 160 }}>
                        <h4>{rec.name}</h4>
                        <small className="muted">
                          {[
                            rec.brand,
                            rec.cat,
                            rec.origin === 'iran' ? '🇮🇷 ایرانی' : rec.origin === 'intl' ? '🌍 خارجی' : '',
                          ].filter(Boolean).join(' · ')}
                        </small>
                      </div>
                      <div className="row" style={{ gap: 6 }}>
                        <button
                          type="button"
                          className={'aid-add' + (aiAddedKeys[k] ? ' done' : '')}
                          disabled={aiAddedKeys[k]}
                          onClick={() => addAiProductToShelf(rec, undefined, k)}
                        >
                          {aiAddedKeys[k] ? '✓ ثبت شد' : '＋ قفسه'}
                        </button>
                        <button type="button" className="mini" onClick={() => addAiProductToShelf(rec, 'am', k)}>+ صبح</button>
                        <button type="button" className="mini" onClick={() => addAiProductToShelf(rec, 'pm', k)}>+ شب</button>
                      </div>
                    </div>
                    {rec.actives && <div className="b-ai-kv"><b>مواد فعال:</b> <span>{rec.actives}</span></div>}
                    {rec.why && <div className="b-ai-kv"><b>چرا مناسب است:</b> <span>{rec.why}</span></div>}
                    {rec.howto && <div className="b-ai-kv"><b>طرز مصرف:</b> <span>{rec.howto}</span></div>}
                  </div>
                )
              })}
            </div>
          )}

          {aiSources.length > 0 && (
            <div className="aid-sources">
              <small>🌐 منابع علمی و وب:</small>
              <div>
                {aiSources.map((src) => (
                  <a key={src.url} href={src.url} target="_blank" rel="noopener noreferrer">
                    {src.title.length > 42 ? src.title.slice(0, 42) + '…' : src.title} ↗
                  </a>
                ))}
              </div>
            </div>
          )}

          <small className="b-ai-disc">
            ℹ️ اطلاعات این بخش از منابع علمی و برای آگاهی عمومی است و جایگزین ویزیت یا تجویز پزشک متخصص پوست نیست.
          </small>
        </div>
      )}

      {tab === 'hair' && (
        <div className="b-hair">
          <div className="card">
            <h3>💇‍♀️ پروفایل و مراقبت موی رویا</h3>
            <p className="muted">{ROYA_PROFILE.hairSummary}</p>
            <div className="chips">
              {ROYA_PROFILE.hairCareFocus.map((tip) => (
                <span key={tip} className="chip in">✦ {tip}</span>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <h3>🫧 چک‌لیست شست‌وشو و ترمیم امروز</h3>
              <button
                type="button"
                className={s.dayNotes['hairwash:' + d] === '1' ? 'on' : ''}
                onClick={() =>
                  set((x) => ({
                    ...x,
                    dayNotes: { ...x.dayNotes, ['hairwash:' + d]: x.dayNotes['hairwash:' + d] === '1' ? '0' : '1' },
                  }))
                }
              >
                {s.dayNotes['hairwash:' + d] === '1' ? '✓ امروز حمام / شست‌وشو ثبت شد' : '🚿 ثبت شست‌وشوی امروز'}
              </button>
            </div>
            {HAIR_STEPS.map((st, idx) => {
              const key = 'hair:' + d + ':' + idx
              const on = s.dayNotes[key] === '1'
              return (
                <div className={'item' + (on ? ' done' : '')} key={st}>
                  <TickBox
                    on={on}
                    onToggle={() =>
                      set((x) => ({ ...x, dayNotes: { ...x.dayNotes, [key]: on ? '0' : '1' } }))
                    }
                    size={28}
                  />
                  <span style={{ flex: 1 }}>{st}</span>
                </div>
              )
            })}
            <textarea
              rows={3}
              placeholder="یادداشت محصولات مو، میزان ریزش یا نتیجه آزمایش (فریتین، تیروئید و…)"
              value={s.dayNotes['hairnote'] || ''}
              onChange={(e) => set((x) => ({ ...x, dayNotes: { ...x.dayNotes, hairnote: e.target.value } }))}
            />
          </div>
        </div>
      )}

      {tab === 'academy' && (() => {
        const allLessons: AestheticLesson[] = [
          ...s.academyLessons,
          ...AESTHETIC_LIBRARY.map((m) => ({
            ...m,
            category: BUILTIN_CATEGORY_MAP[m.id] || 'آناتومی و ایمنی',
            source: 'builtin' as const,
          })),
        ]
        const shownLessons =
          aesCatFilter === 'همه'
            ? allLessons
            : allLessons.filter((m) => (m.category || 'آناتومی و ایمنی') === aesCatFilter)
        const doneCount = allLessons.filter((m) => s.dayNotes['aesdone:' + m.id] === '1').length

        return (
          <div className="b-aes">
            <div className="card b-aes-hero">
              <small className="art-hero-eyebrow">✦ DARK ACADEMIA MEDICAL LIBRARY</small>
              <h3>💉 {ROYA_PROFILE.aestheticProjectTitle}</h3>
              <p className="muted">
                مرجع بالینی، پروتکل‌های آناتومیک، مدیریت عوارض، مشاوره و اقتصاد کلینیک بر پایهٔ آموزش‌های بوتاکس، فیلر، مزوتراپی، مزوژل و PRP — با امکان افزودن درس دستی یا تولید درس جدید با هوش مصنوعی.
              </p>
              <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
                <small className="muted">
                  پیشرفت مطالعه‌شده: {fa(doneCount)} / {fa(allLessons.length)} مبحث
                </small>
                <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={'mini' + (aesComposer === 'ai' ? ' on' : '')}
                    onClick={() => {
                      setAesErr('')
                      setAesComposer(aesComposer === 'ai' ? 'none' : 'ai')
                    }}
                  >
                    ✨ ساخت درس با هوش مصنوعی
                  </button>
                  <button
                    type="button"
                    className={'mini' + (aesComposer === 'manual' ? ' on' : '')}
                    onClick={() => {
                      if (aesComposer === 'manual') {
                        setAesComposer('none')
                        resetAesForm()
                      } else {
                        resetAesForm()
                        setAesComposer('manual')
                      }
                    }}
                  >
                    ➕ افزودن درس دستی
                  </button>
                </div>
              </div>
            </div>

            {aesComposer === 'ai' && (
              <div className="card b-aes-composer" data-testid="academy-ai-composer">
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <h4 style={{ margin: 0 }}>✨ تولید درس تخصصی جدید با هوش مصنوعی</h4>
                  <button type="button" className="mini" onClick={() => setAesComposer('none')}>
                    ✕ بستن
                  </button>
                </div>
                <input
                  value={aesAiTopic}
                  onChange={(e) => setAesAiTopic(e.target.value)}
                  placeholder="موضوع درس بالینی یا زیبایی (مثلاً تزریق ایمن فیلر لب، تفاوت رئولوژی فیلرها، اسکین‌بوستر…)…"
                />
                <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <select
                    value={aesAiCat}
                    onChange={(e) => setAesAiCat(e.target.value)}
                    aria-label="دسته‌بندی درس هوش مصنوعی"
                  >
                    <option value="">تشخیص خودکار دسته‌بندی</option>
                    {AESTHETIC_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="pbig"
                    disabled={aesAiBusy}
                    onClick={() => void generateAcademyLessonWithAi()}
                  >
                    {aesAiBusy ? '⏳ در حال تدوین درس بالینی…' : '✨ بساز و به آکادمی اضافه کن'}
                  </button>
                </div>
                <div className="qchips">
                  {AES_AI_CHIPS.map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => {
                        setAesAiTopic(ch)
                        void generateAcademyLessonWithAi(ch)
                      }}
                    >
                      {ch}
                    </button>
                  ))}
                </div>
                {aesErr && <div className="aid-err">⚠️ {aesErr}</div>}
              </div>
            )}

            {aesComposer === 'manual' && (
              <div className="card b-aes-composer" data-testid="academy-manual-composer">
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <h4 style={{ margin: 0 }}>{editingAesId ? '✏️ ویرایش درس آکادمی' : '📝 افزودن درس دستی به آکادمی'}</h4>
                  <button
                    type="button"
                    className="mini"
                    onClick={() => {
                      setAesComposer('none')
                      resetAesForm()
                    }}
                  >
                    ✕ بستن
                  </button>
                </div>
                <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <input
                    value={aesTitle}
                    onChange={(e) => setAesTitle(e.target.value)}
                    placeholder="عنوان درس (مثلاً آناتومی شریان لبیال و تکنیک ایمن لب)"
                  />
                  <input
                    value={aesEn}
                    onChange={(e) => setAesEn(e.target.value)}
                    placeholder="عنوان انگلیسی (اختیاری)"
                  />
                </div>
                <select
                  value={aesCat}
                  onChange={(e) => setAesCat(e.target.value)}
                  aria-label="دسته درس دستی"
                >
                  {AESTHETIC_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <textarea
                  rows={2}
                  value={aesFocus}
                  onChange={(e) => setAesFocus(e.target.value)}
                  placeholder="خلاصه و تمرکز بالینی این درس…"
                />
                <textarea
                  rows={3}
                  value={aesPearls}
                  onChange={(e) => setAesPearls(e.target.value)}
                  placeholder="نکات کلیدی بالینی (هر خط یک نکته)…"
                />
                <textarea
                  rows={2}
                  value={aesDangers}
                  onChange={(e) => setAesDangers(e.target.value)}
                  placeholder="نواحی پرخطر و هشدارهای ایمنی (اختیاری — هر خط یک مورد)…"
                />
                {aesErr && <div className="aid-err">⚠️ {aesErr}</div>}
                <button type="button" className="pbig" onClick={saveManualAcademyLesson}>
                  {editingAesId ? '✓ ذخیره تغییرات درس' : '＋ ثبت درس در آکادمی زیبایی'}
                </button>
              </div>
            )}

            <div className="b-ai-skin" style={{ marginBottom: 4 }}>
              <small className="muted">دسته:</small>
              {(['همه', ...AESTHETIC_CATEGORIES] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  className={aesCatFilter === c ? 'on' : ''}
                  onClick={() => setAesCatFilter(c)}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="b-aes-grid" data-testid="academy-grid">
              {shownLessons.map((m) => {
                const done = s.dayNotes['aesdone:' + m.id] === '1'
                const expanded = openAes === m.id
                const isCustom = m.source && m.source !== 'builtin'
                return (
                  <div className={'card b-aes-card' + (done ? ' ok' : '')} key={m.id}>
                    <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                      <button
                        type="button"
                        className="b-aes-head"
                        onClick={() => setOpenAes(expanded ? '' : m.id)}
                      >
                        <div className="b-aes-badges">
                          {m.category && <span className="b-aes-tag">{m.category}</span>}
                          {m.source === 'ai' && <span className="b-aes-tag ai">✨ هوش مصنوعی</span>}
                          {m.source === 'user' && <span className="b-aes-tag usr">📝 درس من</span>}
                        </div>
                        <b>{m.title}</b>
                        {m.en && <small className="muted">{m.en}</small>}
                      </button>
                      <button
                        type="button"
                        className={'mini' + (done ? ' on' : '')}
                        onClick={() =>
                          set((x) => ({
                            ...x,
                            dayNotes: { ...x.dayNotes, ['aesdone:' + m.id]: done ? '0' : '1' },
                          }))
                        }
                      >
                        {done ? '✅ مرور شد' : '📖 علامت مرور'}
                      </button>
                    </div>
                    <p style={{ margin: '6px 0' }}>{m.focus}</p>
                    {expanded && (
                      <div className="b-aes-body">
                        {m.pearls.length > 0 && (
                          <ul>
                            {m.pearls.map((pr, idx) => (
                              <li key={`${m.id}-p-${idx}`}>{pr}</li>
                            ))}
                          </ul>
                        )}
                        {m.dangerZones && m.dangerZones.length > 0 && (
                          <div className="b-aes-danger">
                            <b>⚠️ نواحی پرخطر و هشدارهای ایمنی:</b>
                            <ul>
                              {m.dangerZones.map((dz, idx) => (
                                <li key={`${m.id}-d-${idx}`}>{dz}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {m.references && m.references.length > 0 && (
                          <small className="muted" style={{ display: 'block', marginBottom: 6 }}>
                            📚 منابع: {m.references.join(' · ')}
                          </small>
                        )}
                        <textarea
                          rows={3}
                          placeholder="نکات بالینی، رئولوژی برندها، دوز/پروتکل شخصی یا رفرنس‌های این مبحث…"
                          value={s.dayNotes['aes:' + m.id] || ''}
                          onChange={(e) =>
                            set((x) => ({ ...x, dayNotes: { ...x.dayNotes, ['aes:' + m.id]: e.target.value } }))
                          }
                        />
                        {isCustom && (
                          <div className="row" style={{ gap: 6, justifyContent: 'flex-end', marginTop: 6 }}>
                            <button
                              type="button"
                              className="mini"
                              onClick={() => {
                                setEditingAesId(m.id)
                                setAesTitle(m.title)
                                setAesEn(m.en)
                                setAesCat(m.category || AESTHETIC_CATEGORIES[0])
                                setAesFocus(m.focus)
                                setAesPearls(m.pearls.join('\n'))
                                setAesDangers((m.dangerZones || []).join('\n'))
                                setAesErr('')
                                setAesComposer('manual')
                              }}
                            >
                              ✏️ ویرایش درس
                            </button>
                            <button
                              type="button"
                              className="mini"
                              onClick={() => {
                                set((x) => ({
                                  ...x,
                                  academyLessons: x.academyLessons.filter((l) => l.id !== m.id),
                                }))
                                if (openAes === m.id) setOpenAes('')
                              }}
                            >
                              🗑 حذف
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )
      })()}

      {tab === 'skin' && (
        <>
          <div className="card">
            <h3>🫧 پروفایل پوستی رویا</h3>
            <p>{ROYA_PROFILE.skinSummary}</p>
            <div className="chips">
              {ROYA_PROFILE.skinRules.map((r) => (
                <span key={r} className="chip in">✦ {r}</span>
              ))}
            </div>
          </div>
          <SkinDiary />
        </>
      )}
      {tab === 'fav' && (
        <FavTab
          open={(id) => {
            setSel(id)
            setTab('products')
          }}
        />
      )}
      {tab === 'inspo' && <Inspo />}
      {tab === 'wish' && <Wish />}
      {tab === 'expiry' && <Expiry />}
      {tab === 'timer' && <MaskTimer />}
      {tab === 'reorder' && <Reorder />}

      {tab === 'add' && (
        <div className="card">
          <OnlineLookup
            kind="beauty"
            onPick={(r) => {
              setN(r.title)
              setB(r.sub)
              setPi(r.cover || '')
              setPa(r.desc || '')
              setPc(r.genre || '')
              setPs(r.skin || '')
              setPh(r.howto || '')
              setAddPhotoCands([])
            }}
          />
          <div className="row" style={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <Product3DThumb
              product={{
                name: n || 'سرم جدید',
                brand: b,
                cat: pc,
                actives: pa,
                img: pi || undefined,
              }}
              size={112}
            />
            <div style={{ flex: 1, minWidth: 200, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <QuickChips
                label="نوع محصول:"
                opts={['سرم', 'کرم مرطوب‌کننده', 'ضدآفتاب', 'شوینده', 'تونر', 'ماسک', 'رژ لب', 'میست']}
                onPick={(o) => setN(o + ' ')}
              />
              <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="mini on"
                  disabled={addPhotoBusy || (!n.trim() && !b.trim())}
                  onClick={async () => {
                    setAddPhotoBusy(true)
                    try {
                      const { candidates } = await searchProductImagesOnline(n, b, pc)
                      setAddPhotoCands(candidates)
                      if (candidates[0]) setPi(candidates[0].url)
                    } finally {
                      setAddPhotoBusy(false)
                    }
                  }}
                >
                  {addPhotoBusy ? '⏳ جست‌وجوی عکس…' : '🌐 پیدا کردن عکس آنلاین'}
                </button>
                {pi && (
                  <button type="button" className="mini" onClick={() => setPi('')}>
                    ↺ پاک کردن عکس
                  </button>
                )}
              </div>
            </div>
          </div>
          {addPhotoCands.length > 0 && (
            <div className="b-photo-cands">
              {addPhotoCands.map((c) => (
                <button
                  key={c.url}
                  type="button"
                  className={'b-photo-cand' + (pi === c.url ? ' on' : '')}
                  onClick={() => setPi(c.url)}
                  title={c.title}
                >
                  <img
                    src={getProxyImageUrl(c.url)}
                    alt={c.title}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      if (e.currentTarget.src !== c.url) e.currentTarget.src = c.url
                    }}
                  />
                  <small>{c.source}</small>
                </button>
              ))}
            </div>
          )}
          <div className="row">
            <input placeholder="نام محصول" value={n} onChange={(e) => setN(e.target.value)} />
            <input placeholder="برند" value={b} onChange={(e) => setB(e.target.value)} />
          </div>
          {Array.from(new Set(s.products.map((p) => p.brand).filter(Boolean))).length > 0 && (
            <QuickChips
              label="برندهای قبلی:"
              opts={Array.from(new Set(s.products.map((p) => p.brand).filter(Boolean)))}
              onPick={setB}
            />
          )}
          <input placeholder="نوع پوست مناسب (اختیاری)" value={ps} onChange={(e) => setPs(e.target.value)} />
          <input placeholder="مواد فعال (اختیاری)" value={pa} onChange={(e) => setPa(e.target.value)} />
          <input placeholder="طرز استفاده (اختیاری)" value={ph} onChange={(e) => setPh(e.target.value)} />
          <button className="pbig" onClick={add}>
            افزودن
          </button>
        </div>
      )}

      {tab === 'products' && (
        <>
          <BeautyVanity3D
            products={s.products}
            selectedId={sel}
            amIds={s.routines.find((r) => r.id === 'am')?.items || []}
            pmIds={s.routines.find((r) => r.id === 'pm')?.items || []}
            onSelect={(id) => setSel(id)}
            onMoveProduct={(id, pos) => up(id, { deskPos: pos })}
            onResetPositions={() =>
              set((x) => ({
                ...x,
                products: x.products.map((p) => ({ ...p, deskPos: undefined })),
              }))
            }
            onFindPhoto={(p) => void findOnlinePhotoForProduct(p)}
            onBulkFindPhotos={() => void findOnlinePhotosForAll()}
            bulkPhotoBusy={bulkPhotoBusy}
            photoFetchingId={photoBusyId}
          />
          {photoMsg && <div className="b-ai-ans" style={{ marginBottom: 8 }}>{photoMsg}</div>}
          <div className="shelf" data-testid="beauty-shelf">
            {s.products.map((p) => (
              <div className={'card pcard' + (sel === p.id ? ' on' : '')} key={p.id}>
                <button className="pmain" onClick={() => setSel(p.id)}>
                  <Product3DThumb product={p} size={114} />
                  {p.fav ? '💜 ' : ''}
                  {p.name}
                  <small>{p.brand || (p.img ? '✓ عکس آنلاین روی مدل سه‌بعدی' : 'مدل سه‌بعدی آماده')}</small>
                </button>
                <div className="row" style={{ gap: 4 }}>
                  <button className="puse" style={{ flex: 1 }} onClick={() => setFx(p)}>
                    ✋ برداشتن و استفاده
                  </button>
                  <button
                    type="button"
                    className="mini"
                    title="پیدا کردن عکس آنلاین"
                    disabled={photoBusyId === p.id}
                    onClick={() => void findOnlinePhotoForProduct(p)}
                  >
                    {photoBusyId === p.id ? '⏳' : '🌐'}
                  </button>
                </div>
              </div>
            ))}
          </div>
          {s.products.length === 0 && (
            <Empty icon="🧴" text="هنوز محصولی ثبت نشده؛ از تب «✨ AI پوست و پزشکی» یا «افزودن» شروع کنید." />
          )}
          {P && (
            <div className="card" data-testid="product-inspector">
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div className="row" style={{ alignItems: 'center', gap: 10 }}>
                  <Product3DThumb product={P} size={112} />
                  <div>
                    <h3 style={{ margin: 0 }}>{P.name}</h3>
                    <small className="muted">{[P.brand, P.cat].filter(Boolean).join(' · ') || 'مدل سه‌بعدی اختصاصی روی میز'}</small>
                  </div>
                </div>
                <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="mini on"
                    disabled={photoBusyId === P.id}
                    onClick={() => void findOnlinePhotoForProduct(P, false)}
                  >
                    {photoBusyId === P.id ? '⏳ جست‌وجوی عکس…' : '🌐 جست‌وجوی عکس آنلاین از اینترنت'}
                  </button>
                  <button
                    type="button"
                    className="mini"
                    disabled={fillBusy}
                    onClick={() => void fillProductWithAi(P)}
                  >
                    {fillBusy ? '⏳ در حال جست‌وجو…' : '✨ تکمیل اطلاعات با AI و وب'}
                  </button>
                </div>
              </div>
              {photoCands[P.id]?.length ? (
                <div>
                  <small className="muted">انتخاب عکس آنلاین برای برچسب مدل سه‌بعدی:</small>
                  <div className="b-photo-cands">
                    {photoCands[P.id].map((c) => (
                      <button
                        key={c.url}
                        type="button"
                        className={'b-photo-cand' + (P.img === c.url ? ' on' : '')}
                        onClick={() => up(P.id, { img: c.url })}
                        title={c.title}
                      >
                        <img
                          src={getProxyImageUrl(c.url)}
                          alt={c.title}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            if (e.currentTarget.src !== c.url) e.currentTarget.src = c.url
                          }}
                        />
                        <small>{c.source}</small>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              {aiErr && <div className="aid-err">⚠️ {aiErr}</div>}
              <input value={P.name} onChange={(e) => up(P.id, { name: e.target.value })} />
              {fields.map(([k, l]) => (
                <input
                  key={k}
                  placeholder={l}
                  value={String(P[k] || '')}
                  onChange={(e) => up(P.id, { [k]: e.target.value } as Partial<Product>)}
                />
              ))}
              <QuickChips
                label="مواد فعال:"
                opts={['ویتامین C', 'هیالورونیک اسید', 'رتینول', 'نیاسینامید', 'سالیسیلیک اسید', 'پپتید', 'سرامید']}
                onPick={(o) => up(P.id, { actives: (P.actives ? P.actives + '، ' : '') + o })}
              />
              <QuickChips
                label="نوع پوست:"
                opts={['خشک', 'چرب', 'مختلط', 'حساس', 'نرمال']}
                onPick={(o) => up(P.id, { skin: o })}
              />
              <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                <label className="btn">
                  تصویر دلخواه از دستگاه
                  <input
                    hidden
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) {
                        const r = new FileReader()
                        r.onload = () => up(P.id, { img: String(r.result) })
                        r.readAsDataURL(f)
                      }
                    }}
                  />
                </label>
                {P.img && (
                  <button type="button" className="mini" onClick={() => up(P.id, { img: undefined })}>
                    ↺ حذف عکس آنلاین
                  </button>
                )}
              </div>
              <small className="muted">سابقهٔ استفاده: {uses(P.id).slice(0, 5).map(faDate).join('، ') || 'ثبت نشده'}</small>
              <div className="row">
                <button className="puse" onClick={() => setFx(P)}>
                  ✋ برداشتن و استفاده
                </button>
                <button onClick={() => up(P.id, { fav: !P.fav })}>{P.fav ? '💜' : '🤍'}</button>
                <button
                  onClick={() => {
                    if (confirm('حذف شود؟')) {
                      set((x) => ({
                        ...x,
                        products: x.products.filter((k) => k.id !== P.id),
                        routines: x.routines.map((r) => ({ ...r, items: r.items.filter((i) => i !== P.id) })),
                      }))
                      setSel(null)
                    }
                  }}
                >
                  🗑
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {tab === 'am' && routineCard('am')}
      {tab === 'pm' && routineCard('pm')}
      {fx && <ProductFx p={fx} onUse={() => applyUse(fx)} onClose={() => setFx(null)} />}
    </div>
  )
}
