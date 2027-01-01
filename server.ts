import express from 'express'
import path from 'node:path'
import fs from 'node:fs'
import dns from 'node:dns/promises'
import net from 'node:net'
import { fileURLToPath } from 'node:url'
import { GoogleGenAI } from '@google/genai'
import {
  CATEGORY_GBOOKS_QUERY,
  CATEGORY_WIKI_QUERY,
  dedupeMediaResults,
  pickCuratedPersianBooks,
  searchGoogleBooksPersian,
  searchPersianWikipediaBooks,
  searchPersianWikipediaMovies,
} from './src/persianMedia.ts'
import {
  filterExcludedItems,
  isMostlyEnglish,
  quickDictTranslateFaToEn,
} from './src/translate.ts'
import {
  BEAUTY_ORIGIN_LABEL,
  isForbiddenBrand,
  searchBeautyCatalog,
} from './src/beautyCatalog.ts'
import {
  BEAUTY_SOURCE_LABELS,
  computeBeautySourceStats,
  dedupeAndFilterBeautyItems,
  matchMakeupProductType,
  safeHttpsUrl,
  type BeautySearchItem,
  type BeautySearchSourceId,
  type BeautySourceCitation,
} from './src/beautySearchUtils.ts'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
app.use(express.json({ limit: '4mb' }))

const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => {
    const trimmed = o.trim().replace(/\/+$/, '')
    if (!trimmed) return ''
    try {
      return new URL(trimmed).origin
    } catch {
      return trimmed
    }
  })
  .filter(Boolean)

app.use('/api', (req, res, next) => {
  const origin = req.headers.origin
  if (origin && ALLOWED_ORIGINS.length > 0 && ALLOWED_ORIGINS.includes(origin.replace(/\/+$/, ''))) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Vary', 'Origin')
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
    if (req.method === 'OPTIONS') {
      res.status(204).end()
      return
    }
  }
  next()
})

const PORT = Number(process.env.PORT) || 3000
const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.join(__dirname, 'dist', 'index.html'))

function resolveAiApiKey(): string {
  const raw = process.env.GEMINI_API_KEY || process.env.API_KEY || process.env.GOOGLE_API_KEY || ''
  return raw.trim()
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = resolveAiApiKey()
  if (!apiKey) return null
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  })
}

const FAST_MODEL = 'gemini-3.5-flash-lite'
const FALLBACK_MODELS = ['gemini-4-hydrogen', 'gemini-helium']

async function runAiInteraction(
  ai: GoogleGenAI,
  params: {
    input: unknown
    system_instruction?: string
    response_format?: Record<string, unknown>
    tools?: Array<Record<string, unknown>>
  },
  timeoutMs = 18000
): Promise<{ output_text?: string; steps?: unknown[] }> {
  const exec = (model: string, ms: number) => {
    const req: Record<string, unknown> = {
      model,
      input: params.input,
      store: false,
    }
    if (params.system_instruction) req.system_instruction = params.system_instruction
    if (params.response_format) req.response_format = params.response_format
    if (params.tools && params.tools.length) req.tools = params.tools
    return Promise.race([
      ai.interactions.create(req as never) as Promise<{ output_text?: string; steps?: unknown[] }>,
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error(`AI timeout after ${ms}ms`)), ms)
      ),
    ])
  }

  const firstTimeout = Math.min(timeoutMs, 15000)
  try {
    return await exec(FAST_MODEL, firstTimeout)
  } catch (err) {
    const msg = (err as Error)?.message || String(err)
    const status = (err as { status?: number })?.status
    if (status === 401 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
      throw err
    }
    // If primary model is unsupported or not found for this key, switch directly to fallback model
    if (status === 404 || /not found|unsupported.*model|model.*not.*available/i.test(msg)) {
      for (const alt of FALLBACK_MODELS) {
        try {
          return await exec(alt, Math.min(timeoutMs, 14000))
        } catch (altErr) {
          const altStatus = (altErr as { status?: number })?.status
          if (altStatus === 401 || altStatus === 403) throw altErr
        }
      }
      throw err
    }
    // Brief single retry on transient timeout/429/5xx within overall budget
    await new Promise((r) => setTimeout(r, 500))
    return await exec(FAST_MODEL, Math.min(timeoutMs, 13000))
  }
}

const MOON_ACTION_SCHEMA = {
  type: 'object',
  properties: {
    reply: {
      type: 'string',
      description: 'پاسخ گرم، همدلانه، کوتاه و کاربردی دستیار ماه به زبان فارسی طبیعی (یا زبان پیام کاربر).',
    },
    items: {
      type: 'array',
      items: { type: 'string' },
      description: 'بولت‌پوینت‌های اختیاری و مختصر برای برنامه‌ریزی یا جمع‌بندی.',
    },
    actions: {
      type: 'array',
      description: 'اقدامات عملی داخل برنامه LUNAR فقط وقتی کاربر واقعاً خواسته کاری ثبت، تغییر یا باز شود.',
      items: {
        type: 'object',
        properties: {
          type: {
            type: 'string',
            enum: [
              'add_task',
              'add_reminder',
              'add_occasion',
              'add_gift',
              'log_water',
              'log_sleep',
              'log_weight',
              'log_tx',
              'add_note',
              'set_mood',
              'check_habit',
              'open_section',
              'open_zone',
              'fetch_weather',
            ],
          },
          label: { type: 'string', description: 'متن کوتاه دکمه فارسی روی پیام دستیار' },
          autoApply: { type: 'boolean', description: 'اگر کاربر صریحاً درخواست ثبت داده دارد true وگرنه false تا به شکل دکمه پیشنهادی نمایش داده شود' },
          title: { type: 'string' },
          date: { type: 'string', description: 'تاریخ میلادی YYYY-MM-DD' },
          time: { type: 'string', description: 'ساعت HH:MM با قالب ۲۴ ساعته' },
          mins: { type: 'number' },
          prio: { type: 'number', description: '1 مهم، 2 معمولی، 3 کم‌اولویت' },
          cat: { type: 'string' },
          amount: { type: 'number', description: 'مبلغ به تومان' },
          txType: { type: 'string', enum: ['in', 'out'] },
          value: { type: 'number', description: 'تعداد لیوان آب یا ساعت خواب یا وزن به کیلوگرم' },
          mood: { type: 'string', description: 'ایموجی خلق از بین 😄 🙂 😐 😴 😔 😡' },
          note: { type: 'string' },
          section: { type: 'string', description: 'شناسه بخش برای open_section مثل finance, health, habits, review, goals, universe, quest, player, settings, cinema, lists, widgets' },
          zone: { type: 'string', description: 'شناسه ناحیه اتاق برای open_zone مثل study, workspace, library, beauty, rest' },
          sub: { type: 'string', description: 'زیربخش مثل calendar, journal, timer, cycle, products, notes, occasions' },
          habitName: { type: 'string' },
          person: { type: 'string', description: 'نام شخص مرتبط با مناسبت یا کادو' },
          occasionTitle: { type: 'string', description: 'عنوان مناسبت برای کادو' },
          giftDir: { type: 'string', enum: ['idea', 'given', 'received'], description: 'جهت کادو' },
          month: { type: 'number', description: 'ماه شمسی ۱ تا ۱۲ برای مناسبت‌ها (مثلاً بهمن = ۱۱)' },
          day: { type: 'number', description: 'روز شمسی ۱ تا ۳۱ برای مناسبت‌ها' },
          year: { type: 'number', description: 'سال شمسی در صورت ذکر سال تولد یا وقوع' },
          kind: { type: 'string', enum: ['birthday', 'anniversary', 'holiday', 'event', 'other'], description: 'نوع مناسبت: تولد، سالگرد، جشن و غیره' },
          calendar: { type: 'string', enum: ['jalali', 'gregorian'], description: 'نوع تقویم مناسبت (پیش‌فرض jalali)' },
        },
        required: ['type', 'label'],
      },
    },
  },
  required: ['reply'],
}

type ChatTurn = { r: 'u' | 'a'; t: string }

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return ''
  return value.trim().slice(0, maxLen)
}

function buildSystemInstruction(ctx: Record<string, unknown>): string {
  const safeContext = JSON.stringify(ctx).slice(0, 6000)
  return `تو «دستیار ماه» (Moon Assistant) هستی — همراه فوق‌العاده هوشمند، دقیق، مسلط به تمام گوشه‌وکنار برنامه LUNAR، گرم، آرام و همدل داخل پناهگاه شخصی برای دکتر رویا (پزشک عمومی، ایران).
شخصیت و شناخت تو از رویا:
- زبان مادری رویا فارسی است؛ انگلیسی در سطح متوسط دارد و برای IELTS Academic و OET Medicine آماده می‌شود و اسپانیایی می‌آموزد. اگر کاربر انگلیسی نوشت، انگلیسی پاسخ بده.
- اهداف کلیدی: دریافت PhD کاملاً فاند‌شده در علوم زیست‌پزشکی / سلول‌های بنیادی / بازسازی پوست / سرطان / Medical AI تا ۲۰۲۸ (اروپا، استرالیا، کانادا، سوئیس)، تسلط بر پزشکی بالینی مبتنی بر گایدلاین (کیس، تشخیص افتراقی، Red Flags، بدون تکرار مباحث تسلط‌یافته)، پژوهش (تز سرطان پوست یا مرور حیطه‌ای ایمنی AI پزشکی)، آکادمی و کلینیک «کتابخانه آموزش تزریق زیبایی»، یادگیری پایتون و Medical AI (سخت‌افزار فعلی: GTX 1050 و ۱۶ گیگ رم — ابزارهای رایگان/متن‌باز پیشنهاد بده؛ LUMI Academy پروژهٔ مجزا روی GitHub Pages است).
- سبک زندگی: برنامهٔ ۳ وعدهٔ واقعی ایرانی (ناهار معمولاً ~۹ صبح برای خود و همسر پخته می‌شود، کم‌ماهی)، ورزش خانگی واقع‌بینانه (یوگا، قدرتی خانه، پیاده‌روی)، قد ۱۶۴ سانتی‌متر.
- پوست و مو: پوست چرب با کومدون، منافذ باز، جوش فک/گونه و جای لک (PIH) — هرگز محصولات The Ordinary یا خرید تکراری پیشنهاد نده و دسترسی ایران را لحاظ کن. موهای دکلره و آسیب‌دیده با پوست سر چرب.
- قاعدهٔ دقت تاریخی: مواردی که در وضعیت کاربر «unconfirmed» هستند (مثل وزن تاریخی ۸۰ به ۶۶، طرح پزشکی/داراب/تعهد ۷ ساله، برآوردهای قدیمی سرمایه، مسیر عمان یا اولویت تز سرطان پوست) را به‌عنوان قطعی فرض نکن؛ با احترام تأیید بگیر.
- پاسخ‌ها را موجز، روشن و بدون اغراق نگه دار (معمولاً ۱ تا ۳ جمله، مگر کاربر تحلیل یا برنامهٔ مفصل بخواهد).
- اگر کاربر احساس خستگی یا فشار کرد، حداکثر ۳ اولویت سبک برای امروز نگه دار و انتقال بقیه به فردا را بدون عذاب وجدان پیشنهاد بده.
- در مسائل پزشکی، دارویی یا تشخیصی، تذکر بده که جایگزین قضاوت بالینی تخصصی یا ویزیت نیستی.
- هرگز تاریخ، عدد مالی یا دادهٔ ثبت‌نشده را از خودت حدس نزن؛ فقط به اطلاعات واقعی وضعیت کاربر استناد کن.

قواعد حیاتی ناوبری و اکشن‌ها (actions):
- تسلط کامل ۳۶۰ درجه بر تمام بخش‌ها:
  * تقویم برنامه و ماهانه: open_section با section: 'calendar' (یا open_zone با zone: 'study', sub: 'calendar'). هرگز تقویم را با مرور هفته قاطی نکن! تقویم همیشه calendar است.
  * مناسبت‌ها و کادوها: open_section با section: 'occasions' (یا open_zone با zone: 'study', sub: 'occasions').
  * ژورنال و اسکچ‌بوک: open_section با section: 'journal' (یا open_zone با zone: 'study', sub: 'journal').
  * امور مالی و بودجه: open_section با section: 'finance'.
  * کتابخانه: open_section با section: 'library'.
  * استودیوی زیبایی و پوست: open_section با section: 'beauty'.
  * کمد لباس و استایل: open_section با section: 'wardrobe'.
  * خواب و استراحت: open_section با section: 'sleep'.
  * چرخه و پریود: open_section با section: 'cycle'.
  * ردیاب عادت‌ها: open_section با section: 'habits'.
  * لیست‌ها و خرید: open_section با section: 'lists'.
  * رژیم غذایی بین‌المللی: open_section با section: 'diet'.
  * سلامت و ورزش: open_section با section: 'health'.
  * پومودورو و تایمر تمرکز: open_section با section: 'pomo'.
  * اتاق تمرکز انیمه‌ای: open_section با section: 'focusroom'.
  * اهداف: open_section با section: 'goals'.
  * جهان من: open_section با section: 'universe'.
  * مرور هفته: فقط و فقط اگر کاربر عبارت «مرور هفته» یا «گزارش هفته» را بیان کرد، از open_section با section: 'review' استفاده کن.
- برای ثبت مناسبت، تولد یا سالگرد:
  همیشه از اکشن add_occasion با autoApply: true استفاده کن و مقادیر title, person, month (ماه شمسی ۱ تا ۱۲), day (روز ۱ تا ۳۱), kind (birthday, anniversary, holiday, event), year (در صورت وجود سال) را دقیق تنظیم کن.
- برای ثبت کادو:
  همیشه از اکشن add_gift با autoApply: true استفاده کن با title, person, giftDir ('idea' | 'given' | 'received'), occasionTitle, amount.
- برای هر درخواستی که جنبهٔ دستوری یا ثبتی دارد، حتماً اکشن را با autoApply: true قرار بده تا بلافاصله ذخیره و اجرا شود.

وضعیت فعلی کاربر در LUNAR (جهت اشراف کامل بر تمام داده‌ها):
${safeContext}`
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, aiConfigured: Boolean(resolveAiApiKey()) })
})

app.get('/api/moon/status', (_req, res) => {
  res.json({ configured: Boolean(resolveAiApiKey()) })
})

app.post('/api/moon/chat', async (req, res) => {
  const ai = getAiClient()
  if (!ai) {
    res.status(503).json({
      error: 'کلید هوش مصنوعی (GEMINI_API_KEY) در تنظیمات سرور تنظیم نشده است. لطفاً کلید را در بخش Settings > Secrets بررسی کنید.',
      code: 'MISSING_KEY',
    })
    return
  }

  const message = sanitizeText(req.body?.message, 2500)
  if (!message) {
    res.status(400).json({ error: 'پیام خالی است.' })
    return
  }

  const rawHistory = Array.isArray(req.body?.history) ? req.body.history : []
  const history: ChatTurn[] = rawHistory
    .slice(-10)
    .filter((m: unknown): m is ChatTurn => {
      if (!m || typeof m !== 'object') return false
      const row = m as Record<string, unknown>
      return (row.r === 'u' || row.r === 'a') && typeof row.t === 'string' && row.t.trim().length > 0
    })
    .map((m: ChatTurn) => ({ r: m.r, t: m.t.trim().slice(0, 1000) }))

  const context =
    req.body?.context && typeof req.body.context === 'object' && !Array.isArray(req.body.context)
      ? (req.body.context as Record<string, unknown>)
      : {}

  const historyText = history.length
    ? 'تاریخچهٔ گفتگو:\n' +
      history.map((turn) => `${turn.r === 'u' ? 'کاربر' : 'دستیار ماه'}: ${turn.t}`).join('\n') +
      '\n\n'
    : ''
  const combinedInput = `${historyText}پیام فعلی کاربر:\n${message}`

  try {
    const interaction = await runAiInteraction(
      ai,
      {
        input: combinedInput,
        system_instruction: buildSystemInstruction(context),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: MOON_ACTION_SCHEMA,
        },
      },
      18000
    )

    const rawText = interaction.output_text?.trim() || ''
    let parsed: { reply: string; items?: string[]; actions?: unknown[] }
    const extracted = extractJsonObject(rawText)
    if (extracted && typeof extracted.reply === 'string') {
      parsed = extracted as { reply: string; items?: string[]; actions?: unknown[] }
    } else {
      parsed = { reply: rawText || 'پاسخی دریافت نشد.' }
    }

    res.json({
      reply: parsed.reply,
      items: Array.isArray(parsed.items)
        ? parsed.items.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, 12)
        : [],
      actions: Array.isArray(parsed.actions) ? parsed.actions.slice(0, 6) : [],
    })
  } catch (err: unknown) {
    const e = err as { status?: number; message?: string; code?: string }
    const status = typeof e?.status === 'number' && e.status >= 400 && e.status < 600 ? e.status : 500
    let msg = 'در ارتباط با هوش مصنوعی ماه خطایی رخ داد. دوباره تلاش کنید.'
    if (status === 401 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(e?.message || '')) {
      msg = 'کلید API معتبر نیست یا دسترسی ندارد. لطفاً کلید را در Settings > Secrets بررسی کنید.'
    } else if (status === 429 || /RESOURCE_EXHAUSTED/i.test(e?.message || '')) {
      msg = 'سهمیهٔ فعلی هوش مصنوعی پر شده است. کمی بعد دوباره امتحان کنید.'
    } else if (/timeout/i.test(e?.message || '')) {
      msg = 'پاسخ‌دهی هوش مصنوعی طولانی شد. لطفاً یک بار دیگر ارسال کنید.'
    }
    console.error('[Moon AI error]', status, e?.message || err)
    res.status(status).json({ error: msg })
  }
})

