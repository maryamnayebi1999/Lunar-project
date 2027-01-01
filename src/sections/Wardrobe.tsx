import { useMemo, useState } from 'react'
import { useS, uid, WardrobeCat, WardrobeItem, WardrobeSeason, Outfit } from '../store'
import { apiFetchJson } from '../api'
import { fa, todayIso } from '../jalali'
import { confetti, fileToDataURL } from '../ui'
import { blip } from '../sound'
import {
  WARDROBE_CATS,
  WARDROBE_SEASONS,
  WARDROBE_OCCASIONS,
  WARDROBE_COLORS,
  catLabelOf,
  seasonLabelOf,
  colorHexOf,
  filterWardrobeItems,
  pickSmartOutfitIds,
  resolveOutfitItems,
  summarizeClosetForAi,
  wardrobeStats,
  parseDataUrlImage,
} from '../wardrobeUtils'

type WTab = 'closet' | 'studio' | 'search' | 'stylist'

type SearchIdea = {
  title: string
  cat: WardrobeCat
  color: string
  occasion: string
  season: WardrobeSeason
  description: string
  pairingTip: string
}

type SearchSource = { url: string; title: string }

type StylistResult = {
  reply: string
  outfitName: string
  occasion: string
  recommendedItemIds: string[]
  stylingTips: string[]
  missingPieceSuggestion: string
}

function GarmentArt({ cat, color }: { cat: WardrobeCat; color: string }) {
  const fill = colorHexOf(color)
  const isLight = /سفید|شیری|کرم|بژ|white|beige/i.test(color)
  const stroke = isLight ? '#5c4678' : 'rgba(255, 240, 210, 0.72)'
  return (
    <svg viewBox="0 0 80 88" className="wd-svg" aria-hidden="true">
      <defs>
        <linearGradient id={`g-${cat}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={fill} stopOpacity="0.96" />
          <stop offset="100%" stopColor={fill} stopOpacity="0.68" />
        </linearGradient>
      </defs>
      {cat === 'outer' && (
        <g stroke={stroke} strokeWidth="2" strokeLinejoin="round">
          <path d="M27 14 L40 22 L53 14 L67 24 L62 66 L48 66 L48 76 L32 76 L32 66 L18 66 L13 24 Z" fill={`url(#g-${cat})`} />
          <path d="M33 16 L40 34 L47 16 M40 34 V76" fill="none" opacity="0.8" />
        </g>
      )}
      {cat === 'top' && (
        <g stroke={stroke} strokeWidth="2" strokeLinejoin="round">
          <path d="M28 16 Q40 24 52 16 L66 28 L58 40 L53 35 V72 H27 V35 L22 40 L14 28 Z" fill={`url(#g-${cat})`} />
        </g>
      )}
      {cat === 'bottom' && (
        <g stroke={stroke} strokeWidth="2" strokeLinejoin="round">
          <path d="M24 14 H56 L60 76 H44 L40 40 L36 76 H20 Z" fill={`url(#g-${cat})`} />
          <line x1="25" y1="21" x2="55" y2="21" opacity="0.7" />
        </g>
      )}
      {cat === 'dress' && (
        <g stroke={stroke} strokeWidth="2" strokeLinejoin="round">
          <path d="M30 14 Q40 22 50 14 L56 26 L48 38 L62 76 H18 L32 38 L24 26 Z" fill={`url(#g-${cat})`} />
          <line x1="30" y1="38" x2="50" y2="38" opacity="0.75" />
        </g>
      )}
      {cat === 'shoes' && (
        <g stroke={stroke} strokeWidth="2" strokeLinejoin="round">
          <path d="M16 54 C18 42 24 30 30 28 L37 42 C46 46 56 48 64 54 C66 59 62 64 52 64 H18 C14 64 14 58 16 54 Z" fill={`url(#g-${cat})`} />
          <path d="M16 64 H62" strokeWidth="2.4" opacity="0.85" />
        </g>
      )}
      {cat === 'bag' && (
        <g stroke={stroke} strokeWidth="2" strokeLinejoin="round">
          <path d="M30 30 C30 16 50 16 50 30" fill="none" strokeWidth="2.6" />
          <rect x="18" y="30" width="44" height="38" rx="7" fill={`url(#g-${cat})`} />
          <path d="M18 42 Q40 50 62 42" fill="none" opacity="0.7" />
          <circle cx="40" cy="46" r="3" fill={stroke} />
        </g>
      )}
      {cat === 'acc' && (
        <g stroke={stroke} strokeWidth="2" strokeLinejoin="round">
          <circle cx="40" cy="42" r="19" fill="none" strokeWidth="3.5" stroke={fill} />
          <circle cx="40" cy="42" r="19" fill="none" strokeWidth="1.2" stroke={stroke} />
          <path d="M40 16 L44 23 L52 24 L46 29 L48 36 L40 32 L32 36 L34 29 L28 24 L36 23 Z" fill={`url(#g-${cat})`} />
        </g>
      )}
    </svg>
  )
}

