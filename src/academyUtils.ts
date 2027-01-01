import type { AestheticModule } from './profile'

export type LessonSource = 'builtin' | 'user' | 'ai'

export interface AestheticLesson extends AestheticModule {
  category?: string
  dangerZones?: string[]
  references?: string[]
  source?: LessonSource
  createdAt?: string
}

export const AESTHETIC_CATEGORIES = [
  'آناتومی و ایمنی',
  'فیلر و MD Codes',
  'نوروتوکسین و بوتاکس',
  'مزوتراپی، مزوژل و PRP',
  'لیزر و دستگاه‌ها',
  'پوست‌شناسی و سرم‌ها',
  'مراقبت مو و پوست سر',
  'مدیریت کلینیک',
] as const

export function normalizeAcademyLesson(raw: unknown): AestheticLesson | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  const title = String(r.title || '').trim()
  if (!title) return null
  const pearls = Array.isArray(r.pearls)
    ? r.pearls.filter((p): p is string => typeof p === 'string' && p.trim().length > 0).map((p) => p.trim())
    : []
  const dangerZones = Array.isArray(r.dangerZones)
    ? r.dangerZones.filter((p): p is string => typeof p === 'string' && p.trim().length > 0).map((p) => p.trim())
    : undefined
  const references = Array.isArray(r.references)
    ? r.references.filter((p): p is string => typeof p === 'string' && p.trim().length > 0).map((p) => p.trim())
    : undefined
  const source: LessonSource = r.source === 'ai' ? 'ai' : r.source === 'builtin' ? 'builtin' : 'user'
  return {
    id: String(r.id || Math.random().toString(36).slice(2, 10)).trim(),
    title: title.slice(0, 140),
    en: String(r.en || '').trim().slice(0, 140),
    category: String(r.category || 'آناتومی و ایمنی').trim().slice(0, 60),
    focus: String(r.focus || '').trim().slice(0, 600),
    pearls: pearls.slice(0, 12),
    dangerZones: dangerZones?.slice(0, 6),
    references: references?.slice(0, 6),
    source,
    createdAt: typeof r.createdAt === 'string' ? r.createdAt : undefined,
  }
}

export function buildLocalAiLesson(topic: string, category?: string): Omit<AestheticLesson, 'id'> {
  const cleanTopic = topic.trim() || 'پروتکل تزریق ایمن و آناتومی کاربردی'
  const lower = cleanTopic.toLowerCase()
  const inferredCat =
    category && category.trim()
      ? category.trim()
      : /بوتاکس|سم|botox|toxin|عضله/.test(lower)
        ? 'نوروتوکسین و بوتاکس'
        : /فیلر|ژل|لب|چانه|گونه|md|hyaluronidase|هیالورونیداز|عروق/.test(lower)
          ? 'فیلر و MD Codes'
          : /مزو|prp|پی‌آرپی|بیو|plla|اسکین/.test(lower)
            ? 'مزوتراپی، مزوژل و PRP'
            : /مو|ریزش|دکلره|اسکالپ/.test(lower)
              ? 'مراقبت مو و پوست سر'
              : /سرم|پوست|نیاسینامید|رتینول|لک|pih|ضدآفتاب/.test(lower)
                ? 'پوست‌شناسی و سرم‌ها'
                : 'آناتومی و ایمنی'

  const pearls: string[] = [
    `ارزیابی دقیق آناتومی، ضخامت بافت نرم و عدم تقارن پایه پیش از شروع «${cleanTopic}».`,
    'تنظیم عمق و لایهٔ دقیق (سوپراپریوستئال، ساب‌درمال یا اینترادرمال) متناسب با رئولوژی یا مکانیسم اثر.',
    'مستندسازی عکس استاندارد (زاویه ۴۵ و ۹۰ درجه، نور ثابت) و اخذ رضایت‌نامه آگاهانه.',
    'پایش علائم هشدار بالینی و داشتن پروتکل مکتوب فالوآپ برای بیمار.',
  ]
  const dangerZones: string[] = []
  if (/لب|labial|فیلر|چانه|بینی|nasolabial|خط خنده|شریان/.test(lower)) {
    dangerZones.push('مراقبت ویژه از مسیر شریان فاسیال، انگولار و شریان‌های لبیال فوقانی/تحتانی (تزریق آهسته و کم‌حجم).')
    dangerZones.push('آماده‌باش کامل کیت اورژانس هیالورونیداز، آسپرین و کمپرس گرم در هر شک به انسداد عروقی.')
  } else if (/بوتاکس|ابرو|پیشانی|پنجه|toxin/.test(lower)) {
    dangerZones.push('رعایت حاشیه ایمن بالای ریم اوربیتال برای پیشگیری از پتوز ابرو و پلک.')
  } else {
    dangerZones.push('بررسی سابقه حساسیت، داروهای ضدانعقاد، بارداری و بیماری‌های زمینه‌ای پوست پیش از اقدام.')
  }

  return {
    title: cleanTopic,
    en: `Clinical Study Module · ${inferredCat}`,
    category: inferredCat,
    focus: `چارچوب ساختاریافته برای مطالعهٔ بالینی «${cleanTopic}» شامل نقاط ایمنی، لایهٔ بافتی و نکات اجرایی (ساخته‌شده با الگوی آفلاین آکادمی LUNAR).`,
    pearls,
    dangerZones,
    references: ['جمع‌بندی راهنمای بالینی آکادمی زیبایی LUNAR'],
    source: 'ai',
  }
}