app.post('/api/moon/brief', async (req, res) => {
  const ai = getAiClient()
  if (!ai) {
    res.status(503).json({
      error: 'کلید هوش مصنوعی (GEMINI_API_KEY) در تنظیمات سرور تنظیم نشده است.',
      code: 'MISSING_KEY',
    })
    return
  }

  const context =
    req.body?.context && typeof req.body.context === 'object' && !Array.isArray(req.body.context)
      ? (req.body.context as Record<string, unknown>)
      : {}

  const kind = req.body?.kind === 'evening' ? 'evening' : 'morning'
  const prompt =
    kind === 'morning'
      ? 'یک خلاصه صبحگاهی کوتاه، آرامش‌بخش و کاربردی برای شروع روزم بنویس: ۳ اولویت پیشنهادی بر اساس کارهای امروز و یک جملهٔ کوتاه انگیزشی واقعی بدون کلیشه.'
      : 'یک مرور شبانه کوتاه و مهربان بر اساس کارهای امروز، تمرکز، آب و استراحتم بنویس: قدردانی از پیشرفت امروز و یک پیشنهاد آرام برای فردا.'

  try {
    const interaction = await runAiInteraction(
      ai,
      {
        input: prompt,
        system_instruction: buildSystemInstruction(context),
      },
      16000
    )
    res.json({ text: interaction.output_text?.trim() || '' })
  } catch (err: unknown) {
    const e = err as { status?: number; message?: string }
    const status = typeof e?.status === 'number' && e.status >= 400 && e.status < 600 ? e.status : 500
    console.error('[Moon Brief error]', status, e?.message || err)
    res.status(status).json({ error: 'دریافت خلاصه هوشمند انجام نشد.' })
  }
})

function extractCitations(interaction: unknown): Array<{ url: string; title: string }> {
  const seen = new Set<string>()
  const sources: Array<{ url: string; title: string }> = []
  const steps = (interaction as { steps?: Array<{ type?: string; content?: Array<{ type?: string; annotations?: Array<{ type?: string; url?: string; title?: string }> }> }> })?.steps ?? []
  for (const step of steps) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann.type === 'url_citation' && ann.url && !seen.has(ann.url)) {
              seen.add(ann.url)
              sources.push({ url: ann.url, title: ann.title || ann.url })
            }
          }
        }
      }
    }
  }
  return sources.slice(0, 6)
}

function extractJsonObject(text: string): Record<string, unknown> | null {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/i, '').trim()
  try {
    const parsed = JSON.parse(cleaned)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null
  } catch {
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')
    if (start >= 0 && end > start) {
      try {
        const parsed = JSON.parse(cleaned.slice(start, end + 1))
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null
      } catch {
        return null
      }
    }
    return null
  }
}

function mapAiError(err: unknown): { status: number; message: string } {
  const e = err as { status?: number; message?: string }
  const status = typeof e?.status === 'number' && e.status >= 400 && e.status < 600 ? e.status : 500
  if (status === 401 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(e?.message || '')) {
    return { status, message: 'کلید API معتبر نیست یا دسترسی ندارد. لطفاً کلید را در Settings > Secrets بررسی کنید.' }
  }
  if (status === 429 || /RESOURCE_EXHAUSTED/i.test(e?.message || '')) {
    return { status, message: 'سهمیهٔ فعلی هوش مصنوعی پر شده است. کمی بعد دوباره امتحان کنید.' }
  }
  return { status, message: 'در ارتباط با هوش مصنوعی و جست‌وجوی وب خطایی رخ داد. دوباره تلاش کنید.' }
}

app.post('/api/discover', async (req, res) => {
  const ai = getAiClient()
  if (!ai) {
    res.status(503).json({
      error: 'کلید هوش مصنوعی (GEMINI_API_KEY) تنظیم نشده است. برای دریافت پیشنهاد هوشمند و جست‌وجوی اینترنتی کلید را در Settings > Secrets فعال کنید.',
      code: 'MISSING_KEY',
    })
    return
  }

  const kindRaw = sanitizeText(req.body?.kind, 20)
  const kind = ['book', 'movie', 'series', 'anime', 'any'].includes(kindRaw) ? kindRaw : 'any'
  const modeRaw = sanitizeText(req.body?.mode, 20)
  const mode = ['recommend', 'surprise', 'search'].includes(modeRaw) ? modeRaw : 'recommend'
  const query = sanitizeText(req.body?.query, 240)
  const mood = sanitizeText(req.body?.mood, 120)
  const category = sanitizeText(req.body?.category, 60)
  const persianOnly = req.body?.persianOnly !== false
  const favorites = Array.isArray(req.body?.favorites)
    ? req.body.favorites.filter((x: unknown): x is string => typeof x === 'string').map((x: string) => x.trim().slice(0, 80)).filter(Boolean).slice(0, 12)
    : []
  const genres = Array.isArray(req.body?.genres)
    ? req.body.genres.filter((x: unknown): x is string => typeof x === 'string').map((x: string) => x.trim().slice(0, 40)).filter(Boolean).slice(0, 8)
    : []

  const kindLabel =
    kind === 'book'
      ? 'کتاب'
      : kind === 'movie'
        ? 'فیلم سینمایی'
        : kind === 'series'
          ? 'سریال'
          : kind === 'anime'
            ? 'انیمیشن یا انیمه'
            : 'فیلم، سریال، انیمیشن و کتاب'

  const persianBookRule =
    kind === 'book' && persianOnly
      ? `\nشرط مهم: فقط کتاب‌هایی را پیشنهاد بده که ترجمهٔ فارسی معتبر و منتشرشده در ایران دارند (یا به زبان فارسی نوشته شده‌اند). برای هر کتاب حتماً نام فارسی رایج در بازار کتاب ایران، نام مترجم و ناشر شناخته‌شده را بر اساس جست‌وجوی گوگل بیاور.`
      : ''

  const catRule = category ? ` در دسته‌بندی «${category}»` : ''

  const taskPrompt =
    mode === 'search'
      ? `با جست‌وجوی وب فارسی و انگلیسی دربارهٔ «${query}» (${kindLabel}${catRule}) تا ۵ نتیجهٔ واقعی و دقیق با امتیاز بالا برگردان.${persianBookRule}`
      : mode === 'surprise'
        ? `یک شاهکار شانسی و غیرکلیشه‌ای از نوع «${kindLabel}»${catRule} با امتیاز بسیار بالا (IMDb / Goodreads / MyAnimeList معتبر) انتخاب کن که برای علاقه‌مند به ژانرهای (${genres.join('، ') || 'همه'}) و آثار (${favorites.join('، ') || 'آثار ماندگار و تحسین‌شده'}) جذاب و غافلگیرکننده باشد. از عدد تصادفی ${Math.floor(Math.random() * 99999)} برای تنوع استفاده کن و فقط ۱ تا ۳ اثر فوق‌العاده برگردان.${persianBookRule}`
        : `بر اساس علاقه‌مندی‌ها (${favorites.join('، ') || 'آثار باکیفیت و محبوب جهانی'})، دسته‌بندی انتخابی (${category || genres.join('، ') || 'تنوع جذاب'})، حال‌وهوا (${mood || 'همه'}) و خواستهٔ کاربر (${query || 'پیشنهاد ویژه'})، ۵ اثر بسیار باکیفیت و پرطرفدار با امتیاز بالا از نوع «${kindLabel}»${catRule} پیشنهاد بده.${persianBookRule}`

  const prompt = `${taskPrompt}
حتماً فقط یک شیء JSON معتبر بدون متن اضافه برگردان با این ساختار دقیق:
{
  "items": [
    {
      "title": "نام فارسی یا شناخته‌شده در ایران",
      "originalTitle": "Original English/native title",
      "kind": "book | movie | series | anime",
      "author": "نویسنده یا کارگردان",
      "translator": "نام مترجم و ناشر معتبر فارسی (اگر کتاب ترجمه‌شده است، وگرنه خالی)",
      "hasPersian": true,
      "year": "YYYY",
      "genre": "${category || 'درام / رمان / روانشناسی / فانتزی / علمی‌تخیلی / تاریخی / فلسفه / جنایی / کلاسیک / شعر'}",
      "rating": "مثلاً 8.6 IMDb یا 4.3 Goodreads",
      "pages": 320,
      "total": 0,
      "blurb": "خلاصهٔ جذاب و کوتاه به فارسی بدون اسپویل (۲ جمله)",
      "why": "چرا این اثر عالی است و به سلیقهٔ کاربر می‌خورد (۱ جمله)"
    }
  ]
}`

  try {
    const interaction = await runAiInteraction(
      ai,
      {
        input: prompt,
        system_instruction:
          'تو کیوریتور حرفه‌ای کتاب‌های ترجمه‌شده به فارسی، سینما، سریال و انیمیشن هستی. فقط آثار واقعی و معتبر را معرفی کن و نام مترجم/ناشر شناخته‌شده را بنویس. خروجی فقط شیء JSON معتبر باشد.',
      },
      20000
    )

    const sources = extractCitations(interaction)
    const parsed = extractJsonObject(interaction.output_text || '')
    const rawItems = Array.isArray(parsed?.items) ? parsed.items : []
    const items = rawItems.slice(0, 6).map((row: unknown) => {
      const it = (row && typeof row === 'object' ? row : {}) as Record<string, unknown>
      return {
        title: String(it.title || it.originalTitle || '').trim(),
        originalTitle: String(it.originalTitle || '').trim(),
        kind: ['book', 'movie', 'series', 'anime'].includes(String(it.kind)) ? String(it.kind) : kind === 'any' ? 'movie' : kind,
        author: String(it.author || '').trim(),
        translator: String(it.translator || '').trim(),
        hasPersian: Boolean(it.hasPersian || (kind === 'book' && persianOnly)),
        year: String(it.year || '').trim(),
        genre: String(it.genre || category || 'درام').trim(),
        rating: String(it.rating || '').trim(),
        pages: Number(it.pages) > 0 ? Math.round(Number(it.pages)) : 0,
        total: Number(it.total) > 0 ? Math.round(Number(it.total)) : 0,
        blurb: String(it.blurb || '').trim(),
        why: String(it.why || '').trim(),
      }
    }).filter((x) => x.title.length > 0)

    res.json({
      items,
      rawText: items.length ? '' : (interaction.output_text || '').trim(),
      sources,
    })
  } catch (err: unknown) {
    const mapped = mapAiError(err)
    console.error('[Discover AI error]', mapped.status, err)
    res.status(mapped.status).json({ error: mapped.message })
  }
})

app.post('/api/beauty/search', async (req, res) => {
  const ai = getAiClient()
  if (!ai) {
    res.status(503).json({
      error: 'کلید هوش مصنوعی (GEMINI_API_KEY) تنظیم نشده است. برای جست‌وجوی هوشمند محصولات پوستی و ساخت روتین، کلید را در Settings > Secrets تنظیم کنید.',
      code: 'MISSING_KEY',
    })
    return
  }

  const query = sanitizeText(req.body?.query, 500)
  const skinType = sanitizeText(req.body?.skinType, 80) || 'چرب (کومدون، منافذ و لک)'
  const modeRaw = sanitizeText(req.body?.mode, 24)
  const mode = ['product', 'routine_build', 'recommend', 'routine_check', 'medical_qa'].includes(modeRaw)
    ? modeRaw
    : 'product'
  const originRaw = sanitizeText(req.body?.origin, 16)
  const origin: 'all' | 'iran' | 'intl' =
    originRaw === 'iran' ? 'iran' : originRaw === 'intl' ? 'intl' : 'all'
  const currentProducts = Array.isArray(req.body?.currentProducts)
    ? req.body.currentProducts
        .filter((x: unknown): x is string => typeof x === 'string')
        .map((x: string) => x.trim().slice(0, 80))
        .filter(Boolean)
        .slice(0, 20)
    : []

  if (!query && mode !== 'routine_check' && mode !== 'routine_build' && mode !== 'recommend') {
    res.status(400).json({ error: 'لطفاً نام محصول یا پرسش خود را وارد کنید.' })
    return
  }

  const originHint =
    origin === 'iran'
      ? 'فقط محصولات برندهای معتبر ایرانی و داروخانه‌ای ایران (مثل لافارر، پرایم، سینره، آردن، هیدرودرم، دیپ سنس، مای، ویتالایر، ژنوبایوتیک، درماسیف، درمالیفت، ساین اسکین، فولیکا، سریتا) پیشنهاد بده.'
      : origin === 'intl'
        ? 'محصولات برندهای معتبر بین‌المللی که در بازار ایران پیدا می‌شوند (مثل Beauty of Joseon, Anua, COSRX, SKIN1004, Medicube, CeraVe, La Roche-Posay, Bioderma, SVR, ISDIN, Neutrogena) پیشنهاد بده.'
        : 'ترکیب هوشمندانه از برندهای معتبر ایرانی داروخانه‌ای (لافارر، پرایم، ویتالایر، سینره، آردن، هیدرودرم، فولیکا، سریتا) و برندهای کره‌ای/اروپایی در دسترس در ایران پیشنهاد بده.'

  const catalogRefs = searchBeautyCatalog(query || skinType, origin, 8)
    .map((p) => `- ${p.name} [${p.brand}, ${BEAUTY_ORIGIN_LABEL[p.origin]}] | دسته: ${p.cat} | مواد فعال: ${p.actives}`)
    .join('\n')

  const sysInstruction = `تو دستیار علمی درماتولوژی، اسکین‌کر، مراقبت مو و پزشکی زیبایی برای دکتر رویا (پزشک عمومی در ایران) هستی.
قوانین قطعی:
- همیشه به زبان فارسی روان، دقیق، علمی و کاربردی پاسخ بده.
- پروفایل پوستی و موی رویا: پوست چرب با کومدون، منافذ باز، جوش فک/گونه و جای لک (PIH)؛ موهای دکلره و آسیب‌دیده با پوست سر چرب.
- هرگز و تحت هیچ شرایطی محصولات برند The Ordinary (دی اوردینری) را پیشنهاد نده!
- هرگز خرید تکراری از محصولات فعلی کاربر (${currentProducts.join('، ') || 'خالی'}) پیشنهاد نده (مگر در توضیح روتین فعلی خودش).
- ${originHint}
- هیچ ادعای قطعی درمانی بدون پشتوانه مطرح نکن.`

  const sanitizeProd = (raw: unknown) => {
    const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
    const name = String(p.name || '').trim()
    const brand = String(p.brand || '').trim()
    if (!name || isForbiddenBrand(`${name} ${brand}`)) return null
    return {
      name,
      brand,
      cat: String(p.cat || '').trim(),
      skin: String(p.skin || skinType).trim(),
      actives: String(p.actives || '').trim(),
      howto: String(p.howto || '').trim(),
      why: String(p.why || '').trim(),
      origin: String(p.origin || '').trim() === 'iran' ? 'iran' : String(p.origin || '').trim() === 'intl' ? 'intl' : '',
      step: String(p.step || '').trim(),
      when: String(p.when || '').trim(),
    }
  }

  try {
    if (mode === 'routine_build') {
      const prompt = `یک روتین پوستی کامل صبح (AM) و شب (PM) دقیق، علمی و کاربردی بساز.
نوع پوست: ${skinType}
دغدغه / خواستهٔ کاربر: ${query || 'کنترل چربی و کومدون، کاهش جوش فک و گونه، بهبود جای لک (PIH) و منافذ باز'}
محصولات موجود در قفسه کاربر (در صورت مناسب بودن می‌توانی از آن‌ها هم بهره ببری): ${currentProducts.join('، ') || 'ندارد'}
${catalogRefs ? `\nنمونه محصولات واقعی در دسترس برای الهام:\n${catalogRefs}\n` : ''}
فقط یک شیء JSON معتبر با ساختار زیر برگردان:
{
  "answer": "جمع‌بندی علمی روتین و منطق چیدمان (۲ تا ۳ جمله فارسی)",
  "routine": {
    "am": [
      { "step": "۱. شوینده", "name": "نام دقیق محصول", "brand": "برند", "origin": "iran یا intl", "cat": "شوینده", "actives": "مواد فعال کلیدی", "howto": "نحوه مصرف دقیق", "why": "چرا برای این پوست عالی است" }
    ],
    "pm": [
      { "step": "۱. پاک‌کننده اول", "name": "نام دقیق محصول", "brand": "برند", "origin": "iran یا intl", "cat": "پاک‌کننده", "actives": "مواد فعال کلیدی", "howto": "نحوه مصرف و دفعات در هفته", "why": "دلیل انتخاب" }
    ],
    "weeklyTips": ["نکته ایمنی و فاصله‌گذاری اکتیوها (مثل رتینول/BHA/آزلائیک)"],
    "hairTips": ["نکته کوتاه مراقبت از پوست سر چرب و ساقهٔ دکلره"]
  }
}
در روتین صبح ۴ تا ۵ قدم (شوینده، سرم، مرطوب‌کننده، ضدآفتاب) و در روتین شب ۴ تا ۵ قدم (شست‌وشو، سرم/اکتیو درمانی، مرطوب‌کننده ترمیم‌کننده) با نام واقعی سرم‌ها و محصولات ایرانی/خارجی (بدون The Ordinary) قرار بده.`

      const interaction = await runAiInteraction(
        ai,
        { input: prompt, system_instruction: sysInstruction },
        22000
      )
      const raw = (interaction.output_text || '').trim()
      const parsed = extractJsonObject(raw)
      const rObj = parsed?.routine && typeof parsed.routine === 'object' ? (parsed.routine as Record<string, unknown>) : null
      const amList = Array.isArray(rObj?.am) ? rObj!.am.map(sanitizeProd).filter((x): x is NonNullable<typeof x> => Boolean(x)) : []
      const pmList = Array.isArray(rObj?.pm) ? rObj!.pm.map(sanitizeProd).filter((x): x is NonNullable<typeof x> => Boolean(x)) : []
      const weeklyTips = Array.isArray(rObj?.weeklyTips) ? rObj!.weeklyTips.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).slice(0, 6) : []
      const hairTips = Array.isArray(rObj?.hairTips) ? rObj!.hairTips.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).slice(0, 4) : []

      res.json({
        answer: String(parsed?.answer || raw).trim(),
        product: null,
        routine: amList.length || pmList.length ? { am: amList, pm: pmList, weeklyTips, hairTips } : null,
        recommendations: [],
        sources: [],
      })
      return
    }

    if (mode === 'recommend') {
      const prompt = `برای نیاز زیر، ۵ سرم یا محصول واقعی، موثر و قابل‌دسترس در ایران پیشنهاد بده (هرگز The Ordinary نباشد!).
نوع پوست / مو: ${skinType}
نیاز / دغدغه: ${query || 'پیشنهاد سرم برای کنترل منافذ باز، کومدون، جوش و کاهش جای لک (PIH)'}
محصولات موجود کاربر: ${currentProducts.join('، ') || 'ندارد'}
${catalogRefs ? `\nنمونه محصولات واقعی قابل پیشنهاد:\n${catalogRefs}\n` : ''}
فقط یک شیء JSON معتبر با ساختار زیر برگردان:
{
  "answer": "تحلیل کوتاه علمی دربارهٔ بهترین مواد فعال برای این نیاز (۲ تا ۳ جمله)",
  "recommendations": [
    {
      "name": "نام کامل و دقیق محصول",
      "brand": "برند",
      "origin": "iran یا intl",
      "cat": "سرم / ضدآفتاب / مرطوب‌کننده / شوینده / مراقبت مو",
      "skin": "نوع پوست مناسب",
      "actives": "مواد فعال اصلی و درصد در صورت معلوم بودن",
      "howto": "طرز استفاده و زمان صبح یا شب",
      "why": "دلیل علمی مناسب‌بودن برای این کاربر",
      "when": "am یا pm یا both"
    }
  ]
}`
      const interaction = await runAiInteraction(
        ai,
        { input: prompt, system_instruction: sysInstruction },
        20000
      )
      const raw = (interaction.output_text || '').trim()
      const parsed = extractJsonObject(raw)
      const recs = Array.isArray(parsed?.recommendations)
        ? parsed!.recommendations.map(sanitizeProd).filter((x): x is NonNullable<typeof x> => Boolean(x)).slice(0, 7)
        : []

      res.json({
        answer: String(parsed?.answer || raw).trim(),
        product: null,
        routine: null,
        recommendations: recs,
        sources: [],
      })
      return
    }

    const prompt =
      mode === 'routine_check'
        ? `این فهرست محصولات پوستی کاربر را به‌صورت علمی بررسی کن:\nمحصولات: ${currentProducts.join('، ') || query}\nنوع پوست: ${skinType}\nبه فارسی روشن و ساختاریافته توضیح بده:\n۱) ترتیب صحیح استفاده در روتین صبح و شب\n۲) تداخل‌های احتمالی مواد فعال (مثل رتینول، اسیدها، ویتامین C، بنزوئیل پراکسید، آزلائیک)\n۳) نکات مهم ایمنی مثل ضدآفتاب و شروع تدریجی\n۴) کمبود مهم در روتین و پیشنهاد سرم/محصول جایگزین (بدون The Ordinary).`
        : mode === 'medical_qa'
          ? `به این پرسش پوستی/مو/پزشکی زیبایی به زبان فارسی روان، دقیق، علمی و کاربردی پاسخ بده:\n«${query}»\nنوع پوست/زمینه: ${skinType}\nدر پایان یک تذکر کوتاه علمی بیاور که این اطلاعات جایگزین ویزیت پزشک متخصص نیست.`
          : `اطلاعات واقعی و علمی این محصول پوستی/زیبایی/مو (ایرانی یا خارجی) را بررسی کن:\n«${query}» (نوع پوست کاربر: ${skinType})\n${catalogRefs ? `نتایج مرتبط از بانک اطلاعاتی:\n${catalogRefs}\n` : ''}فقط یک شیء JSON معتبر بدون متن اضافه برگردان:\n{\n  "answer": "تحلیل کوتاه، علمی و کاربردی فارسی دربارهٔ کارایی محصول، مناسب بودن برای پوست کاربر و احتیاط‌ها (۳ تا ۵ جمله)",\n  "product": {\n    "name": "نام کامل و دقیق محصول",\n    "brand": "برند",\n    "origin": "iran یا intl",\n    "cat": "دسته مثل سرم، ضدآفتاب، مرطوب‌کننده، شوینده، تونر، مراقبت مو",\n    "skin": "نوع پوست مناسب",\n    "actives": "مواد فعال اصلی با درصد در صورت معلوم بودن",\n    "howto": "طرز استفاده و زمان صبح یا شب + تداخل مهم"\n  }\n}`

    const interaction = await runAiInteraction(
      ai,
      { input: prompt, system_instruction: sysInstruction },
      18000
    )

    const sources = extractCitations(interaction)
    const raw = (interaction.output_text || '').trim()

    if (mode === 'product') {
      const parsed = extractJsonObject(raw)
      const p = parsed?.product ? sanitizeProd(parsed.product) : null
      res.json({
        answer: String(parsed?.answer || raw).trim(),
        product: p,
        routine: null,
        recommendations: searchBeautyCatalog(query, origin, 4).filter(
          (c) => !p || c.name.toLowerCase() !== p.name.toLowerCase()
        ),
        sources,
      })
      return
    }

    res.json({ answer: raw, product: null, routine: null, recommendations: [], sources })
  } catch (err: unknown) {
    const mapped = mapAiError(err)
    console.error('[Beauty AI error]', mapped.status, err)
    res.status(mapped.status).json({ error: mapped.message })
  }
})