export default function Wardrobe({
  opn,
}: {
  go?: (z: string, sub?: string) => void
  opn?: (sec: string) => void
}) {
  const { s, set } = useS()
  const [tab, setTab] = useState<WTab>('closet')

  // Closet filters
  const [catFilter, setCatFilter] = useState<WardrobeCat | 'all'>('all')
  const [seasonFilter, setSeasonFilter] = useState<WardrobeSeason | 'all'>('all')
  const [favOnly, setFavOnly] = useState(false)
  const [q, setQ] = useState('')

  // Add / Edit item composer
  const [composerOpen, setComposerOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [fName, setFName] = useState('')
  const [fCat, setFCat] = useState<WardrobeCat>('outer')
  const [fColor, setFColor] = useState('مشکی')
  const [fSeason, setFSeason] = useState<WardrobeSeason>('all')
  const [fOccasion, setFOccasion] = useState(WARDROBE_OCCASIONS[0])
  const [fBrand, setFBrand] = useState('')
  const [fNotes, setFNotes] = useState('')
  const [fImg, setFImg] = useState('')
  const [analyzeBusy, setAnalyzeBusy] = useState(false)
  const [analyzeErr, setAnalyzeErr] = useState('')

  // Outfit studio state
  const [pickedIds, setPickedIds] = useState<string[]>([])
  const [activeSlot, setActiveSlot] = useState<WardrobeCat>('outer')
  const [outfitName, setOutfitName] = useState('')
  const [outfitOccasion, setOutfitOccasion] = useState(WARDROBE_OCCASIONS[2])
  const [outfitSeason, setOutfitSeason] = useState<WardrobeSeason>('all')
  const [outfitNotes, setOutfitNotes] = useState('')
  const [editingOutfitId, setEditingOutfitId] = useState<string | null>(null)
  const [smartSeed, setSmartSeed] = useState(1)
  const [studioNotice, setStudioNotice] = useState('')

  // Live Fashion Web Search
  const [searchQ, setSearchQ] = useState('')
  const [searchSeason, setSearchSeason] = useState('')
  const [searchOccasion, setSearchOccasion] = useState('')
  const [searchBusy, setSearchBusy] = useState(false)
  const [searchErr, setSearchErr] = useState('')
  const [searchSummary, setSearchSummary] = useState('')
  const [searchIdeas, setSearchIdeas] = useState<SearchIdea[]>([])
  const [searchRaw, setSearchRaw] = useState('')
  const [searchSources, setSearchSources] = useState<SearchSource[]>([])
  const [savedNotice, setSavedNotice] = useState('')

  // AI Stylist
  const [stylistMsg, setStylistMsg] = useState('')
  const [stylistOcc, setStylistOcc] = useState(WARDROBE_OCCASIONS[2])
  const [stylistWeather, setStylistWeather] = useState('معتدل / چهارفصل')
  const [stylistPhoto, setStylistPhoto] = useState('')
  const [stylistBusy, setStylistBusy] = useState(false)
  const [stylistErr, setStylistErr] = useState('')
  const [stylistRes, setStylistRes] = useState<StylistResult | null>(null)

  const stats = useMemo(() => wardrobeStats(s.wardrobe, s.outfits), [s.wardrobe, s.outfits])
  const filteredItems = useMemo(
    () => filterWardrobeItems(s.wardrobe, { cat: catFilter, season: seasonFilter, favOnly, query: q }),
    [s.wardrobe, catFilter, seasonFilter, favOnly, q]
  )

  const itemMap = useMemo(() => new Map(s.wardrobe.map((x) => [x.id, x])), [s.wardrobe])
  const studioItems = useMemo(
    () => pickedIds.map((id) => itemMap.get(id)).filter((x): x is WardrobeItem => Boolean(x)),
    [pickedIds, itemMap]
  )

  const openNewComposer = (presetCat?: WardrobeCat) => {
    setEditId(null)
    setFName('')
    setFCat(presetCat || 'outer')
    setFColor('مشکی')
    setFSeason('all')
    setFOccasion(WARDROBE_OCCASIONS[0])
    setFBrand('')
    setFNotes('')
    setFImg('')
    setAnalyzeErr('')
    setComposerOpen(true)
    setTab('closet')
  }

  const openEditComposer = (it: WardrobeItem) => {
    setEditId(it.id)
    setFName(it.name)
    setFCat(it.cat)
    setFColor(it.color)
    setFSeason(it.season)
    setFOccasion(it.occasion)
    setFBrand(it.brand)
    setFNotes(it.notes)
    setFImg(it.img || '')
    setAnalyzeErr('')
    setComposerOpen(true)
  }

  const handlePhotoUpload = async (file?: File) => {
    if (!file) return
    setAnalyzeErr('')
    try {
      const dataUrl = await fileToDataURL(file, 440, 0.74, 'image/jpeg')
      setFImg(dataUrl)
      blip(620)
    } catch {
      setAnalyzeErr('بارگذاری عکس با خطا مواجه شد.')
    }
  }

  const analyzePhotoWithAi = async () => {
    const parsed = parseDataUrlImage(fImg)
    if (!parsed) {
      setAnalyzeErr('ابتدا یک عکس لباس آپلود کن.')
      return
    }
    setAnalyzeBusy(true)
    setAnalyzeErr('')
    try {
      const res = await apiFetchJson<Partial<WardrobeItem> & { error?: string }>(
        '/api/wardrobe/analyze',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: parsed.base64,
            mimeType: parsed.mimeType,
            hint: fName.trim(),
          }),
        },
        32000
      )
      if (!res.ok) {
        setAnalyzeErr(
          res.unavailable
            ? 'تحلیل خودکار عکس با هوش مصنوعی فقط در محیط AI Studio فعال است؛ می‌توانی مشخصات لباس را دستی وارد کنی.'
            : res.error || 'تحلیل عکس انجام نشد.'
        )
        return
      }
      const data = res.data || {}
      if (data.name) setFName(data.name)
      if (data.cat) setFCat(data.cat)
      if (data.color) setFColor(data.color)
      if (data.season) setFSeason(data.season)
      if (data.occasion) setFOccasion(data.occasion)
      if (data.brand) setFBrand(data.brand)
      if (data.notes) setFNotes(data.notes)
      blip(760)
    } finally {
      setAnalyzeBusy(false)
    }
  }

  const saveItem = () => {
    const title = fName.trim() || `${catLabelOf(fCat)} ${fColor}`
    if (editId) {
      set((x) => ({
        ...x,
        wardrobe: x.wardrobe.map((w) =>
          w.id === editId
            ? {
                ...w,
                name: title,
                cat: fCat,
                color: fColor.trim() || 'مشکی',
                season: fSeason,
                occasion: fOccasion,
                brand: fBrand.trim(),
                notes: fNotes.trim(),
                img: fImg || undefined,
              }
            : w
        ),
      }))
    } else {
      const item: WardrobeItem = {
        id: uid(),
        name: title,
        cat: fCat,
        color: fColor.trim() || 'مشکی',
        season: fSeason,
        occasion: fOccasion,
        brand: fBrand.trim(),
        notes: fNotes.trim(),
        img: fImg || undefined,
        fav: false,
        wears: 0,
      }
      set((x) => ({ ...x, wardrobe: [item, ...x.wardrobe] }))
    }
    blip(720)
    setComposerOpen(false)
    setEditId(null)
  }

  const deleteItem = (id: string) => {
    set((x) => ({
      ...x,
      wardrobe: x.wardrobe.filter((w) => w.id !== id),
      outfits: x.outfits.map((o) => ({ ...o, itemIds: o.itemIds.filter((i) => i !== id) })),
    }))
    setPickedIds((ids) => ids.filter((i) => i !== id))
    blip(420)
  }

  const toggleItemFav = (id: string) => {
    set((x) => ({
      ...x,
      wardrobe: x.wardrobe.map((w) => (w.id === id ? { ...w, fav: !w.fav } : w)),
    }))
    blip(620)
  }

  const wearItemToday = (id: string) => {
    const today = todayIso()
    set((x) => ({
      ...x,
      wardrobe: x.wardrobe.map((w) =>
        w.id === id ? { ...w, wears: w.wears + 1, lastWorn: today } : w
      ),
    }))
    blip(740)
  }

  const togglePickInStudio = (item: WardrobeItem) => {
    setPickedIds((prev) => {
      if (prev.includes(item.id)) return prev.filter((x) => x !== item.id)
      // Replace existing item in same category except accessories (acc can stack up to 3)
      if (item.cat === 'acc') return [...prev, item.id]
      const cleaned = prev.filter((id) => {
        const existing = itemMap.get(id)
        if (!existing) return false
        if (existing.cat === item.cat) return false
        // If picking a dress, clear top/bottom; if picking top/bottom, clear dress
        if (item.cat === 'dress' && (existing.cat === 'top' || existing.cat === 'bottom')) return false
        if ((item.cat === 'top' || item.cat === 'bottom') && existing.cat === 'dress') return false
        return true
      })
      return [...cleaned, item.id]
    })
    blip(600)
  }

  const addItemAndOpenStudio = (item: WardrobeItem) => {
    setPickedIds((prev) => {
      if (prev.includes(item.id)) return prev
      const cleaned = item.cat === 'acc' ? prev : prev.filter((id) => itemMap.get(id)?.cat !== item.cat)
      return [...cleaned, item.id]
    })
    setActiveSlot(item.cat)
    setTab('studio')
    blip(660)
  }

  const generateSmartOutfit = () => {
    const nextSeed = smartSeed + 1
    setSmartSeed(nextSeed)
    const ids = pickSmartOutfitIds(s.wardrobe, {
      occasion: outfitOccasion,
      season: outfitSeason,
      seed: nextSeed,
    })
    if (!ids.length) {
      setStudioNotice('ابتدا چند لباس در «کمد من» اضافه کن تا بتوانم ست پیشنهاد دهم.')
      return
    }
    setPickedIds(ids)
    setStudioNotice('✨ یک ترکیب هماهنگ از کمدت چیده شد!')
    blip(740)
  }

  const saveOutfit = () => {
    if (!studioItems.length) {
      setStudioNotice('حداقل یک آیتم برای چیدمان ست انتخاب کن.')
      return
    }
    const name = outfitName.trim() || `ست ${outfitOccasion}`
    const ids = studioItems.map((x) => x.id)
    if (editingOutfitId) {
      set((x) => ({
        ...x,
        outfits: x.outfits.map((o) =>
          o.id === editingOutfitId
            ? {
                ...o,
                name,
                itemIds: ids,
                occasion: outfitOccasion,
                season: outfitSeason,
                notes: outfitNotes.trim(),
              }
            : o
        ),
      }))
      setStudioNotice(`✓ ست «${name}» به‌روزرسانی شد.`)
      setEditingOutfitId(null)
    } else {
      const created: Outfit = {
        id: uid(),
        name,
        itemIds: ids,
        occasion: outfitOccasion,
        season: outfitSeason,
        notes: outfitNotes.trim(),
        fav: false,
        wears: 0,
        createdAt: todayIso(),
      }
      set((x) => ({ ...x, outfits: [created, ...x.outfits] }))
      setStudioNotice(`✓ ست «${name}» در کتابخانه ست‌ها ذخیره شد!`)
      confetti()
    }
    setOutfitName('')
    setOutfitNotes('')
    blip(820)
  }

  const loadOutfitToStudio = (o: Outfit) => {
    setPickedIds(o.itemIds.filter((id) => itemMap.has(id)))
    setOutfitName(o.name)
    setOutfitOccasion(o.occasion)
    setOutfitSeason(o.season)
    setOutfitNotes(o.notes)
    setEditingOutfitId(o.id)
    setTab('studio')
    blip(620)
  }

  const wearOutfitToday = (o: Outfit) => {
    const today = todayIso()
    const idSet = new Set(o.itemIds)
    set((x) => ({
      ...x,
      outfits: x.outfits.map((k) =>
        k.id === o.id ? { ...k, wears: k.wears + 1, lastWorn: today } : k
      ),
      wardrobe: x.wardrobe.map((w) =>
        idSet.has(w.id) ? { ...w, wears: w.wears + 1, lastWorn: today } : w
      ),
    }))
    confetti()
    blip(860)
  }

  const runWebSearch = async (queryOverride?: string) => {
    const query = (queryOverride !== undefined ? queryOverride : searchQ).trim()
    if (!query) {
      setSearchErr('لطفاً عبارت، رنگ یا استایل مورد نظرت را بنویس.')
      return
    }
    if (queryOverride !== undefined) setSearchQ(queryOverride)
    setSearchBusy(true)
    setSearchErr('')
    setSearchSummary('')
    setSearchIdeas([])
    setSearchRaw('')
    setSearchSources([])
    try {
      const res = await apiFetchJson<{
        summary?: string
        ideas?: SearchIdea[]
        rawText?: string
        sources?: SearchSource[]
        error?: string
      }>(
        '/api/wardrobe/search',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query,
            season: searchSeason,
            occasion: searchOccasion,
          }),
        },
        32000
      )
      if (!res.ok) {
        setSearchErr(
          res.unavailable
            ? 'جست‌وجوی اینترنتی استایل با هوش مصنوعی فقط در محیط AI Studio فعال است.'
            : res.error || 'جست‌وجوی اینترنتی انجام نشد.'
        )
        return
      }
      const data = res.data || {}
      setSearchSummary(data.summary || '')
      setSearchIdeas(Array.isArray(data.ideas) ? data.ideas : [])
      setSearchRaw(data.rawText || '')
      setSearchSources(Array.isArray(data.sources) ? data.sources : [])
      blip(680)
    } finally {
      setSearchBusy(false)
    }
  }

  const addIdeaToWishlist = (idea: SearchIdea) => {
    const listTitle = 'خرید و استایل کمد'
    const text = `${idea.title} (${idea.color})`
    set((x) => {
      const idx = x.lists.findIndex((l) => l.title === listTitle)
      if (idx >= 0) {
        const list = x.lists[idx]
        if (list.items.some((i) => i.text === text)) return x
        const updated = { ...list, items: [...list.items, { id: uid(), text, done: false }] }
        return { ...x, lists: x.lists.map((l, k) => (k === idx ? updated : l)) }
      }
      return {
        ...x,
        lists: [...x.lists, { id: uid(), title: listTitle, emoji: '👗', items: [{ id: uid(), text, done: false }] }],
      }
    })
    setSavedNotice(`✓ «${idea.title}» به لیست خرید کمد اضافه شد.`)
    blip(720)
    window.setTimeout(() => setSavedNotice(''), 2600)
  }

  const addIdeaAsClosetItem = (idea: SearchIdea) => {
    const item: WardrobeItem = {
      id: uid(),
      name: idea.title,
      cat: idea.cat || 'outer',
      color: idea.color || 'مشکی',
      season: idea.season || 'all',
      occasion: idea.occasion || WARDROBE_OCCASIONS[0],
      brand: '',
      notes: `${idea.description}${idea.pairingTip ? ` · ست پیشنهادی: ${idea.pairingTip}` : ''}`.trim(),
      fav: true,
      wears: 0,
    }
    set((x) => ({ ...x, wardrobe: [item, ...x.wardrobe] }))
    setSavedNotice(`✓ «${idea.title}» به کمد لباس تو اضافه شد!`)
    blip(760)
    window.setTimeout(() => setSavedNotice(''), 2600)
  }

  const handleStylistPhoto = async (file?: File) => {
    if (!file) return
    try {
      const dataUrl = await fileToDataURL(file, 440, 0.74, 'image/jpeg')
      setStylistPhoto(dataUrl)
      blip(620)
    } catch {
      setStylistErr('خواندن عکس ناموفق بود.')
    }
  }

  const askStylist = async (msgOverride?: string) => {
    const message = (msgOverride !== undefined ? msgOverride : stylistMsg).trim()
    if (!message && !stylistPhoto) {
      setStylistErr('سؤالت را بنویس یا یک عکس برای مشورت آپلود کن.')
      return
    }
    if (msgOverride !== undefined) setStylistMsg(msgOverride)
    setStylistBusy(true)
    setStylistErr('')
    try {
      const parsedImg = stylistPhoto ? parseDataUrlImage(stylistPhoto) : null
      const res = await apiFetchJson<Partial<StylistResult> & { error?: string }>(
        '/api/wardrobe/stylist',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message,
            occasion: stylistOcc,
            weather: stylistWeather,
            items: summarizeClosetForAi(s.wardrobe, 45),
            imageBase64: parsedImg?.base64 || '',
            mimeType: parsedImg?.mimeType || 'image/jpeg',
          }),
        },
        32000
      )
      if (!res.ok) {
        if (res.unavailable) {
          const picked = pickSmartOutfitIds(s.wardrobe, { occasion: stylistOcc, seed: Date.now() })
          if (picked.length > 0) {
            setStylistRes({
              reply: 'سرور هوش مصنوعی روی GitHub Pages متصل نیست؛ این ست هماهنگ به‌صورت محلی از بین لباس‌های ثبت‌شده در کمد تو انتخاب شد.',
              outfitName: `ست محلی ${stylistOcc}`,
              occasion: stylistOcc,
              recommendedItemIds: picked,
              stylingTips: [
                'برای تعادل بصری، رنگ‌های خنثی را با یک رنگ تاکیدی یا اکسسوری شاخص ترکیب کن.',
                'در صورت نیاز می‌توانی از بخش «چیدمان ست» آیتم‌ها را با سلیقه خودت جابه‌جا کنی.',
              ],
              missingPieceSuggestion: '',
            })
            blip(740)
            return
          }
          setStylistErr('سرور استایلیست هوشمند روی GitHub Pages متصل نیست؛ ابتدا چند لباس به کمد اضافه کن تا سیستم محلی برایت ست بسازد.')
          return
        }
        setStylistErr(res.error || 'پاسخ استایلیست دریافت نشد.')
        return
      }
      const data = res.data || {}
      setStylistRes({
        reply: data.reply || '',
        outfitName: data.outfitName || 'ست پیشنهادی استایلیست',
        occasion: data.occasion || stylistOcc,
        recommendedItemIds: Array.isArray(data.recommendedItemIds) ? data.recommendedItemIds : [],
        stylingTips: Array.isArray(data.stylingTips) ? data.stylingTips : [],
        missingPieceSuggestion: data.missingPieceSuggestion || '',
      })
      blip(740)
    } finally {
      setStylistBusy(false)
    }
  }

  const applyStylistOutfitToBoard = (res: StylistResult) => {
    const valid = res.recommendedItemIds.filter((id) => itemMap.has(id))
    if (!valid.length) return
    setPickedIds(valid)
    setOutfitName(res.outfitName || 'ست پیشنهادی ماه')
    setOutfitOccasion(res.occasion || stylistOcc)
    setEditingOutfitId(null)
    setStudioNotice('✨ ست پیشنهادی استایلیست روی بورد چیده شد!')
    setTab('studio')
    blip(820)
  }

  const seedSampleCloset = () => {
    const samples: Omit<WardrobeItem, 'id'>[] = [
      {
        name: 'کت بلیزر مشکی کمرکرستی',
        cat: 'outer',
        color: 'مشکی',
        season: 'all',
        occasion: 'کلینیک زیبایی (شیک)',
        brand: '',
        notes: 'تن‌خور ساختاریافته و شیک برای کلینیک و ارائه علمی',
        fav: true,
        wears: 0,
      },
      {
        name: 'شومیز حریر شیری',
        cat: 'top',
        color: 'سفید / شیری',
        season: 'all',
        occasion: 'کلینیک زیبایی (شیک)',
        brand: '',
        notes: 'زیر کت و مانتو فوق‌العاده تمیز و روشن دیده می‌شود',
        fav: true,
        wears: 0,
      },
      {
        name: 'شلوار پارچه‌ای واید طوسی',
        cat: 'bottom',
        color: 'طوسی / نوک‌مدادی',
        season: 'all',
        occasion: 'دانشگاه و ارائه',
        brand: '',
        notes: 'قد را کشیده و تناسب را متعادل نشان می‌دهد',
        fav: false,
        wears: 0,
      },
      {
        name: 'لوفر چرم مشکی سگک طلایی',
        cat: 'shoes',
        color: 'مشکی',
        season: 'all',
        occasion: 'کلینیک زیبایی (شیک)',
        brand: '',
        notes: 'راحت برای ایستادن طولانی و بسیار شیک',
        fav: true,
        wears: 0,
      },
      {
        name: 'کیف دستی ساختاریافته شکلاتی',
        cat: 'bag',
        color: 'قهوه‌ای / شکلاتی',
        season: 'all',
        occasion: 'روزمره و کژوال',
        brand: '',
        notes: 'جای مناسب برای آیپد ایر ۱۱ اینچ و دفتر',
        fav: false,
        wears: 0,
      },
      {
        name: 'شال حریر بژ مینیمال',
        cat: 'acc',
        color: 'بژ / کرم',
        season: 'all',
        occasion: 'روزمره و کژوال',
        brand: '',
        notes: 'رنگ خنثی و گرم برای روشن‌کردن چهره',
        fav: true,
        wears: 0,
      },
    ]
    set((x) => ({
      ...x,
      wardrobe: [...samples.map((sItem) => ({ ...sItem, id: uid() })), ...x.wardrobe],
    }))
    blip(760)
  }

  return (
    <div className="wd-root">
      {/* Editorial Atelier Header */}
      <section className="wd-hero card">
        <div className="wd-hero-top">
          <div>
            <span className="wd-eyebrow">LUNAR ATELIER &amp; STYLE STUDIO</span>
            <h3>کمد لباس و استایلیست شخصی</h3>
            <p className="muted">
              آپلود عکس لباس‌ها، تحلیل رنگ و سبک، چیدمان ست‌های آماده، جست‌وجوی ترندهای روز و مشاوره هوشمند
            </p>
          </div>
          <div className="wd-hero-actions">
            <button type="button" className="wd-cta" onClick={() => openNewComposer()}>
              ＋ افزودن لباس با عکس
            </button>
            {opn && (
              <button type="button" className="wd-ghost" onClick={() => opn('lists')}>
                🛒 لیست خرید
              </button>
            )}
          </div>
        </div>

        <div className="wd-kpis">
          <div className="wd-kpi">
            <b>{fa(stats.totalItems)}</b>
            <small>آیتم در کمد</small>
          </div>
          <div className="wd-kpi">
            <b>{fa(stats.withPhoto)}</b>
            <small>دارای عکس واقعی</small>
          </div>
          <div className="wd-kpi">
            <b>{fa(stats.totalOutfits)}</b>
            <small>ست ذخیره‌شده</small>
          </div>
          <div className="wd-kpi">
            <b>{stats.topWorn ? stats.topWorn.name.slice(0, 18) : '—'}</b>
            <small>{stats.topWorn ? `پرکاربرد (${fa(stats.topWorn.wears)}×)` : 'پرکاربردترین'}</small>
          </div>
        </div>
      </section>

      {/* Primary Workspace Switcher */}
      <nav className="wd-tabs" role="tablist" aria-label="بخش‌های کمد لباس">
        <button type="button" role="tab" aria-selected={tab === 'closet'} className={tab === 'closet' ? 'on' : ''} onClick={() => setTab('closet')}>
          👗 کمد من ({fa(s.wardrobe.length)})
        </button>
        <button type="button" role="tab" aria-selected={tab === 'studio'} className={tab === 'studio' ? 'on' : ''} onClick={() => setTab('studio')}>
          🧩 چیدمان ست ({fa(s.outfits.length)})
        </button>
        <button type="button" role="tab" aria-selected={tab === 'search'} className={tab === 'search' ? 'on' : ''} onClick={() => setTab('search')}>
          🌐 سرچ اینترنت مد
        </button>
        <button type="button" role="tab" aria-selected={tab === 'stylist'} className={tab === 'stylist' ? 'on' : ''} onClick={() => setTab('stylist')}>
          ✨ دستیار AI استایلیست
        </button>
      </nav>

      {/* ===== TAB 1: CLOSET & PHOTO UPLOAD ===== */}
      {tab === 'closet' && (
        <div className="wd-sec">
          {composerOpen && (
            <div className="card wd-composer">
              <div className="wd-comp-head">
                <b>{editId ? 'ویرایش مشخصات لباس' : 'ثبت لباس جدید با عکس'}</b>
                <button type="button" className="mini" onClick={() => setComposerOpen(false)}>
                  ✕ بستن
                </button>
              </div>

              <div className="wd-comp-grid">
                {/* Photo Uploader Box */}
                <div className="wd-upload-col">
                  <div className="wd-upload-frame">
                    {fImg ? (
                      <img src={fImg} alt={fName || 'پیش‌نمایش لباس'} />
                    ) : (
                      <GarmentArt cat={fCat} color={fColor} />
                    )}
                  </div>
                  <div className="wd-upload-btns">
                    <label className="btn wd-up-lbl">
                      📷 انتخاب / آپلود عکس
                      <input
                        hidden
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          void handlePhotoUpload(e.target.files?.[0])
                          e.target.value = ''
                        }}
                      />
                    </label>
                    {fImg && (
                      <button
                        type="button"
                        className="wd-ai-fill"
                        disabled={analyzeBusy}
                        onClick={() => void analyzePhotoWithAi()}
                      >
                        {analyzeBusy ? 'در حال تشخیص…' : '✨ تشخیص خودکار با AI'}
                      </button>
                    )}
                    {fImg && (
                      <button type="button" className="mini" onClick={() => setFImg('')}>
                        حذف عکس
                      </button>
                    )}
                  </div>
                  {analyzeErr && <small className="wd-err-txt">{analyzeErr}</small>}
                </div>

                {/* Metadata Form */}
                <div className="wd-form-col">
                  <label className="wd-field">
                    <span>نام لباس</span>
                    <input
                      value={fName}
                      onChange={(e) => setFName(e.target.value)}
                      placeholder="مثلاً: مانتو کتی کرم یا شلوار جین آبی…"
                    />
                  </label>

                  <div className="wd-field-row">
                    <label className="wd-field">
                      <span>دسته‌بندی</span>
                      <select value={fCat} onChange={(e) => setFCat(e.target.value as WardrobeCat)}>
                        {WARDROBE_CATS.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="wd-field">
                      <span>فصل مناسب</span>
                      <select value={fSeason} onChange={(e) => setFSeason(e.target.value as WardrobeSeason)}>
                        {WARDROBE_SEASONS.map((se) => (
                          <option key={se.id} value={se.id}>
                            {se.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="wd-field">
                    <span>رنگ ({fColor})</span>
                    <div className="wd-swatches" role="group" aria-label="انتخاب رنگ">
                      {WARDROBE_COLORS.map((c) => (
                        <button
                          key={c.name}
                          type="button"
                          className={'wd-swatch' + (fColor === c.name ? ' on' : '')}
                          style={{ backgroundColor: c.hex }}
                          title={c.name}
                          aria-label={c.name}
                          onClick={() => setFColor(c.name)}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="wd-field-row">
                    <label className="wd-field">
                      <span>موقعیت</span>
                      <select value={fOccasion} onChange={(e) => setFOccasion(e.target.value)}>
                        {WARDROBE_OCCASIONS.map((occ) => (
                          <option key={occ} value={occ}>
                            {occ}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="wd-field">
                      <span>برند / فروشگاه</span>
                      <input value={fBrand} onChange={(e) => setFBrand(e.target.value)} placeholder="اختیاری" />
                    </label>
                  </div>

                  <label className="wd-field">
                    <span>یادداشت جنس و ست‌کردن</span>
                    <textarea
                      rows={2}
                      value={fNotes}
                      onChange={(e) => setFNotes(e.target.value)}
                      placeholder="مثلاً: پارچه لنین سبک، با لوفر مشکی و شال شیری عالی می‌شود"
                    />
                  </label>

                  <div className="wd-form-actions">
                    <button type="button" className="wd-cta" onClick={saveItem}>
                      {editId ? '💾 ذخیرهٔ تغییرات' : '＋ ثبت در کمد'}
                    </button>
                    <button type="button" className="wd-ghost" onClick={() => setComposerOpen(false)}>
                      انصراف
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Filter Bar */}
          <div className="card wd-filters">
            <div className="wd-cat-bar" role="group" aria-label="فیلتر دسته‌بندی">
              <button
                type="button"
                className={catFilter === 'all' ? 'on' : ''}
                onClick={() => setCatFilter('all')}
              >
                همه ({fa(s.wardrobe.length)})
              </button>
              {WARDROBE_CATS.map((c) => {
                const cnt = s.wardrobe.filter((w) => w.cat === c.id).length
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={catFilter === c.id ? 'on' : ''}
                    onClick={() => setCatFilter(c.id)}
                  >
                    {c.label} {cnt > 0 ? `(${fa(cnt)})` : ''}
                  </button>
                )
              })}
            </div>

            <div className="wd-filter-sub">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="جست‌وجو در نام، رنگ، برند…"
              />
              <select
                value={seasonFilter}
                onChange={(e) => setSeasonFilter(e.target.value as WardrobeSeason | 'all')}
                aria-label="فیلتر فصل"
              >
                <option value="all">همهٔ فصل‌ها</option>
                {WARDROBE_SEASONS.filter((x) => x.id !== 'all').map((se) => (
                  <option key={se.id} value={se.id}>
                    فصل: {se.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className={'wd-fav-tog' + (favOnly ? ' on' : '')}
                onClick={() => setFavOnly((v) => !v)}
              >
                {favOnly ? '💜 محبوب‌ها' : '🤍 همه'}
              </button>
            </div>
          </div>

          {/* Closet Grid */}
          {!s.wardrobe.length ? (
            <div className="card wd-empty">
              <div className="wd-empty-art">
                <GarmentArt cat="outer" color="بنفش / یاسی" />
              </div>
              <h4>کمد دیجیتال رویا آماده است</h4>
              <p className="muted">
                عکس لباس‌ها، مانتوها، کیف و کفش‌هایت را آپلود کن (هوش مصنوعی مشخصاتشان را خودکار می‌خواند) یا کمد نمونهٔ کپسولی را با یک کلیک بارگذاری کن.
              </p>
              <div className="wd-empty-btns">
                <button type="button" className="wd-cta" onClick={() => openNewComposer()}>
                  📷 آپلود اولین لباس
                </button>
                <button type="button" className="wd-ghost" onClick={seedSampleCloset}>
                  ✨ چیدن کمد پایهٔ کپسولی
                </button>
              </div>
            </div>
          ) : !filteredItems.length ? (
            <div className="card wd-empty">
              <p className="muted">لباسی با این فیلتر پیدا نشد.</p>
              <button
                type="button"
                className="wd-ghost"
                onClick={() => {
                  setCatFilter('all')
                  setSeasonFilter('all')
                  setFavOnly(false)
                  setQ('')
                }}
              >
                نمایش همهٔ لباس‌ها
              </button>
            </div>
          ) : (
            <div className="wd-grid">
              {filteredItems.map((it) => {
                const inBoard = pickedIds.includes(it.id)
                return (
                  <article key={it.id} className={'wd-card' + (inBoard ? ' picked' : '')}>
                    <div className="wd-card-media" onClick={() => openEditComposer(it)}>
                      {it.img ? (
                        <img src={it.img} alt={it.name} loading="lazy" />
                      ) : (
                        <GarmentArt cat={it.cat} color={it.color} />
                      )}
                      <span className="wd-card-cat">{catLabelOf(it.cat)}</span>
                      <button
                        type="button"
                        className={'wd-card-fav' + (it.fav ? ' on' : '')}
                        aria-label="محبوب"
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleItemFav(it.id)
                        }}
                      >
                        {it.fav ? '💜' : '🤍'}
                      </button>
                    </div>

                    <div className="wd-card-body">
                      <div className="wd-card-meta">
                        <span className="wd-color-dot" style={{ backgroundColor: colorHexOf(it.color) }} />
                        <small>{it.color}</small>
                        <small>· {seasonLabelOf(it.season)}</small>
                      </div>
                      <h4 className="wd-card-title">{it.name}</h4>
                      <small className="wd-card-occ">
                        {it.occasion} {it.wears > 0 ? `· ${fa(it.wears)} بار پوشیده شده` : ''}
                      </small>

                      <div className="wd-card-acts">
                        <button
                          type="button"
                          className={'wd-act-pick' + (inBoard ? ' on' : '')}
                          onClick={() => addItemAndOpenStudio(it)}
                        >
                          {inBoard ? '✓ در ست' : '＋ ست'}
                        </button>
                        <button type="button" className="mini" onClick={() => wearItemToday(it.id)} title="ثبت پوشیدن امروز">
                          پوشیدم
                        </button>
                        <button type="button" className="mini" onClick={() => openEditComposer(it)} title="ویرایش">
                          ✎
                        </button>
                        <button type="button" className="mini" onClick={() => deleteItem(it.id)} title="حذف">
                          🗑
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ===== TAB 2: OUTFIT BUILDER STUDIO ===== */}
      {tab === 'studio' && (
        <div className="wd-sec">
          <div className="wd-studio">
            {/* Left/Primary: Visual Outfit Board */}
            <div className="card wd-board">
              <div className="wd-board-head">
                <div>
                  <b>تابلوی چیدمان ست لباس</b>
                  <small className="muted">
                    {studioItems.length
                      ? `${fa(studioItems.length)} قطعه انتخاب شده برای ست`
                      : 'از اسلات‌های کنار یا دکمهٔ چیدمان هوشمند ستت را بساز'}
                  </small>
                </div>
                <div className="wd-board-tools">
                  <button type="button" className="wd-ai-fill" onClick={generateSmartOutfit}>
                    🎲 ست تصادفی هماهنگ
                  </button>
                  <button
                    type="button"
                    className="mini"
                    onClick={() => {
                      setPickedIds([])
                      setEditingOutfitId(null)
                      setStudioNotice('')
                    }}
                  >
                    پاک کردن
                  </button>
                </div>
              </div>

              {studioNotice && <div className="wd-notice">{studioNotice}</div>}

              {/* Color palette bar */}
              {studioItems.length > 0 && (
                <div className="wd-palette-strip">
                  <small>پالت رنگ این ست:</small>
                  {studioItems.map((it) => (
                    <span
                      key={it.id}
                      className="wd-pal-dot"
                      style={{ backgroundColor: colorHexOf(it.color) }}
                      title={`${it.name} (${it.color})`}
                    />
                  ))}
                </div>
              )}

              {/* Visual Collage Canvas */}
              <div className="wd-collage">
                {WARDROBE_CATS.map((slot) => {
                  const chosenInSlot = studioItems.filter((it) => it.cat === slot.id)
                  const isActive = activeSlot === slot.id
                  if (!chosenInSlot.length) {
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        className={'wd-slot-empty' + (isActive ? ' active' : '')}
                        onClick={() => setActiveSlot(slot.id)}
                      >
                        <GarmentArt cat={slot.id} color="طوسی / نوک‌مدادی" />
                        <b>{slot.label}</b>
                        <small>انتخاب از کمد</small>
                      </button>
                    )
                  }
                  return chosenInSlot.map((it) => (
                    <div
                      key={it.id}
                      className={'wd-slot-filled' + (isActive ? ' active' : '')}
                      onClick={() => setActiveSlot(slot.id)}
                    >
                      <div className="wd-slot-pic">
                        {it.img ? <img src={it.img} alt={it.name} /> : <GarmentArt cat={it.cat} color={it.color} />}
                        <button
                          type="button"
                          className="wd-slot-rm"
                          aria-label={`حذف ${it.name}`}
                          onClick={(e) => {
                            e.stopPropagation()
                            setPickedIds((ids) => ids.filter((x) => x !== it.id))
                          }}
                        >
                          ✕
                        </button>
                      </div>
                      <small>{slot.label}</small>
                      <b>{it.name}</b>
                    </div>
                  ))
                })}
              </div>

              {/* Save Outfit Form */}
              <div className="wd-save-box">
                <input
                  value={outfitName}
                  onChange={(e) => setOutfitName(e.target.value)}
                  placeholder="نام ست (مثلاً: ست کلینیک دارک آکادمیا یا کافه پاییزی…)"
                />
                <select value={outfitOccasion} onChange={(e) => setOutfitOccasion(e.target.value)} aria-label="موقعیت ست">
                  {WARDROBE_OCCASIONS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
                <select
                  value={outfitSeason}
                  onChange={(e) => setOutfitSeason(e.target.value as WardrobeSeason)}
                  aria-label="فصل ست"
                >
                  {WARDROBE_SEASONS.map((se) => (
                    <option key={se.id} value={se.id}>
                      {se.label}
                    </option>
                  ))}
                </select>
                <input
                  value={outfitNotes}
                  onChange={(e) => setOutfitNotes(e.target.value)}
                  placeholder="نکته (مثلاً: موها نیمه‌بسته + گوشواره مروارید)"
                />
                <button type="button" className="wd-cta" onClick={saveOutfit}>
                  {editingOutfitId ? '💾 ذخیره تغییرات ست' : '💾 ذخیره در ست‌های من'}
                </button>
              </div>
            </div>

            {/* Right: Slot Item Selector */}
            <aside className="card wd-picker">
              <div className="wd-picker-head">
                <b>انتخاب {catLabelOf(activeSlot)}</b>
                <button type="button" className="mini" onClick={() => openNewComposer(activeSlot)}>
                  ＋ لباس جدید
                </button>
              </div>
              <div className="wd-slot-tabs">
                {WARDROBE_CATS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={activeSlot === c.id ? 'on' : ''}
                    onClick={() => setActiveSlot(c.id)}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <div className="wd-pick-list">
                {s.wardrobe.filter((w) => w.cat === activeSlot).length === 0 ? (
                  <div className="wd-pick-empty">
                    <p className="muted">در دستهٔ «{catLabelOf(activeSlot)}» هنوز لباسی نداری.</p>
                    <button type="button" className="wd-ghost" onClick={() => openNewComposer(activeSlot)}>
                      📷 آپلود {catLabelOf(activeSlot)}
                    </button>
                  </div>
                ) : (
                  s.wardrobe
                    .filter((w) => w.cat === activeSlot)
                    .map((item) => {
                      const on = pickedIds.includes(item.id)
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className={'wd-pick-row' + (on ? ' on' : '')}
                          onClick={() => togglePickInStudio(item)}
                        >
                          <span className="wd-pick-thumb">
                            {item.img ? <img src={item.img} alt={item.name} /> : <GarmentArt cat={item.cat} color={item.color} />}
                          </span>
                          <span className="wd-pick-info">
                            <b>{item.name}</b>
                            <small>
                              {item.color} · {item.occasion}
                            </small>
                          </span>
                          <em>{on ? '✓' : '＋'}</em>
                        </button>
                      )
                    })
                )}
              </div>
            </aside>
          </div>

          {/* Saved Outfits Gallery */}
          <div className="card wd-saved">
            <div className="wd-comp-head">
              <b>کتابخانه ست‌های ذخیره‌شده ({fa(s.outfits.length)})</b>
              <button type="button" className="mini" onClick={() => setTab('stylist')}>
                ✨ پیشنهاد ست از استایلیست AI
              </button>
            </div>
            {!s.outfits.length ? (
              <p className="muted">هنوز ستی ذخیره نکرده‌ای؛ بالا قطعات را بچین و ذخیره کن.</p>
            ) : (
              <div className="wd-outfits-grid">
                {s.outfits.map((o) => {
                  const pieces = resolveOutfitItems(o, s.wardrobe)
                  return (
                    <article key={o.id} className="wd-outfit-card">
                      <div className="wd-outfit-thumbs" onClick={() => loadOutfitToStudio(o)}>
                        {pieces.slice(0, 4).map((p) => (
                          <div key={p.id} className="wd-outfit-th">
                            {p.img ? <img src={p.img} alt={p.name} /> : <GarmentArt cat={p.cat} color={p.color} />}
                          </div>
                        ))}
                        {!pieces.length && <small className="muted">آیتم‌ها حذف شده‌اند</small>}
                      </div>
                      <div className="wd-outfit-meta">
                        <div className="wd-outfit-top">
                          <b>{o.name}</b>
                          <button
                            type="button"
                            className="mini"
                            onClick={() =>
                              set((x) => ({
                                ...x,
                                outfits: x.outfits.map((k) => (k.id === o.id ? { ...k, fav: !k.fav } : k)),
                              }))
                            }
                          >
                            {o.fav ? '💜' : '🤍'}
                          </button>
                        </div>
                        <small className="muted">
                          {o.occasion} · {seasonLabelOf(o.season)} {o.wears > 0 ? `· ${fa(o.wears)}× پوشیده شده` : ''}
                        </small>
                        {o.notes && <small className="wd-outfit-note">{o.notes}</small>}
                        <div className="wd-card-acts">
                          <button type="button" className="wd-act-pick" onClick={() => wearOutfitToday(o)}>
                            ✨ امروز پوشیدم
                          </button>
                          <button type="button" className="mini" onClick={() => loadOutfitToStudio(o)}>
                            ویرایش
                          </button>
                          <button
                            type="button"
                            className="mini"
                            onClick={() =>
                              set((x) => ({ ...x, outfits: x.outfits.filter((k) => k.id !== o.id) }))
                            }
                          >
                            🗑
                          </button>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===== TAB 3: LIVE WEB FASHION SEARCH ===== */}
      {tab === 'search' && (
        <div className="wd-sec">
          <div className="card wd-search-box">
            <div className="wd-comp-head">
              <div>
                <b>جست‌وجوی زنده اینترنت در مد، ترندها و ست لباس</b>
                <small className="muted">متصل به جست‌وجوی گوگل برای ترندهای روز، ترکیب رنگ‌ها و ایده‌های کپسولی</small>
              </div>
            </div>

            <form
              className="wd-search-form"
              onSubmit={(e) => {
                e.preventDefault()
                void runWebSearch()
              }}
            >
              <input
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="مثلاً: استایل مانتو کتی پاییزی با شلوار واید یا ترند کیف مینیمال ۲۰۲۵…"
              />
              <select value={searchSeason} onChange={(e) => setSearchSeason(e.target.value)} aria-label="فصل جست‌وجو">
                <option value="">همهٔ فصل‌ها</option>
                <option value="بهار و تابستان">بهار و تابستان</option>
                <option value="پاییز و زمستان">پاییز و زمستان</option>
                <option value="چهارفصل">چهارفصل</option>
              </select>
              <select value={searchOccasion} onChange={(e) => setSearchOccasion(e.target.value)} aria-label="موقعیت جست‌وجو">
                <option value="">هر موقعیتی</option>
                {WARDROBE_OCCASIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
              <button type="submit" className="wd-cta" disabled={searchBusy}>
                {searchBusy ? 'در حال جست‌وجو…' : '🌐 جست‌وجوی اینترنت'}
              </button>
            </form>

            <div className="wd-chips">
              {[
                'استایل دارک آکادمیا شیک برای کلینیک زیبایی',
                'ترند مانتو و کت لینن بهاره کرم و بژ',
                'کمد کپسولی ۱۵ تکه برای سفر اروپا و کنفرانس',
                'ست شلوار واید طوسی با بالاتنه و کفش لوفر',
              ].map((chip) => (
                <button key={chip} type="button" onClick={() => void runWebSearch(chip)}>
                  {chip}
                </button>
              ))}
            </div>

            {savedNotice && <div className="wd-notice">{savedNotice}</div>}
            {searchErr && <div className="wd-err-box">{searchErr}</div>}
          </div>

          {searchSummary && (
            <div className="card wd-search-sum">
              <b>✨ جمع‌بندی ترند و استایل از وب</b>
              <p>{searchSummary}</p>
            </div>
          )}

          {searchIdeas.length > 0 && (
            <div className="wd-ideas-grid">
              {searchIdeas.map((idea, idx) => (
                <article key={idx} className="card wd-idea-card">
                  <div className="wd-idea-top">
                    <div className="wd-idea-art">
                      <GarmentArt cat={idea.cat} color={idea.color} />
                    </div>
                    <div className="wd-idea-head">
                      <small>{catLabelOf(idea.cat)} · {idea.color}</small>
                      <h4>{idea.title}</h4>
                      <small className="muted">{idea.occasion} · {seasonLabelOf(idea.season)}</small>
                    </div>
                  </div>
                  <p>{idea.description}</p>
                  {idea.pairingTip && (
                    <div className="wd-idea-tip">
                      <b>نحوهٔ ست‌کردن:</b> {idea.pairingTip}
                    </div>
                  )}
                  <div className="wd-card-acts">
                    <button type="button" className="wd-act-pick" onClick={() => addIdeaAsClosetItem(idea)}>
                      ＋ افزودن به کمد من
                    </button>
                    <button type="button" className="mini" onClick={() => addIdeaToWishlist(idea)}>
                      🛒 افزودن به لیست خرید
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {searchRaw && !searchIdeas.length && (
            <div className="card wd-search-sum">
              <p style={{ whiteSpace: 'pre-wrap' }}>{searchRaw}</p>
            </div>
          )}

          {searchSources.length > 0 && (
            <div className="card wd-sources">
              <small>منابع زندهٔ اینترنت:</small>
              <div className="wd-src-links">
                {searchSources.map((src) => (
                  <a key={src.url} href={src.url} target="_blank" rel="noreferrer">
                    🔗 {src.title}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===== TAB 4: AI STYLIST ASSISTANT ===== */}
      {tab === 'stylist' && (
        <div className="wd-sec">
          <div className="card wd-stylist-box">
            <div className="wd-comp-head">
              <div>
                <b>دستیار شخصی استایلیست AI (متصل به کمد واقعی تو)</b>
                <small className="muted">
                  لباس‌های کمدت را می‌شناسد، با عکس لباس جدید مشورت می‌دهد و ست آماده می‌چیند
                </small>
              </div>
            </div>

            <div className="wd-field-row">
              <label className="wd-field">
                <span>موقعیت امروز / مراسم</span>
                <select value={stylistOcc} onChange={(e) => setStylistOcc(e.target.value)}>
                  {WARDROBE_OCCASIONS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </label>

              <label className="wd-field">
                <span>آب‌وهوا و حال‌وهوا</span>
                <input
                  value={stylistWeather}
                  onChange={(e) => setStylistWeather(e.target.value)}
                  placeholder="مثلاً: آفتابی ۲۵ درجه، بارانی پاییزی، رسمی…"
                />
              </label>
            </div>

            <div className="wd-chips">
              {[
                'از لباس‌های کمدم یک ست شیک برای کلینیک زیبایی پیشنهاد بده',
                'برای ارائه دانشگاهی یا مصاحبه PhD چه ترکیبی بپوشم؟',
                'چه رنگ و آیتمی به کمدم اضافه کنم تا ترکیب‌های بیشتری بسازم؟',
              ].map((preset) => (
                <button key={preset} type="button" onClick={() => void askStylist(preset)}>
                  {preset}
                </button>
              ))}
            </div>

            <form
              className="wd-stylist-form"
              onSubmit={(e) => {
                e.preventDefault()
                void askStylist()
              }}
            >
              <textarea
                rows={3}
                value={stylistMsg}
                onChange={(e) => setStylistMsg(e.target.value)}
                placeholder="بپرس چی بپوشم؟ یا از ترکیبی که تو ذهنت هست سؤال کن…"
              />
              <div className="wd-stylist-bar">
                <label className="btn wd-up-lbl">
                  📸 پیوست عکس لباس/الهام
                  <input
                    hidden
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      void handleStylistPhoto(e.target.files?.[0])
                      e.target.value = ''
                    }}
                  />
                </label>
                {stylistPhoto && (
                  <div className="wd-st-preview">
                    <img src={stylistPhoto} alt="عکس ارسالی به استایلیست" />
                    <button type="button" className="mini" onClick={() => setStylistPhoto('')}>
                      ✕
                    </button>
                  </div>
                )}
                <button type="submit" className="wd-cta" disabled={stylistBusy}>
                  {stylistBusy ? 'در حال طراحی ست…' : '✨ دریافت پیشنهاد استایلیست'}
                </button>
              </div>
            </form>

            {stylistErr && <div className="wd-err-box">{stylistErr}</div>}
          </div>

          {stylistRes && (
            <div className="card wd-stylist-ans">
              <div className="wd-comp-head">
                <b>👗 {stylistRes.outfitName || 'پیشنهاد اختصاصی استایلیست'}</b>
                <small className="muted">{stylistRes.occasion}</small>
              </div>
              <p style={{ whiteSpace: 'pre-wrap' }}>{stylistRes.reply}</p>

              {stylistRes.stylingTips.length > 0 && (
                <ul className="wd-tips-ul">
                  {stylistRes.stylingTips.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              )}

              {stylistRes.recommendedItemIds.length > 0 && (
                <div className="wd-rec-wrap">
                  <div className="wd-comp-head">
                    <b>آیتم‌های پیشنهادی از کمد تو:</b>
                    <button
                      type="button"
                      className="wd-cta"
                      onClick={() => applyStylistOutfitToBoard(stylistRes)}
                    >
                      🧩 چیدن این ست در استودیو
                    </button>
                  </div>
                  <div className="wd-rec-row">
                    {stylistRes.recommendedItemIds
                      .map((id) => itemMap.get(id))
                      .filter((x): x is WardrobeItem => Boolean(x))
                      .map((item) => (
                        <div key={item.id} className="wd-rec-mini">
                          <div className="wd-rec-pic">
                            {item.img ? (
                              <img src={item.img} alt={item.name} />
                            ) : (
                              <GarmentArt cat={item.cat} color={item.color} />
                            )}
                          </div>
                          <b>{item.name}</b>
                          <small>{catLabelOf(item.cat)}</small>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {stylistRes.missingPieceSuggestion && (
                <div className="wd-idea-tip">
                  <b>پیشنهاد تکمیل کمد:</b> {stylistRes.missingPieceSuggestion}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
