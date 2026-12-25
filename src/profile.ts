export type Area={id:string;ic:string;n:string;c:string;to:string}
export const AREAS:Area[]=[
  {id:'medical',ic:'🩺',n:'پزشکی و بالینی',c:'#c79bff',to:'go:workspace'},
  {id:'phd',ic:'🎓',n:'مهاجرت و PhD',c:'#9fd0ff',to:'tab:pipe'},
  {id:'research',ic:'🔬',n:'آزمایشگاه پژوهش',c:'#8fd6b4',to:'tab:research'},
  {id:'aesthetic',ic:'💉',n:'آکادمی زیبایی',c:'#ffb3e0',to:'go:beauty:academy'},
  {id:'ai',ic:'🤖',n:'هوش مصنوعی و کدنویسی',c:'#a89bff',to:'go:workspace'},
  {id:'lang',ic:'🗣',n:'انگلیسی و اسپانیایی',c:'#ffd29a',to:'tab:learn'},
  {id:'health',ic:'💪',n:'سلامت و تناسب',c:'#ff9aa8',to:'opn:health'},
  {id:'beauty',ic:'🪞',n:'پوست و مو',c:'#ff9ed2',to:'go:beauty'},
  {id:'finance',ic:'💰',n:'امور مالی',c:'#a8f0c0',to:'opn:finance'},
  {id:'personal',ic:'💞',n:'زندگی شخصی و همسر',c:'#ffc1d6',to:'opn:lists'},
  {id:'library',ic:'📚',n:'کتاب و فرهنگ',c:'#e0b0ff',to:'go:library'},
  {id:'cinema',ic:'🎬',n:'سینما و بازی',c:'#ff6b81',to:'opn:cinema'},
  {id:'journal',ic:'🌙',n:'ژورنال و ذهن',c:'#d0b0ff',to:'go:study:journal'}]

export const ROYA_PROFILE = {
  preferredName: 'رویا',
  education: 'پزشکی عمومی (ایران) · معدل ۱۶٫۰۹ از ۲۰',
  heightCm: 164,
  weightHistoryNote: 'در برنامه‌ریزی قبلی: قد ۱۶۴ سانتی‌متر، وزن ۸۰ و هدف ۶۶ کیلوگرم (تاریخی؛ تا تأیید یا ثبت وزن جدید، قطعی فرض نمی‌شود)',
  skinSummary: 'پوست چرب، مستعد کومدون و منافذ باز، جوش گاه‌به‌گاه در فک و گونه، جای لک (PIH)',
  skinRules: ['بدون برند The Ordinary', 'جلوگیری از خرید محصولات تکراری', 'در نظر گرفتن دسترسی واقعی در ایران'],
  hairSummary: 'موهای دکلره‌شده و آسیب‌دیده با نازک‌شدگی و ریزش، همراه با پوست سر چرب',
  hairCareFocus: ['شامپوی متعادل‌کننده پوست سر چرب بدون خشکی ساقه', 'ترمیم باند و کراتین ساقه بعد از حمام', 'نرم‌کننده و سرم فقط روی ساقه (نه ریشه)', 'پایش ریزش، فریتین/تیروئید با نظر پزشک و روتین شست‌وشوی منظم'],
  mealSummary: 'برنامهٔ ۳ وعدهٔ واقعی ایرانی · ناهار معمولاً حدود ۹ صبح برای خودت و همسرت پخته می‌شود · علاقهٔ کمتر به ماهی و تن ماهی',
  phdTarget: 'پذیرش دکتری (PhD) علوم زیست‌پزشکی با فاند کامل تا ۲۰۲۸ — اروپا، استرالیا، کانادا یا سوئیس',
  phdInterests: ['Stem Cell Biology', 'Regenerative Medicine', 'Tissue Engineering', 'Skin Regeneration & Wound Healing', 'Skin Cancer', 'Medical AI'],
  aestheticProjectTitle: 'کتابخانه آموزش تزریق زیبایی',
  hardwareNote: 'لپ‌تاپ با GTX 1050 و ۱۶ گیگ رم · اولویت با ابزارهای رایگان و متن‌باز',
} as const

