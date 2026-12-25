export type Area={id:string;ic:string;n:string;c:string;to:string}
export const AREAS:Area[]=[
  {id:'medical',ic:'🩺',n:'پزشکی و بالینی',c:'#c79bff',to:'go:study'},
  {id:'phd',ic:'🎓',n:'مهاجرت و PhD',c:'#9fd0ff',to:'tab:pipe'},
  {id:'research',ic:'🔬',n:'آزمایشگاه پژوهش',c:'#8fd6b4',to:'tab:research'},
  {id:'aesthetic',ic:'💉',n:'آکادمی زیبایی',c:'#ffb3e0',to:'go:beauty'},
  {id:'ai',ic:'🤖',n:'هوش مصنوعی و برنامه‌نویسی',c:'#a89bff',to:'go:workspace'},
  {id:'lang',ic:'🗣',n:'زبان انگلیسی و اسپانیایی',c:'#ffd29a',to:'go:study'},
  {id:'health',ic:'💪',n:'سلامت و تناسب',c:'#ff9aa8',to:'opn:health'},
  {id:'beauty',ic:'🪞',n:'پوست و مو',c:'#ff9ed2',to:'go:beauty'},
  {id:'finance',ic:'💰',n:'مالی',c:'#a8f0c0',to:'opn:finance'},
  {id:'personal',ic:'💞',n:'زندگی شخصی و همسر',c:'#ffc1d6',to:'opn:lists'},
  {id:'library',ic:'📚',n:'کتاب و فرهنگ',c:'#e0b0ff',to:'go:library'},
  {id:'cinema',ic:'🎬',n:'سینما و بازی',c:'#ff6b81',to:'opn:cinema'},
  {id:'journal',ic:'🌙',n:'ژورنال و ذهن',c:'#d0b0ff',to:'go:study:journal'}]
