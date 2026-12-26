export type PersianMediaResult = {
  id: string
  title: string
  originalTitle?: string
  sub: string
  year: string
  pages?: number
  cover?: string
  desc?: string
  genre?: string
  kind?: 'movie' | 'series' | 'book'
  translator?: string
  hasPersian?: boolean
  url?: string
  src: string
}

export type CuratedPersianBook = {
  title: string
  originalTitle: string
  author: string
  translator: string
  publisher: string
  year: string
  category: string
  pages: number
  rating: string
  blurb: string
  why: string
}

export const PERSIAN_BOOK_CATEGORIES = [
  'رمان',
  'فانتزی',
  'روانشناسی',
  'توسعهٔ فردی',
  'تاریخ',
  'علمی',
  'فلسفه',
  'جنایی و معمایی',
  'کلاسیک',
  'شعر',
  'داستان ایرانی',
  'کودک',
  'هنر',
  'آشپزی',
  'مذهبی',
] as const

export const CATEGORY_WIKI_QUERY: Record<string, string> = {
  رمان: 'رمان ترجمه فارسی',
  فانتزی: 'رمان فانتزی کتاب',
  روانشناسی: 'کتاب روان‌شناسی',
  'توسعهٔ فردی': 'کتاب خودیاری موفقیت',
  تاریخ: 'کتاب تاریخ',
  علمی: 'کتاب علمی فیزیک زیست',
  فلسفه: 'کتاب فلسفه',
  'جنایی و معمایی': 'رمان جنایی پلیسی',
  کلاسیک: 'رمان کلاسیک ادبیات جهان',
  شعر: 'دیوان شعر فارسی',
  'داستان ایرانی': 'رمان ایرانی نویسنده',
  کودک: 'کتاب کودک نوجوان',
  هنر: 'کتاب هنر نقاشی سینما',
  آشپزی: 'کتاب آشپزی ایرانی',
  مذهبی: 'کتاب عرفان اسلامی',
}

export const CATEGORY_GBOOKS_QUERY: Record<string, string> = {
  رمان: 'رمان ترجمه',
  فانتزی: 'فانتزی رمان',
  روانشناسی: 'روانشناسی',
  'توسعهٔ فردی': 'موفقیت عادت',
  تاریخ: 'تاریخ',
  علمی: 'علمی نجوم فیزیک',
  فلسفه: 'فلسفه',
  'جنایی و معمایی': 'جنایی معمایی',
  کلاسیک: 'رمان کلاسیک',
  شعر: 'شعر دیوان',
  'داستان ایرانی': 'رمان ایرانی',
  کودک: 'کودک داستان',
  هنر: 'هنر تاریخ هنر',
  آشپزی: 'آشپزی دستور غذا',
  مذهبی: 'عرفان قرآن',
}