export type AestheticModule = {
  id: string
  title: string
  en: string
  focus: string
  pearls: string[]
}

export const AESTHETIC_LIBRARY: AestheticModule[] = [
  {
    id: 'anatomy',
    title: 'آناتومی صورت و لایه‌های عمقی',
    en: 'Facial Danger Zones & Tissue Planes',
    focus: 'شناخت دقیق شریان‌ها (فاسیال، سوپرااوربیتال، سوپراتروکلئار)، لایه‌های SMAS و کمپارتمان‌های چربی',
    pearls: ['پیش از هر تزریق عمق آناتومیک (سوپراپریوستئال، ساب‌درمال یا اینترادرمال) مشخص باشد.', 'ارزیابی تقارن استخوانی و بافت نرم در حالت استراحت و انقباض.'],
  },
  {
    id: 'mdcodes',
    title: 'تکنیک‌های MD Codes و تزریق پیشرفته',
    en: 'Structural Support, MD Codes & Vector Lift',
    focus: 'اولویت‌بندی نقاط تکیه‌گاهی (CK1–CK3، چانه و خط فک) پیش از کار روی خطوط ثانویه',
    pearls: ['اصلاح ساپورت میدفیس اغلب خط خنده را به‌طور غیرمستقیم بهبود می‌دهد.', 'تطبیق رئولوژی ژل (G-prime و Cohesivity) با متحرک‌بودن ناحیه.'],
  },
  {
    id: 'toxins',
    title: 'نوروتوکسین‌ها و بوتاکس بالینی',
    en: 'Neuromodulators & Upper/Lower Face',
    focus: 'پخش یکنواخت، دوری از پتوز ابرو/پلک و تنظیم الگوی عضلانی متناسب با هر چهره',
    pearls: ['مستندسازی دقیق نقاط و عکس پیش از کار در حالت اخم، لبخند و بالابردن ابرو.', 'فالوآپ ۲ هفته بعد برای ارزیابی تقارن.'],
  },
  {
    id: 'biostim',
    title: 'بیواستیمولاتورها، PLLA، مزوژل و PRP',
    en: 'Regenerative Aesthetics & Collagen Biostimulation',
    focus: 'انتخاب بیمار، آماده‌سازی سوسپانسیون، ماساژ پس از تزریق و ترکیب با اسکین‌بوسترها',
    pearls: ['تفکیک واضح هدف پرکنندگی فوری (HA) در برابر کلاژن‌سازی تدریجی (PLLA / CaHA).', 'هم‌راستایی با علایق پژوهشی بازسازی و جوانسازی پوست.'],
  },
  {
    id: 'complications',
    title: 'مدیریت عوارض و ایمنی',
    en: 'Vascular Occlusion, Tyndall, Nodules & Biofilm',
    focus: 'تشخیص سریع ایسکمی عروقی (کاهش پرفیوژن، بلانچینگ، درد غیرعادی)، پروتکل آمادهٔ هیالورونیداز و کیت اورژانس',
    pearls: ['کیت عوارض (هیالورونیداز، آسپرین، کمپرس گرم، نیتروگلیسیرین موضعی حسب گایدلاین) همیشه در دسترس باشد.', 'مستندسازی دقیق و پیگیری ساعتی در هر شک بالینی.'],
  },
  {
    id: 'consult',
    title: 'مشاوره، عکاسی استاندارد و مدیریت کلینیک',
    en: 'Patient Consultation, Before/After & Clinic Economics',
    focus: 'ارزیابی انتظارات واقعی بیمار، رضایت‌نامه آگاهانه، نورپردازی یکسان پیش و پس، و محاسبهٔ حاشیهٔ سود مواد و دستگاه‌ها',
    pearls: ['تعهد حرفه‌ای: نه گفتن به درخواست‌های غیرطبیعی یا دارای ریسک بالا اعتماد بلندمدت می‌سازد.', 'ثبت قیمت تمام‌شده هر سرنگ، مصرفی‌ها و هزینهٔ زمان پزشک.'],
  },
]