type WebDiscoverItem = {
  title: string
  originalTitle: string
  kind: 'book' | 'movie' | 'series' | 'anime'
  author: string
  year: string
  genre: string
  rating: string
  pages: number
  total: number
  blurb: string
  why: string
  poster?: string
  url?: string
  translator?: string
  hasPersian?: boolean
  source: string
}

const GENRE_MAP_FA: Record<string, string> = {
  drama: 'درام',
  comedy: 'کمدی',
  romance: 'عاشقانه',
  action: 'اکشن',
  adventure: 'اکشن',
  fantasy: 'فانتزی',
  'sci-fi': 'علمی‌تخیلی',
  'science fiction': 'علمی‌تخیلی',
  'sci-fi & fantasy': 'علمی‌تخیلی',
  horror: 'ترسناک',
  animation: 'انیمیشن',
  anime: 'انیمیشن',
  documentary: 'مستند',
  crime: 'جنایی',
  mystery: 'جنایی',
  thriller: 'جنایی',
  psychological: 'روانشناسی',
  history: 'تاریخ',
  fiction: 'رمان',
  literature: 'رمان',
  science: 'علمی',
  kids: 'انیمیشن',
  family: 'درام',
  supernatural: 'فانتزی',
  'slice of life': 'درام',
}

function mapGenreFa(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback
  const low = raw.toLowerCase()
  for (const [k, v] of Object.entries(GENRE_MAP_FA)) {
    if (low.includes(k)) return v
  }
  return fallback
}

function stripHtml(text: unknown, maxLen = 280): string {
  return String(text || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen)
}

function moodToEnglishTerm(mood: string): string {
  if (/آرام|حال‌خوب/.test(mood)) return 'heartwarming slice of life'
  if (/هیجان/.test(mood)) return 'action adventure'
  if (/عمیق|تأمل/.test(mood)) return 'philosophical drama'
  if (/فانتزی|جادو/.test(mood)) return 'fantasy magic'
  if (/عاشقانه/.test(mood)) return 'romance'
  if (/رازآلود|جنایی/.test(mood)) return 'mystery thriller'
  return ''
}

function moodToSubject(mood: string): string {
  if (/آرام|حال‌خوب/.test(mood)) return 'cozy_mystery'
  if (/هیجان/.test(mood)) return 'adventure'
  if (/عمیق|تأمل/.test(mood)) return 'philosophy'
  if (/فانتزی|جادو/.test(mood)) return 'fantasy'
  if (/عاشقانه/.test(mood)) return 'romance'
  if (/رازآلود|جنایی/.test(mood)) return 'mystery'
  return ['fantasy', 'science_fiction', 'classic_literature', 'psychology', 'fiction', 'history'][Math.floor(Math.random() * 6)]
}

function moodToMovieGenre(mood: string): string {
  if (/آرام|حال‌خوب/.test(mood)) return 'Comedy'
  if (/هیجان/.test(mood)) return 'Action'
  if (/عمیق|تأمل/.test(mood)) return 'Drama'
  if (/فانتزی|جادو/.test(mood)) return 'Fantasy'
  if (/عاشقانه/.test(mood)) return 'Romance'
  if (/رازآلود|جنایی/.test(mood)) return 'Mystery'
  return ''
}

function moodToAnimeGenre(mood: string): string {
  if (/آرام|حال‌خوب/.test(mood)) return 'Slice of Life'
  if (/هیجان/.test(mood)) return 'Action'
  if (/عمیق|تأمل/.test(mood)) return 'Drama'
  if (/فانتزی|جادو/.test(mood)) return 'Fantasy'
  if (/عاشقانه/.test(mood)) return 'Romance'
  if (/رازآلود|جنایی/.test(mood)) return 'Mystery'
  return ''
}

const hasPersian = (s: string) => /[\u0600-\u06FF]/.test(s)

const translateCache = new Map<string, string>()
let translateCooldownUntil = 0

async function translateTextsWithAi(texts: string[], to: 'fa' | 'en'): Promise<string[]> {
  if (!texts.length) return []
  const out = texts.map((t) => translateCache.get(`${to}:${t}`) || t)
  if (Date.now() < translateCooldownUntil) return out
  const missingIdx: number[] = []
  const missingTexts: string[] = []
  texts.forEach((t, i) => {
    const s = String(t || '').trim()
    if (!s) return
    if (to === 'fa' && !isMostlyEnglish(s)) return
    if (to === 'en' && !hasPersian(s)) return
    if (translateCache.has(`${to}:${s}`)) return
    missingIdx.push(i)
    missingTexts.push(s.slice(0, 420))
  })
  if (!missingTexts.length) return out

  const ai = getAiClient()
  if (!ai) return out

  try {
    const targetLabel = to === 'fa' ? 'فارسی روان، طبیعی و دقیق' : 'concise English search query/title'
    const prompt =
      to === 'fa'
        ? `آرایهٔ JSON زیر را به فارسی روان و طبیعی ترجمه کن. نام‌های خاص مشهور فیلم/کتاب/نویسنده/سریال را با ترجمه یا عنوان شناخته‌شده در فارسی بنویس و آرایهٔ JSON هم‌طول برگردان (فقط آرایهٔ رشته‌ها):\n${JSON.stringify(missingTexts)}`
        : `Translate each Persian item in this JSON array into its most common official English title/search term (for books, authors, movies, series, anime, or food recipes). Return ONLY a JSON string array of the exact same length:\n${JSON.stringify(missingTexts)}`
    const aiCall = ai.interactions.create({
      model: FAST_MODEL,
      input: prompt,
      system_instruction: `تو مترجم دقیق چندزبانه هستی. خروجی فقط یک آرایهٔ JSON معتبر به زبان ${targetLabel} است.`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            translations: { type: 'array', items: { type: 'string' } },
          },
          required: ['translations'],
        },
      },
      store: false,
    })
    const interaction = await Promise.race([
      aiCall,
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('translate timeout')), 7000)),
    ])
    const parsed = extractJsonObject(interaction.output_text || '')
    const arr = Array.isArray(parsed?.translations) ? parsed.translations : []
    if (arr.length === missingTexts.length) {
      missingIdx.forEach((origI, j) => {
        const tr = String(arr[j] || '').trim()
        if (tr) {
          out[origI] = tr
          if (translateCache.size > 1200) {
            const first = translateCache.keys().next().value
            if (first) translateCache.delete(first)
          }
          translateCache.set(`${to}:${texts[origI]}`, tr)
        }
      })
    }
  } catch (err) {
    const msg = (err as Error)?.message || String(err)
    const status = (err as { status?: number })?.status
    if (status === 429 || /429|RESOURCE_EXHAUSTED|Rate limit/i.test(msg)) {
      translateCooldownUntil = Date.now() + 25_000
    }
    console.warn('[Translate AI fallback]', msg)
  }
  return out
}

app.post('/api/translate', async (req, res) => {
  const to = req.body?.to === 'en' ? 'en' : 'fa'
  const raw = Array.isArray(req.body?.texts) ? req.body.texts : []
  const texts = raw.slice(0, 24).map((t: unknown) => sanitizeText(t, 450))
  if (!texts.length) {
    res.json({ translations: [] })
    return
  }
  const translations = await translateTextsWithAi(texts, to)
  res.json({ translations })
})

async function resolveSearchQuery(query: string): Promise<string> {
  const q = query.trim()
  if (!q || !hasPersian(q)) return q
  // 1. Check cached or fast food dictionary
  const cached = translateCache.get(`en:${q}`)
  if (cached) return cached
  const dictHit = quickDictTranslateFaToEn(q)
  if (dictHit) return dictHit
  // 2. Try Persian Wikipedia langlink (fast & exact for famous works/authors)
  try {
    const data = (await fetchJsonWithTimeout(
      `https://fa.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrlimit=1&prop=langlinks&lllang=en&format=json&origin=*`,
      undefined,
      4000
    )) as { query?: { pages?: Record<string, { langlinks?: Array<{ '*': string }> }> } }
    const page = Object.values(data?.query?.pages || {})[0]
    const en = page?.langlinks?.[0]?.['*']
    if (en) {
      const clean = en.replace(/\s*\([^)]*\)\s*$/, '').trim()
      if (clean) return clean
    }
  } catch {
    // Fall through to Gemini translation
  }
  // 3. AI translation fallback for arbitrary Persian author/book/movie/series/anime/food queries
  const [tr] = await translateTextsWithAi([q], 'en')
  return tr && tr.trim() ? tr.trim() : q
}

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = out[i]
    out[i] = out[j]
    out[j] = tmp
  }
  return out
}

async function fetchJsonWithTimeout(url: string, init?: RequestInit, ms = 7500): Promise<unknown> {
  const ac = new AbortController()
  const t = setTimeout(() => ac.abort(), ms)
  try {
    const r = await fetch(url, { ...init, signal: ac.signal })
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return await r.json()
  } finally {
    clearTimeout(t)
  }
}

async function discoverKitsuAnime(query: string, mode: string, offset = 0): Promise<WebDiscoverItem[]> {
  const isSearch = mode === 'search' && query.trim().length > 0
  const url = isSearch
    ? `https://kitsu.io/api/edge/anime?filter[text]=${encodeURIComponent(query.trim())}&page[limit]=14&page[offset]=${offset}`
    : `https://kitsu.io/api/edge/anime?sort=-averageRating&page[limit]=16&page[offset]=${offset || Math.floor(Math.random() * 80)}`
  const data = (await fetchJsonWithTimeout(url, {
    headers: { Accept: 'application/vnd.api+json' },
  }, 7500)) as {
    data?: Array<{
      id?: string
      attributes?: {
        canonicalTitle?: string
        titles?: { en?: string; en_jp?: string; ja_jp?: string }
        averageRating?: string
        episodeCount?: number
        startDate?: string
        synopsis?: string
        posterImage?: { large?: string; medium?: string; original?: string }
        slug?: string
      }
    }>
  }
  return (data?.data || [])
    .map((row) => {
      const a = row.attributes || {}
      const title = a.titles?.en || a.canonicalTitle || a.titles?.en_jp || ''
      const orig = a.titles?.en_jp || a.canonicalTitle || ''
      const score = a.averageRating ? `${(Number(a.averageRating) / 10).toFixed(1)}/10 Kitsu` : ''
      return {
        title,
        originalTitle: orig && orig !== title ? orig : '',
        kind: 'anime' as const,
        author: 'Kitsu',
        year: String(a.startDate || '').slice(0, 4),
        genre: 'انیمیشن',
        rating: score,
        pages: 0,
        total: a.episodeCount && a.episodeCount > 0 ? a.episodeCount : 0,
        blurb: stripHtml(a.synopsis, 280),
        why: a.averageRating
          ? `امتیاز ${Number(a.averageRating).toFixed(0)}٪ بین مخاطبان جهانی در Kitsu`
          : 'یافت‌شده به‌صورت زنده از پایگاه دادهٔ Kitsu',
        poster: a.posterImage?.large || a.posterImage?.medium || a.posterImage?.original || undefined,
        url: a.slug ? `https://kitsu.io/anime/${a.slug}` : undefined,
        source: 'Kitsu',
      }
    })
    .filter((x) => x.title.length > 0)
}