export const catOf=(a:Area)=>a.ic+' '+a.n
export const catIc=(c:string)=>AREAS.find(a=>catOf(a)===c)?.ic||''
export const STATUS:Record<string,{n:string;c:string}>={current:{n:'فعلی',c:'#8fd6b4'},done:{n:'انجام‌شده',c:'#9fd0ff'},paused:{n:'متوقف',c:'#c9b6ee'},future:{n:'آینده',c:'#ffd29a'},unconfirmed:{n:'نیاز به تأیید',c:'#ff9ed2'}}
export const STATUS_ORDER=['current','unconfirmed','future','paused','done']
export const HZ:[string,string][]=[['daily','روزانه'],['weekly','هفتگی'],['monthly','ماهانه'],['quarter','فصلی'],['annual','سالانه'],['long','بلندمدت']]
export const STAGES=['جست‌وجو','آماده‌سازی','ارسال‌شده','مصاحبه','نتیجه']
export const DOCS=['CV آکادمیک','انگیزه‌نامه (SOP)','ریزنمرات و مدارک','توصیه‌نامهٔ ۱','توصیه‌نامهٔ ۲','نمرهٔ زبان','پروپوزال پژوهشی']
type G={area:string;title:string;status:string;hz:string;note:string}
export const SEED_GOALS:G[]=[
  {area:'phd',title:'دریافت پذیرش PhD علوم زیست‌پزشکی با تأمین مالی کامل (هدف: ۲۰۲۸)',status:'current',hz:'long',note:'مقصدها: اروپا، استرالیا، کانادا، سوئیس'},
  {area:'phd',title:'آمادگی IELTS Academic',status:'current',hz:'long',note:''},
  {area:'phd',title:'آمادگی OET پزشکی',status:'current',hz:'long',note:''},
  {area:'phd',title:'کار پزشکی در عمان (مسیر کوتاه‌مدت احتمالی)',status:'future',hz:'long',note:'برنامهٔ تأییدنشده'},
  {area:'phd',title:'مسیر بلندمدت استرالیا',status:'future',hz:'long',note:''},
  {area:'medical',title:'یادگیری بالینی بر پایهٔ گایدلاین‌های بین‌المللی (داخلی، اورژانس، قلب، مغز و اعصاب، پوست)',status:'current',hz:'monthly',note:'کیس، تشخیص افتراقی، الگوریتم، MCQ'},
  {area:'medical',title:'دفترچهٔ خطاها و مرور فاصله‌دار',status:'current',hz:'weekly',note:''},
  {area:'medical',title:'وضعیت طرح، مرخصی و تعهد خدمت',status:'unconfirmed',hz:'quarter',note:'شرایط در طول زمان تغییر کرده؛ وضعیت فعلی را تأیید کن'},
  {area:'research',title:'بهره‌برداری از تز پوست (سرطان پوست) به‌جای شروع پروژهٔ کاملاً جدید',status:'unconfirmed',hz:'quarter',note:'در برنامه‌ریزی قبلی این تمرکز بود؛ هنوز فعال است؟'},
  {area:'research',title:'یادگیری روش تحقیق، PubMed، SPSS و پایتون برای پژوهش پزشکی',status:'current',hz:'quarter',note:''},
  {area:'research',title:'مرور حیطه‌ای: خطاهای بالقوه آسیب‌زا در توصیه‌های پزشکی تولیدشده با هوش مصنوعی',status:'future',hz:'annual',note:'ایدهٔ بررسی‌شده'},
  {area:'aesthetic',title:'تعمیق آناتومی صورت، فیلر پیشرفته و مدیریت عوارض',status:'current',hz:'quarter',note:''},
  {area:'aesthetic',title:'پروژهٔ «کتابخانه آموزش تزریق زیبایی»',status:'current',hz:'quarter',note:'سبک داک آکادمیا'},
  {area:'aesthetic',title:'دورهٔ حرفه‌ای در ترکیه، امارات یا ارمنستان',status:'future',hz:'annual',note:''},
  {area:'aesthetic',title:'راه‌اندازی کلینیک زیبایی',status:'future',hz:'long',note:''},
  {area:'ai',title:'پایتون از مبانی تا سطح متوسط',status:'current',hz:'quarter',note:'تمرین روزانه و مینی‌پروژه'},
  {area:'ai',title:'پورتفولیوی هوش مصنوعی پزشکی',status:'current',hz:'annual',note:''},
  {area:'ai',title:'وب: HTML، CSS، JavaScript، React، TypeScript و GitHub',status:'current',hz:'quarter',note:''},
  {area:'ai',title:'توسعهٔ LUNAR و LUMI Academy',status:'current',hz:'monthly',note:'LUMI جدا از LUNAR است'},
  {area:'lang',title:'اسپانیایی تا سطح مکالمهٔ متوسط',status:'current',hz:'annual',note:''},
  {area:'lang',title:'انگلیسی علمی، مکالمه و واژگان پزشکی',status:'current',hz:'quarter',note:'سطح قبلی: متوسط (B1)'},
  {area:'health',title:'کاهش وزن پایدار',status:'unconfirmed',hz:'annual',note:'در گزارش قبلی ۱۶۴ سانتی‌متر، ۸۰ کیلو و هدف ۶۶ کیلو بود؛ وزن فعلی را به‌روز کن'},
  {area:'health',title:'یوگا، پیاده‌روی و تمرین قدرتی در خانه',status:'current',hz:'weekly',note:''},
  {area:'health',title:'خواب بهتر و ثابت',status:'current',hz:'daily',note:''},
  {area:'beauty',title:'روتین مبتنی بر شواهد برای جوش، لک و منافذ',status:'current',hz:'daily',note:'بدون تکرار محصول؛ با توجه به موجودی'},
  {area:'beauty',title:'ترمیم مو و سلامت پوست سر',status:'current',hz:'weekly',note:''},
  {area:'finance',title:'بودجهٔ ماهانه، پس‌انداز و یادگیری سرمایه‌گذاری',status:'current',hz:'monthly',note:''},
  {area:'finance',title:'برنامهٔ مالی تجهیزات کلینیک',status:'unconfirmed',hz:'annual',note:'اعداد قبلی (حدود ۱۰۰ و ۳۰۰ میلیون تومان) تاریخی بودند، نه سرمایهٔ فعلی'},
  {area:'personal',title:'وقت باکیفیت با همسر: قرار شبانه و فعالیت مشترک',status:'current',hz:'weekly',note:''},
  {area:'library',title:'کتاب علمی، روان‌شناسی و ادبیات',status:'current',hz:'monthly',note:''},
  {area:'journal',title:'پروژه ۱۸۰: بازتاب روزانه',status:'current',hz:'daily',note:'سه موفقیت، یک مانع، درصد عادت، توصیهٔ فردا'},
  {area:'journal',title:'مرور هفتگی و ماهانه',status:'current',hz:'weekly',note:''}]