export const catOf=(a:Area)=>a.ic+' '+a.n
export const catIc=(c:string)=>AREAS.find(a=>catOf(a)===c)?.ic||''
export const STATUS:Record<string,{n:string;c:string}>={current:{n:'فعلی',c:'#8fd6b4'},done:{n:'انجام‌شده',c:'#9fd0ff'},paused:{n:'متوقف',c:'#c9b6ee'},future:{n:'آینده',c:'#ffd29a'},unconfirmed:{n:'نیاز به تأیید',c:'#ff9ed2'}}
export const STATUS_ORDER=['current','unconfirmed','future','paused','done']
export const HZ:[string,string][]=[['daily','روزانه'],['weekly','هفتگی'],['monthly','ماهانه'],['quarter','فصلی'],['annual','سالانه'],['long','بلندمدت']]
export const STAGES=['جست‌وجو','آماده‌سازی','ارسال‌شده','مصاحبه','نتیجه']
export const DOCS=['CV آکادمیک','انگیزه‌نامه (SOP)','ریزنمرات و مدارک','توصیه‌نامهٔ ۱','توصیه‌نامهٔ ۲','نمرهٔ زبان (IELTS / OET)','پروپوزال پژوهشی']
type G={area:string;title:string;status:string;hz:string;note:string}
export const SEED_GOALS:G[]=[
  {area:'phd',title:'دریافت پذیرش PhD علوم زیست‌پزشکی با تأمین مالی کامل (هدف: ۲۰۲۸)',status:'current',hz:'long',note:'مقصدها: اروپا، استرالیا، کانادا، سوئیس · گرایش سلول‌های بنیادی، ترمیم پوست، سرطان و AI پزشکی'},
  {area:'phd',title:'آمادگی IELTS Academic',status:'current',hz:'long',note:'ارتقای انگلیسی از سطح متوسط به نمرهٔ رقابتی دکتری'},
  {area:'phd',title:'آمادگی OET پزشکی',status:'current',hz:'long',note:'ارتباط بالینی، نامه‌نگاری و مهارت‌های پزشکی بین‌المللی'},
  {area:'phd',title:'کار پزشکی در عمان (مسیر کوتاه‌مدت احتمالی)',status:'unconfirmed',hz:'long',note:'مسیر احتمالی قبلی؛ نیازمند بررسی و تأیید شرایط فعلی'},
  {area:'phd',title:'مسیر بلندمدت استرالیا',status:'future',hz:'long',note:'PhD یا مسیر تخصصی/بالینی'},
  {area:'medical',title:'یادگیری بالینی بر پایهٔ گایدلاین‌های بین‌المللی (داخلی، اورژانس، قلب، مغز و اعصاب، پوست، غدد، عفونی، زنان، اطفال، ICU، EBM)',status:'current',hz:'monthly',note:'کیس بالینی، تشخیص افتراقی، الگوریتم، داروشناسی، Red Flags، جدول کاربردی و MCQ'},
  {area:'medical',title:'دفترچهٔ خطاهای بالینی و مرور فاصله‌دار',status:'current',hz:'weekly',note:'پرهیز از تکرار مباحث تسلط‌یافته'},
  {area:'medical',title:'وضعیت طرح پزشکی، بیمارستان و تعهد خدمت ۷ ساله',status:'unconfirmed',hz:'quarter',note:'تجربهٔ قبلی اورژانس و بیمارستان امام حسن داراب؛ وضعیت فعلی طرح و مرخصی پویا است و نیاز به تأیید دارد'},
  {area:'research',title:'بهره‌برداری از تز سرطان پوست (فایل اصلی، انگلیسی، SPSS و کد اخلاق) به‌جای شروع پروژهٔ کاملاً جدید',status:'unconfirmed',hz:'quarter',note:'اولویت برنامه‌ریزی قبلی بود؛ فعال‌بودن این اولویت را تأیید کن'},
  {area:'research',title:'تسلط بر PubMed، مرور سیستماتیک/حیطه‌ای، نقد مقاله، بیواستاتیستیک، SPSS و پایتون پژوهش',status:'current',hz:'quarter',note:''},
  {area:'research',title:'مرور حیطه‌ای: خطاهای بالقوه آسیب‌زا در توصیه‌های پزشکی تولیدشده با هوش مصنوعی',status:'future',hz:'annual',note:'Potentially Harmful Errors in AI-Generated Medical Advice for Patients'},
  {area:'aesthetic',title:'تعمیق آناتومی صورت، MD Codes، فیلر پیشرفته و مدیریت عوارض',status:'current',hz:'quarter',note:'روی پایهٔ آموزش‌های بوتاکس، فیلر، مزوتراپی، مزوژل و PRP'},
  {area:'aesthetic',title:'پروژهٔ آموزشی «کتابخانه آموزش تزریق زیبایی»',status:'current',hz:'quarter',note:'سبک دارک آکادمیا پزشکی · اطلس، پروتکل‌ها، عوارض، مشاوره و اقتصاد کلینیک'},
  {area:'aesthetic',title:'دورهٔ حرفه‌ای زیبایی در ترکیه، امارات یا ارمنستان',status:'future',hz:'annual',note:''},
  {area:'aesthetic',title:'راه‌اندازی مطب/کلینیک زیبایی حرفه‌ای و برند شخصی',status:'future',hz:'long',note:''},
  {area:'ai',title:'تسلط بر پایتون و ساخت پورتفولیوی هوش مصنوعی پزشکی',status:'current',hz:'quarter',note:'پیشنهاد ابزارهای رایگان/متن‌باز سازگار با GTX 1050 و ۱۶ گیگ رم'},
  {area:'ai',title:'وب و گیت‌هاب: HTML، CSS، JavaScript، React، TypeScript، GitHub Pages',status:'current',hz:'quarter',note:''},
  {area:'ai',title:'توسعهٔ هم‌زمان LUNAR و LUMI Academy (دو پروژهٔ مجزا)',status:'current',hz:'monthly',note:'LUMI Academy پروژهٔ جداگانه روی GitHub Pages است'},
  {area:'lang',title:'اسپانیایی تا سطح مکالمهٔ متوسط',status:'current',hz:'annual',note:'تمرین پیوسته با فلش‌کارت، شنیداری و مکالمه'},
  {area:'lang',title:'انگلیسی علمی، مکالمه، نگارش مقاله و ارائه در کنفرانس',status:'current',hz:'quarter',note:'سطح فعلی: متوسط · هدف: IELTS Academic & OET'},
  {area:'health',title:'کاهش وزن پایدار و فرم‌دهی بدن',status:'unconfirmed',hz:'annual',note:'در اطلاعات قبلی: قد ۱۶۴ سانتی‌متر، وزن ۸۰ و هدف ۶۶ کیلوگرم بود؛ وزن امروزت را ثبت و تأیید کن'},
  {area:'health',title:'یوگا، پیاده‌روی، تمرین قدرتی در خانه و کشش',status:'current',hz:'weekly',note:'ورزش خانگی واقع‌بینانه و منظم'},
  {area:'health',title:'خواب کافی و منظم و تعادل انرژی',status:'current',hz:'daily',note:''},
  {area:'beauty',title:'روتین مبتنی بر شواهد برای پوست چرب، کومدون، منافذ، جوش فک و لک',status:'current',hz:'daily',note:'بدون The Ordinary و بدون خرید تکراری؛ مبتنی بر ۱۱ محصول موجود'},
  {area:'beauty',title:'ترمیم موهای دکلره/آسیب‌دیده و تعادل پوست سر چرب',status:'current',hz:'weekly',note:''},
  {area:'finance',title:'استقلال مالی: بودجهٔ ماهانه، پس‌انداز هدفمند و یادگیری سرمایه‌گذاری',status:'current',hz:'monthly',note:''},
  {area:'finance',title:'برآورد مالی تجهیزات کلینیک و سرمایهٔ شروع',status:'unconfirmed',hz:'annual',note:'ارقام قبلی (~۱۰۰ میلیون تجهیزات و ~۳۰۰ میلیون هدف یک‌ساله) تاریخی بوده‌اند، نه سرمایهٔ فعلی'},
  {area:'personal',title:'زندگی شخصی و همسر: قرار شبانه، فعالیت مشترک، خانواده و سفر',status:'current',hz:'weekly',note:''},
  {area:'library',title:'کتاب‌خوانی علمی، روان‌شناسی، ادبیات و سینما',status:'current',hz:'monthly',note:''},
  {area:'journal',title:'پروژه ۱۸۰: بازتاب روزانه (۳ موفقیت، ۱ مانع، پایبندی، توصیهٔ فردا)',status:'current',hz:'daily',note:''},
  {area:'journal',title:'مرور هفتگی و ماهانه',status:'current',hz:'weekly',note:''}]