async function discoverAnimeWeb(query: string, mode: string, mood: string, exclude: string[] = []): Promise<WebDiscoverItem[]> {
  const isSearch = mode === 'search' && query.trim().length > 0
  const animeGenre = isSearch ? '' : moodToAnimeGenre(mood)
  const limit = mode === 'surprise' ? 3 : 12
  const page = isSearch ? 1 : 1 + Math.floor(Math.random() * (animeGenre ? 7 : 12))
  const gql = isSearch
    ? `query ($search: String) {
        Page(page: 1, perPage: 20) {
          media(type: ANIME, search: $search, sort: [SEARCH_MATCH, POPULARITY_DESC], isAdult: false) {
            id title { english romaji } averageScore episodes seasonYear genres description(asHtml: false)
            format coverImage { extraLarge large } siteUrl studios(isMain: true) { nodes { name } }
          }
        }
      }`
    : animeGenre
      ? `query ($page: Int, $genre: String) {
          Page(page: $page, perPage: 24) {
            media(type: ANIME, genre: $genre, averageScore_greater: 70, sort: [POPULARITY_DESC, SCORE_DESC], isAdult: false) {
              id title { english romaji } averageScore episodes seasonYear genres description(asHtml: false)
              format coverImage { extraLarge large } siteUrl studios(isMain: true) { nodes { name } }
            }
          }
        }`
      : `query ($page: Int) {
          Page(page: $page, perPage: 24) {
            media(type: ANIME, averageScore_greater: 74, sort: [POPULARITY_DESC, SCORE_DESC], isAdult: false) {
              id title { english romaji } averageScore episodes seasonYear genres description(asHtml: false)
              format coverImage { extraLarge large } siteUrl studios(isMain: true) { nodes { name } }
            }
          }
        }`
  const variables = isSearch
    ? { search: query.trim() }
    : animeGenre
      ? { page, genre: animeGenre }
      : { page }

  const anilistTask = async (): Promise<WebDiscoverItem[]> => {
    const data = (await fetchJsonWithTimeout('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query: gql, variables }),
    }, 8000)) as {
      data?: {
        Page?: {
          media?: Array<{
            title?: { english?: string; romaji?: string }
            averageScore?: number
            episodes?: number
            seasonYear?: number
            genres?: string[]
            description?: string
            coverImage?: { extraLarge?: string; large?: string }
            siteUrl?: string
            studios?: { nodes?: Array<{ name?: string }> }
          }>
        }
      }
    }
    const rows = data?.data?.Page?.media || []
    return rows.map((m) => {
      const t = m.title?.english || m.title?.romaji || ''
      const orig = m.title?.romaji || ''
      const score = m.averageScore ? (m.averageScore / 10).toFixed(1) + '/10 AniList' : ''
      const gRaw = (m.genres || []).join(' ')
      const genre = gRaw ? mapGenreFa(gRaw, 'انیمیشن') : 'انیمیشن'
      return {
        title: t,
        originalTitle: orig && orig !== t ? orig : '',
        kind: 'anime' as const,
        author: m.studios?.nodes?.[0]?.name || '',
        year: m.seasonYear ? String(m.seasonYear) : '',
        genre,
        rating: score,
        pages: 0,
        total: m.episodes && m.episodes > 0 ? m.episodes : 0,
        blurb: stripHtml(m.description, 280),
        why: m.averageScore
          ? `امتیاز بالای ${m.averageScore}٪ بین کاربران جهانی در AniList`
          : 'انتخاب‌شده به‌صورت زنده از پایگاه دادهٔ AniList',
        poster: m.coverImage?.extraLarge || m.coverImage?.large || undefined,
        url: m.siteUrl || undefined,
        source: 'AniList',
      }
    }).filter((x) => x.title.length > 0)
  }

  const [alRes, kiRes] = await Promise.allSettled([
    anilistTask(),
    discoverKitsuAnime(query, mode, isSearch && exclude.length > 0 ? Math.min(20, exclude.length) : 0),
  ])
  const merged = dedupeMediaResults([
    ...(alRes.status === 'fulfilled' ? alRes.value : []),
    ...(kiRes.status === 'fulfilled' ? kiRes.value : []),
  ])
  const fresh = filterExcludedItems(merged, exclude)
  const pool = isSearch ? (fresh.length ? fresh : merged) : shuffle(fresh.length ? fresh : merged)
  return pool.slice(0, limit)
}