export const SEED_HABITS:{name:string;emoji:string;target:number}[]=[
  {name:'آب کافی',emoji:'💧',target:7},{name:'یوگا و کشش',emoji:'🧘',target:4},{name:'پیاده‌روی',emoji:'🚶',target:5},
  {name:'انگلیسی',emoji:'📘',target:6},{name:'اسپانیایی',emoji:'🌎',target:5},{name:'کدنویسی',emoji:'💻',target:5},
  {name:'مطالعهٔ پزشکی',emoji:'🩺',target:6},{name:'مراقبت پوست',emoji:'🪥',target:7},{name:'بازتاب روزانه',emoji:'✍️',target:7}]
export const SEED_PRODUCTS:{name:string;cat:string;actives:string;notes:string}[]=[
  {name:'گلیکولیک اسید ویتالیر',cat:'اکتیو',actives:'گلیکولیک اسید',notes:'از پروفایل؛ موجودی و استفادهٔ فعلی را تأیید کن'},
  {name:'نیاسینامید و زینک',cat:'سرم',actives:'نیاسینامید، زینک',notes:'از پروفایل؛ موجودی را تأیید کن'},
  {name:'هیالورونیک اسید',cat:'سرم',actives:'هیالورونیک اسید',notes:'از پروفایل؛ موجودی را تأیید کن'},
  {name:'اسپری سالیسیلیک و آزلائیک',cat:'اسپری',actives:'سالیسیلیک اسید، آزلائیک اسید',notes:'از پروفایل؛ موجودی را تأیید کن'},
  {name:'رتینول',cat:'اکتیو',actives:'رتینول',notes:'از پروفایل؛ موجودی را تأیید کن'},
  {name:'آداپالین',cat:'اکتیو',actives:'آداپالین',notes:'از پروفایل؛ هم‌زمانی با رتینول را با پزشک/متخصص مرور کن'},
  {name:'ترانکسامیک اسید',cat:'سرم',actives:'ترانکسامیک اسید',notes:'از پروفایل؛ موجودی را تأیید کن'},
  {name:'مرطوب‌کنندهٔ PDRN مدیکیوب',cat:'کرم',actives:'PDRN',notes:'از پروفایل؛ موجودی را تأیید کن'},
  {name:'ضدآفتاب بیوتی آو جوسان',cat:'ضدآفتاب',actives:'',notes:'از پروفایل؛ موجودی را تأیید کن'},
  {name:'کرم مرطوب‌کنندهٔ اوره',cat:'کرم',actives:'اوره',notes:'از پروفایل؛ موجودی را تأیید کن'},
  {name:'میسلار واتر سبوما',cat:'شوینده',actives:'',notes:'از پروفایل؛ موجودی را تأیید کن'}]

