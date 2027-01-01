import { useState } from 'react'
import { useS, uid } from '../store'
import { apiFetchJson } from '../api'
import { fa } from '../jalali'
import { Stats, Ring, Stat, Empty, confetti } from '../ui'
import { blip } from '../sound'
import {
  COUNTRIES,
  DIETS,
  INTERNATIONAL_RECIPES,
  CountryCode,
  DietType,
  GroceryCategory,
  RecipeItem,
} from '../dietRecipes'
import {
  filterExcludedItems,
  mergeGroceryIngredients,
  translateBatchToPersian,
  translateTextToEnglish,
} from '../translate'

function guessCat(ing: string): GroceryCategory {
  const s = ing.toLowerCase()
  if (/chicken|beef|lamb|salmon|tuna|shrimp|fish|egg|tofu|turkey|مرغ|گوشت|ماهی|میگو|تخم|توفو/.test(s)) return 'پروتئین'
  if (/milk|cheese|cream|yogurt|butter|feta|شیر|پنیر|خامه|ماست|کره/.test(s)) return 'لبنیات'
  if (/tomato|onion|garlic|lemon|avocado|pepper|carrot|spinach|cucumber|mushroom|zucchini|گوجه|پیاز|سیر|لیمو|آووکادو|فلفل|هویج|اسفناج|خیار|قارچ|کدو/.test(s)) {
    return 'میوه و سبزیجات'
  }
  return 'خواربار'
}