export const CURATED_PERSIAN_BOOKS: CuratedPersianBook[] = [
  // رمان
  {
    title: 'صد سال تنهایی',
    originalTitle: 'One Hundred Years of Solitude',
    author: 'گابریل گارسیا مارکز',
    translator: 'بهمن فرزانه',
    publisher: 'انتشارات امیرکبیر',
    year: '1967',
    category: 'رمان',
    pages: 512,
    rating: '4.1 Goodreads',
    blurb: 'سرگذشت پرشکوه و جادویی هفت نسل از خاندان بوئندیا در شهر خیالی ماکوندو.',
    why: 'از ماندگارترین رمان‌های قرن بیستم با ترجمهٔ مشهور فارسی.',
  },
  {
    title: 'کافکا در کرانه',
    originalTitle: 'Kafka on the Shore',
    author: 'هاروکی موراکامی',
    translator: 'مهدی غبرائی',
    publisher: 'انتشارات نیلوفر',
    year: '2002',
    category: 'رمان',
    pages: 640,
    rating: '4.1 Goodreads',
    blurb: 'سفر شاعرانه و رازآلود پسری پانزده‌ساله و پیرمردی که با گربه‌ها حرف می‌زند.',
    why: 'فضاسازی رویایی و خواندنی با ترجمهٔ روان مهدی غبرائی.',
  },
  {
    title: 'مردی به نام اوه',
    originalTitle: 'A Man Called Ove',
    author: 'فردریک بکمن',
    translator: 'فرناز تیمورازف',
    publisher: 'نشر نون',
    year: '2012',
    category: 'رمان',
    pages: 384,
    rating: '4.4 Goodreads',
    blurb: 'داستان گرم، طنزآمیز و اشک‌آور پیرمردی سخت‌گیر که همسایه‌های تازه‌اش زندگی‌اش را زیرورو می‌کنند.',
    why: 'یکی از محبوب‌ترین رمان‌های حال‌خوب‌کن ترجمه‌شده در ایران.',
  },
  {
    title: 'بادبادک‌باز',
    originalTitle: 'The Kite Runner',
    author: 'خالد حسینی',
    translator: 'مهدی غبرائی',
    publisher: 'نشر ثالث',
    year: '2003',
    category: 'رمان',
    pages: 416,
    rating: '4.3 Goodreads',
    blurb: 'قصهٔ دوستی، خیانت و رستگاری دو کودک در کابل قدیم و سال‌های پرآشوب پس از آن.',
    why: 'داستانی عمیق و تأثیرگذار که چندین ترجمهٔ تحسین‌شده به فارسی دارد.',
  },
  {
    title: 'جزء از کل',
    originalTitle: 'A Fraction of the Whole',
    author: 'استیو تولتز',
    translator: 'پیمان خاکسار',
    publisher: 'نشر چشمه',
    year: '2008',
    category: 'رمان',
    pages: 656,
    rating: '4.1 Goodreads',
    blurb: 'رمان پرماجرا و تلخ‌وشیرین دربارهٔ پدر و پسری عجیب در استرالیا که به یکی از پرفروش‌ترین کتاب‌های ایران تبدیل شد.',
    why: 'ترجمهٔ درخشان پیمان خاکسار این کتاب را در ایران به پدیده‌ای ادبی تبدیل کرد.',
  },
  {
    title: 'کتابخانهٔ نیمه‌شب',
    originalTitle: 'The Midnight Library',
    author: 'مت هیگ',
    translator: 'محمدصالح نورانی‌زاده',
    publisher: 'نشر کوله‌پشتی',
    year: '2020',
    category: 'رمان',
    pages: 320,
    rating: '4.0 Goodreads',
    blurb: 'در کتابخانه‌ای بین مرگ و زندگی، نورا می‌تواند زندگی‌های موازی دیگری را تجربه کند که هرکدام نتیجهٔ یک انتخاب متفاوت است.',
    why: 'فضایی فانتزی-عاطفی دربارهٔ انتخاب‌ها و آرامش در زندگی.',
  },

  // فانتزی
  {
    title: 'هری پاتر و سنگ جادو',
    originalTitle: "Harry Potter and the Philosopher's Stone",
    author: 'جی. کی. رولینگ',
    translator: 'ویدا اسلامیه',
    publisher: 'انتشارات تندیس',
    year: '1997',
    category: 'فانتزی',
    pages: 344,
    rating: '4.5 Goodreads',
    blurb: 'آغاز ماجراجویی هری پاتر در مدرسهٔ جادوگری هاگوارتز و کشف راز دنیای جادویی.',
    why: 'مجموعهٔ کلاسیک فانتزی با ترجمهٔ خاطره‌انگیز ویدا اسلامیه.',
  },
  {
    title: 'قلعهٔ متحرک هاول',
    originalTitle: "Howl's Moving Castle",
    author: 'دایانا وین جونز',
    translator: 'کیهان بهمنی',
    publisher: 'انتشارات قدیانی',
    year: '1986',
    category: 'فانتزی',
    pages: 328,
    rating: '4.3 Goodreads',
    blurb: 'دختری به نام سوفی با نفرین جادوگر به پیرزن تبدیل می‌شود و به قلعهٔ سرگردان جادوگر جوانی به نام هاول پناه می‌برد.',
    why: 'رمان جادویی و دلنشینی که الهام‌بخش انیمهٔ مشهور استودیو جیبلی است.',
  },
  {
    title: 'ارباب حلقه‌ها: یاران حلقه',
    originalTitle: 'The Fellowship of the Ring',
    author: 'جی. آر. آر. تالکین',
    translator: 'رضا علیزاده',
    publisher: 'انتشارات روزنه',
    year: '1954',
    category: 'فانتزی',
    pages: 560,
    rating: '4.4 Goodreads',
    blurb: 'آغاز حماسهٔ فرودو بگینز و یارانش برای نابودی حلقهٔ یگانه در سرزمین میانه.',
    why: 'ترجمهٔ استادانهٔ رضا علیزاده معیار ادبیات فانتزی در فارسی است.',
  },
  {
    title: 'نام باد',
    originalTitle: 'The Name of the Wind',
    author: 'پاتریک راتفوس',
    translator: 'مریم رفیعی',
    publisher: 'انتشارات بهنام',
    year: '2007',
    category: 'فانتزی',
    pages: 720,
    rating: '4.5 Goodreads',
    blurb: 'داستان زندگی کوت؛ جادوگر، موسیقی‌دان و افسانه‌ای که خودش رازهای گذشته را بازگو می‌کند.',
    why: 'از زیباترین نثرهای فانتزی معاصر با ترجمهٔ فارسی موجود.',
  },
  {
    title: 'شازده کوچولو',
    originalTitle: 'The Little Prince',
    author: 'آنتوان دو سنت‌اگزوپری',
    translator: 'احمد شاملو / محمد قاضی',
    publisher: 'انتشارات نگاه / امیرکبیر',
    year: '1943',
    category: 'فانتزی',
    pages: 112,
    rating: '4.3 Goodreads',
    blurb: 'حکایت شاعرانهٔ مسافری کوچک از اخترک ب۶۱۲ دربارهٔ دوستی، عشق و نگاه دوباره به جهان.',
    why: 'اثری جاودان با ترجمه‌های درخشان احمد شاملو و محمد قاضی.',
  },

  // روانشناسی
  {
    title: 'انسان در جست‌وجوی معنا',
    originalTitle: "Man's Search for Meaning",
    author: 'ویکتور فرانکل',
    translator: 'نهضت صالحیان / مهین میلانی',
    publisher: 'انتشارات درسا',
    year: '1946',
    category: 'روانشناسی',
    pages: 216,
    rating: '4.4 Goodreads',
    blurb: 'خاطرات و نظریهٔ معنادرمانی روان‌پزشک اتریشی دربارهٔ نیروی امید و هدف در سخت‌ترین شرایط.',
    why: 'یکی از پرفروش‌ترین و اثرگذارترین کتاب‌های روان‌شناسی در ایران.',
  },
  {
    title: 'وقتی نیچه گریست',
    originalTitle: 'When Nietzsche Wept',
    author: 'اروین یالوم',
    translator: 'سپیده حبیب',
    publisher: 'نشر کاروان / قطره',
    year: '1992',
    category: 'روانشناسی',
    pages: 480,
    rating: '4.3 Goodreads',
    blurb: 'رمان روان‌شناختی جذاب دربارهٔ گفت‌وگوهای خیالی نیچه و دکتر یوزف بروئر در وین.',
    why: 'ترکیب ادبیات و روان‌کاوی با ترجمهٔ تحسین‌شدهٔ سپیده حبیب.',
  },
  {
    title: 'هنر دوست داشتن',
    originalTitle: 'The Art of Loving',
    author: 'اریش فروم',
    translator: 'پوری سلطانی',
    publisher: 'انتشارات مروارید',
    year: '1956',
    category: 'روانشناسی',
    pages: 184,
    rating: '4.1 Goodreads',
    blurb: 'تحلیلی عمیق و خواندنی دربارهٔ عشق به‌عنوان هنری که نیاز به آگاهی و تمرین دارد.',
    why: 'ترجمهٔ کلاسیک پوری سلطانی دهه‌هاست در میان محبوب‌ترین کتاب‌های فارسی است.',
  },
  {
    title: 'تفکر، سریع و کند',
    originalTitle: 'Thinking, Fast and Slow',
    author: 'دانیل کانمن',
    translator: 'فروغ تالبی',
    publisher: 'انتشارات نوین',
    year: '2011',
    category: 'روانشناسی',
    pages: 608,
    rating: '4.2 Goodreads',
    blurb: 'بررسی دو نظام تصمیم‌گیری ذهن انسان و سوگیری‌های شناختی که زندگی روزمره را شکل می‌دهند.',
    why: 'اثر علمی برندهٔ نوبل با ترجمه‌های معتبر به فارسی.',
  },
  {
    title: 'انسان خردمند در آینهٔ روان (چگونه از تنهایی نترسیم)',
    originalTitle: "Maybe You Should Talk to Someone",
    author: 'لوری گاتلیب',
    translator: 'امید سهرابی‌نیک',
    publisher: 'انتشارات میلکان',
    year: '2019',
    category: 'روانشناسی',
    pages: 480,
    rating: '4.4 Goodreads',
    blurb: 'نگاهی صادقانه و صمیمی به اتاق روان‌درمانی از زبان درمانگری که خودش مراجع می‌شود.',
    why: 'از محبوب‌ترین کتاب‌های روان‌شناسی داستانی در ایران با ترجمهٔ روان.',
  },

  // توسعهٔ فردی
  {
    title: 'عادت‌های اتمی',
    originalTitle: 'Atomic Habits',
    author: 'جیمز کلیر',
    translator: 'هادی بهمنی',
    publisher: 'نشر نوین',
    year: '2018',
    category: 'توسعهٔ فردی',
    pages: 320,
    rating: '4.4 Goodreads',
    blurb: 'راهنمای عملی ساختن عادت‌های کوچک و ماندگار که به‌تدریج نتایج بزرگ می‌آفرینند.',
    why: 'پرفروش‌ترین کتاب توسعهٔ فردی ترجمه‌شده در بازار کتاب ایران.',
  },
  {
    title: 'کار عمیق',
    originalTitle: 'Deep Work',
    author: 'کال نیوپورت',
    translator: 'نرگس زارعی',
    publisher: 'انتشارات آموخته',
    year: '2016',
    category: 'توسعهٔ فردی',
    pages: 296,
    rating: '4.2 Goodreads',
    blurb: 'قواعد علمی برای تمرکز عمیق و بی‌حواس‌پرتی در دنیای پرهیاهوی دیجیتال.',
    why: 'برای مطالعه، پژوهش و کارهای فکری عمیق فوق‌العاده کاربردی است.',
  },
  {
    title: 'قدرت عادت',
    originalTitle: 'The Power of Habit',
    author: 'چارلز داهیگ',
    translator: 'جمال قمری',
    publisher: 'نشر نوین',
    year: '2012',
    category: 'توسعهٔ فردی',
    pages: 384,
    rating: '4.1 Goodreads',
    blurb: 'چرا عادت‌ها شکل می‌گیرند و چطور می‌توانیم حلقهٔ عادت را برای تغییر زندگی بازطراحی کنیم.',
    why: 'کتابی مستند و جذاب با ترجمه‌های متعدد فارسی.',
  },
  {
    title: 'تفکر و بازاندیشی',
    originalTitle: 'Think Again',
    author: 'آدام گرانت',
    translator: 'مریم تقدیسی',
    publisher: 'نشر میلکان',
    year: '2021',
    category: 'توسعهٔ فردی',
    pages: 352,
    rating: '4.2 Goodreads',
    blurb: 'اهمیت فروتنی فکری، بازنگری در باورها و لذت یادگرفتن دوباره.',
    why: 'با ترجمهٔ دقیق نشر میلکان یکی از محبوب‌ترین کتاب‌های سال‌های اخیر است.',
  },

  // تاریخ
  {
    title: 'انسان خردمند',
    originalTitle: 'Sapiens: A Brief History of Humankind',
    author: 'یووال نوح هراری',
    translator: 'نیک گرگین',
    publisher: 'نشر نو',
    year: '2011',
    category: 'تاریخ',
    pages: 560,
    rating: '4.4 Goodreads',
    blurb: 'روایتی جذاب از تاریخ هفتاد هزار سالهٔ انسان، از انقلاب شناختی تا عصر علم و فناوری.',
    why: 'با ترجمهٔ معتبر نشر نو یکی از پرمخاطب‌ترین کتاب‌های تاریخ در ایران است.',
  },
  {
    title: 'اسلحه‌ها، میکروب‌ها و فولاد',
    originalTitle: 'Guns, Germs, and Steel',
    author: 'جرد دایموند',
    translator: 'حسن مرتضوی',
    publisher: 'نشر چشمه / بازتاب‌نگار',
    year: '1997',
    category: 'تاریخ',
    pages: 592,
    rating: '4.0 Goodreads',
    blurb: 'پاسخی علمی و تاریخی به این پرسش که چرا سرنوشت تمدن‌های انسانی متفاوت رقم خورد.',
    why: 'برندهٔ جایزه پولیتزر با ترجمهٔ فارسی شناخته‌شده.',
  },
  {
    title: 'تاریخ ایران باستان (ایران در زمان ساسانیان)',
    originalTitle: "L'Iran sous les Sassanides",
    author: 'آرتور کریستن‌سن',
    translator: 'رشید یاسمی',
    publisher: 'انتشارات امیرکبیر / نگاه',
    year: '1936',
    category: 'تاریخ',
    pages: 480,
    rating: '4.3 Goodreads',
    blurb: 'مرجعی کلاسیک و خواندنی دربارهٔ ساختار فرهنگی، اجتماعی و سیاسی ایران دورهٔ ساسانی.',
    why: 'ترجمهٔ ماندگار رشید یاسمی از ستون‌های تاریخ‌پژوهی فارسی.',
  },

  // علمی
  {
    title: 'کیهان',
    originalTitle: 'Cosmos',
    author: 'کارل سیگن',
    translator: 'محمدرضا محجوب',
    publisher: 'انتشارات مازیار',
    year: '1980',
    category: 'علمی',
    pages: 416,
    rating: '4.4 Goodreads',
    blurb: 'سفری شاعرانه و علمی در ژرفای ستارگان، کهکشان‌ها و تاریخ علم اخترشناسی.',
    why: 'کلاسیک علم به زبان ساده با ترجمهٔ فارسی محبوب.',
  },
  {
    title: 'ژن: تاریخ خودمانی',
    originalTitle: 'The Gene: An Intimate History',
    author: 'سیدارتا موکرجی',
    translator: 'نیلوفر رحمت‌الهی / مهرانگیز',
    publisher: 'انتشارات مازیار / نو',
    year: '2016',
    category: 'علمی',
    pages: 640,
    rating: '4.4 Goodreads',
    blurb: 'روایتی زنده و ادبی از کشف ژن، DNA و آیندهٔ پزشکی ژنتیک و سلول‌ها.',
    why: 'برای علاقه‌مندان زیست‌پزشکی و پژوهش یکی از بهترین کتاب‌های ترجمه‌شده است.',
  },
  {
    title: 'امپراتور همهٔ بیماری‌ها',
    originalTitle: 'The Emperor of All Maladies',
    author: 'سیدارتا موکرجی',
    translator: 'محمدرضا نصرآبادی',
    publisher: 'نشر نو',
    year: '2010',
    category: 'علمی',
    pages: 672,
    rating: '4.3 Goodreads',
    blurb: 'زندگینامهٔ علمی و تاریخی سرطان و مبارزهٔ پزشکان و پژوهشگران در طول قرن‌ها.',
    why: 'برندهٔ پولیتزر؛ ترجمه‌شده به فارسی و الهام‌بخش برای حوزهٔ پژوهش پزشکی.',
  },
  {
    title: 'تاریخچهٔ زمان',
    originalTitle: 'A Brief History of Time',
    author: 'استیون هاوکینگ',
    translator: 'محمدرضا محجوب',
    publisher: 'شرکت سهامی انتشار',
    year: '1988',
    category: 'علمی',
    pages: 264,
    rating: '4.2 Goodreads',
    blurb: 'مقدمه‌ای روشن و جذاب دربارهٔ سیاه‌چاله‌ها، بیگ‌بنگ، زمان و قوانین کیهان.',
    why: 'ترجمهٔ کلاسیک فارسی آن ده‌ها بار تجدید چاپ شده است.',
  },

  // فلسفه
  {
    title: 'دنیای سوفی',
    originalTitle: "Sophie's World",
    author: 'یوستین گردر',
    translator: 'حسن کامشاد',
    publisher: 'انتشارات نیلوفر',
    year: '1991',
    category: 'فلسفه',
    pages: 624,
    rating: '4.0 Goodreads',
    blurb: 'دختری چهارده‌ساله نامه‌های اسرارآمیزی دریافت می‌کند که او را به سفری در تاریخ فلسفه می‌برد.',
    why: 'بهترین دروازه برای تاریخ فلسفه با ترجمهٔ بی‌نظیر حسن کامشاد.',
  },
  {
    title: 'تسلی‌بخش‌های فلسفه',
    originalTitle: 'The Consolations of Philosophy',
    author: 'آلن دو باتن',
    translator: 'عرفان ثابتی',
    publisher: 'انتشارات ققنوس',
    year: '2000',
    category: 'فلسفه',
    pages: 280,
    rating: '4.0 Goodreads',
    blurb: 'چگونه سقراط، اپیکور، سنکا، مونتنی و نیچه به مشکلات واقعی روزمرهٔ ما آرامش می‌دهند.',
    why: 'خواندنی، ظریف و با ترجمهٔ بسیار روان عرفان ثابتی.',
  },
  {
    title: 'تأملات',
    originalTitle: 'Meditations',
    author: 'مارکوس اورلیوس',
    translator: 'غلامحسین سالمی / عرفان ثابتی',
    publisher: 'انتشارات ققنوس',
    year: '180',
    category: 'فلسفه',
    pages: 240,
    rating: '4.3 Goodreads',
    blurb: 'یادداشت‌های شخصی امپراتور رواقی روم دربارهٔ آرامش ذهن، خودشناسی و گذر زمان.',
    why: 'از زیباترین آثار فلسفهٔ رواقی که ترجمه‌های فارسی بسیار خوبی دارد.',
  },

  // جنایی و معمایی
  {
    title: 'و سپس هیچ‌کس نماند',
    originalTitle: 'And Then There Were None',
    author: 'آگاتا کریستی',
    translator: 'محمدعلی ایزدی / مجتبی ویسی',
    publisher: 'انتشارات هرمس',
    year: '1939',
    category: 'جنایی و معمایی',
    pages: 288,
    rating: '4.3 Goodreads',
    blurb: 'ده مهمان به جزیره‌ای دورافتاده دعوت می‌شوند و با معمایی نفس‌گیر روبه‌رو می‌شوند.',
    why: 'پرفروش‌ترین رمان معمایی تاریخ با ترجمهٔ دقیق نشر هرمس.',
  },
  {
    title: 'دختر گم‌شده',
    originalTitle: 'Gone Girl',
    author: 'گیلین فلین',
    translator: 'نیلوفر امن‌زاده',
    publisher: 'انتشارات آموت',
    year: '2012',
    category: 'جنایی و معمایی',
    pages: 528,
    rating: '4.1 Goodreads',
    blurb: 'در پنجمین سالگرد ازدواج، ایمی ناپدید می‌شود و رازهای تکان‌دهنده یکی‌یکی آشکار می‌گردد.',
    why: 'از هیجان‌انگیزترین تریلرهای روان‌شناختی ترجمه‌شده در ایران.',
  },
  {
    title: 'ماجراهای شرلوک هولمز',
    originalTitle: 'The Adventures of Sherlock Holmes',
    author: 'آرتور کانن دویل',
    translator: 'کریم امامی / مژده دقیقی',
    publisher: 'انتشارات هرمس / ماهی',
    year: '1892',
    category: 'جنایی و معمایی',
    pages: 384,
    rating: '4.3 Goodreads',
    blurb: 'مجموعهٔ پرونده‌های هوشمندانه و کلاسیک کارآگاه افسانه‌ای خیابان بیکر ۲۲۱ بی.',
    why: 'کلاسیک دوست‌داشتنی پلیسی با ترجمه‌های معتبر فارسی.',
  },

  // کلاسیک
  {
    title: 'غرور و تعصب',
    originalTitle: 'Pride and Prejudice',
    author: 'جین آستن',
    translator: 'رضا رضایی',
    publisher: 'نشر نی',
    year: '1813',
    category: 'کلاسیک',
    pages: 488,
    rating: '4.3 Goodreads',
    blurb: 'داستان ظریف و طنزآمیز الیزابت بنت و آقای دارسی در انگلستان قرن نوزدهم.',
    why: 'ترجمهٔ استادانهٔ رضا رضایی شیرینی نثر جین آستن را حفظ کرده است.',
  },
  {
    title: 'جنایت و مکافات',
    originalTitle: 'Crime and Punishment',
    author: 'فئودور داستایوفسکی',
    translator: 'مهری آهی / سروش حبیبی',
    publisher: 'انتشارات خوارزمی / نیلوفر',
    year: '1866',
    category: 'کلاسیک',
    pages: 640,
    rating: '4.3 Goodreads',
    blurb: 'بررسی تکان‌دهندهٔ وجدان، گناه و رستگاری در ذهن راسکولنیکف در سن‌پترزبورگ.',
    why: 'شاهکار ادبیات روس با ترجمه‌های ماندگار فارسی.',
  },
  {
    title: 'شب‌های روشن',
    originalTitle: 'White Nights',
    author: 'فئودور داستایوفسکی',
    translator: 'سروش حبیبی',
    publisher: 'نشر ماهی',
    year: '1848',
    category: 'کلاسیک',
    pages: 120,
    rating: '4.1 Goodreads',
    blurb: 'داستان کوتاه و شاعرانهٔ چهار شب ملاقات دو جوان تنها کنار کانال‌های سن‌پترزبورگ.',
    why: 'کوتاه، عاطفی و بسیار محبوب با ترجمهٔ سروش حبیبی در نشر ماهی.',
  },

  // شعر
  {
    title: 'دیوان حافظ',
    originalTitle: 'Divan-e Hafez',
    author: 'خواجه شمس‌الدین محمد حافظ شیرازی',
    translator: 'زبان اصلی فارسی (تصحیح محمد قزوینی / سایه)',
    publisher: 'انتشارات زوار / کارنامه',
    year: '1390',
    category: 'شعر',
    pages: 520,
    rating: '4.6 Goodreads',
    blurb: 'غزل‌های جاودانهٔ لسان‌الغیب سرشار از عشق، عرفان، رندی و موسیقی زبان فارسی.',
    why: 'گنجینهٔ بی‌همتای ادب فارسی.',
  },
  {
    title: 'هشت کتاب',
    originalTitle: 'Hasht Ketab',
    author: 'سهراب سپهری',
    translator: 'زبان اصلی فارسی',
    publisher: 'انتشارات طهوری',
    year: '1977',
    category: 'شعر',
    pages: 480,
    rating: '4.4 Goodreads',
    blurb: 'مجموعهٔ کامل هشت دفتر شعر سپهری با نگاهی آرام، طبیعت‌گرا و شاعرانه به زندگی.',
    why: 'از آرامش‌بخش‌ترین کتاب‌های شعر معاصر فارسی.',
  },
  {
    title: 'تولدی دیگر',
    originalTitle: 'Another Birth',
    author: 'فروغ فرخزاد',
    translator: 'زبان اصلی فارسی',
    publisher: 'انتشارات مروارید',
    year: '1964',
    category: 'شعر',
    pages: 168,
    rating: '4.5 Goodreads',
    blurb: 'نقطهٔ اوج شعر معاصر فارسی با زبانی صمیمی، عمیق و زنانه.',
    why: 'از ماندگارترین آثار شعر نو ایران.',
  },

  // داستان ایرانی
  {
    title: 'سمفونی مردگان',
    originalTitle: 'Symphony of the Dead',
    author: 'عباس معروفی',
    translator: 'زبان اصلی فارسی',
    publisher: 'انتشارات ققنوس',
    year: '1989',
    category: 'داستان ایرانی',
    pages: 344,
    rating: '4.2 Goodreads',
    blurb: 'داستان تکان‌دهنده و چندصدایی خانوادهٔ اورخانی در اردبیل در زمستانی سرد و طولانی.',
    why: 'از برجسته‌ترین رمان‌های مدرن ایران.',
  },
  {
    title: 'چشم‌هایش',
    originalTitle: 'Her Eyes',
    author: 'بزرگ علوی',
    translator: 'زبان اصلی فارسی',
    publisher: 'انتشارات نگاه',
    year: '1952',
    category: 'داستان ایرانی',
    pages: 272,
    rating: '4.1 Goodreads',
    blurb: 'راز یک تابلوی نقاشی از استادی بزرگ و داستان عاشقانه‌ای که پشت چشم‌های آن پنهان است.',
    why: 'رمان عاشقانه و رازآلود ماندگار از ادبیات معاصر ایران.',
  },
  {
    title: 'سووشون',
    originalTitle: 'Savushun',
    author: 'سیمین دانشور',
    translator: 'زبان اصلی فارسی',
    publisher: 'انتشارات خوارزمی',
    year: '1969',
    category: 'داستان ایرانی',
    pages: 304,
    rating: '4.0 Goodreads',
    blurb: 'زندگی زری و یوسف در شیراز دههٔ ۱۳۲۰، از محبوب‌ترین رمان‌های تاریخ ادبیات ایران.',
    why: 'نخستین رمان ماندگار از یک نویسندهٔ زن ایرانی.',
  },

  // کودک
  {
    title: 'ماهی سیاه کوچولو',
    originalTitle: 'The Little Black Fish',
    author: 'صمد بهرنگی',
    translator: 'زبان اصلی فارسی',
    publisher: 'کانون پرورش فکری',
    year: '1968',
    category: 'کودک',
    pages: 56,
    rating: '4.3 Goodreads',
    blurb: 'قصهٔ ماهی کوچکی که برای دیدن دریا راهی سفری شجاعانه می‌شود.',
    why: 'برندهٔ جایزهٔ هانس کریستین اندرسن و از کلاسیک‌های جاودان.',
  },
  {
    title: 'ماتیلدا',
    originalTitle: 'Matilda',
    author: 'رولد دال',
    translator: 'محبوبه نجف‌خانی',
    publisher: 'نشر افق',
    year: '1988',
    category: 'کودک',
    pages: 240,
    rating: '4.3 Goodreads',
    blurb: 'داستان دختربچهٔ باهوش و کتاب‌دوستی که نیروی شگفت‌انگیزی برای تغییر سرنوشتش دارد.',
    why: 'ترجمهٔ دلنشین محبوبه نجف‌خانی در نشر افق.',
  },

  // هنر
  {
    title: 'تاریخ هنر',
    originalTitle: 'The Story of Art',
    author: 'ارنست گامبریچ',
    translator: 'علی رامین',
    publisher: 'نشر نی',
    year: '1950',
    category: 'هنر',
    pages: 688,
    rating: '4.4 Goodreads',
    blurb: 'خواندنی‌ترین سفر در تاریخ نقاشی، مجسمه‌سازی و معماری از غارهای باستان تا هنر مدرن.',
    why: 'مرجع اصلی تاریخ هنر در ایران با ترجمهٔ فاخر علی رامین.',
  },
  {
    title: 'روش‌های دیدن',
    originalTitle: 'Ways of Seeing',
    author: 'جان برگر',
    translator: 'پرویز جاهد / فروزنده داورپناه',
    publisher: 'نشر ناهید / آگاه',
    year: '1972',
    category: 'هنر',
    pages: 176,
    rating: '4.2 Goodreads',
    blurb: 'نگاهی تازه و تیزبین به نحوهٔ تماشای نقاشی‌ها، عکس‌ها و تصاویر تبلیغاتی در فرهنگ معاصر.',
    why: 'کتاب کوتاه و تأثیرگذار برای درک عمیق‌تر زیبایی‌شناسی.',
  },

  // آشپزی
  {
    title: 'مستطاب آشپزی',
    originalTitle: 'Mostatab-e Ashpazi',
    author: 'نجف دریابندری',
    translator: 'زبان اصلی فارسی',
    publisher: 'نشر کارنامه',
    year: '2000',
    category: 'آشپزی',
    pages: 1120,
    rating: '4.5 Goodreads',
    blurb: 'دایره‌المعارف شیرین، ادبی و دقیق آشپزی ایرانی و ملل نوشتهٔ نجف دریابندری و فهیمه راستکار.',
    why: 'معروف‌ترین و محبوب‌ترین کتاب آشپزی تاریخ ایران.',
  },
  {
    title: 'نمک، چربی، اسید، حرارت',
    originalTitle: 'Salt, Fat, Acid, Heat',
    author: 'ثمین نصرت',
    translator: 'نازنین قریشی',
    publisher: 'نشر اطراف / میلکان',
    year: '2017',
    category: 'آشپزی',
    pages: 480,
    rating: '4.4 Goodreads',
    blurb: 'آشنایی با چهار عنصر اصلی که هر غذای ساده‌ای را به تجربه‌ای بی‌نظیر تبدیل می‌کند.',
    why: 'ترکیب علم آشپزی و تصویرگری زیبا به قلم سرآشپز ایرانی‌تبار.',
  },

  // مذهبی
  {
    title: 'فیه ما فیه',
    originalTitle: 'Fihi Ma Fihi',
    author: 'جلال‌الدین محمد مولوی',
    translator: 'زبان اصلی فارسی',
    publisher: 'انتشارات امیرکبیر / نگاه',
    year: '1273',
    category: 'مذهبی',
    pages: 380,
    rating: '4.5 Goodreads',
    blurb: 'گفتارها و نثر صمیمی مولانا دربارهٔ عرفان، آرامش دل، عشق و معنی زیستن.',
    why: 'از زیباترین و آرام‌بخش‌ترین متون عرفانی زبان فارسی.',
  },
  {
    title: 'کیمیاگر',
    originalTitle: 'The Alchemist',
    author: 'پائولو کوئیلو',
    translator: 'آرش حجازی / حسین نعیمی',
    publisher: 'انتشارات کاروان / ثالث',
    year: '1988',
    category: 'مذهبی',
    pages: 208,
    rating: '3.9 Goodreads',
    blurb: 'داستان معنوی چوپان جوانی که برای کشف افسانهٔ شخصی خود راهی سفر در صحرا می‌شود.',
    why: 'پرفروش‌ترین رمان عرفانی-معنوی ترجمه‌شده در ایران.',
  },
]