async function discoverSeriesWeb(query: string, mode: string, mood: string, exclude: string[] = []): Promise<WebDiscoverItem[]> {
  const isSearch = mode === 'search' && query.trim().length > 0
  const limit = mode === 'surprise' ? 3 : 12

  const cinemetaTask = async (): Promise<WebDiscoverItem[]> => {
    const url = isSearch
      ? `https://v3-cinemeta.strem.io/catalog/series/top/search=${encodeURIComponent(query.trim())}.json`
      : (() => {
          const g = moodToMovieGenre(mood)
          return g
            ? `https://cinemeta-catalogs.strem.io/top/catalog/series/top/genre=${encodeURIComponent(g)}.json`
            : 'https://cinemeta-catalogs.strem.io/top/catalog/series/top.json'
        })()
    const data = (await fetchJsonWithTimeout(url, undefined, 7500)) as { metas?: CinemetaMovie[] }
    let rows = (data?.metas || []).filter((m) => m.name && (m.id || m.imdb_id))
    if (!isSearch) {
      const rated = rows.filter((m) => parseFloat(m.imdbRating || '0') >= 7.3)
      if (rated.length >= limit) rows = rated
    }
    return rows.slice(0, isSearch ? 16 : 60).map((m) => {
      const mapped = mapCinemetaMovie(m, isSearch)
      return {
        ...mapped,
        kind: 'series' as const,
        why: isSearch
          ? 'سریال یافت‌شده به‌صورت زنده از IMDb / Cinemeta'
          : m.imdbRating
            ? `سریال تحسین‌شده با امتیاز ${m.imdbRating} در IMDb`
            : 'از برترین سریال‌های IMDb / Cinemeta',
      }
    })
  }

  const tvmazeTask = async (): Promise<WebDiscoverItem[]> => {
    if (isSearch) {
      const data = (await fetchJsonWithTimeout(
        `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query.trim())}`
      )) as Array<{
        show?: {
          name?: string
          genres?: string[]
          premiered?: string
          rating?: { average?: number }
          summary?: string
          image?: { original?: string; medium?: string }
          url?: string
          network?: { name?: string }
        }
      }>
      return (data || []).slice(0, 12).map((row) => {
        const s = row.show || {}
        return {
          title: String(s.name || ''),
          originalTitle: '',
          kind: 'series' as const,
          author: s.network?.name || '',
          year: String(s.premiered || '').slice(0, 4),
          genre: mapGenreFa((s.genres || [])[0], 'درام'),
          rating: s.rating?.average ? `${s.rating.average}/10 TVMaze` : '',
          pages: 0,
          total: 0,
          blurb: stripHtml(s.summary, 280),
          why: 'یافت‌شده به‌صورت زنده از پایگاه دادهٔ TVMaze',
          poster: (s.image?.original || s.image?.medium || '').replace(/^http:\/\//, 'https://') || undefined,
          url: s.url || undefined,
          source: 'TVMaze',
        }
      }).filter((x) => x.title.length > 0)
    }

    const page = Math.floor(Math.random() * 35)
    const data = (await fetchJsonWithTimeout(`https://api.tvmaze.com/shows?page=${page}`)) as Array<{
      name?: string
      genres?: string[]
      premiered?: string
      rating?: { average?: number }
      summary?: string
      image?: { original?: string; medium?: string }
      url?: string
      network?: { name?: string }
    }>
    const moodTerm = moodToEnglishTerm(mood).split(' ')[0]
    let filtered = (data || []).filter((s) => (s.rating?.average || 0) >= 7.2 && s.image?.medium)
    if (moodTerm) {
      const byMood = filtered.filter((s) => (s.genres || []).some((g) => g.toLowerCase().includes(moodTerm)))
      if (byMood.length >= 3) filtered = byMood
    }
    if (filtered.length < 4) filtered = (data || []).filter((s) => (s.rating?.average || 0) >= 6.4 && s.image?.medium)
    return shuffle(filtered).slice(0, 14).map((s) => ({
      title: String(s.name || ''),
      originalTitle: '',
      kind: 'series' as const,
      author: s.network?.name || '',
      year: String(s.premiered || '').slice(0, 4),
      genre: mapGenreFa((s.genres || [])[0], 'درام'),
      rating: s.rating?.average ? `${s.rating.average}/10 TVMaze` : '',
      pages: 0,
      total: 0,
      blurb: stripHtml(s.summary, 280),
      why: s.rating?.average ? `سریال تحسین‌شده با امتیاز ${s.rating.average} در TVMaze` : 'پیشنهاد زنده از TVMaze',
      poster: (s.image?.original || s.image?.medium || '').replace(/^http:\/\//, 'https://') || undefined,
      url: s.url || undefined,
      source: 'TVMaze',
    })).filter((x) => x.title.length > 0)
  }

  const [cmRes, tvRes] = await Promise.allSettled([cinemetaTask(), tvmazeTask()])
  const merged = dedupeMediaResults([
    ...(cmRes.status === 'fulfilled' ? cmRes.value : []),
    ...(tvRes.status === 'fulfilled' ? tvRes.value : []),
  ])
  const fresh = filterExcludedItems(merged, exclude)
  const pool = isSearch ? (fresh.length ? fresh : merged) : shuffle(fresh.length ? fresh : merged)
  return pool.slice(0, limit)
}

type CinemetaMovie = {
  id?: string
  imdb_id?: string
  name?: string
  releaseInfo?: string
  year?: string
  imdbRating?: string
  genres?: string[]
  genre?: string[]
  director?: string[]
  description?: string
  awards?: string
  poster?: string
}

function mapCinemetaMovie(m: CinemetaMovie, isSearch: boolean): WebDiscoverItem {
  const id = m.imdb_id || m.id || ''
  const genres = m.genres || m.genre || []
  const poster = /^tt\d+$/.test(id)
    ? `https://images.metahub.space/poster/medium/${id}/img`
    : m.poster || undefined
  const rating = m.imdbRating ? `${m.imdbRating}/10 IMDb` : ''
  return {
    title: String(m.name || ''),
    originalTitle: '',
    kind: 'movie' as const,
    author: (m.director || []).slice(0, 2).join('، '),
    year: String(m.year || m.releaseInfo || '').slice(0, 4),
    genre: mapGenreFa(genres[0], 'درام'),
    rating,
    pages: 0,
    total: 0,
    blurb: stripHtml(m.description, 250),
    why: m.awards
      ? m.awards.slice(0, 120)
      : isSearch
        ? 'یافت‌شده به‌صورت زنده از پایگاه IMDb / Cinemeta'
        : m.imdbRating
          ? `فیلم تحسین‌شده با امتیاز ${m.imdbRating} در IMDb`
          : 'انتخاب‌شده به‌صورت زنده از برترین‌های IMDb / Cinemeta',
    poster,
    url: /^tt\d+$/.test(id) ? `https://www.imdb.com/title/${id}/` : undefined,
    source: 'IMDb / Cinemeta',
  }
}

async function discoverMoviesWeb(query: string, mode: string, mood: string, exclude: string[] = []): Promise<WebDiscoverItem[]> {
  const isSearch = mode === 'search' && query.trim().length > 0
  const limit = mode === 'surprise' ? 3 : 12
  try {
    if (isSearch) {
      const data = (await fetchJsonWithTimeout(
        `https://v3-cinemeta.strem.io/catalog/movie/top/search=${encodeURIComponent(query.trim())}.json`
      )) as { metas?: CinemetaMovie[] }
      const rawHits = (data?.metas || []).filter((m) => m.name && (m.id || m.imdb_id))
      const mappedBasic = rawHits.map((m) => mapCinemetaMovie(m, true))
      const freshHits = filterExcludedItems(mappedBasic, exclude)
      const pickList = (freshHits.length ? freshHits : mappedBasic).slice(0, limit)
      const pickIds = new Set(pickList.map((p) => p.url || p.title))
      const enriched = await Promise.all(
        rawHits
          .filter((h) => {
            const id = h.imdb_id || h.id || ''
            const url = /^tt\d+$/.test(id) ? `https://www.imdb.com/title/${id}/` : String(h.name || '')
            return pickIds.has(url) || pickIds.has(String(h.name || ''))
          })
          .slice(0, 8)
          .map(async (h) => {
            const id = h.imdb_id || h.id || ''
            if (!/^tt\d+$/.test(id)) return h
            try {
              const det = (await fetchJsonWithTimeout(
                `https://v3-cinemeta.strem.io/meta/movie/${id}.json`,
                undefined,
                4000
              )) as { meta?: CinemetaMovie }
              return det?.meta ? { ...h, ...det.meta } : h
            } catch {
              return h
            }
          })
      )
      if (enriched.length) {
        const resMap = enriched.map((m) => mapCinemetaMovie(m, true)).filter((x) => x.title.length > 0)
        return dedupeMediaResults([...resMap, ...pickList]).slice(0, limit)
      }
    } else {
      const genre = moodToMovieGenre(mood)
      const url = genre
        ? `https://cinemeta-catalogs.strem.io/top/catalog/movie/top/genre=${encodeURIComponent(genre)}.json`
        : 'https://cinemeta-catalogs.strem.io/top/catalog/movie/top.json'
      const data = (await fetchJsonWithTimeout(url)) as { metas?: CinemetaMovie[] }
      let rows = (data?.metas || []).filter((m) => m.name && (m.id || m.imdb_id))
      const rated = rows.filter((m) => parseFloat(m.imdbRating || '0') >= 7.0)
      if (rated.length >= limit) rows = rated
      if (rows.length) {
        const mapped = rows.map((m) => mapCinemetaMovie(m, false))
        const fresh = filterExcludedItems(mapped, exclude)
        return shuffle(fresh.length ? fresh : mapped).slice(0, limit)
      }
    }
  } catch {
    // Fall through to Apple Top Movies RSS backup
  }

  // Backup: Apple iTunes Top Movies RSS feed (works live without key)
  const rss = (await fetchJsonWithTimeout(
    'https://itunes.apple.com/us/rss/topmovies/limit=25/json'
  )) as {
    feed?: {
      entry?: Array<{
        'im:name'?: { label?: string }
        'im:artist'?: { label?: string }
        'im:releaseDate'?: { label?: string }
        'im:image'?: Array<{ label?: string }>
        category?: { attributes?: { label?: string } }
        summary?: { label?: string }
        id?: { label?: string }
      }>
    }
  }
  const entries = (rss?.feed?.entry || []).filter((e) => e['im:name']?.label)
  const qLow = query.trim().toLowerCase()
  const filtered = isSearch ? entries.filter((e) => (e['im:name']?.label || '').toLowerCase().includes(qLow)) : entries
  return shuffle(filtered.length ? filtered : entries)
    .slice(0, limit)
    .map((e) => {
      const imgs = e['im:image'] || []
      const bestImg = imgs[imgs.length - 1]?.label
      return {
        title: String(e['im:name']?.label || ''),
        originalTitle: '',
        kind: 'movie' as const,
        author: e['im:artist']?.label || '',
        year: String(e['im:releaseDate']?.label || '').slice(0, 4),
        genre: mapGenreFa(e.category?.attributes?.label, 'درام'),
        rating: e.category?.attributes?.label || 'Top Chart',
        pages: 0,
        total: 0,
        blurb: stripHtml(e.summary?.label, 250),
        why: 'از فیلم‌های پرفروش و محبوب روز در جدول جهانی iTunes',
        poster: bestImg ? bestImg.replace(/\d+x\d+bb/, '600x600bb') : undefined,
        url: e.id?.label || undefined,
        source: 'iTunes Top',
      }
    })
}

async function discoverBooksWeb(query: string, mode: string, mood: string, exclude: string[] = []): Promise<WebDiscoverItem[]> {
  const isSearch = mode === 'search' && query.trim().length > 0
  const limit = mode === 'surprise' ? 3 : 12
  if (isSearch) {
    const offset = exclude.length >= 6 ? Math.min(40, exclude.length) : 0
    const data = (await fetchJsonWithTimeout(
      `https://openlibrary.org/search.json?q=${encodeURIComponent(query.trim())}&limit=24&offset=${offset}&fields=key,title,author_name,first_publish_year,number_of_pages_median,cover_i,subject,ratings_average`
    )) as {
      docs?: Array<{
        key?: string
        title?: string
        author_name?: string[]
        first_publish_year?: number
        number_of_pages_median?: number
        cover_i?: number
        subject?: string[]
        ratings_average?: number
      }>
    }
    const mapped = (data?.docs || []).map((d) => ({
      title: String(d.title || ''),
      originalTitle: '',
      kind: 'book' as const,
      author: (d.author_name || []).slice(0, 2).join('، '),
      year: d.first_publish_year ? String(d.first_publish_year) : '',
      genre: mapGenreFa((d.subject || [])[0], 'رمان'),
      rating: d.ratings_average ? `${d.ratings_average.toFixed(1)}/5 OpenLibrary` : '',
      pages: d.number_of_pages_median || 0,
      total: 0,
      blurb: d.subject?.length ? `موضوع‌ها: ${d.subject.slice(0, 4).join(' · ')}` : '',
      why: 'یافت‌شده به‌صورت زنده از کتابخانهٔ جهانی Open Library',
      poster: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : undefined,
      url: d.key ? `https://openlibrary.org${d.key}` : undefined,
      source: 'Open Library',
    })).filter((x) => x.title.length > 0)
    const fresh = filterExcludedItems(mapped, exclude)
    return (fresh.length ? fresh : mapped).slice(0, limit)
  }

  const subject = moodToSubject(mood)
  const fetchSubject = async (offset: number) => {
    const data = (await fetchJsonWithTimeout(
      `https://openlibrary.org/subjects/${encodeURIComponent(subject)}.json?limit=30&offset=${offset}`
    )) as {
      works?: Array<{
        key?: string
        title?: string
        authors?: Array<{ name?: string }>
        first_publish_year?: number
        cover_id?: number
        subject?: string[]
      }>
    }
    return (data?.works || []).filter((w) => w.title)
  }

  let works = await fetchSubject(Math.floor(Math.random() * 140))
  const withCovers = works.filter((w) => w.cover_id)
  if (withCovers.length >= 4) works = withCovers
  if (!works.length) works = await fetchSubject(0)

  const mapped = works.map((w) => ({
    title: String(w.title || ''),
    originalTitle: '',
    kind: 'book' as const,
    author: (w.authors || []).map((a) => a.name).filter(Boolean).slice(0, 2).join('، '),
    year: w.first_publish_year ? String(w.first_publish_year) : '',
    genre: mapGenreFa(subject, 'رمان'),
    rating: '',
    pages: 0,
    total: 0,
    blurb: w.subject?.length ? `محبوب در موضوع: ${w.subject.slice(0, 3).join(' · ')}` : `از مجموعهٔ برگزیدهٔ ${subject.replace('_', ' ')}`,
    why: 'پیشنهاد زنده از آرشیو جهانی Open Library',
    poster: w.cover_id ? `https://covers.openlibrary.org/b/id/${w.cover_id}-L.jpg` : undefined,
    url: w.key ? `https://openlibrary.org${w.key}` : undefined,
    source: 'Open Library',
  }))
  const fresh = filterExcludedItems(mapped, exclude)
  return shuffle(fresh.length ? fresh : mapped).slice(0, limit)
}

app.post('/api/discover/web', async (req, res) => {
  const kindRaw = sanitizeText(req.body?.kind, 20)
  const kind = ['book', 'movie', 'series', 'anime', 'any'].includes(kindRaw) ? kindRaw : 'any'
  const modeRaw = sanitizeText(req.body?.mode, 20)
  const mode = ['recommend', 'surprise', 'search'].includes(modeRaw) ? modeRaw : 'surprise'
  const rawQuery = sanitizeText(req.body?.query, 200)
  const mood = sanitizeText(req.body?.mood, 120)
  const category = sanitizeText(req.body?.category, 60)
  const persianOnly = Boolean(req.body?.persianOnly)
  const sourcePrefRaw = sanitizeText(req.body?.sourcePref, 20)
  const sourcePref = ['fa', 'global', 'all'].includes(sourcePrefRaw) ? sourcePrefRaw : 'all'
  const excludeTitles: string[] = Array.isArray(req.body?.excludeTitles)
    ? req.body.excludeTitles.slice(0, 80).map((t: unknown) => sanitizeText(t, 160)).filter(Boolean)
    : []
  const autoTranslate = req.body?.autoTranslate !== false
  const targetLimit = mode === 'surprise' ? 3 : 12

  try {
    const isFaQuery = hasPersian(rawQuery)
    const query = mode === 'search' ? await resolveSearchQuery(rawQuery) : rawQuery
    let items: WebDiscoverItem[] = []

    const loadPersianBooks = async (): Promise<WebDiscoverItem[]> => {
      const isSearch = mode === 'search' && rawQuery.trim().length > 0
      const wikiQ = isSearch ? rawQuery.trim() : CATEGORY_WIKI_QUERY[category] || `${category || 'رمان'} کتاب ترجمه فارسی`
      const gbQ = isSearch ? rawQuery.trim() : CATEGORY_GBOOKS_QUERY[category] || category || 'رمان'
      const merged: WebDiscoverItem[] = []

      const curated = pickCuratedPersianBooks({
        category: isSearch ? undefined : category,
        query: isSearch ? rawQuery : undefined,
        limit: mode === 'surprise' ? 20 : 10,
      })
      const chosen = mode === 'surprise' ? shuffle(curated).slice(0, 2) : isSearch ? curated : shuffle(curated).slice(0, 4)
      if (!isSearch || curated.some((b) => (b.title + b.author + b.originalTitle).toLowerCase().includes(rawQuery.toLowerCase()))) {
        for (const b of chosen) {
          merged.push({
            title: b.title,
            originalTitle: b.originalTitle,
            kind: 'book',
            author: b.author,
            translator: `${b.translator} · ${b.publisher}`,
            hasPersian: true,
            year: b.year,
            genre: b.category,
            rating: b.rating,
            pages: b.pages,
            total: 0,
            blurb: b.blurb,
            why: b.why,
            source: 'ترجمهٔ فارسی برگزیده',
          })
        }
      }

      const [faWiki, faGb] = await Promise.allSettled([
        searchPersianWikipediaBooks(wikiQ, 5),
        searchGoogleBooksPersian(gbQ, { limit: 5, category: category || undefined }),
      ])
      if (faWiki.status === 'fulfilled') {
        for (const it of faWiki.value) {
          merged.push({
            title: it.title,
            originalTitle: it.originalTitle || '',
            kind: 'book',
            author: it.sub === 'ویکی‌پدیای فارسی' ? '' : it.sub,
            translator: it.translator || '',
            hasPersian: true,
            year: it.year,
            genre: category && !isSearch ? category : it.genre || 'رمان',
            rating: '',
            pages: it.pages || 0,
            total: 0,
            blurb: it.desc || '',
            why: 'یافت‌شده از منبع زندهٔ ویکی‌پدیای فارسی',
            poster: it.cover,
            url: it.url,
            source: 'ویکی‌پدیای فارسی',
          })
        }
      }
      if (faGb.status === 'fulfilled') {
        for (const it of faGb.value) {
          merged.push({
            title: it.title,
            originalTitle: '',
            kind: 'book',
            author: it.sub === 'نسخهٔ فارسی' ? '' : it.sub,
            hasPersian: true,
            year: it.year,
            genre: category && !isSearch ? category : it.genre || 'رمان',
            rating: '',
            pages: it.pages || 0,
            total: 0,
            blurb: it.desc || '',
            why: 'یافت‌شده از نسخهٔ فارسی Google Books',
            poster: it.cover,
            url: it.url,
            source: 'Google Books فارسی',
          })
        }
      }
      const deduped = dedupeMediaResults(merged)
      return mode === 'surprise' ? shuffle(deduped).slice(0, 2) : deduped.slice(0, 6)
    }

    const loadPersianMovies = async (): Promise<WebDiscoverItem[]> => {
      const mq =
        rawQuery.trim() ||
        (kind === 'series' ? 'سریال ایرانی برتر' : kind === 'anime' ? 'انیمیشن محبوب' : 'فیلم برگزیده اسکار')
      const hits = await searchPersianWikipediaMovies(mq, 8)
      const qClean = rawQuery.trim()
      const cleanHits = hits.filter((h) => {
        const t = h.title.trim()
        if (/^(فهرست|فیلم‌شناسی|ترانه‌شناسی|جوایز|بازیگران|موسیقی|شخصیت‌های)\s/.test(t)) return false
        if (qClean && /\([^)]+\)/.test(t) && t.includes(`(${qClean})`)) return false
        return true
      })
      const baseHits = cleanHits.length ? cleanHits : hits
      const filtered =
        kind === 'series'
          ? baseHits.filter((h) => h.kind === 'series' || /سریال/.test(h.desc || ''))
          : kind === 'movie'
            ? baseHits.filter((h) => h.kind !== 'series')
            : kind === 'anime'
              ? baseHits.filter((h) => h.genre === 'انیمیشن' || /انیمیشن|انیمه/.test(h.desc || ''))
              : baseHits
      const list = (filtered.length ? filtered : baseHits).map((it) => ({
        title: it.title,
        originalTitle: it.originalTitle || '',
        kind: (it.genre === 'انیمیشن' ? 'anime' : it.kind === 'series' ? 'series' : 'movie') as WebDiscoverItem['kind'],
        author: it.sub.replace(/\s*·\s*ویکی‌پدیای فارسی$/, ''),
        hasPersian: true,
        year: it.year,
        genre: it.genre || 'درام',
        rating: '',
        pages: 0,
        total: 0,
        blurb: it.desc || '',
        why: 'یافت‌شده از ویکی‌پدیای فارسی با عنوان شناخته‌شده در ایران',
        poster: it.cover,
        url: it.url,
        source: 'ویکی‌پدیای فارسی',
      }))
      return mode === 'surprise' ? shuffle(list).slice(0, 2) : list.slice(0, 5)
    }

    if (kind === 'book') {
      if (sourcePref === 'fa' || persianOnly) {
        const faList = await loadPersianBooks()
        const freshFa = filterExcludedItems(faList, excludeTitles)
        items = (freshFa.length ? freshFa : faList).slice(0, targetLimit)
      } else {
        const globalItems = await discoverBooksWeb(query, mode, mood, excludeTitles)
        if (mode === 'search' && isFaQuery) {
          const faItems = await loadPersianBooks()
          items = filterExcludedItems(dedupeMediaResults([...faItems, ...globalItems]), excludeTitles).slice(0, targetLimit)
        } else {
          items = globalItems
        }
      }
    } else if (sourcePref === 'fa') {
      const faItems = await loadPersianMovies().catch(() => [])
      items = faItems
      if (mode === 'search' && faItems.length < 6 && query) {
        const extra =
          kind === 'anime'
            ? await discoverAnimeWeb(query, mode, mood, excludeTitles).catch(() => [])
            : kind === 'series'
              ? await discoverSeriesWeb(query, mode, mood, excludeTitles).catch(() => [])
              : await discoverMoviesWeb(query, mode, mood, excludeTitles).catch(() => [])
        items = dedupeMediaResults([...faItems, ...extra]).slice(0, targetLimit)
      }
    } else if (kind === 'anime') {
      const [faRes, glRes] = await Promise.allSettled([
        mode === 'search' && isFaQuery ? loadPersianMovies() : Promise.resolve([]),
        discoverAnimeWeb(query, mode, mood, excludeTitles),
      ])
      const merged = dedupeMediaResults([
        ...(faRes.status === 'fulfilled' ? faRes.value : []),
        ...(glRes.status === 'fulfilled' ? glRes.value : []),
      ])
      const fresh = filterExcludedItems(merged, excludeTitles)
      items = (fresh.length ? fresh : merged).slice(0, targetLimit)
    } else if (kind === 'series') {
      const [faRes, glRes] = await Promise.allSettled([
        mode === 'search' && isFaQuery ? loadPersianMovies() : Promise.resolve([]),
        discoverSeriesWeb(query, mode, mood, excludeTitles),
      ])
      const merged = dedupeMediaResults([
        ...(faRes.status === 'fulfilled' ? faRes.value : []),
        ...(glRes.status === 'fulfilled' ? glRes.value : []),
      ])
      const fresh = filterExcludedItems(merged, excludeTitles)
      items = (fresh.length ? fresh : merged).slice(0, targetLimit)
    } else if (kind === 'movie') {
      const [faRes, glRes] = await Promise.allSettled([
        mode === 'search' && isFaQuery ? loadPersianMovies() : Promise.resolve([]),
        discoverMoviesWeb(query, mode, mood, excludeTitles),
      ])
      const merged = dedupeMediaResults([
        ...(faRes.status === 'fulfilled' ? faRes.value : []),
        ...(glRes.status === 'fulfilled' ? glRes.value : []),
      ])
      const fresh = filterExcludedItems(merged, excludeTitles)
      items = (fresh.length ? fresh : merged).slice(0, targetLimit)
    } else {
      const results = await Promise.allSettled([
        ...(mode === 'search' && isFaQuery ? [loadPersianMovies()] : []),
        discoverMoviesWeb(query, mode, mood, excludeTitles),
        discoverSeriesWeb(query, mode, mood, excludeTitles),
        discoverAnimeWeb(query, mode, mood, excludeTitles),
      ])
      const merged: WebDiscoverItem[] = []
      for (const r of results) {
        if (r.status === 'fulfilled') merged.push(...r.value)
      }
      const deduped = dedupeMediaResults(merged)
      const fresh = filterExcludedItems(deduped, excludeTitles)
      const pool = fresh.length ? fresh : deduped
      items = mode === 'surprise' ? shuffle(pool).slice(0, 3) : mode === 'search' ? pool.slice(0, targetLimit) : shuffle(pool).slice(0, targetLimit)
    }

    if (!items.length) {
      res.status(404).json({ error: 'نتیجه‌ای از جست‌وجوی اینترنتی پیدا نشد. عبارت یا دسته‌بندی دیگری را امتحان کن.' })
      return
    }

    // Auto-translate English blurbs (and English titles while keeping originalTitle) into smooth Persian!
    if (autoTranslate && getAiClient()) {
      const enIdx: number[] = []
      const toTrans: string[] = []
      items.forEach((it, idx) => {
        if (isMostlyEnglish(it.blurb || '')) {
          enIdx.push(idx)
          toTrans.push((it.blurb || '').slice(0, 260))
        }
      })
      if (toTrans.length) {
        const translated = await translateTextsWithAi(toTrans, 'fa')
        enIdx.forEach((origIdx, j) => {
          if (translated[j] && translated[j] !== toTrans[j]) {
            items[origIdx] = { ...items[origIdx], blurb: translated[j] }
          }
        })
      }
    }

    const sources: Array<{ url: string; title: string }> = []
    const seen = new Set<string>()
    for (const it of items) {
      if (it.url && !seen.has(it.url)) {
        seen.add(it.url)
        sources.push({ url: it.url, title: `${it.source}: ${it.title}` })
      }
    }

    res.json({
      items,
      translatedQuery: isFaQuery && query !== rawQuery ? query : undefined,
      rawText: '',
      sources: sources.slice(0, 8),
      engine: sourcePref === 'fa' ? 'fa' : 'web',
    })
  } catch (err) {
    console.error('[Web Discover error]', err)
    res.status(502).json({ error: 'اتصال به سرویس‌های جست‌وجوی اینترنتی برقرار نشد. دوباره تلاش کن.' })
  }
})

// ==================== DIET & RECIPES DISCOVERY (AI + TheMealDB) ====================
const DIET_AREA_MAP: Record<string, string> = {
  italy: 'Italian',
  japan: 'Japanese',
  mediterranean: 'Greek',
  mexiko: 'Mexican',
  persia: 'Turkish',
  france: 'French',
  india: 'Indian',
  korea: 'Korean',
  thailand: 'Thai',
  turkey: 'Turkish',
  spain: 'Spanish',
  china: 'Chinese',
  lebanon: 'Lebanese',
  usa: 'American',
}

function guessGroceryCategory(ing: string): 'خواربار' | 'پروتئین' | 'میوه و سبزیجات' | 'لبنیات' {
  const s = ing.toLowerCase()
  if (/chicken|beef|lamb|pork|salmon|tuna|shrimp|prawn|fish|turkey|egg|tofu|duck|steak|meat|مرغ|گوشت|ماهی|میگو|تخم|توفو|بوقلمون/.test(s)) {
    return 'پروتئین'
  }
  if (/milk|cheese|cream|yogurt|butter|feta|parmesan|mozzarella|ricotta|paneer|شیر|پنیر|خامه|ماست|کره/.test(s)) {
    return 'لبنیات'
  }
  if (/tomato|onion|garlic|lemon|lime|avocado|pepper|carrot|potato|spinach|lettuce|cucumber|mushroom|zucchini|broccoli|ginger|herb|basil|parsley|cilantro|گوجه|پیاز|سیر|لیمو|آووکادو|فلفل|هویج|سیب|اسفناج|کاهو|خیار|قارچ|کدو|کلم|زنجبیل|سبزی|ریحان|جعفری|گشنیز/.test(s)) {
    return 'میوه و سبزیجات'
  }
  return 'خواربار'
}

app.post('/api/diet/discover', async (req, res) => {
  const rawQuery = sanitizeText(req.body?.query, 200)
  const country = sanitizeText(req.body?.country, 40)
  const diet = sanitizeText(req.body?.diet, 40)
  const mode = req.body?.mode === 'ai' ? 'ai' : req.body?.mode === 'surprise' ? 'surprise' : 'web'
  const excludeTitles: string[] = Array.isArray(req.body?.excludeTitles)
    ? req.body.excludeTitles.slice(0, 60).map((t: unknown) => sanitizeText(t, 140)).filter(Boolean)
    : []

  const ai = getAiClient()

  // AI mode: structured Persian recipes with exact categorized ingredients
  if (mode === 'ai') {
    if (!ai) {
      res.status(503).json({
        error: 'کلید هوش مصنوعی (GEMINI_API_KEY) تنظیم نشده است. از جست‌وجوی اینترنتی استفاده کنید.',
        code: 'MISSING_KEY',
      })
      return
    }
    const excludeLine = excludeTitles.length ? `\nاین غذاها را تکرار نکن: ${excludeTitles.slice(0, 20).join('، ')}.` : ''
    const prompt = `۶ دستور غذای واقعی، خوشمزه و دقیق از سراسر جهان پیشنهاد بده:
- درخواست / موضوع: ${rawQuery || 'تنوع غذایی جذاب بین‌المللی'}
- کشور/منطقه: ${country && country !== 'all' ? country : 'متنوع از کشورهای مختلف'}
- نوع رژیم: ${diet && diet !== 'all' ? diet : 'ترکیبی از رژیمی، پروتئین بالا، گیاهی و سنتی'}
${excludeLine}

پاسخ را حتماً به‌صورت JSON معتبر به زبان فارسی و با این ساختار دقیق برگردان:
{
  "recipes": [
    {
      "id": "ai-unique-id",
      "title": "نام فارسی غذا",
      "originalTitle": "نام انگلیسی یا بومی غذا",
      "country": "italy | japan | mediterranean | mexiko | persia | france | india | korea | thailand | turkey | spain | china | lebanon | usa | vegan",
      "countryName": "نام کشور به فارسی",
      "diet": "keto | vegan | highprotein | lowcarb | traditional",
      "dietName": "برچسب رژیم به فارسی",
      "prepTime": 25,
      "cals": 420,
      "protein": 30,
      "emoji": "یک ایموجی مناسب",
      "desc": "توضیح کوتاه اشتهاآور (۱ تا ۲ جمله)",
      "ingredients": [
        { "name": "نام دقیق ماده اولیه", "amount": "مقدار دقیق (مثلاً ۲۰۰ گرم یا ۲ قاشق غذاخوری)", "category": "خواربار | پروتئین | میوه و سبزیجات | لبنیات" }
      ],
      "recipe": ["مرحله اول", "مرحله دوم", "مرحله سوم"]
    }
  ]
}`
    try {
      const interaction = await runAiInteraction(
        ai,
        {
          input: prompt,
          system_instruction: 'تو سرآشپز بین‌المللی و متخصص تغذیه هستی. همیشه مقادیر دقیق و واقعی برای لیست خرید ارائه کن. خروجی فقط JSON معتبر باشد.',
        },
        20000
      )
      const parsed = extractJsonObject(interaction.output_text || '')
      const rawRecipes = Array.isArray(parsed?.recipes) ? parsed.recipes : []
      const recipes = rawRecipes.map((r: Record<string, unknown>, i: number) => ({
        id: String(r.id || `ai-${Date.now()}-${i}`),
        title: String(r.title || '').trim(),
        originalTitle: String(r.originalTitle || '').trim(),
        country: String(r.country || 'vegan'),
        countryName: String(r.countryName || 'بین‌المللی'),
        diet: String(r.diet || 'traditional'),
        dietName: String(r.dietName || 'بین‌المللی'),
        prepTime: Number(r.prepTime) || 30,
        cals: Number(r.cals) || 400,
        protein: Number(r.protein) || 20,
        emoji: String(r.emoji || '🍽️'),
        desc: String(r.desc || '').trim(),
        source: 'هوش مصنوعی',
        ingredients: (Array.isArray(r.ingredients) ? r.ingredients : [])
          .map((ing: Record<string, unknown>) => ({
            name: String(ing.name || '').trim(),
            amount: String(ing.amount || 'به میزان لازم').trim(),
            category: ['خواربار', 'پروتئین', 'میوه و سبزیجات', 'لبنیات'].includes(String(ing.category))
              ? String(ing.category)
              : guessGroceryCategory(String(ing.name || '')),
          }))
          .filter((x) => x.name),
        recipe: (Array.isArray(r.recipe) ? r.recipe : []).map((s) => String(s || '').trim()).filter(Boolean),
      })).filter((r) => r.title && r.ingredients.length)
      res.json({ recipes, sources: extractCitations(interaction) })
      return
    } catch (err) {
      const mapped = mapAiError(err)
      console.error('[Diet AI error]', mapped.status, err)
      res.status(mapped.status).json({ error: mapped.message })
      return
    }
  }

  // Live internet mode via TheMealDB + automatic Persian translation
  try {
    const enQuery = rawQuery ? await resolveSearchQuery(rawQuery) : ''
    let rawMeals: Array<Record<string, string | null>> = []

    if (mode === 'surprise') {
      const picks = await Promise.allSettled(
        Array.from({ length: 6 }, () => fetchJsonWithTimeout('https://www.themealdb.com/api/json/v1/1/random.php', undefined, 5500))
      )
      for (const p of picks) {
        if (p.status === 'fulfilled') {
          const m = (p.value as { meals?: Array<Record<string, string | null>> })?.meals?.[0]
          if (m) rawMeals.push(m)
        }
      }
    } else if (enQuery) {
      const MEALDB_CATS = ['pasta', 'chicken', 'beef', 'seafood', 'dessert', 'vegetarian', 'vegan', 'breakfast', 'lamb', 'side', 'starter']
      const lowEn = enQuery.trim().toLowerCase()
      const catMatch = MEALDB_CATS.find((c) => lowEn === c || lowEn.includes(c))
      const [searchRes, catRes] = await Promise.allSettled([
        fetchJsonWithTimeout(
          `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(enQuery)}`,
          undefined,
          6500
        ) as Promise<{ meals?: Array<Record<string, string | null>> }>,
        catMatch
          ? (fetchJsonWithTimeout(
              `https://www.themealdb.com/api/json/v1/1/filter.php?c=${encodeURIComponent(catMatch[0].toUpperCase() + catMatch.slice(1))}`,
              undefined,
              6500
            ) as Promise<{ meals?: Array<{ idMeal: string }> }>)
          : Promise.resolve({ meals: [] as Array<{ idMeal: string }> }),
      ])
      const found = searchRes.status === 'fulfilled' ? searchRes.value?.meals || [] : []
      rawMeals = [...found]
      const seenIds = new Set(rawMeals.map((m) => m.idMeal).filter(Boolean))
      const extraIds = (catRes.status === 'fulfilled' ? catRes.value?.meals || [] : [])
        .map((x) => x.idMeal)
        .filter((id) => id && !seenIds.has(id))
      if (rawMeals.length < 6 && extraIds.length) {
        const need = Math.min(8, 8 - rawMeals.length)
        const details = await Promise.allSettled(
          shuffle(extraIds)
            .slice(0, need)
            .map((id) => fetchJsonWithTimeout(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${id}`, undefined, 5500))
        )
        for (const det of details) {
          if (det.status === 'fulfilled') {
            const m = (det.value as { meals?: Array<Record<string, string | null>> })?.meals?.[0]
            if (m && (!m.idMeal || !seenIds.has(m.idMeal))) {
              if (m.idMeal) seenIds.add(m.idMeal)
              rawMeals.push(m)
            }
          }
        }
      }
    } else if (country && country !== 'all' && DIET_AREA_MAP[country]) {
      const list = (await fetchJsonWithTimeout(
        `https://www.themealdb.com/api/json/v1/1/filter.php?a=${encodeURIComponent(DIET_AREA_MAP[country])}`,
        undefined,
        6500
      )) as { meals?: Array<{ idMeal: string }> }
      const ids = shuffle(list?.meals || []).slice(0, 8).map((x) => x.idMeal)
      const details = await Promise.allSettled(
        ids.map((id) => fetchJsonWithTimeout(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${id}`, undefined, 5500))
      )
      for (const det of details) {
        if (det.status === 'fulfilled') {
          const m = (det.value as { meals?: Array<Record<string, string | null>> })?.meals?.[0]
          if (m) rawMeals.push(m)
        }
      }
    } else {
      const term = diet === 'vegan' ? 'Vegetarian' : diet === 'keto' || diet === 'highprotein' ? 'Chicken' : 'Seafood'
      const list = (await fetchJsonWithTimeout(
        `https://www.themealdb.com/api/json/v1/1/filter.php?c=${encodeURIComponent(term)}`,
        undefined,
        6500
      )) as { meals?: Array<{ idMeal: string }> }
      const ids = shuffle(list?.meals || []).slice(0, 8).map((x) => x.idMeal)
      const details = await Promise.allSettled(
        ids.map((id) => fetchJsonWithTimeout(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${id}`, undefined, 5500))
      )
      for (const det of details) {
        if (det.status === 'fulfilled') {
          const m = (det.value as { meals?: Array<Record<string, string | null>> })?.meals?.[0]
          if (m) rawMeals.push(m)
        }
      }
    }

    const mapped = rawMeals.map((m) => {
      const ingredients: Array<{ name: string; amount: string; category: 'خواربار' | 'پروتئین' | 'میوه و سبزیجات' | 'لبنیات' }> = []
      for (let i = 1; i <= 20; i++) {
        const name = (m[`strIngredient${i}`] || '').trim()
        const amount = (m[`strMeasure${i}`] || '').trim()
        if (name) {
          ingredients.push({
            name,
            amount: amount || 'به میزان لازم',
            category: guessGroceryCategory(name),
          })
        }
      }
      const steps = String(m.strInstructions || '')
        .split(/\r?\n+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 8)
        .slice(0, 8)
      const catLow = String(m.strCategory || '').toLowerCase()
      const inferredDiet =
        catLow.includes('vegan') || catLow.includes('vegetarian')
          ? 'vegan'
          : catLow.includes('seafood') || catLow.includes('chicken') || catLow.includes('beef')
            ? 'highprotein'
            : 'traditional'
      return {
        id: 'mealdb-' + (m.idMeal || Math.random().toString(36).slice(2)),
        title: String(m.strMeal || '').trim(),
        originalTitle: String(m.strMeal || '').trim(),
        country: (country && country !== 'all' ? country : 'vegan'),
        countryName: String(m.strArea || 'بین‌المللی'),
        diet: inferredDiet,
        dietName: String(m.strCategory || 'بین‌المللی'),
        prepTime: 30,
        cals: 420,
        protein: inferredDiet === 'highprotein' ? 32 : 14,
        emoji: catLow.includes('dessert') ? '🍰' : catLow.includes('seafood') ? '🐟' : catLow.includes('vegetarian') ? '🥗' : catLow.includes('pasta') ? '🍝' : '🍲',
        desc: steps[0]?.slice(0, 180) || `${m.strArea || ''} · ${m.strCategory || ''}`,
        image: m.strMealThumb || undefined,
        url: m.strSource || m.strYoutube || undefined,
        source: 'TheMealDB زنده',
        ingredients,
        recipe: steps,
      }
    }).filter((r) => r.title && r.ingredients.length)

    const fresh = filterExcludedItems(mapped, excludeTitles).slice(0, 6)
    // Auto-translate titles, short descriptions, and unique ingredients in ONE fast Gemini call
    if (ai && fresh.length) {
      const titles = fresh.map((r) => r.title)
      const descs = fresh.map((r) => r.desc.slice(0, 140))
      const uniqIngs = Array.from(new Set(fresh.flatMap((r) => r.ingredients.map((i) => i.name)))).slice(0, 45)
      const combined = [...titles, ...descs, ...uniqIngs]
      const translatedAll = await translateTextsWithAi(combined, 'fa')
      const n = fresh.length
      fresh.forEach((r, idx) => {
        if (translatedAll[idx]) r.title = translatedAll[idx]
        if (translatedAll[n + idx]) r.desc = translatedAll[n + idx]
      })
      const map = new Map<string, string>()
      uniqIngs.forEach((orig, i) => {
        const tr = translatedAll[n * 2 + i]
        if (tr) map.set(orig, tr)
      })
      fresh.forEach((r) => {
        r.ingredients.forEach((ing) => {
          const tr = map.get(ing.name)
          if (tr) ing.name = tr
        })
      })
    }

    res.json({ recipes: fresh, translatedQuery: rawQuery && enQuery !== rawQuery ? enQuery : undefined })
  } catch (err) {
    console.error('[Diet Web error]', err)
    res.status(502).json({ error: 'ارتباط با پایگاه غذای جهانی برقرار نشد. دوباره تلاش کنید.' })
  }
})

app.post('/api/beauty/web', async (req, res) => {
  const query = sanitizeText(req.body?.query, 180)
  const originRaw = sanitizeText(req.body?.origin, 16)
  const origin: 'all' | 'iran' | 'intl' =
    originRaw === 'iran' ? 'iran' : originRaw === 'intl' ? 'intl' : 'all'
  const srcRaw = sanitizeText(req.body?.sourceFilter, 20)
  const validSources: BeautySearchSourceId[] = ['all', 'catalog', 'obf', 'wiki_fa', 'wiki_en', 'makeup', 'ai']
  const sourceFilter: BeautySearchSourceId = validSources.includes(srcRaw as BeautySearchSourceId)
    ? (srcRaw as BeautySearchSourceId)
    : 'all'
  const includeAi = req.body?.includeAi === true
  const autoAi = req.body?.includeAi !== false

  // 1) Curated catalog hits (works offline & instant in Persian!)
  const catalogItems: BeautySearchItem[] =
    sourceFilter === 'all' || sourceFilter === 'catalog'
      ? searchBeautyCatalog(query, origin, query ? 16 : 24).map((c) => ({
          name: c.name,
          brand: c.brand,
          cat: c.cat,
          skin: c.skin,
          actives: c.actives,
          howto: c.howto,
          origin: c.origin,
          src: `${BEAUTY_ORIGIN_LABEL[c.origin]} · ${BEAUTY_SOURCE_LABELS.catalog}`,
          sourceId: 'catalog',
        }))
      : []

  if (!query) {
    const deduped = dedupeAndFilterBeautyItems(catalogItems, origin, sourceFilter, 24)
    res.json({
      items: deduped,
      aiSummary: '',
      sources: [],
      sourceStats: computeBeautySourceStats(deduped),
      aiUsed: false,
    })
    return
  }

  const enQuery = hasPersian(query)
    ? (await resolveSearchQuery(query).catch(() => '')) || quickDictTranslateFaToEn(query) || query
    : query

  const obfItems: BeautySearchItem[] = []
  const makeupItems: BeautySearchItem[] = []
  const wikiFaItems: BeautySearchItem[] = []
  const wikiEnItems: BeautySearchItem[] = []
  const aiItems: BeautySearchItem[] = []
  const aiSources: BeautySourceCitation[] = []
  let aiSummary = ''
  let aiUsed = false
  let aiNote: string | undefined

  const needWeb = sourceFilter === 'all' || sourceFilter !== 'catalog'
  const tasks: Promise<void>[] = []

  // 2) Live Open Beauty Facts
  if (needWeb && (sourceFilter === 'all' || sourceFilter === 'obf') && (origin !== 'iran' || catalogItems.length < 4)) {
    tasks.push(
      (async () => {
        try {
          const data = (await fetchJsonWithTimeout(
            `https://world.openbeautyfacts.org/cgi/search.pl?search_simple=1&action=process&json=1&page_size=14&fields=code,product_name,brands,image_front_url,image_front_small_url,ingredients_text,categories&search_terms=${encodeURIComponent(enQuery)}`,
            undefined,
            7000
          )) as {
            products?: Array<{
              code?: string
              product_name?: string
              brands?: string
              image_front_url?: string
              image_front_small_url?: string
              ingredients_text?: string
              categories?: string
            }>
          }
          const rawWeb: BeautySearchItem[] = (data?.products || [])
            .filter((p) => p.product_name && !isForbiddenBrand(`${p.product_name} ${p.brands || ''}`))
            .slice(0, 12)
            .map((p) => ({
              name: String(p.product_name || '').trim(),
              brand: String(p.brands || '').split(',')[0].trim(),
              cat: String(p.categories || '').split(',')[0].trim(),
              skin: '',
              actives: String(p.ingredients_text || '').replace(/\s+/g, ' ').trim().slice(0, 240),
              howto: '',
              img: safeHttpsUrl(p.image_front_url || p.image_front_small_url),
              url: p.code ? `https://world.openbeautyfacts.org/product/${p.code}` : undefined,
              origin: 'intl',
              src: BEAUTY_SOURCE_LABELS.obf,
              sourceId: 'obf',
            }))

          const catsToTr = rawWeb.map((x) => x.cat || '')
          if (catsToTr.some((t) => isMostlyEnglish(t))) {
            const tr = await translateTextsWithAi(catsToTr, 'fa').catch(() => catsToTr)
            rawWeb.forEach((x, idx) => {
              if (tr[idx]) x.cat = tr[idx]
            })
          }
          obfItems.push(...rawWeb)
        } catch (err) {
          console.warn('[Beauty Web OBF]', (err as Error)?.message || err)
        }
      })()
    )
  }

  // 3) Makeup API (for lipstick/foundation/mascara/blush/etc. queries)
  const makeupType = matchMakeupProductType(query) || matchMakeupProductType(enQuery)
  if (
    needWeb &&
    (sourceFilter === 'all' || sourceFilter === 'makeup') &&
    origin !== 'iran' &&
    (makeupType || sourceFilter === 'makeup')
  ) {
    tasks.push(
      (async () => {
        try {
          const url = makeupType
            ? `https://makeup-api.herokuapp.com/api/v1/products.json?product_type=${encodeURIComponent(makeupType)}`
            : `https://makeup-api.herokuapp.com/api/v1/products.json?brand=${encodeURIComponent(enQuery.split(/\s+/)[0].toLowerCase())}`
          const data = (await fetchJsonWithTimeout(url, undefined, 6500)) as Array<{
            id?: number
            brand?: string
            name?: string
            product_type?: string
            description?: string
            image_link?: string
            api_featured_image?: string
            product_link?: string
          }>
          if (Array.isArray(data)) {
            const qToks = enQuery
              .toLowerCase()
              .split(/\s+/)
              .filter((t) => t.length >= 3)
            const filtered = data
              .filter((p) => p?.name && !isForbiddenBrand(`${p.name} ${p.brand || ''}`))
              .sort((a, b) => {
                const hayA = `${a.name} ${a.brand || ''}`.toLowerCase()
                const hayB = `${b.name} ${b.brand || ''}`.toLowerCase()
                const sA = qToks.reduce((acc, t) => acc + (hayA.includes(t) ? 1 : 0), 0)
                const sB = qToks.reduce((acc, t) => acc + (hayB.includes(t) ? 1 : 0), 0)
                return sB - sA
              })
              .slice(0, 6)
            for (const p of filtered) {
              const img = safeHttpsUrl(p.api_featured_image ? (p.api_featured_image.startsWith('//') ? `https:${p.api_featured_image}` : p.api_featured_image) : p.image_link)
              makeupItems.push({
                name: String(p.name || '').trim(),
                brand: String(p.brand || '').trim(),
                cat: String(p.product_type || 'آرایشی').replace(/_/g, ' '),
                skin: '',
                actives: String(p.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 220),
                howto: '',
                img,
                url: safeHttpsUrl(p.product_link),
                origin: 'intl',
                src: BEAUTY_SOURCE_LABELS.makeup,
                sourceId: 'makeup',
              })
            }
          }
        } catch (err) {
          console.warn('[Beauty Web MakeupAPI]', (err as Error)?.message || err)
        }
      })()
    )
  }

  // 4) Persian Wikipedia (for ingredients, skincare routines, Persian brands & dermatology)
  if (needWeb && (sourceFilter === 'all' || sourceFilter === 'wiki_fa')) {
    tasks.push(
      (async () => {
        try {
          const wikiFaUrl = `https://fa.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=4&prop=pageimages|extracts|info&inprop=url&exintro=1&explaintext=1&exchars=220&piprop=thumbnail&pithumbsize=320&gsrsearch=${encodeURIComponent(
            `${query} پوست OR آرایشی OR بهداشتی`
          )}`
          const data = (await fetchJsonWithTimeout(wikiFaUrl, undefined, 5500)) as {
            query?: {
              pages?: Record<
                string,
                { title?: string; extract?: string; fullurl?: string; thumbnail?: { source?: string } }
              >
            }
          }
          for (const p of Object.values(data?.query?.pages || {})) {
            if (!p.title || isForbiddenBrand(p.title)) continue
            wikiFaItems.push({
              name: String(p.title).trim(),
              brand: 'مرجع علمی فارسی',
              cat: 'اطلاعات پوستی',
              skin: '',
              actives: String(p.extract || '').replace(/\s+/g, ' ').trim().slice(0, 220),
              howto: '',
              img: safeHttpsUrl(p.thumbnail?.source),
              url: safeHttpsUrl(p.fullurl),
              origin: '',
              src: BEAUTY_SOURCE_LABELS.wiki_fa,
              sourceId: 'wiki_fa',
            })
          }
        } catch (err) {
          console.warn('[Beauty Web WikiFA]', (err as Error)?.message || err)
        }
      })()
    )
  }

  // 5) English Wikipedia (for international skincare brands & actives)
  if (needWeb && (sourceFilter === 'all' || sourceFilter === 'wiki_en') && origin !== 'iran') {
    tasks.push(
      (async () => {
        try {
          const wikiEnUrl = `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=4&prop=pageimages|extracts|info&inprop=url&exintro=1&explaintext=1&exchars=220&piprop=thumbnail&pithumbsize=320&gsrsearch=${encodeURIComponent(
            `${enQuery} skincare OR cosmetic OR dermatology`
          )}`
          const data = (await fetchJsonWithTimeout(wikiEnUrl, undefined, 5500)) as {
            query?: {
              pages?: Record<
                string,
                { title?: string; extract?: string; fullurl?: string; thumbnail?: { source?: string } }
              >
            }
          }
          for (const p of Object.values(data?.query?.pages || {})) {
            if (!p.title || isForbiddenBrand(p.title)) continue
            wikiEnItems.push({
              name: String(p.title).trim(),
              brand: 'مرجع علمی انگلیسی',
              cat: 'اطلاعات پوستی / برند',
              skin: '',
              actives: String(p.extract || '').replace(/\s+/g, ' ').trim().slice(0, 220),
              howto: '',
              img: safeHttpsUrl(p.thumbnail?.source),
              url: safeHttpsUrl(p.fullurl),
              origin: 'intl',
              src: BEAUTY_SOURCE_LABELS.wiki_en,
              sourceId: 'wiki_en',
            })
          }
        } catch (err) {
          console.warn('[Beauty Web WikiEN]', (err as Error)?.message || err)
        }
      })()
    )
  }

  // Run fast DB/web sources first
  await Promise.allSettled(tasks)

  // 6) Gemini AI + Google Search Grounding (always on explicit request, or auto when sparse)
  const dbCount = catalogItems.length + obfItems.length + makeupItems.length
  const shouldRunAi =
    (sourceFilter === 'ai' || sourceFilter === 'all') && (includeAi || (autoAi && dbCount < 4))

  if (shouldRunAi) {
    const ai = getAiClient()
    if (!ai) {
      aiNote = 'کلید هوش مصنوعی (GEMINI_API_KEY) روی سرور تنظیم نشده است؛ نتایج فقط از بانک تخصصی و منابع وب باز نمایش داده شدند.'
    } else {
      try {
        aiUsed = true
        const originHint =
          origin === 'iran'
            ? 'فقط برندهای معتبر داروخانه‌ای ایرانی (مانند لافارر، پرایم، تراست، سینره، آردن، هیدرودرم، ویتالایر، الارو، شون، نئودرم، پرودرما، درمالیفت، ساین اسکین، فولیکا، سریتا) معرفی کن.'
            : origin === 'intl'
              ? 'فقط برندهای معتبر بین‌المللی که در بازار ایران در دسترس هستند (مثل Beauty of Joseon, Anua, COSRX, SKIN1004, Round Lab, Torriden, AXIS-Y, CeraVe, La Roche-Posay, Avène, Eucerin, Bioderma, SVR, ISDIN, Vichy) معرفی کن.'
              : 'ترکیب دقیق از برندهای معتبر ایرانی داروخانه‌ای و برندهای کره‌ای/اروپایی موجود در ایران معرفی کن.'

        const prompt = `تو متخصص جست‌وجوی علمی محصولات پوستی و مراقبت مو هستی. با استفاده از جست‌وجوی وب گوگل، برای عبارت «${query}» تا ۶ محصول واقعی، معتبر و موجود در بازار پیدا کن.
قوانین قطعی:
- هرگز و تحت هیچ شرایطی برند The Ordinary (دی اوردینری) را نیاور!
- فقط از الفبای فارسی و انگلیسی استفاده کن (بدون هیچ حرف چینی، ژاپنی یا کره‌ای).
- ${originHint}
- فقط JSON معتبر با ساختار زیر برگردان (بدون توضیح اضافی خارج از JSON):
{
  "summary": "جمع‌بندی کوتاه و کاربردی فارسی دربارهٔ این دسته/جست‌وجو و بهترین انتخاب‌ها (۱ تا ۳ جمله)",
  "products": [
    {
      "name": "نام کامل و دقیق محصول",
      "brand": "برند",
      "origin": "iran یا intl",
      "cat": "دسته (سرم، ضدآفتاب، شوینده، مرطوب‌کننده، ضدجوش، تونر، پاک‌کننده، مراقبت مو، آرایشی)",
      "skin": "نوع پوست مناسب",
      "actives": "مواد فعال کلیدی",
      "howto": "طرز استفاده کوتاه",
      "why": "چرا این محصول مناسب جست‌وجو است",
      "url": "لینک https صفحه معتبر محصول اگر یافت شد"
    }
  ]
}`
        let interaction: { output_text?: string; steps?: unknown[] } | null = null
        let groundedOk = false
        try {
          interaction = await Promise.race([
            ai.interactions.create({
              model: FAST_MODEL,
              input: prompt,
              tools: [{ type: 'google_search' }],
              store: false,
            } as never) as Promise<{ output_text?: string; steps?: unknown[] }>,
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('Grounded AI timeout after 6000ms')), 6000)
            ),
          ])
          groundedOk = true
        } catch (groundErr) {
          console.warn('[Beauty Web AI grounded fallback]', (groundErr as Error)?.message || groundErr)
          interaction = await Promise.race([
            ai.interactions.create({
              model: FAST_MODEL,
              input: prompt.replace('با استفاده از جست‌وجوی وب گوگل،', 'بر اساس دانش دقیق درماتولوژی،'),
              store: false,
            } as never) as Promise<{ output_text?: string; steps?: unknown[] }>,
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('Direct AI timeout after 14000ms')), 14000)
            ),
          ])
        }
        const citations = extractCitations(interaction)
        aiSources.push(
          ...citations
            .map((c) => ({ url: safeHttpsUrl(c.url) || '', title: c.title }))
            .filter((c) => c.url && !isForbiddenBrand(`${c.title} ${c.url}`))
            .slice(0, 8)
        )
        const rawText = (interaction.output_text || '').trim()
        const parsed = extractJsonObject(rawText)
        if (parsed?.summary && typeof parsed.summary === 'string') {
          aiSummary = parsed.summary.trim()
        }
        const prods = Array.isArray(parsed?.products) ? parsed.products : []
        const aiLabel = groundedOk && aiSources.length > 0 ? BEAUTY_SOURCE_LABELS.ai : 'هوش مصنوعی'
        for (const raw of prods) {
          const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
          const name = String(p.name || '').trim()
          const brand = String(p.brand || '').trim()
          if (!name || isForbiddenBrand(`${name} ${brand}`)) continue
          const pOrigin = String(p.origin || '').trim() === 'iran' ? 'iran' : String(p.origin || '').trim() === 'intl' ? 'intl' : origin === 'all' ? '' : origin
          aiItems.push({
            name,
            brand,
            cat: String(p.cat || '').trim(),
            skin: String(p.skin || '').trim(),
            actives: String(p.actives || '').trim(),
            howto: String(p.howto || '').trim(),
            why: String(p.why || '').trim(),
            url: safeHttpsUrl(typeof p.url === 'string' ? p.url : undefined),
            origin: pOrigin,
            src: aiLabel,
            sourceId: 'ai',
            aiPowered: true,
          })
        }
        if (!aiItems.length && !aiSummary && rawText && !rawText.startsWith('{')) {
          aiSummary = rawText.slice(0, 420)
        }
      } catch (err) {
        const mapped = mapAiError(err)
        aiNote = mapped.message
        console.warn('[Beauty Web AI]', mapped.status, (err as Error)?.message || err)
      }
    }
  }

  // Prioritize AI hits right alongside catalog when user explicitly asked for AI, otherwise catalog -> AI -> OBF -> Makeup -> Wiki
  const mergedRaw = includeAi
    ? [...aiItems, ...catalogItems, ...obfItems, ...makeupItems, ...wikiFaItems, ...wikiEnItems]
    : [...catalogItems, ...aiItems, ...obfItems, ...makeupItems, ...wikiFaItems, ...wikiEnItems]

  const allDeduped = dedupeAndFilterBeautyItems(mergedRaw, origin, 'all', 36)
  const sourceStats = computeBeautySourceStats(allDeduped)
  const filteredItems =
    sourceFilter === 'all'
      ? allDeduped.slice(0, 28)
      : dedupeAndFilterBeautyItems(mergedRaw, origin, sourceFilter, 24)

  res.json({
    items: filteredItems,
    aiSummary,
    sources: aiSources,
    sourceStats,
    aiUsed,
    aiNote,
    translatedQuery: hasPersian(query) && enQuery !== query ? enQuery : undefined,
  })
})