export const SEED_HABITS:{name:string;emoji:string;target:number}[]=[
  {name:'آب کافی',emoji:'💧',target:7},
  {name:'یوگا و کشش',emoji:'🧘',target:4},
  {name:'پیاده‌روی / قدرتی خانه',emoji:'🚶',target:5},
  {name:'انگلیسی (IELTS/OET)',emoji:'📘',target:6},
  {name:'اسپانیایی',emoji:'🌎',target:5},
  {name:'پایتون و کدنویسی',emoji:'💻',target:5},
  {name:'مطالعهٔ بالینی',emoji:'🩺',target:6},
  {name:'روتین پوست و مو',emoji:'🪞',target:7},
  {name:'پروژه ۱۸۰ (بازتاب)',emoji:'✍️',target:7},
  {name:'وقت باکیفیت با همسر',emoji:'💞',target:3}]

export const SEED_PRODUCTS:{name:string;brand?:string;cat:string;skin?:string;actives:string;howto?:string;notes:string}[]=[
  {name:'تونر گلیکولیک اسید ویتالیر',brand:'Vitalayer',cat:'تونر / لایه‌بردار',skin:'چرب و مختلط',actives:'گلیکولیک اسید (AHA)',howto:'شب‌ها ۲ تا ۳ بار در هفته روی پوست خشک (نه همزمان با رتینول/آداپالین)',notes:'محصول موجود در پروفایل رویا؛ در صورت اتمام تأیید یا حذف کن'},
  {name:'سرم نیاسینامید و زینک',brand:'',cat:'سرم',skin:'چرب و مستعد جوش',actives:'نیاسینامید، زینک PCA',howto:'صبح یا شب پیش از مرطوب‌کننده برای کنترل سبوم و منافذ',notes:'محصول موجود در پروفایل (غیر از The Ordinary)'},
  {name:'سرم هیالورونیک اسید',brand:'',cat:'سرم',skin:'انواع پوست',actives:'هیالورونیک اسید',howto:'روی پوست کمی مرطوب پیش از کرم مرطوب‌کننده',notes:'محصول موجود در پروفایل'},
  {name:'اسپری سالیسیلیک اسید و آزلائیک اسید',brand:'',cat:'اسپری درمانی',skin:'مستعد آکنه و کومدون',actives:'سالیسیلیک اسید، آزلائیک اسید',howto:'موضعی روی نواحی مستعد جوش یا بدن در روزهای غیراز رتینول',notes:'محصول موجود در پروفایل'},
  {name:'رتینول',brand:'',cat:'سرم / کرم شب',skin:'مستعد آکنه و لک',actives:'رتینول',howto:'شب‌ها در شب‌های غیرلایه بردار، به‌تدریج + ضدآفتاب الزامی در روز',notes:'با آداپالین در یک شب ترکیب نشود'},
  {name:'آداپالین',brand:'',cat:'درمانی شب',skin:'مستعد آکنه و کومدون',actives:'آداپالین ۰٫۱٪',howto:'شب‌ها مقدار نخودی برای آکنه/کومدون (عدم همزمانی با رتینول یا AHA)',notes:'درمان موضعی حساس؛ در بارداری مصرف نشود'},
  {name:'سرم ترانکسامیک اسید',brand:'',cat:'سرم ضدلک',skin:'دارای لک PIH',actives:'ترانکسامیک اسید',howto:'صبح یا شب روی نواحی جای جوش و لک',notes:'مناسب جای جوش‌های فک و گونه'},
  {name:'کرم مرطوب‌کننده PDRN مدیکیوب',brand:'Medicube',cat:'مرطوب‌کننده',skin:'نیازمند ترمیم سد دفاعی',actives:'PDRN، پپتیدهای ترمیم‌کننده',howto:'پس از سرم در روتین شب یا روزهای تحریک پوستی',notes:'ترمیم‌کنندهٔ سد پوستی'},
  {name:'ضدآفتاب بیوتی آو جوسان',brand:'Beauty of Joseon',cat:'ضدآفتاب',skin:'چرب و مختلط',actives:'فیلترهای شیمیایی سبک + عصاره برنج و پروبیوتیک',howto:'هر صبح دو انگشت و تمدید در مواجهه با آفتاب',notes:'بدون رد سفیدی'},
  {name:'کرم مرطوب‌کننده اوره',brand:'',cat:'مرطوب‌کننده',skin:'نواحی خشک / ساقه یا دست',actives:'اوره',howto:'برای نواحی خشک یا شب‌ها (در صورت سنگینی روی صورت، برای بدن/دست)',notes:'محصول موجود در پروفایل'},
  {name:'میسلار واتر سبوما',brand:'Sebuma',cat:'شوینده / پاک‌کننده',skin:'چرب و مستعد جوش',actives:'پاک‌کننده غیرکومدون‌زا',howto:'مرحلهٔ اول پاک‌سازی آرایش و ضدآفتاب در شب + شست‌وشو با آب/شویندهٔ ملایم',notes:'محصول موجود در پروفایل'}]

