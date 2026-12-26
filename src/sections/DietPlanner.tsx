import { useState } from 'react'
import { useS, uid } from '../store'
import { fa } from '../jalali'
import { Stats, Ring, Stat, Empty, confetti } from '../ui'
import { blip } from '../sound'
import { COUNTRIES, DIETS, INTERNATIONAL_RECIPES, CountryCode, DietType, RecipeItem } from '../dietRecipes'

export default function DietPlanner() {
  const { s, set } = useS()
  const [country, setCountry] = useState<CountryCode | 'all'>('all')
  const [diet, setDiet] = useState<DietType>('all')
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeItem | null>(null)
  const [addedGroceryPlan, setAddedGroceryPlan] = useState<Record<string, boolean>>({})

  const filtered = INTERNATIONAL_RECIPES.filter((r) => {
    if (country !== 'all' && r.country !== country) return false
    if (diet !== 'all' && r.diet !== diet) return false
    return true
  })

  const addIngredientsToGrocery = (rec: RecipeItem) => {
    const listTitle = `🛒 لیست خرید: ${rec.title}`
    const items = rec.ingredients.map((ing) => ({
      id: uid(),
      text: `${ing.name} (${ing.amount}) — [${ing.category}]`,
      done: false,
    }))

    set((state) => ({
      ...state,
      lists: [
        ...state.lists,
        {
          id: uid(),
          title: listTitle,
          emoji: rec.emoji,
          items,
        },
      ],
    }))

    setAddedGroceryPlan((prev) => ({ ...prev, [rec.id]: true }))
    blip(750)
    confetti()
  }

  return (
    <div className="diet-wrap">
      <div className="art-hero diet-hero">
        <img src="art/workspace.jpg" alt="رژیم غذایی بین‌المللی" referrerPolicy="no-referrer" />
        <div className="art-hero-scrim" />
        <div className="art-hero-body">
          <small className="art-hero-eyebrow">✦ GLOBAL NUTRITION & RECIPES</small>
          <h2>رژیم غذایی بین‌المللی و لیست خرید هوشمند</h2>
          <p>از میان طعم‌های اصیل کشورهای مختلف جهان (ایتالیا، ژاپن، فرانسه، مکزیک، ایران و...) رژیمی یا سنتی انتخاب کنید و مواد اولیه را مستقیماً به لیست خرید اضافه کنید.</p>
        </div>
      </div>

      <Stats>
        <Ring value={filtered.length} max={INTERNATIONAL_RECIPES.length} label="دستور پخت منطبق" color="#8fe3ff" />
        <Stat icon="🌍" label="کشورهای فعال" value={fa(COUNTRIES.length)} />
        <Stat icon="🛒" label="لیست‌های خرید" value={fa(s.lists.length)} />
      </Stats>

      {/* Country Filter Chips */}
      <div className="card">
        <h3>انتخاب کشور و فرهنگ غذایی</h3>
        <div className="chips" style={{ flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            className={country === 'all' ? 'on' : ''}
            onClick={() => {
              setCountry('all')
              blip(500)
            }}
          >
            🌐 همه کشورها
          </button>
          {COUNTRIES.map((c) => (
            <button
              key={c.id}
              type="button"
              className={country === c.id ? 'on' : ''}
              onClick={() => {
                setCountry(c.id)
                blip(520)
              }}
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
              onClick={() => {
                setDiet(d.id)
                blip(540)
              }}
            >
              {d.name}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Empty icon="🍽️" text="دستور پختی با این فیلترها یافت نشد؛ فیلترها را تغییر دهید." />
      ) : (
        <div className="aid-grid">
          {filtered.map((rec) => {
            const isAdded = !!addedGroceryPlan[rec.id]
            return (
              <article className="aid-card" key={rec.id} onClick={() => setSelectedRecipe(rec)} style={{ cursor: 'pointer' }}>
                <div style={{ fontSize: 36, padding: '12px 16px 0 16px' }}>{rec.emoji}</div>
                <div className="aid-card-body">
                  <div className="aid-top-line">
                    <span>{rec.countryName}</span>
                    <span>· {rec.dietName}</span>
                  </div>
                  <h4 className="aid-title">{rec.title}</h4>
                  <div className="aid-meta">
                    <span>⏱ {fa(rec.prepTime)} دقیقه</span>
                    <span>🔥 {fa(rec.cals)} کالری</span>
                    <span>🥩 {fa(rec.protein)}g پروتئین</span>
                  </div>
                  <p className="aid-blurb">{rec.desc}</p>
                  <div className="aid-card-foot" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className={'aid-add' + (isAdded ? ' done' : '')}
                      onClick={() => addIngredientsToGrocery(rec)}
                    >
                      {isAdded ? '✓ مواد به لیست خرید رفت' : '🛒 ساخت دقیق لیست خرید'}
                    </button>
                    <button type="button" className="aid-ext" onClick={() => setSelectedRecipe(rec)}>
                      دستور پخت ↗
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Recipe Detail Modal */}
      {selectedRecipe && (
        <div
          className="cine"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedRecipe(null)
          }}
        >
          <div className="card" style={{ maxWidth: 640, width: '92%', maxHeight: '88vh', overflowY: 'auto' }}>
            <div className="row" style={{ alignItems: 'flex-start' }}>
              <div style={{ fontSize: 44 }}>{selectedRecipe.emoji}</div>
              <div style={{ flex: 1, paddingRight: 12 }}>
                <small className="muted">{selectedRecipe.countryName} · {selectedRecipe.dietName}</small>
                <h3>{selectedRecipe.title}</h3>
                <div className="aid-meta">
                  <span>⏱ {fa(selectedRecipe.prepTime)} دقیقه</span>
                  <span>🔥 {fa(selectedRecipe.cals)} کیلوکالری</span>
                  <span>🥩 {fa(selectedRecipe.protein)} گرم پروتئین</span>
                </div>
              </div>
              <button onClick={() => setSelectedRecipe(null)} style={{ background: 'transparent', fontSize: 18 }}>✕</button>
            </div>

            <p style={{ marginTop: 12, lineHeight: 1.7 }}>{selectedRecipe.desc}</p>

            <h4 style={{ marginTop: 18, color: '#ffd1f0' }}>📦 مواد اولیه دقیق برای لیست خرید:</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8, marginTop: 8 }}>
              {selectedRecipe.ingredients.map((ing, idx) => (
                <div key={idx} className="item" style={{ background: 'rgba(255,255,255,0.04)', padding: '8px 12px' }}>
                  <b>{ing.name}</b>
                  <span className="muted" style={{ display: 'block', fontSize: 12 }}>{ing.amount} ({ing.category})</span>
                </div>
              ))}
            </div>

            <h4 style={{ marginTop: 20, color: '#ffd1f0' }}>👩‍🍳 مراحل آماده‌سازی و پخت:</h4>
            <ol style={{ paddingRight: 20, marginTop: 8, lineHeight: 1.8 }}>
              {selectedRecipe.recipe.map((step, idx) => (
                <li key={idx} style={{ marginBottom: 8 }}>{step}</li>
              ))}
            </ol>

            <div className="row" style={{ marginTop: 24, justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="pri"
                onClick={() => {
                  addIngredientsToGrocery(selectedRecipe)
                  setSelectedRecipe(null)
                }}
              >
                🛒 افزودن مواد اولیه به لیست خرید LUNAR
              </button>
              <button type="button" onClick={() => setSelectedRecipe(null)}>بستن</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