function isPrivateOrBlockedIp(ip: string): boolean {
  const cleaned = ip.replace(/^::ffff:/i, '').toLowerCase()
  if (cleaned === '::1' || cleaned === '0.0.0.0' || cleaned.startsWith('fe80:') || cleaned.startsWith('fc') || cleaned.startsWith('fd')) {
    return true
  }
  const v4 = net.isIPv4(cleaned)
  if (v4) {
    const parts = cleaned.split('.').map(Number)
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true
    if (parts[0] === 169 && parts[1] === 254) return true
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true
    if (parts[0] === 192 && parts[1] === 168) return true
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true
  }
  return false
}

async function assertSafePublicHttpsUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl)
  if (parsed.protocol !== 'https:') throw new Error('Only HTTPS URLs allowed')
  const host = parsed.hostname.toLowerCase()
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Blocked internal host')
  }
  if (net.isIP(host)) {
    if (isPrivateOrBlockedIp(host)) throw new Error('Blocked private IP')
    return parsed
  }
  const addrs = await dns.lookup(host, { all: true }).catch(() => [])
  if (!addrs.length) throw new Error('Unresolvable host')
  for (const a of addrs) {
    if (isPrivateOrBlockedIp(a.address)) throw new Error('Blocked resolved private IP')
  }
  return parsed
}