export type LGroup={id:string;ic:string;n:string;area:string;topics:string[]}
export const LEARN:LGroup[]=[
  {id:'med',ic:'🩺',n:'پزشکی بالینی (Case & Guideline)',area:'medical',topics:['طب داخلی','طب اورژانس','قلب و عروق','مغز و اعصاب','پوست (Dermatology)','غدد و متابولیسم','بیماری‌های عفونی','زنان و زایمان','کودکان','مراقبت ویژه (ICU)','پزشکی مبتنی بر شواهد (EBM)']},
  {id:'aes',ic:'💉',n:'کتابخانه آموزش تزریق زیبایی',area:'aesthetic',topics:['آناتومی صورت و نواحی پرخطر','MD Codes','فیلر پیشرفته','مدیریت عوارض عروقی','ارزیابی کامل صورت','نوروتوکسین (بوتاکس)','اسکین بوستر و مزوژل','بیواستیمولاتور و PLLA','لیزر و انرژی‌بیس','مشاوره، عکس‌برداری و رضایت‌نامه','اقتصاد و مدیریت کلینیک']},
  {id:'res',ic:'🔬',n:'مهارت‌های پژوهش و مقاله',area:'research',topics:['جست‌وجو در PubMed','نقد مقاله (Critical Appraisal)','مرور سیستماتیک و حیطه‌ای','روش تحقیق','بیواستاتیستیک','تحلیل SPSS','پایتون برای پژوهش پزشکی','نگارش علمی (IMRAD)','مدیریت منابع (Zotero)']},
  {id:'ai',ic:'🤖',n:'هوش مصنوعی و Medical AI',area:'ai',topics:['مبانی هوش مصنوعی','یادگیری ماشین (ML)','یادگیری عمیق (DL)','هوش مصنوعی پزشکی و ایمنی AI','علم داده و مصورسازی','خودکارسازی پژوهش با AI','ابزارهای متن‌باز و محلی (GTX 1050)']},
  {id:'web',ic:'💻',n:'برنامه‌نویسی و توسعهٔ وب',area:'ai',topics:['پایتون (مبانی تا متوسط)','HTML & CSS','JavaScript','TypeScript','React','Git و GitHub Pages','پروژه LUNAR & LUMI Academy']},
  {id:'en',ic:'📘',n:'انگلیسی (IELTS Academic & OET)',area:'lang',topics:['IELTS Listening','IELTS Reading','IELTS Writing Task 1 & 2','IELTS Speaking','OET Medicine (Writing & Speaking)','نگارش علمی پژوهش','واژگان پزشکی','خواندن مقالات انگلیسی','ارائه در کنفرانس']},
  {id:'es',ic:'🌎',n:'اسپانیایی (A1 → B1)',area:'lang',topics:['گرامر پایه تا متوسط','واژگان پرکاربرد','شنیداری روزمره','مکالمه و تلفظ','خواندن متن کوتاه','نوشتن روزانه','مرور فاصله‌دار لغات']}]