export default function DietPlanner() {
  const { s, set } = useS()
  const [country, setCountry] = useState<CountryCode | 'all'>('all')
  const [diet, setDiet] = useState<DietType>('all')
  const [searchQ, setSearchQ] = useState('')
  const [onlineRecipes, setOnlineRecipes] = useState<RecipeItem[]>([])
  const [seenTitles, setSeenTitles] = useState<string[]>([])
  const [busy, setBusy] = useState<'' | 'web' | 'ai' | 'surprise'>('')
  const [err, setErr] = useState('')
  const [trHint, setTrHint] = useState('')
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeItem | null>(null)
  const [basketIds, setBasketIds] = useState<string[]>([])
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({})
  const [toast, setToast] = useState('')

  const showToast = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(''), 3200)
  }

  const localFiltered = INTERNATIONAL_RECIPES.filter((r) => {
    if (country !== 'all' && r.country !== country) return false
    if (diet !== 'all' && r.diet !== diet) return false
    if (searchQ.trim()) {
      const ql = searchQ.trim().toLowerCase()
      const hay = `${r.title} ${r.countryName} ${r.dietName} ${r.desc} ${r.ingredients.map((i) => i.name).join(' ')}`.toLowerCase()
      if (!hay.includes(ql)) return false
    }
    return true
  })

  const allShown: RecipeItem[] = [...onlineRecipes, ...localFiltered]
  const basketRecipes = allShown.filter((r) => basketIds.includes(r.id))

  const toggleBasket = (id: string) => {
    setBasketIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
    blip(560)
  }

  const addIngredientsToGrocery = (rec: RecipeItem) => {
    const listTitle = `🛒 خرید: ${rec.title}`
    const items = rec.ingredients.map((ing) => ({
      id: uid(),
      text: `${ing.name} (${ing.amount}) — [${ing.category}]`,
      done: false,
    }))
    set((state) => ({
      ...state,
      lists: [...state.lists, { id: uid(), title: listTitle, emoji: rec.emoji, items }],
    }))
    setAddedIds((prev) => ({ ...prev, [rec.id]: true }))
    showToast(`لیست خرید «${rec.title}» با ${fa(items.length)} مادهٔ اولیه ساخته شد!`)
    blip(750)
    confetti()
  }

  const buildMergedGroceryList = () => {
    if (!basketRecipes.length) return
    const merged = mergeGroceryIngredients(basketRecipes.map((r) => r.ingredients))
    const listTitle = `🛒 خرید ترکیبی (${fa(basketRecipes.length)} غذا)`
    const items = merged.map((m) => ({
      id: uid(),
      text: `${m.name} (${m.amounts.join(' + ')}) — [${m.category}]`,
      done: false,
    }))
    set((state) => ({
      ...state,
      lists: [...state.lists, { id: uid(), title: listTitle, emoji: '🧺', items }],
    }))
    setBasketIds([])
    showToast(`یک لیست خرید دقیق و بدون تکرار با ${fa(items.length)} قلم ساخته شد!`)
    blip(800)
    confetti()
  }

  const discoverDirectMealDb = async (mode: 'web' | 'surprise', exclude: string[]) => {
    const enQ = searchQ.trim() ? await translateTextToEnglish(searchQ.trim()) : ''
    let rawMeals: Array<Record<string, string | null>> = []
    if (mode === 'surprise' || !enQ) {
      const picks = await Promise.allSettled(
        Array.from({ length: 6 }, () =>
          fetch('https://www.themealdb.com/api/json/v1/1/random.php').then((r) => r.json())
        )
      )
      for (const p of picks) {
        if (p.status === 'fulfilled') {
          const m = p.value?.meals?.[0]
          if (m) rawMeals.push(m)
        }
      }
    } else {
      const r = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(enQ)}`)
      const d = await r.json()
      rawMeals = d?.meals || []
    }
    const mapped: RecipeItem[] = rawMeals
      .map((m) => {
        const ingredients = []
        for (let i = 1; i <= 20; i++) {
          const name = (m[`strIngredient${i}`] || '').trim()
          const amount = (m[`strMeasure${i}`] || '').trim()
          if (name) ingredients.push({ name, amount: amount || 'به میزان لازم', category: guessCat(name) })
        }
        const steps = String(m.strInstructions || '')
          .split(/\r?\n+/)
          .map((s) => s.trim())
          .filter((s) => s.length > 8)
          .slice(0, 8)
        const catLow = String(m.strCategory || '').toLowerCase()
        const dType: Exclude<DietType, 'all'> =
          catLow.includes('vegan') || catLow.includes('vegetarian')
            ? 'vegan'
            : catLow.includes('seafood') || catLow.includes('chicken') || catLow.includes('beef')
              ? 'highprotein'
              : 'traditional'
        return {
          id: 'mealdb-' + (m.idMeal || Math.random().toString(36).slice(2)),
          title: String(m.strMeal || '').trim(),
          originalTitle: String(m.strMeal || '').trim(),
          country: country !== 'all' ? country : 'vegan',
          countryName: String(m.strArea || 'بین‌المللی'),
          diet: dType,
          dietName: String(m.strCategory || 'بین‌المللی'),
          prepTime: 30,
          cals: 420,
          protein: dType === 'highprotein' ? 32 : 14,
          emoji: catLow.includes('dessert') ? '🍰' : catLow.includes('seafood') ? '🐟' : catLow.includes('vegetarian') ? '🥗' : '🍲',
          desc: steps[0]?.slice(0, 180) || `${m.strArea || ''} · ${m.strCategory || ''}`,
          image: m.strMealThumb || undefined,
          url: m.strSource || m.strYoutube || undefined,
          source: 'TheMealDB زنده',
          ingredients,
          recipe: steps,
        }
      })
      .filter((x) => x.title && x.ingredients.length)

    const fresh = filterExcludedItems(mapped, exclude).slice(0, 8)
    const titles = await translateBatchToPersian(fresh.map((r) => r.title)).catch(() => fresh.map((r) => r.title))
    fresh.forEach((r, i) => {
      if (titles[i]) r.title = titles[i]
    })
    return { recipes: fresh, translatedQuery: enQ && enQ !== searchQ.trim() ? enQ : '' }
  }

  const runDiscover = async (mode: 'web' | 'ai' | 'surprise') => {
    setBusy(mode)
    setErr('')
    setTrHint('')
    const exclude = seenTitles.slice(-40)
    try {
      let recipes: RecipeItem[] = []
      let trQ = ''
      let srvHandled = false

      const res = await apiFetchJson<{
        recipes?: RecipeItem[]
        translatedQuery?: string
        error?: string
      }>(
        '/api/diet/discover',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: searchQ.trim(),
            country,
            diet,
            mode,
            excludeTitles: exclude,
          }),
        },
        32000
      )
      if (res.ok && res.data && Array.isArray(res.data.recipes)) {
        recipes = res.data.recipes
        trQ = res.data.translatedQuery || ''
        srvHandled = true
      } else if (mode === 'ai' && !res.unavailable) {
        setErr(res.error || 'پاسخی از هوش مصنوعی دریافت نشد. جست‌وجوی اینترنت زنده را امتحان کن.')
        return
      } else if (mode === 'ai' && res.unavailable) {
        const direct = await discoverDirectMealDb(searchQ.trim() ? 'web' : 'surprise', exclude)
        recipes = direct.recipes
        trQ = direct.translatedQuery
        srvHandled = true
        setErr('سرور هوش مصنوعی روی GitHub Pages متصل نیست؛ دستورهای زندهٔ زیر از TheMealDB دریافت شدند.')
      }

      if (!srvHandled) {
        const direct = await discoverDirectMealDb(mode === 'surprise' ? 'surprise' : 'web', exclude)
        recipes = direct.recipes
        trQ = direct.translatedQuery
      }

      if (!recipes.length) {
        setErr('غذایی با این عبارت پیدا نشد؛ نام فارسی یا انگلیسی دیگری بنویس یا دکمهٔ هوش مصنوعی را بزن.')
        return
      }
      if (trQ) setTrHint(trQ)
      setSeenTitles((prev) => Array.from(new Set([...prev, ...recipes.map((x) => x.originalTitle || x.title)])).slice(-60))
      setOnlineRecipes((prev) => [...recipes, ...prev.filter((p) => !recipes.some((r) => r.id === p.id))].slice(0, 24))
      blip(660)
      if (mode === 'surprise') confetti()
    } catch {
      setErr('اتصال اینترنت برقرار نشد؛ غذاهای آفلاین پایین همچنان در دسترس‌اند.')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="diet-wrap">
      <div className="art-hero diet-hero">
        <img src="art/workspace.jpg" alt="رژیم غذایی بین‌المللی" referrerPolicy="no-referrer" />
        <div className="art-hero-scrim" />
        <div className="art-hero-body">
          <small className="art-hero-eyebrow">✦ GLOBAL NUTRITION, AI CHEF & SMART GROCERY</small>
          <h2>رژیم غذایی بین‌المللی و لیست خرید دقیق</h2>
          <p>
            {fa(INTERNATIONAL_RECIPES.length)} دستور اصیل آفلاین از {fa(COUNTRIES.length)} فرهنگ غذایی، به‌همراه سرچ زندهٔ جهانی (با ترجمهٔ خودکار فارسی) و هوش مصنوعی.
          </p>
        </div>
      </div>

      <Stats>
        <Ring value={allShown.length} max={Math.max(INTERNATIONAL_RECIPES.length, allShown.length)} label="دستور آماده" color="#8fe3ff" />
        <Stat icon="🌍" label="کشورها" value={fa(COUNTRIES.length)} />
        <Stat icon="🛒" label="لیست‌های خرید" value={fa(s.lists.length)} />
      </Stats>

      {toast && (
        <div className="card" style={{ background: 'rgba(143,227,255,0.14)', border: '1px solid #8fe3ff', padding: '10px 14px' }}>
          {toast}
        </div>
      )}

      {/* Search + AI + Live Web Recipe Finder */}
      <div className="card">
        <h3>🔍 جست‌وجوی فارسی در غذاهای جهان + هوش مصنوعی</h3>
        <form
          className="aid-form"
          onSubmit={(e) => {
            e.preventDefault()
            void runDiscover('web')
          }}
        >
          <input
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="نام غذا یا مادهٔ اولیه به فارسی یا انگلیسی (مثلاً: پاستا سالمون، کاری مرغ، کتو شام)…"
            enterKeyHint="search"
          />
        </form>
        <div className="aid-actions" style={{ marginTop: 10, flexWrap: 'wrap' }}>
          <button type="button" className="aid-btn web" disabled={!!busy} onClick={() => void runDiscover('web')}>
            {busy === 'web' ? 'در حال جست‌وجو…' : '🌐 جست‌وجوی زندهٔ اینترنت'}
          </button>
          <button type="button" className="aid-btn pri" disabled={!!busy} onClick={() => void runDiscover('ai')}>
            {busy === 'ai' ? 'سرآشپز AI می‌نویسد…' : '✨ پیشنهاد با هوش مصنوعی'}
          </button>
          <button type="button" className="aid-btn luck" disabled={!!busy} onClick={() => void runDiscover('surprise')}>
            {busy === 'surprise' ? 'در حال انتخاب…' : '🎲 ۶ غذای تصادفی جهان'}
          </button>
          {onlineRecipes.length > 0 && (
            <button type="button" className="aid-btn" onClick={() => setOnlineRecipes([])}>
              پاک‌کردن نتایج آنلاین ({fa(onlineRecipes.length)})
            </button>
          )}
        </div>
        {trHint && (
          <small className="muted" style={{ display: 'block', marginTop: 8 }}>
            معادل جست‌وجوشده در منبع جهانی: <b dir="ltr">{trHint}</b>
          </small>
        )}
        {err && <div className="aid-err" style={{ marginTop: 10 }}>{err}</div>}
      </div>

      {/* Filters */}
      <div className="card">
        <h3>کشور و فرهنگ غذایی (آفلاین و آنلاین)</h3>
        <div className="chips" style={{ flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className={country === 'all' ? 'on' : ''} onClick={() => { setCountry('all'); blip(500) }}>
            🌐 همه
          </button>
          {COUNTRIES.map((c) => (
            <button
              key={c.id}
              type="button"
              className={country === c.id ? 'on' : ''}
              onClick={() => { setCountry(c.id); blip(520) }}
            >
              {c.flag} {c.name}
            </button>
          ))}
        </div>

        <h3 style={{ marginTop: 16 }}>نوع رژیم و سبک پخت</h3>
        <div className="chips" style={{ flexWrap: 'wrap', gap: 8 }}>
          {DIETS.map((d) => (
            <button
              key={d.id}
              type="button"
              className={diet === d.id ? 'on' : ''}
              onClick={() => { setDiet(d.id); blip(540) }}
            >
              {d.name}
            </button>
          ))}
        </div>
      </div>

      {/* Multi-Meal Basket Bar */}
      {basketRecipes.length > 0 && (
        <div
          className="card"
          style={{
            position: 'sticky',
            top: 8,
            zIndex: 20,
            background: 'rgba(42,26,74,0.96)',
            border: '1px solid #c9a7ff',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <span>
            🧺 <b>{fa(basketRecipes.length)}</b> غذا انتخاب شده: {basketRecipes.map((r) => r.title).slice(0, 3).join('، ')}
            {basketRecipes.length > 3 ? '…' : ''}
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="aid-btn pri" onClick={buildMergedGroceryList}>
              ساخت یک لیست خرید تجمیعی دقیق
            </button>
            <button type="button" className="aid-btn" onClick={() => setBasketIds([])}>
              خالی‌کردن
            </button>
          </div>
        </div>
      )}

      {allShown.length === 0 ? (
        <Empty icon="🍽️" text="غذایی با این فیلتر پیدا نشد؛ جست‌وجوی اینترنت یا هوش مصنوعی را بزن!" />
      ) : (
        <div className="aid-grid">
          {allShown.map((rec) => {
            const isAdded = !!addedIds[rec.id]
            const inBasket = basketIds.includes(rec.id)
            return (
              <article
                className={'aid-card' + (rec.image ? ' with-poster' : '')}
                key={rec.id}
                onClick={() => setSelectedRecipe(rec)}
                style={{ cursor: 'pointer', border: inBasket ? '1px solid #c9a7ff' : undefined }}
              >
                {rec.image ? (
                  <div className="aid-poster">
                    <img src={rec.image} alt={rec.title} loading="lazy" referrerPolicy="no-referrer" />
                    <div className="aid-poster-fade" />
                  </div>
                ) : (
                  <div style={{ fontSize: 36, padding: '12px 16px 0 16px' }}>{rec.emoji}</div>
                )}
                <div className="aid-card-body">
                  <div className="aid-top-line">
                    <span>{rec.countryName}</span>
                    <span>· {rec.dietName}</span>
                    {rec.source && <span>· {rec.source}</span>}
                  </div>
                  <h4 className="aid-title">{rec.title}</h4>
                  {rec.originalTitle && rec.originalTitle !== rec.title && (
                    <small className="aid-orig" dir="ltr">{rec.originalTitle}</small>
                  )}
                  <div className="aid-meta">
                    <span>⏱ {fa(rec.prepTime)}د</span>
                    <span>🔥 {fa(rec.cals)} کالری</span>
                    <span>🥩 {fa(rec.protein)}g پروتئین</span>
                    <span>📦 {fa(rec.ingredients.length)} قلم</span>
                  </div>
                  <p className="aid-blurb">{rec.desc}</p>
                  <div className="aid-card-foot" style={{ flexWrap: 'wrap', gap: 6 }} onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className={'aid-add' + (isAdded ? ' done' : '')}
                      onClick={() => addIngredientsToGrocery(rec)}
                    >
                      {isAdded ? '✓ در لیست خرید' : '🛒 لیست خرید'}
                    </button>
                    <button
                      type="button"
                      className="aid-ext"
                      onClick={() => toggleBasket(rec.id)}
                      title="افزودن به سبد خرید ترکیبی"
                      style={{
                        width: 'auto',
                        padding: '0 10px',
                        background: inBasket ? 'rgba(201,167,255,0.28)' : undefined,
                      }}
                    >
                      {inBasket ? '✓ انتخاب‌شده' : '＋ تجمیع'}
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {selectedRecipe && (
        <div
          className="cine"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedRecipe(null)
          }}
        >
          <div className="card" style={{ maxWidth: 660, width: '92%', maxHeight: '88vh', overflowY: 'auto' }}>
            <div className="row" style={{ alignItems: 'flex-start' }}>
              <div style={{ fontSize: 42 }}>{selectedRecipe.emoji}</div>
              <div style={{ flex: 1, paddingRight: 12 }}>
                <small className="muted">
                  {selectedRecipe.countryName} · {selectedRecipe.dietName}
                  {selectedRecipe.source ? ` · ${selectedRecipe.source}` : ''}
                </small>
                <h3>{selectedRecipe.title}</h3>
                {selectedRecipe.originalTitle && selectedRecipe.originalTitle !== selectedRecipe.title && (
                  <small className="muted" dir="ltr">{selectedRecipe.originalTitle}</small>
                )}
                <div className="aid-meta">
                  <span>⏱ {fa(selectedRecipe.prepTime)} دقیقه</span>
                  <span>🔥 {fa(selectedRecipe.cals)} کیلوکالری</span>
                  <span>🥩 {fa(selectedRecipe.protein)} گرم پروتئین</span>
                </div>
              </div>
              <button onClick={() => setSelectedRecipe(null)} style={{ background: 'transparent', fontSize: 18 }}>✕</button>
            </div>

            {selectedRecipe.image && (
              <img
                src={selectedRecipe.image}
                alt={selectedRecipe.title}
                referrerPolicy="no-referrer"
                style={{ width: '100%', maxHeight: 220, objectFit: 'cover', borderRadius: 12, marginTop: 12 }}
              />
            )}

            <p style={{ marginTop: 12, lineHeight: 1.7 }}>{selectedRecipe.desc}</p>

            <h4 style={{ marginTop: 18, color: '#ffd1f0' }}>
              📦 مواد اولیهٔ دقیق برای خرید ({fa(selectedRecipe.ingredients.length)} قلم):
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8, marginTop: 8 }}>
              {selectedRecipe.ingredients.map((ing, idx) => (
                <div key={idx} className="item" style={{ background: 'rgba(255,255,255,0.04)', padding: '8px 12px' }}>
                  <b>{ing.name}</b>
                  <span className="muted" style={{ display: 'block', fontSize: 12 }}>
                    {ing.amount} ({ing.category})
                  </span>
                </div>
              ))}
            </div>

            {selectedRecipe.recipe.length > 0 && (
              <>
                <h4 style={{ marginTop: 20, color: '#ffd1f0' }}>👩‍🍳 مراحل آماده‌سازی و پخت:</h4>
                <ol style={{ paddingRight: 20, marginTop: 8, lineHeight: 1.8 }}>
                  {selectedRecipe.recipe.map((step, idx) => (
                    <li key={idx} style={{ marginBottom: 8 }}>{step}</li>
                  ))}
                </ol>
              </>
            )}

            <div className="row" style={{ marginTop: 24, justifyContent: 'flex-end', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className="pri"
                onClick={() => {
                  addIngredientsToGrocery(selectedRecipe)
                  setSelectedRecipe(null)
                }}
              >
                🛒 افزودن دقیق مواد به لیست خرید
              </button>
              <button
                type="button"
                onClick={() => {
                  toggleBasket(selectedRecipe.id)
                  setSelectedRecipe(null)
                }}
              >
                {basketIds.includes(selectedRecipe.id) ? 'حذف از سبد تجمیعی' : '＋ افزودن به سبد تجمیعی'}
              </button>
              <button type="button" onClick={() => setSelectedRecipe(null)}>بستن</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