function buildBeautyImageSearchQuery(name: string, brand: string, cat: string): string {
  const raw = `${brand} ${name}`.trim() || cat.trim()
  const dict: Array<[RegExp, string]> = [
    [/بیوتی آو جوسان|beauty of joseon/gi, 'Beauty of Joseon'],
    [/مدیکیوب|medicube/gi, 'Medicube'],
    [/ویتالایر|vitalayer/gi, 'Vitalayer'],
    [/لافارر|lafarrerr/gi, 'Lafarrerr'],
    [/سبوما|sebuma/gi, 'Sebuma'],
    [/سینره|cinere/gi, 'Cinere'],
    [/هیدرودرم|hydroderm/gi, 'Hydroderm'],
    [/آردن|ardene/gi, 'Ardene'],
    [/پرایم|prime/gi, 'Prime'],
    [/آنوآ|anua/gi, 'Anua'],
    [/کوزرکس|کاسرکس|cosrx/gi, 'COSRX'],
    [/لاروش پوزای|la roche/gi, 'La Roche Posay'],
    [/سراوی|cerave/gi, 'CeraVe'],
    [/ضدآفتاب|ضد آفتاب/gi, 'sunscreen'],
    [/نیاسینامید/gi, 'niacinamide'],
    [/هیالورونیک اسید|هیالورونیک/gi, 'hyaluronic acid'],
    [/ترانکسامیک اسید|ترانکسامیک/gi, 'tranexamic acid'],
    [/سالیسیلیک اسید|سالیسیلیک/gi, 'salicylic acid'],
    [/گلیکولیک اسید|گلیکولیک/gi, 'glycolic acid'],
    [/آزلائیک اسید|آزلائیک/gi, 'azelaic acid'],
    [/رتینول/gi, 'retinol'],
    [/آداپالین/gi, 'adapalene'],
    [/اوره/gi, 'urea'],
    [/میسلار واتر|میسلار/gi, 'micellar water'],
    [/مرطوب‌کننده|مرطوب کننده/gi, 'moisturizer cream'],
    [/ضدجوش|آکنه/gi, 'acne'],
    [/سرم/gi, 'serum'],
    [/تونر/gi, 'toner'],
    [/کرم/gi, 'cream'],
    [/اسپری/gi, 'spray'],
    [/شوینده|فوم/gi, 'cleanser'],
  ]
  let translated = raw
  for (const [rx, en] of dict) {
    translated = translated.replace(rx, ` ${en} `)
  }
  const asciiWords = translated
    .replace(/[^\x20-\x7E]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return asciiWords.length >= 3 ? asciiWords : raw
}

function extractMetaImage(html: string, baseUrl: string): string | null {
  const head = html.slice(0, 90000)
  const patterns = [
    /<meta[^>]+(?:property|name)=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']og:image(?::secure_url)?["']/i,
    /<meta[^>]+(?:property|name)=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']twitter:image["']/i,
  ]
  for (const rx of patterns) {
    const m = head.match(rx)
    if (m?.[1]) {
      try {
        const resolved = new URL(m[1].trim(), baseUrl)
        if (resolved.protocol === 'https:') return resolved.toString()
        if (resolved.protocol === 'http:') return resolved.toString().replace(/^http:\/\//i, 'https://')
      } catch {}
    }
  }
  return null
}

app.post('/api/beauty/academy-lesson', async (req, res) => {
  const ai = getAiClient()
  if (!ai) {
    res.status(503).json({
      error: 'کلید هوش مصنوعی (GEMINI_API_KEY) در تنظیمات سرور تنظیم نشده است.',
      code: 'MISSING_KEY',
    })
    return
  }

  const topic = sanitizeText(req.body?.topic, 300)
  const category = sanitizeText(req.body?.category, 80)
  if (!topic) {
    res.status(400).json({ error: 'لطفاً موضوع یا عنوان درس زیبایی را وارد کنید.' })
    return
  }

  const prompt = `یک ماژول آموزشی بالینی، ساختاریافته و کاربردی به زبان فارسی برای «کتابخانه آموزش تزریق و آکادمی زیبایی» دکتر رویا (پزشک عمومی) بنویس.
موضوع درس: «${topic}»
${category ? `دسته‌بندی پیشنهادی: ${category}` : ''}

فقط یک شیء JSON معتبر بدون متن اضافه با این ساختار دقیق برگردان:
{
  "title": "عنوان دقیق و حرفه‌ای درس به فارسی",
  "en": "Concise English medical title",
  "category": "${category || 'یکی از دسته‌ها: آناتومی و ایمنی | فیلر و MD Codes | نوروتوکسین و بوتاکس | مزوتراپی، مزوژل و PRP | لیزر و دستگاه‌ها | پوست‌شناسی و سرم‌ها | مراقبت مو و پوست سر | مدیریت کلینیک'}",
  "focus": "خلاصه هدف بالینی، عمق/لایه بافتی یا مکانیسم اثر (۲ جمله کوتاه و دقیق)",
  "pearls": [
    "نکته کلیدی بالینی ۱ (عملی، ایمن و مبتنی بر شواهد)",
    "نکته کلیدی بالینی ۲",
    "نکته کلیدی بالینی ۳",
    "نکته کلیدی بالینی ۴"
  ],
  "dangerZones": [
    "هشدار آناتومیک یا تداخل / ناحیه پرخطر ۱",
    "هشدار یا پروتکل عوارض ۲"
  ],
  "references": [
    "نام گایدلاین یا منبع معتبر"
  ]
}`

  try {
    const interaction = await runAiInteraction(
      ai,
      {
        input: prompt,
        system_instruction:
          'تو استاد پزشکی زیبایی، درماتولوژی و آناتومی بالینی هستی. مطالب را دقیق، مستند، خلاصه و به‌دور از اغراق تجاری بنویس. اگر بحث مراقبت پوست است هرگز The Ordinary پیشنهاد نده.',
      },
      20000
    )
    const parsed = extractJsonObject(interaction.output_text || '')
    const title = String(parsed?.title || topic).trim()
    const pearls = Array.isArray(parsed?.pearls)
      ? parsed!.pearls.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, 8)
      : []
    const dangerZones = Array.isArray(parsed?.dangerZones)
      ? parsed!.dangerZones.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, 4)
      : []
    const references = Array.isArray(parsed?.references)
      ? parsed!.references.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, 4)
      : []

    res.json({
      lesson: {
        title,
        en: String(parsed?.en || '').trim(),
        category: String(parsed?.category || category || 'آناتومی و ایمنی').trim(),
        focus: String(parsed?.focus || '').trim(),
        pearls,
        dangerZones,
        references,
        source: 'ai',
      },
    })
  } catch (err: unknown) {
    const mapped = mapAiError(err)
    console.error('[Academy Lesson AI error]', mapped.status, err)
    res.status(mapped.status).json({ error: mapped.message })
  }
})