export const LSTATE=['todo','doing','done','review'] as const
export const LNAME:Record<string,{n:string;c:string}>={todo:{n:'شروع نشده',c:'#9a8fb8'},doing:{n:'در حال یادگیری',c:'#8fd6b4'},done:{n:'تمام',c:'#9fd0ff'},review:{n:'نیاز به مرور',c:'#ffd29a'}}
export const SEED_LISTS:{title:string;emoji:string;items:string[]}[]=[
  {title:'مدارک اپلای PhD ۲۰۲۸',emoji:'🎓',items:DOCS},
  {title:'برنامهٔ غذایی ۳ وعدهٔ ایرانی',emoji:'🍽',items:['صبحانهٔ کامل و کم‌زمان','ناهار (پخت حدود ۹ صبح برای دو نفر · کم‌ماهی)','شام سبک و متعادل','میان‌وعده و آب کافی']},
  {title:'مراقبت مو (دکلره + پوست سر چرب)',emoji:'💇‍♀️',items:['شست‌وشوی متعادل ریشه (عدم برخورد نرم‌کننده به پوست سر)','سرم/ماسک ترمیم‌کننده فقط روی ساقهٔ مو','محافظ حرارتی پیش از سشوار','بررسی فریتین/آزمایش خون با نظر پزشک']},
  {title:'خرید هفتگی خانه و آشپزخانه',emoji:'🛒',items:[]},
  {title:'زندگی شخصی، همسر و خانواده',emoji:'💞',items:['قرار شبانهٔ دونفره','فعالیت مشترک سرگرم‌کننده','دیدار با خانواده','زمان استراحت و تفریح بی‌عذاب‌وجدان','برنامهٔ سفر کوتاه']},
  {title:'پروژه‌های نرم‌افزاری و گیت‌هاب',emoji:'💻',items:['LUNAR (برنامه‌ریز زندگی شخصی)','LUMI Academy (جداگانه روی GitHub Pages)']},
  {title:'دوره‌های بین‌المللی زیبایی',emoji:'💉',items:['بررسی دوره‌های معتبر در ترکیه','بررسی دوره‌های امارات / دبی','بررسی دوره‌های ارمنستان']}]