export type LGroup={id:string;ic:string;n:string;area:string;topics:string[]}
export const LEARN:LGroup[]=[
  {id:'med',ic:'🩺',n:'پزشکی بالینی',area:'medical',topics:['طب داخلی','طب اورژانس','قلب و عروق','مغز و اعصاب','پوست','غدد','بیماری‌های عفونی','زنان و زایمان','کودکان','مراقبت ویژه','پزشکی مبتنی بر شواهد']},
  {id:'aes',ic:'💉',n:'آکادمی زیبایی',area:'aesthetic',topics:['آناتومی صورت','MD Codes','فیلر پیشرفته','مدیریت عوارض','ارزیابی صورت','نوروتوکسین','اسکین بوستر','بیواستیمولاتور و PLLA','لیزر','مشاوره با بیمار','مدیریت کلینیک']},
  {id:'res',ic:'🔬',n:'مهارت‌های پژوهش',area:'research',topics:['جست‌وجو در PubMed','نقد مقاله','مرور سیستماتیک و حیطه‌ای','روش تحقیق','بیواستاتیستیک','SPSS','پایتون برای پژوهش','نگارش علمی','مدیریت منابع']},
  {id:'ai',ic:'🤖',n:'هوش مصنوعی',area:'ai',topics:['مبانی هوش مصنوعی','یادگیری ماشین','یادگیری عمیق','هوش مصنوعی پزشکی','علم داده','مصورسازی داده','خودکارسازی پژوهش']},
  {id:'web',ic:'💻',n:'برنامه‌نویسی',area:'ai',topics:['پایتون','HTML','CSS','JavaScript','TypeScript','React','Git و GitHub']},
  {id:'en',ic:'📘',n:'انگلیسی',area:'lang',topics:['IELTS Listening','IELTS Reading','IELTS Writing','IELTS Speaking','OET پزشکی','نگارش علمی','واژگان پزشکی','خواندن مقاله','ارائه در کنفرانس']},
  {id:'es',ic:'🌎',n:'اسپانیایی',area:'lang',topics:['گرامر','واژگان','شنیداری','صحبت','خواندن','نوشتن','مکالمهٔ روزمره']}]
export const LSTATE=['todo','doing','done','review'] as const
export const LNAME:Record<string,{n:string;c:string}>={todo:{n:'شروع نشده',c:'#9a8fb8'},doing:{n:'در حال یادگیری',c:'#8fd6b4'},done:{n:'تمام',c:'#9fd0ff'},review:{n:'نیاز به مرور',c:'#ffd29a'}}
export const SEED_LISTS:{title:string;emoji:string;items:string[]}[]=[
  {title:'مدارک اپلای PhD',emoji:'🎓',items:DOCS},
  {title:'برنامهٔ وعده‌ها (۳ وعدهٔ ایرانی)',emoji:'🍽',items:['صبحانه','ناهار (پخت حدود ساعت ۹ برای دو نفر)','شام']},
  {title:'خرید هفتگی',emoji:'🛒',items:[]},
  {title:'قرار و فعالیت مشترک',emoji:'💞',items:['قرار شبانه','فعالیت مشترک','رویداد خانوادگی','استراحت و تفریح','سفر']},
  {title:'پروژه‌های GitHub',emoji:'💻',items:['LUNAR','LUMI Academy']},
  {title:'دوره‌های زیبایی (ترکیه، امارات، ارمنستان)',emoji:'💉',items:['بررسی دوره‌ها و هزینه‌ها']}]
export const SEED_ROUTINES:{title:string;area:string;start:string;mins:number;repeat:'daily'|'weekly'}[]=[
  {title:'مرور هفتگی',area:'journal',start:'20:00',mins:30,repeat:'weekly'},
  {title:'بازتاب روزانه (پروژه ۱۸۰)',area:'journal',start:'21:00',mins:10,repeat:'daily'},
  {title:'روتین پوست صبح و آب',area:'beauty',start:'08:00',mins:10,repeat:'daily'},
  {title:'مطالعهٔ بالینی',area:'medical',start:'10:00',mins:45,repeat:'daily'},
  {title:'یوگا و کشش',area:'health',start:'18:00',mins:20,repeat:'weekly'}]
export const LUMI_URL='https://maryamnayebi1999.github.io/lumi-academy/#/'