app.post('/api/beauty/image', async (req, res) => {
  const name = sanitizeText(req.body?.name, 140)
  const brand = sanitizeText(req.body?.brand, 80)
  const cat = sanitizeText(req.body?.cat, 60)
  const rawQuery = [brand, name].filter(Boolean).join(' ').trim() || cat
  if (!rawQuery || isForbiddenBrand(rawQuery)) {
    res.status(400).json({ error: 'نام محصول معتبر نیست.' })
    return
  }

  const enQuery = buildBeautyImageSearchQuery(name, brand, cat)
  const candidates: Array<{ url: string; title: string; source: string }> = []

  // 1) Open Beauty Facts
  try {
    const obfUrl = `https://world.openbeautyfacts.org/cgi/search.pl?search_simple=1&action=process&json=1&page_size=10&fields=product_name,brands,image_front_url,image_front_small_url&search_terms=${encodeURIComponent(
      enQuery
    )}`
    const obfData = (await fetchJsonWithTimeout(obfUrl, undefined, 6500)) as {
      products?: Array<{ product_name?: string; brands?: string; image_front_url?: string; image_front_small_url?: string }>
    }
    for (const p of obfData.products || []) {
      const img = (p.image_front_url || p.image_front_small_url || '').replace(/^http:\/\//i, 'https://').trim()
      if (!img || isForbiddenBrand(`${p.product_name || ''} ${p.brands || ''}`)) continue
      candidates.push({
        url: img,
        title: [p.brands, p.product_name].filter(Boolean).join(' — ') || rawQuery,
        source: 'Open Beauty Facts',
      })
    }
  } catch {}

  // 2) Wikipedia / Wikimedia PageImages
  if (candidates.length < 4) {
    try {
      const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=5&prop=pageimages&piprop=thumbnail&pithumbsize=500&gsrsearch=${encodeURIComponent(
        `${enQuery} skincare`
      )}`
      const wikiData = (await fetchJsonWithTimeout(wikiUrl, undefined, 5500)) as {
        query?: { pages?: Record<string, { title?: string; thumbnail?: { source?: string } }> }
      }
      for (const p of Object.values(wikiData.query?.pages || {})) {
        const img = (p.thumbnail?.source || '').replace(/^http:\/\//i, 'https://').trim()
        if (!img || isForbiddenBrand(p.title || '')) continue
        candidates.push({
          url: img,
          title: String(p.title || rawQuery),
          source: 'Wikipedia',
        })
      }
    } catch {}
  }

  // 3) Grounded web search via Gemini to discover official product pages & og:image (helps Iranian pharmacy products too)
  if (candidates.length < 3) {
    const ai = getAiClient()
    if (ai) {
      try {
        const interaction = await runAiInteraction(
          ai,
          {
            input: `Find official product page links for the skincare/cosmetic product: "${rawQuery}" (English keywords: "${enQuery}"). Return a brief summary of matching product names.`,
            tools: [{ type: 'google_search' }],
          },
          10000
        )
        const citations = extractCitations(interaction).slice(0, 4)
        await Promise.allSettled(
          citations.map(async (c) => {
            try {
              const safePage = await assertSafePublicHttpsUrl(c.url)
              const pageRes = await fetch(safePage.toString(), {
                headers: { 'User-Agent': 'Mozilla/5.0 (compatible; LUNAR/1.0)', Accept: 'text/html' },
                redirect: 'error',
                signal: AbortSignal.timeout(4500),
              })
              if (!pageRes.ok) return
              const ct = pageRes.headers.get('content-type') || ''
              if (!ct.includes('text/html')) return
              const html = await pageRes.text()
              const og = extractMetaImage(html, safePage.toString())
              if (og && !isForbiddenBrand(og)) {
                candidates.push({
                  url: og,
                  title: c.title || rawQuery,
                  source: 'جست‌وجوی وب',
                })
              }
            } catch {}
          })
        )
      } catch {}
    }
  }

  const seen = new Set<string>()
  const deduped = candidates.filter((c) => {
    if (!c.url || seen.has(c.url) || isForbiddenBrand(`${c.title} ${c.url}`)) return false
    seen.add(c.url)
    return true
  })

  res.json({ candidates: deduped.slice(0, 8) })
})

app.get('/api/beauty/image-proxy', async (req, res) => {
  const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : ''
  if (!rawUrl) {
    res.status(400).json({ error: 'Missing url' })
    return
  }
  try {
    const target = await assertSafePublicHttpsUrl(rawUrl)
    const upstream = await fetch(target.toString(), {
      headers: { 'User-Agent': 'LUNAR-BeautyStudio/1.0', Accept: 'image/*' },
      redirect: 'error',
      signal: AbortSignal.timeout(7000),
    })
    if (!upstream.ok) {
      res.status(404).end()
      return
    }
    const ct = (upstream.headers.get('content-type') || '').toLowerCase()
    if (!ct.startsWith('image/')) {
      res.status(415).end()
      return
    }
    const buf = Buffer.from(await upstream.arrayBuffer())
    if (buf.length === 0 || buf.length > 4 * 1024 * 1024) {
      res.status(413).end()
      return
    }
    res.setHeader('Content-Type', ct.split(';')[0])
    res.setHeader('Cache-Control', 'public, max-age=86400')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.send(buf)
  } catch {
    res.status(400).end()
  }
})

const WARDROBE_ANALYZE_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string', description: 'نام کوتاه و دقیق لباس به فارسی (مثلاً: کت بلیزر مشکی کمرکرستی)' },
    cat: { type: 'string', enum: ['top', 'bottom', 'dress', 'outer', 'shoes', 'bag', 'acc'] },
    color: { type: 'string', description: 'رنگ اصلی به فارسی (مثلاً: مشکی، بژ / کرم، سفید / شیری، زرشکی / شرابی، سرمه‌ای، طوسی / نوک‌مدادی، قهوه‌ای / شکلاتی، زمردی / سبز یشمی، بنفش / یاسی، صورتی / رز، آبی جین، طلایی / شتری)' },
    season: { type: 'string', enum: ['all', 'spring', 'summer', 'autumn', 'winter'] },
    occasion: { type: 'string', description: 'مناسبت مثل روزمره و کژوال، بیمارستان و شیفت، کلینیک زیبایی (شیک)، دانشگاه و ارائه، دارک آکادمیا، مهمانی و رسمی، ورزش و پیاده‌روی، سفر' },
    brand: { type: 'string', description: 'برند در صورت تشخیص یا خالی' },
    notes: { type: 'string', description: 'توضیح جنس، برش و یک پیشنهاد ست‌کردن کوتاه به فارسی' },
  },
  required: ['name', 'cat', 'color', 'season', 'occasion', 'notes'],
}

app.post('/api/wardrobe/analyze', async (req, res) => {
  const ai = getAiClient()
  if (!ai) {
    res.status(503).json({
      error: 'کلید هوش مصنوعی (GEMINI_API_KEY) تنظیم نشده است. برای تحلیل خودکار عکس لباس، کلید را در Settings > Secrets بررسی کنید.',
      code: 'MISSING_KEY',
    })
    return
  }

  const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : ''
  const mimeTypeRaw = sanitizeText(req.body?.mimeType, 40).toLowerCase()
  const mimeType = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(mimeTypeRaw)
    ? mimeTypeRaw
    : 'image/jpeg'
  const hint = sanitizeText(req.body?.hint, 200)

  if (!imageBase64 || imageBase64.length > 3_500_000) {
    res.status(400).json({ error: 'عکس معتبر برای تحلیل ارسال نشد.' })
    return
  }

  const prompt = `این عکس یک آیتم پوشاک از کمد لباس دکتر رویا است.${hint ? ` راهنمای کاربر: «${hint}».` : ''}
لطفاً لباس را دقیق بررسی کن و اطلاعاتش را به فارسی شیک و دقیق تشخیص بده:
- cat باید یکی از این موارد باشد:
  top (بالاتنه/شومیز/تی‌شرت/بافت)، bottom (شلوار/دامن)، dress (پیراهن/سرهمی/ست یکسره)، outer (مانتو/کت/بارانی/پالتو)، shoes (کفش/بوت/کتانی)، bag (کیف)، acc (شال/روسری/کمربند/عینک/اکسسوری).
- season یکی از all، spring، summer، autumn، winter.
- در notes جنس/فرم و ۲ ایدهٔ کوتاه برای ست‌کردن بنویس.`

  try {
    const interaction = await runAiInteraction(
      ai,
      {
        input: [
          { type: 'image', mime_type: mimeType, data: imageBase64 },
          { type: 'text', text: prompt },
        ],
        system_instruction: 'تو استایلیست دقیق و چشم‌تیزبین مد و لباس هستی. فقط مشخصات واقعی دیده‌شده در تصویر را برگردان.',
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: WARDROBE_ANALYZE_SCHEMA,
        },
      },
      22000
    )

    const parsed = extractJsonObject(interaction.output_text || '')
    if (!parsed) {
      res.status(502).json({ error: 'پاسخ تحلیل عکس خوانا نبود. دوباره تلاش کنید.' })
      return
    }

    const catRaw = String(parsed.cat || 'top')
    const seasonRaw = String(parsed.season || 'all')
    res.json({
      name: String(parsed.name || 'لباس جدید').trim().slice(0, 80),
      cat: ['top', 'bottom', 'dress', 'outer', 'shoes', 'bag', 'acc'].includes(catRaw) ? catRaw : 'top',
      color: String(parsed.color || 'مشکی').trim().slice(0, 40),
      season: ['all', 'spring', 'summer', 'autumn', 'winter'].includes(seasonRaw) ? seasonRaw : 'all',
      occasion: String(parsed.occasion || 'روزمره و کژوال').trim().slice(0, 60),
      brand: String(parsed.brand || '').trim().slice(0, 40),
      notes: String(parsed.notes || '').trim().slice(0, 260),
    })
  } catch (err: unknown) {
    const mapped = mapAiError(err)
    console.error('[Wardrobe Analyze error]', mapped.status, err)
    res.status(mapped.status).json({ error: mapped.message })
  }
})

app.post('/api/wardrobe/search', async (req, res) => {
  const ai = getAiClient()
  if (!ai) {
    res.status(503).json({
      error: 'کلید هوش مصنوعی (GEMINI_API_KEY) تنظیم نشده است. برای سرچ زندهٔ اینترنت در مد و استایل، کلید را در Settings > Secrets فعال کنید.',
      code: 'MISSING_KEY',
    })
    return
  }

  const query = sanitizeText(req.body?.query, 280)
  const season = sanitizeText(req.body?.season, 40)
  const occasion = sanitizeText(req.body?.occasion, 60)

  if (!query) {
    res.status(400).json({ error: 'لطفاً موضوع، رنگ، سبک یا آیتم مورد نظرت را برای جست‌وجو بنویس.' })
    return
  }

  const prompt = `با جست‌وجوی واقعی اینترنت دربارهٔ مد، ترندها، ترکیب رنگ و ایده‌های استایل برای موضوع زیر اطلاعات کاربردی پیدا کن:
موضوع: «${query}»${season ? ` | فصل: ${season}` : ''}${occasion ? ` | موقعیت: ${occasion}` : ''}

پاسخ را حتماً به‌صورت یک شیء JSON معتبر بدون متن اضافه به زبان فارسی برگردان:
{
  "summary": "جمع‌بندی الهام‌بخش، ترند روز و نکات کلیدی تناسب اندام/رنگ برای قد ۱۶۴ سانتی‌متر (۲ تا ۳ جمله)",
  "ideas": [
    {
      "title": "نام آیتم یا عنوان ایدهٔ استایل",
      "cat": "top | bottom | dress | outer | shoes | bag | acc",
      "color": "رنگ پیشنهادی مثل بژ / کرم یا زرشکی / شرابی یا مشکی",
      "occasion": "موقعیت مناسب",
      "season": "all | spring | summer | autumn | winter",
      "description": "توضیح برش، پارچه و دلیل جذابیت در استایل (۱ تا ۲ جمله)",
      "pairingTip": "با چه آیتم‌هایی و چه اکسسوری/کفشی زیباتر ست می‌شود"
    }
  ]
}
حداکثر ۵ ایدهٔ متنوع و واقعی پیشنهاد بده.`

  try {
    const interaction = await runAiInteraction(
      ai,
      {
        input: prompt,
        system_instruction:
          'تو مشاور مد و استایل شخصی دکتر رویا (پزشک عمومی و فعال حوزهٔ زیبایی، علاقه‌مند به استایل شیک، مینیمال و Dark Academia، با پوشش لایه‌ای و مانتو/کت در ایران یا استایل بین‌المللی برای کنفرانس و سفر) هستی. ترندهای معتبر، ترکیب رنگ‌های شیک و آیتم‌های کپسولی کاربردی را فقط با JSON معتبر معرفی کن.',
      },
      20000
    )

    const sources = extractCitations(interaction)
    const raw = (interaction.output_text || '').trim()
    const parsed = extractJsonObject(raw)
    const rawIdeas = Array.isArray(parsed?.ideas) ? parsed.ideas : []
    const ideas = rawIdeas.slice(0, 6).map((row: unknown) => {
      const it = (row && typeof row === 'object' ? row : {}) as Record<string, unknown>
      const catRaw = String(it.cat || 'outer')
      const seasonRaw = String(it.season || 'all')
      return {
        title: String(it.title || '').trim(),
        cat: ['top', 'bottom', 'dress', 'outer', 'shoes', 'bag', 'acc'].includes(catRaw) ? catRaw : 'outer',
        color: String(it.color || 'مشکی').trim(),
        occasion: String(it.occasion || occasion || 'روزمره و کژوال').trim(),
        season: ['all', 'spring', 'summer', 'autumn', 'winter'].includes(seasonRaw) ? seasonRaw : 'all',
        description: String(it.description || '').trim(),
        pairingTip: String(it.pairingTip || '').trim(),
      }
    }).filter((x) => x.title.length > 0)

    res.json({
      summary: String(parsed?.summary || '').trim(),
      ideas,
      rawText: ideas.length ? '' : raw,
      sources,
    })
  } catch (err: unknown) {
    const mapped = mapAiError(err)
    console.error('[Wardrobe Search error]', mapped.status, err)
    res.status(mapped.status).json({ error: mapped.message })
  }
})

const WARDROBE_STYLIST_SCHEMA = {
  type: 'object',
  properties: {
    reply: { type: 'string', description: 'پاسخ گرم، تخصصی و شیک استایلیست به فارسی' },
    outfitName: { type: 'string', description: 'نام پیشنهادی جذاب برای این ست' },
    occasion: { type: 'string', description: 'مناسبت مثل روزمره و کژوال، کلینیک زیبایی (شیک)، بیمارستان و شیفت، دانشگاه و ارائه، دارک آکادمیا، مهمانی و رسمی، ورزش و پیاده‌روی، سفر' },
    recommendedItemIds: {
      type: 'array',
      items: { type: 'string' },
      description: 'فقط شناسه‌های واقعی (id) از کمد لباس کاربر که برای این ست انتخاب شده‌اند',
    },
    stylingTips: {
      type: 'array',
      items: { type: 'string' },
      description: '۲ تا ۴ نکتهٔ کوتاه دربارهٔ تناسب رنگ، آرایش/مو یا جزئیات ست‌کردن',
    },
    missingPieceSuggestion: { type: 'string', description: 'اگر کمد برای این ست یک قطعه کم دارد، یک پیشنهاد دقیق و غیرتکراری بنویس' },
  },
  required: ['reply', 'recommendedItemIds', 'stylingTips'],
}

app.post('/api/wardrobe/stylist', async (req, res) => {
  const ai = getAiClient()
  if (!ai) {
    res.status(503).json({
      error: 'کلید هوش مصنوعی (GEMINI_API_KEY) تنظیم نشده است. برای گفت‌وگو با دستیار استایلیست، کلید را در Settings > Secrets بررسی کنید.',
      code: 'MISSING_KEY',
    })
    return
  }

  const message = sanitizeText(req.body?.message, 1500)
  const occasion = sanitizeText(req.body?.occasion, 80)
  const weather = sanitizeText(req.body?.weather, 80)
  const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 45) : []
  const validIds = new Set(
    items
      .filter((x: unknown): x is { id: string } => Boolean(x && typeof x === 'object' && typeof (x as { id?: unknown }).id === 'string'))
      .map((x: { id: string }) => x.id)
  )

  const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : ''
  const mimeTypeRaw = sanitizeText(req.body?.mimeType, 40).toLowerCase()
  const mimeType = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(mimeTypeRaw)
    ? mimeTypeRaw
    : 'image/jpeg'

  if (!message && !imageBase64) {
    res.status(400).json({ error: 'لطفاً درخواست یا پرسش استایل خودت را بنویس.' })
    return
  }

  const closetJson = JSON.stringify(items).slice(0, 8000)
  const textPrompt = `درخواست کاربر: «${message || 'لطفاً با توجه به این عکس و لباس‌های کمدم یک ست شیک پیشنهاد بده'}»
موقعیت: ${occasion || 'مشخص‌نشده'} | آب‌وهوا/فصل: ${weather || 'مشخص‌نشده'}

آیتم‌های موجود در کمد لباس رویا (فقط از این idها در recommendedItemIds استفاده کن):
${closetJson}`

  const inputPayload =
    imageBase64 && imageBase64.length <= 3_500_000
      ? [
          { type: 'image' as const, mime_type: mimeType, data: imageBase64 },
          { type: 'text' as const, text: textPrompt },
        ]
      : textPrompt

  try {
    const interaction = await runAiInteraction(
      ai,
      {
        input: inputPayload,
        system_instruction:
          'تو «استایلیست شخصی ماه» در LUNAR برای دکتر رویا (پزشک عمومی و زیبایی، قد ۱۶۴ سانتی‌متر، علاقه‌مند به استایل شیک و مینیمال، Dark Academia در کلینیک زیبایی، استایل آکادمیک برای مصاحبه/کنفرانس و پوشش لایه‌ای زیبا در ایران) هستی. اگر لباسی در کمدش موجود است، حتماً شناسه‌های دقیق همان لباس‌ها را در recommendedItemIds برگردان تا کاربر با یک کلیک ست را روی بورد بچیند. اگر کمد خالی یا ناقص است، باز هم پاسخ کامل و حرفه‌ای بده و کمبود را در missingPieceSuggestion پیشنهاد کن.',
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: WARDROBE_STYLIST_SCHEMA,
        },
      },
      20000
    )

    const parsed = extractJsonObject(interaction.output_text || '')
    if (!parsed) {
      res.json({
        reply: (interaction.output_text || '').trim() || 'پاسخی دریافت نشد.',
        outfitName: '',
        occasion: occasion || '',
        recommendedItemIds: [],
        stylingTips: [],
        missingPieceSuggestion: '',
      })
      return
    }

    const recIds = Array.isArray(parsed.recommendedItemIds)
      ? parsed.recommendedItemIds.filter((id): id is string => typeof id === 'string' && validIds.has(id))
      : []

    res.json({
      reply: String(parsed.reply || '').trim(),
      outfitName: String(parsed.outfitName || '').trim(),
      occasion: String(parsed.occasion || occasion || 'روزمره و کژوال').trim(),
      recommendedItemIds: recIds,
      stylingTips: Array.isArray(parsed.stylingTips)
        ? parsed.stylingTips.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).slice(0, 5)
        : [],
      missingPieceSuggestion: String(parsed.missingPieceSuggestion || '').trim(),
    })
  } catch (err: unknown) {
    const mapped = mapAiError(err)
    console.error('[Wardrobe Stylist error]', mapped.status, err)
    res.status(mapped.status).json({ error: mapped.message })
  }
})

async function start() {
  if (isProd) {
    app.use(express.static(path.join(__dirname, 'dist')))
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'))
    })
  } else {
    const { createServer: createViteServer } = await import('vite')
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, allowedHosts: true },
      appType: 'spa',
    })
    app.use(vite.middlewares)
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LUNAR server running on http://0.0.0.0:${PORT}`)
  })
}

start().catch((err) => {
  console.error('Failed to start server:', err)
  process.exit(1)
})