export const SEED_ROUTINES:{title:string;area:string;start:string;mins:number;repeat:'daily'|'weekly'}[]=[
  {title:'بازتاب روزانه (پروژه ۱۸۰)',area:'journal',start:'21:00',mins:10,repeat:'daily'},
  {title:'روتین پوست صبح و ضدآفتاب',area:'beauty',start:'08:00',mins:10,repeat:'daily'},
  {title:'آماده‌سازی ناهار دو نفره (~۹ صبح)',area:'personal',start:'09:00',mins:45,repeat:'daily'},
  {title:'مطالعهٔ بالینی (کیس + گایدلاین)',area:'medical',start:'10:30',mins:45,repeat:'daily'},
  {title:'تمرین انگلیسی (IELTS / OET)',area:'lang',start:'16:00',mins:30,repeat:'daily'},
  {title:'پایتون و هوش مصنوعی پزشکی',area:'ai',start:'17:30',mins:35,repeat:'daily'},
  {title:'یوگا یا تمرین قدرتی در خانه',area:'health',start:'18:30',mins:25,repeat:'weekly'},
  {title:'مرور هفتگی و خلوت با همسر',area:'personal',start:'20:00',mins:45,repeat:'weekly'}]
export const LUMI_URL='https://maryamnayebi1999.github.io/lumi-academy/#/'