export const hasPersian = (text: string): boolean => /[\u0600-\u06FF]/.test(text)

export function normalizePersian(text: string): string {
  return text
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

export function extractYear(text: string): string {
  const m = text.match(/\b(1[34]\d{2}|1[89]\d{2}|20\d{2})\b/)
  return m ? m[1] : ''
}

export function cleanWikiTitle(title: string): string {
  return title
    .replace(/\s*\((?:کتاب|رمان|فیلم(?:\s+[\d۰-۹]{4})?|مجموعهٔ?\s*تلویزیونی|سریال|انیمیشن|انیمه|مستند|نمایشنامه|دیوان|شعر)\)\s*$/g, '')
    .trim()
}

export function stripTags(text: unknown, maxLen = 400): string {
  return String(text || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen)
}

export function guessPersianCategory(text: string, fallback = 'رمان'): string {
  const n = normalizePersian(text)
  if (/شعر|دیوان|غزل|مثنوی|رباعی/.test(n)) return 'شعر'
  if (/فانتزی|جادو|هاگوارتز|اژدها|اسطوره/.test(n)) return 'فانتزی'
  if (/روان ?شناس|روانکاو|اضطراب|افسردگ|ذهن|درمان/.test(n)) return 'روانشناسی'
  if (/توسعه فردی|عادت|موفقیت|خودیاری|تمرکز/.test(n)) return 'توسعهٔ فردی'
  if (/جنایی|پلیسی|معمایی|قتل|کارآگاه|رازآلود/.test(n)) return 'جنایی و معمایی'
  if (/تاریخ|امپراتوری|قرن|سلسله|جنگ جهانی|ساسان|هخامنش/.test(n)) return 'تاریخ'
  if (/فلسف|سقراط|افلاطون|نیچه|کانت|رواق|وجود/.test(n)) return 'فلسفه'
  if (/فیزیک|نجوم|زیست|ژنتیک|علمی|پزشکی|سرطان|کیهان/.test(n)) return 'علمی'
  if (/کودک|نوجوان/.test(n)) return 'کودک'
  if (/آشپزی|غذا|دستور پخت/.test(n)) return 'آشپزی'
  if (/هنر|نقاش|معماری|مجسمه/.test(n)) return 'هنر'
  if (/عرفان|قرآن|مذهب|اسلام|دینی|معنوی/.test(n)) return 'مذهبی'
  if (/کلاسیک/.test(n)) return 'کلاسیک'
  if (/نویسنده ایرانی|رمان ایرانی|داستان ایرانی/.test(n)) return 'داستان ایرانی'
  return fallback
}

export function pickCuratedPersianBooks(opts: {
  category?: string
  query?: string
  limit?: number
}): CuratedPersianBook[] {
  const limit = opts.limit ?? 6
  const cat = (opts.category || '').trim()
  const q = normalizePersian(opts.query || '')

  let pool = [...CURATED_PERSIAN_BOOKS]
  if (q) {
    const matched = pool.filter((b) =>
      normalizePersian(
        `${b.title} ${b.originalTitle} ${b.author} ${b.translator} ${b.category} ${b.blurb}`
      ).includes(q)
    )
    if (matched.length) return matched.slice(0, limit)
    // Fall back to category if query did not hit curated catalog directly
  }
  if (cat && cat !== 'همه') {
    const byCat = pool.filter((b) => b.category === cat)
    if (byCat.length) pool = byCat
  }
  return pool.slice(0, limit)
}

export function dedupeMediaResults<T extends { title: string; year?: string }>(items: T[]): T[] {
  const seen = new Set<string>()
  const out: T[] = []
  for (const it of items) {
    const key = normalizePersian(cleanWikiTitle(it.title)) + '|' + (it.year || '').slice(0, 4)
    if (!key || key === '|' || seen.has(key)) continue
    seen.add(key)
    out.push(it)
  }
  return out
}

async function fetchJson(url: string, ms = 8500): Promise<any> {
  const ac = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = typeof window !== 'undefined' ? window.setTimeout(() => ac?.abort(), ms) : null
  try {
    const r = await fetch(url, { signal: ac?.signal })
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return await r.json()
  } finally {
    if (timer !== null && typeof window !== 'undefined') window.clearTimeout(timer)
  }
}

export async function resolvePersianToEnglish(query: string): Promise<{
  en: string
  faTitle?: string
  faDesc?: string
  faThumb?: string
}> {
  const q = query.trim()
  if (!q || !hasPersian(q)) return { en: q }
  try {
    const url = `https://fa.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      q
    )}&gsrlimit=1&prop=langlinks|pageimages|extracts&lllang=en&piprop=thumbnail&pithumbsize=480&exintro=1&explaintext=1&exchars=360&format=json&origin=*`
    const data = await fetchJson(url, 5500)
    const pages = Object.values((data?.query?.pages || {}) as Record<string, any>)
    const page = pages[0]
    if (!page) return { en: q }
    const enRaw = page?.langlinks?.[0]?.['*']
    const en = enRaw ? String(enRaw).replace(/\s*\([^)]*\)\s*$/, '').trim() : q
    return {
      en: en || q,
      faTitle: cleanWikiTitle(String(page.title || '')),
      faDesc: stripTags(page.extract, 380),
      faThumb: page?.thumbnail?.source ? String(page.thumbnail.source).replace(/^http:\/\//, 'https://') : undefined,
    }
  } catch {
    return { en: q }
  }
}

export async function searchPersianWikipediaBooks(query: string, limit = 6): Promise<PersianMediaResult[]> {
  const q = query.trim()
  if (!q) return []
  const searchTerm = /کتاب|رمان|دیوان|شعر/.test(q) ? q : `${q} کتاب`
  const url = `https://fa.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=${Math.min(
    10,
    limit + 3
  )}&prop=pageimages|extracts|langlinks&lllang=en&piprop=thumbnail&pithumbsize=480&exintro=1&explaintext=1&exchars=420&gsrsearch=${encodeURIComponent(
    searchTerm
  )}`
  const data = await fetchJson(url)
  const pages = Object.values((data?.query?.pages || {}) as Record<string, any>)
  pages.sort((a, b) => (a.index || 0) - (b.index || 0))
  const out: PersianMediaResult[] = []
  for (const p of pages) {
    const rawTitle = String(p.title || '')
    const title = cleanWikiTitle(rawTitle)
    const extract = String(p.extract || '')
    if (!title) continue
    // Try extracting author heuristic from common Persian Wikipedia phrasing
    const authorMatch = extract.match(/(?:اثر|نوشتهٔ?|تألیف|سرودهٔ?)\s+([^،.؛(]{3,42})/)
    const translatorMatch = extract.match(/ترجمهٔ?\s+([^،.؛(]{3,40})/)
    const enTitle = p?.langlinks?.[0]?.['*']
      ? String(p.langlinks[0]['*']).replace(/\s*\([^)]*\)\s*$/, '').trim()
      : ''
    out.push({
      id: 'fawb-' + p.pageid,
      title,
      originalTitle: enTitle || undefined,
      sub: authorMatch ? authorMatch[1].trim() : 'ویکی‌پدیای فارسی',
      translator: translatorMatch ? translatorMatch[1].trim() : undefined,
      year: extractYear(extract),
      cover: p?.thumbnail?.source ? String(p.thumbnail.source).replace(/^http:\/\//, 'https://') : undefined,
      desc: stripTags(extract, 380),
      genre: guessPersianCategory(`${rawTitle} ${extract}`, 'رمان'),
      kind: 'book',
      hasPersian: true,
      url: `https://fa.wikipedia.org/wiki/${encodeURIComponent(rawTitle.replace(/ /g, '_'))}`,
      src: 'ویکی‌پدیای فارسی',
    })
    if (out.length >= limit) break
  }
  return out
}

export async function searchPersianWikipediaMovies(query: string, limit = 6): Promise<PersianMediaResult[]> {
  const q = query.trim()
  if (!q) return []
  const searchTerm = /فیلم|سریال|انیمیشن|انیمه/.test(q) ? q : `${q} فیلم`
  const url = `https://fa.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=${Math.min(
    10,
    limit + 3
  )}&prop=pageimages|extracts|langlinks&lllang=en&piprop=thumbnail&pithumbsize=480&exintro=1&explaintext=1&exchars=420&gsrsearch=${encodeURIComponent(
    searchTerm
  )}`
  const data = await fetchJson(url)
  const pages = Object.values((data?.query?.pages || {}) as Record<string, any>)
  pages.sort((a, b) => (a.index || 0) - (b.index || 0))
  const out: PersianMediaResult[] = []
  for (const p of pages) {
    const rawTitle = String(p.title || '')
    const title = cleanWikiTitle(rawTitle)
    const extract = String(p.extract || '')
    if (!title) continue
    const isSeries = /مجموعهٔ?\s*تلویزیونی|سریال|مینی‌سریال/.test(`${rawTitle} ${extract}`)
    const isAnim = /انیمیشن|انیمه|پویانمایی/.test(`${rawTitle} ${extract}`)
    const dirMatch = extract.match(/(?:به کارگردانی|ساختهٔ?)\s+([^،.؛(]{3,40})/)
    const enTitle = p?.langlinks?.[0]?.['*']
      ? String(p.langlinks[0]['*']).replace(/\s*\([^)]*\)\s*$/, '').trim()
      : ''
    out.push({
      id: 'fawm-' + p.pageid,
      title,
      originalTitle: enTitle || undefined,
      sub: dirMatch ? dirMatch[1].trim() : isSeries ? 'سریال · ویکی‌پدیای فارسی' : 'فیلم · ویکی‌پدیای فارسی',
      year: extractYear(extract),
      cover: p?.thumbnail?.source ? String(p.thumbnail.source).replace(/^http:\/\//, 'https://') : undefined,
      desc: stripTags(extract, 380),
      genre: isAnim
        ? 'انیمیشن'
        : /کمدی/.test(extract)
          ? 'کمدی'
          : /عاشقانه/.test(extract)
            ? 'عاشقانه'
            : /فانتزی/.test(extract)
              ? 'فانتزی'
              : /علمی.?تخیلی/.test(extract)
                ? 'علمی‌تخیلی'
                : /ترسناک|وحشت/.test(extract)
                  ? 'ترسناک'
                  : /جنایی|معمایی/.test(extract)
                    ? 'جنایی'
                    : /مستند/.test(extract)
                      ? 'مستند'
                      : /اکشن/.test(extract)
                        ? 'اکشن'
                        : 'درام',
      kind: isSeries ? 'series' : 'movie',
      hasPersian: true,
      url: `https://fa.wikipedia.org/wiki/${encodeURIComponent(rawTitle.replace(/ /g, '_'))}`,
      src: 'ویکی‌پدیای فارسی',
    })
    if (out.length >= limit) break
  }
  return out
}

export async function searchGoogleBooksPersian(
  query: string,
  opts?: { apiKey?: string; limit?: number; category?: string }
): Promise<PersianMediaResult[]> {
  const q = query.trim()
  if (!q) return []
  const max = Math.min(12, opts?.limit ?? 8)
  const keyParam = opts?.apiKey ? `&key=${encodeURIComponent(opts.apiKey)}` : ''
  const url = `https://www.googleapis.com/books/v1/volumes?maxResults=${max}&printType=books&langRestrict=fa&hl=fa&q=${encodeURIComponent(
    q
  )}${keyParam}`
  const j = await fetchJson(url)
  const out: PersianMediaResult[] = []
  for (const it of j.items || []) {
    const v = it.volumeInfo || {}
    if (!v.title) continue
    const rawCover = v.imageLinks?.thumbnail || v.imageLinks?.smallThumbnail
    out.push({
      id: 'gfa-' + it.id,
      title: String(v.title) + (v.subtitle ? ': ' + String(v.subtitle) : ''),
      sub: (v.authors || []).join('، ') || 'نسخهٔ فارسی',
      year: String(v.publishedDate || '').slice(0, 4),
      pages: v.pageCount || undefined,
      cover: rawCover ? String(rawCover).replace(/^http:\/\//, 'https://').replace('&edge=curl', '') : undefined,
      desc: stripTags(v.description, 400),
      genre: opts?.category || guessPersianCategory(`${v.title} ${(v.categories || []).join(' ')} ${v.description || ''}`, 'رمان'),
      kind: 'book',
      hasPersian: true,
      url: v.infoLink || undefined,
      src: 'Google Books فارسی',
    })
  }
  return out
}
