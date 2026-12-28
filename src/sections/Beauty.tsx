import OnlineLookup from '../OnlineLookup'
import { useEffect, useState } from 'react'
import { SerumTick, TickBox } from '../Tickables'
import { useS, uid, Product, Tabs } from '../store'
import { todayIso, faDate, fa, dnOfIso } from '../jalali'
import { Ring, Stat, Stats, Empty, QuickChips, confetti } from '../ui'
import { blip } from '../sound'
import ProductArt from '../ProductArt'
import ProductFx, { kindOf } from './ProductFx'
import { SkinDiary, FavTab, Inspo, Wish, Expiry, MaskTimer, Reorder, rbOf } from './BeautyExtra'
import { ROYA_PROFILE, AESTHETIC_LIBRARY } from '../profile'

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
    try {
      const r = await fetch('/api/beauty/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          origin,
          query: qVal,
          skinType: aiSkin,
          currentProducts: s.products.map((p) => (p.brand ? `${p.brand} ${p.name}` : p.name)).slice(0, 20),
        }),
      })
      const data = (await r.json().catch(() => ({}))) as {
        answer?: string
        product?: AiProduct | null
        routine?: AiRoutine | null
        recommendations?: AiProduct[]
        sources?: AiSource[]
        error?: string
      }
      if (!r.ok) {
        setAiErr(data.error || 'ارتباط با دستیار پوست و زیبایی برقرار نشد.')
        return
      }
      setAiAns(data.answer || '')
      setAiProd(data.product || null)
      setAiRoutine(data.routine || null)
      setAiRecs(Array.isArray(data.recommendations) ? data.recommendations : [])
      setAiSources(Array.isArray(data.sources) ? data.sources : [])
      blip(660)
    } catch {
      setAiErr('اتصال به سرور برقرار نشد. اینترنت را بررسی کن.')
    } finally {
      setAiBusy(false)
    }
  }

  const fillProductWithAi = async (target: Product) => {
    setFillBusy(true)
    setAiErr('')
    try {
      const r = await fetch('/api/beauty/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'product',
          query: target.brand ? `${target.brand} ${target.name}` : target.name,
          skinType: target.skin || aiSkin,
        }),
      })
      const data = (await r.json().catch(() => ({}))) as {
        answer?: string
        product?: AiProduct | null
        error?: string
      }
      if (!r.ok) {
        setAiErr(data.error || 'تکمیل خودکار با AI انجام نشد.')
        return
      }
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
    } catch {
      setAiErr('اتصال به سرور برقرار نشد.')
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
                      const r = await fetch('/api/beauty/web', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ query: aiQuery.trim(), origin: aiOrigin }),
                      })
                      const d = (await r.json().catch(() => ({}))) as {
                        items?: Array<{ name: string; brand: string; cat: string; skin: string; actives: string; howto: string; url?: string; origin?: string }>
                        error?: string
                      }
                      if (!r.ok || !d.items?.length) {
                        setAiErr(d.error || 'محصولی در پایگاه داده پیدا نشد.')
                      } else {
                        setAiRecs(d.items.slice(0, 6))
                        setAiAns('این محصولات از بانک تخصصی برندهای ایرانی و بین‌المللی دریافت شده‌اند.')
                        setAiSources(d.items.filter((x) => x.url).map((x) => ({ url: x.url!, title: x.name })))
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

      {tab === 'academy' && (
        <div className="b-aes">
          <div className="card b-aes-hero">
            <small className="art-hero-eyebrow">✦ DARK ACADEMIA MEDICAL LIBRARY</small>
            <h3>💉 {ROYA_PROFILE.aestheticProjectTitle}</h3>
            <p className="muted">
              مرجع بالینی، پروتکل‌های آناتومیک، مدیریت عوارض، مشاوره و اقتصاد کلینیک بر پایهٔ آموزش‌های بوتاکس، فیلر، مزوتراپی، مزوژل و PRP.
            </p>
            <small className="muted">
              پیشرفت مطالعه‌شده: {fa(AESTHETIC_LIBRARY.filter((m) => s.dayNotes['aesdone:' + m.id] === '1').length)} / {fa(AESTHETIC_LIBRARY.length)} مبحث
            </small>
          </div>
          <div className="b-aes-grid">
            {AESTHETIC_LIBRARY.map((m) => {
              const done = s.dayNotes['aesdone:' + m.id] === '1'
              const expanded = openAes === m.id
              return (
                <div className={'card b-aes-card' + (done ? ' ok' : '')} key={m.id}>
                  <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <button
                      type="button"
                      className="b-aes-head"
                      onClick={() => setOpenAes(expanded ? '' : m.id)}
                    >
                      <b>{m.title}</b>
                      <small className="muted">{m.en}</small>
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
                      <ul>
                        {m.pearls.map((pr) => (
                          <li key={pr}>{pr}</li>
                        ))}
                      </ul>
                      <textarea
                        rows={3}
                        placeholder="نکات بالینی، رئولوژی برندها، دوز/پروتکل شخصی یا رفرنس‌های این مبحث…"
                        value={s.dayNotes['aes:' + m.id] || ''}
                        onChange={(e) =>
                          set((x) => ({ ...x, dayNotes: { ...x.dayNotes, ['aes:' + m.id]: e.target.value } }))
                        }
                      />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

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
            }}
          />
          {pi && <img src={pi} alt="تصویر محصول" height={90} style={{ objectFit: 'contain' }} />}
          <QuickChips
            label="نوع محصول:"
            opts={['سرم', 'کرم مرطوب‌کننده', 'ضدآفتاب', 'شوینده', 'تونر', 'ماسک', 'رژ لب', 'میست']}
            onPick={(o) => setN(o + ' ')}
          />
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
          <input placeholder="مواد فعال (اختیاری)" value={pa} onChange={(e) => setPa(e.target.value)} />
          <input placeholder="طرز استفاده (اختیاری)" value={ph} onChange={(e) => setPh(e.target.value)} />
          <button className="pbig" onClick={add}>
            افزودن
          </button>
        </div>
      )}

      {tab === 'products' && (
        <>
          {s.products.some((p) => kindOf(p) === 'serum') && (
            <div className="serumshow">
              <h4>✨ ویترین سرم‌ها</h4>
              <div className="serumrow">
                {s.products
                  .filter((p) => kindOf(p) === 'serum')
                  .map((p) => (
                    <button key={p.id} className="serumi" onClick={() => setSel(p.id)}>
                      {p.img ? (
                        <img src={p.img} alt={p.name} height={150} style={{ objectFit: 'contain' }} />
                      ) : (
                        <ProductArt kind="serum" size={170} />
                      )}
                      <b>{p.name}</b>
                      <small>{p.brand}</small>
                    </button>
                  ))}
              </div>
            </div>
          )}
          <div className="shelf">
            {s.products.map((p) => (
              <div className="card pcard" key={p.id}>
                <button className="pmain" onClick={() => setSel(p.id)}>
                  {p.img ? (
                    <img src={p.img} alt={p.name} height={60} style={{ objectFit: 'contain' }} />
                  ) : (
                    <ProductArt kind={kindOf(p)} size={84} />
                  )}
                  {p.fav ? '💜 ' : ''}
                  {p.name}
                  <small>{p.brand}</small>
                </button>
                <button className="puse" onClick={() => setFx(p)}>
                  ✋ برداشتن و استفاده
                </button>
              </div>
            ))}
          </div>
          {s.products.length === 0 && (
            <Empty icon="🧴" text="هنوز محصولی ثبت نشده؛ از تب «✨ AI پوست و پزشکی» یا «افزودن» شروع کنید." />
          )}
          {P && (
            <div className="card">
              <div className="row">
                <h3>{P.name}</h3>
                <button
                  type="button"
                  className="mini"
                  disabled={fillBusy}
                  onClick={() => void fillProductWithAi(P)}
                >
                  {fillBusy ? '⏳ در حال جست‌وجو…' : '✨ تکمیل اطلاعات با AI و وب'}
                </button>
              </div>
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
              <label className="btn">
                تصویر محصول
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
