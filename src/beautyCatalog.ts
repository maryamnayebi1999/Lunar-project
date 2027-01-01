export type BeautyOrigin = 'iran' | 'intl'

export interface BeautyCatalogItem {
  id: string
  name: string
  brand: string
  origin: BeautyOrigin
  cat: string
  skin: string
  concerns: string[]
  actives: string
  howto: string
  keywords: string[]
}

export const BEAUTY_ORIGIN_LABEL: Record<BeautyOrigin, string> = {
  iran: 'ایرانی',
  intl: 'خارجی',
}

/**
 * Curated skincare & haircare catalog focused on Iranian pharmacy brands
 * and popular international brands available in Iran.
 * Excludes The Ordinary by user preference.
 */
export const BEAUTY_CATALOG: BeautyCatalogItem[] = [
  // ─── Iranian Pharmacy & Skincare Brands ──────────────────────────────────
  {
    id: 'ir-lafarrerr-sun-oily-clr',
    name: 'کرم ضدآفتاب و ضدلک بی‌رنگ لافارر SPF50 (پوست چرب و مستعد آکنه)',
    brand: 'لافارر (Lafarrerr)',
    origin: 'iran',
    cat: 'ضدآفتاب',
    skin: 'چرب و مختلط',
    concerns: ['ضدآفتاب', 'پوست چرب', 'جوش', 'لک', 'منافذ'],
    actives: 'عصاره گیاهان کنترل‌کننده سبوم، پاپایا، فیلترهای UVA/UVB، نیاسینامید',
    howto: 'صبح‌ها ۱۵ دقیقه قبل از آفتاب به اندازه ۲ بند انگشت روی پوست تمیز و مرطوب؛ هر ۲ تا ۳ ساعت تمدید شود.',
    keywords: ['lafarrerr', 'sunscreen', 'spf', 'oil free', 'لافارر', 'ضدآفتاب', 'ضد آفتاب', 'بی رنگ', 'چرب', 'ضدلک'],
  },
  {
    id: 'ir-lafarrerr-gel-oily',
    name: 'ژل شست‌وشوی صورت لافارر (مخصوص پوست چرب و مستعد آکنه)',
    brand: 'لافارر (Lafarrerr)',
    origin: 'iran',
    cat: 'شوینده',
    skin: 'چرب و مستعد آکنه',
    concerns: ['جوش', 'کومدون', 'منافذ', 'چربی'],
    actives: 'سالیسیلیک اسید ملایم، عصاره شیرین‌بیان، آلانتوئین',
    howto: 'صبح و شب روی پوست مرطوب ماساژ داده و پس از ۳۰ تا ۶۰ ثانیه با آب ولرم آبکشی کنید.',
    keywords: ['lafarrerr', 'cleanser', 'gel wash', 'لافارر', 'ژل شستشو', 'شوینده', 'پوست چرب', 'آکنه'],
  },
  {
    id: 'ir-lafarrerr-spot',
    name: 'ژل ضدجوش فوری لافارر',
    brand: 'لافارر (Lafarrerr)',
    origin: 'iran',
    cat: 'ضدجوش',
    skin: 'چرب و مختلط',
    concerns: ['جوش', 'التهاب', 'آکنه'],
    actives: 'سالیسیلیک اسید، عصاره درخت چای، آلانتوئین، عصاره بابونه',
    howto: 'شب‌ها یا روزی ۲ بار فقط به‌صورت موضعی روی جوش فعال بزنید.',
    keywords: ['lafarrerr', 'spot', 'acne', 'لافارر', 'ضدجوش', 'ضد جوش', 'فوری', 'آکنه'],
  },
  {
    id: 'ir-lafarrerr-niacinamide',
    name: 'سرم نیاسینامید و زینک لافارر',
    brand: 'لافارر (Lafarrerr)',
    origin: 'iran',
    cat: 'سرم',
    skin: 'چرب و مختلط',
    concerns: ['منافذ', 'لک', 'PIH', 'چربی', 'کومدون'],
    actives: 'نیاسینامید ۱۰٪، زینک PCA، آلانتوئین',
    howto: 'صبح یا شب ۲ تا ۳ قطره روی پوست تمیز و کمی مرطوب قبل از مرطوب‌کننده بزنید.',
    keywords: ['lafarrerr', 'niacinamide', 'zinc', 'serum', 'لافارر', 'سرم', 'نیاسینامید', 'زینک', 'منافذ', 'لک'],
  },
  {
    id: 'ir-prime-matte-spf50',
    name: 'ژل کرم ضدآفتاب مات‌کننده پرایم SPF50 (فاقد چربی)',
    brand: 'پرایم (Prime)',
    origin: 'iran',
    cat: 'ضدآفتاب',
    skin: 'چرب و براق',
    concerns: ['ضدآفتاب', 'چربی', 'منافذ'],
    actives: 'فیلترهای شیمیایی فاقد چربی، ترکیبات کنترل‌کننده سبوم، ویتامین E',
    howto: 'صبح‌ها مرحله آخر روتین، دو بند انگشت کامل روی صورت و گردن.',
    keywords: ['prime', 'sunscreen', 'matte', 'spf50', 'پرایم', 'ضدآفتاب', 'مات', 'فاقد چربی', 'پوست چرب'],
  },
  {
    id: 'ir-prime-salicylic',
    name: 'ژل شست‌وشوی سالیسیلیک اسید پرایم (C-Prime / Acnex)',
    brand: 'پرایم (Prime)',
    origin: 'iran',
    cat: 'شوینده',
    skin: 'چرب و کومدون‌دار',
    concerns: ['کومدون', 'جوش', 'منافذ', 'چربی'],
    actives: 'سالیسیلیک اسید، عصاره چای سبز، زینک گلوکونات',
    howto: 'یک‌بار شب‌ها (یا صبح و شب در صورت تحمل پوست) با ملایمت شست‌وشو دهید.',
    keywords: ['prime', 'acnex', 'salicylic', 'wash', 'پرایم', 'شوینده', 'سالیسیلیک', 'ژل شستشو', 'آکنه'],
  },
  {
    id: 'ir-prime-vitc-serum',
    name: 'سرم ویتامین C پرایم (C-Prime)',
    brand: 'پرایم (Prime)',
    origin: 'iran',
    cat: 'سرم',
    skin: 'انواع پوست (به‌خصوص کدر و دارای لک)',
    concerns: ['لک', 'PIH', 'روشنایی', 'آنتی‌اکسیدان'],
    actives: 'ویتامین C پایدار، هیالورونیک اسید، ویتامین E',
    howto: 'صبح‌ها روی پوست تمیز قبل از مرطوب‌کننده و ضدآفتاب استفاده شود.',
    keywords: ['prime', 'c-prime', 'vitamin c', 'serum', 'پرایم', 'سرم', 'ویتامین سی', 'ویتامین C', 'روشن کننده', 'لک'],
  },
  {
    id: 'ir-cinere-acne-gel',
    name: 'ژل ضدآکنه و کنترل چربی سینره',
    brand: 'سینره (Cinere)',
    origin: 'iran',
    cat: 'ضدجوش',
    skin: 'چرب و مستعد جوش',
    concerns: ['جوش', 'کومدون', 'التهاب'],
    actives: 'روغن درخت چای، عصاره گیاه بارهنگ، سالیسیلیک اسید',
    howto: 'روی نواحی دارای جوش و منافذ بسته پس از شست‌وشو استفاده شود.',
    keywords: ['cinere', 'acne', 'tea tree', 'سینره', 'ضدجوش', 'ژل آکنه', 'درخت چای'],
  },
  {
    id: 'ir-cinere-oilfree-moist',
    name: 'ژل مرطوب‌کننده و آبرسان فاقد چربی سینره',
    brand: 'سینره (Cinere)',
    origin: 'iran',
    cat: 'مرطوب‌کننده',
    skin: 'چرب و مختلط',
    concerns: ['آبرسانی', 'چربی', 'منافذ'],
    actives: 'هیالورونیک اسید، عصاره گیاهان آبرسان، ویتامین B5',
    howto: 'صبح و شب بعد از سرم و روی پوست کمی مرطوب بزنید.',
    keywords: ['cinere', 'moisturizer', 'oil free', 'سینره', 'مرطوب کننده', 'آبرسان', 'فاقد چربی', 'پوست چرب'],
  },
  {
    id: 'ir-cinere-micellar-oily',
    name: 'میسلار واتر پوست چرب سینره',
    brand: 'سینره (Cinere)',
    origin: 'iran',
    cat: 'پاک‌کننده',
    skin: 'چرب و مختلط',
    concerns: ['پاکسازی', 'چربی', 'آرایش'],
    actives: 'میسل‌های ملایم، عصاره خیار و چای سبز',
    howto: 'مرحله اول روتین شب با پد پنبه‌ای و سپس شست‌وشو با ژل ملایم.',
    keywords: ['cinere', 'micellar', 'سینره', 'میسلار', 'پاک کننده', 'آرایش پاک کن'],
  },
  {
    id: 'ir-ardene-sebum-wash',
    name: 'ژل شست‌وشوی صورت سبوما آردن (Sebuma)',
    brand: 'آردن (Ardene)',
    origin: 'iran',
    cat: 'شوینده',
    skin: 'چرب و مستعد آکنه',
    concerns: ['جوش', 'چربی', 'کومدون', 'منافذ'],
    actives: 'سالیسیلیک اسید، زینک PCA، عصاره درخت چای',
    howto: 'روزی ۱ تا ۲ بار صورت را بشویید و بلافاصله آبرسان فاقد چربی بزنید.',
    keywords: ['ardene', 'sebuma', 'cleanser', 'آردن', 'سبوما', 'ژل شستشو', 'شوینده', 'پوست چرب', 'آکنه'],
  },
  {
    id: 'ir-ardene-hydra-gel',
    name: 'ژل کرم آبرسان پوست چرب آردن سبوما',
    brand: 'آردن (Ardene)',
    origin: 'iran',
    cat: 'مرطوب‌کننده',
    skin: 'چرب و مختلط',
    concerns: ['آبرسانی', 'چربی', 'جوش'],
    actives: 'هیالورونیک اسید، پنتنول، نیاسینامید',
    howto: 'صبح و شب پس از شست‌وشو یا سرم روی صورت و گردن پخش کنید.',
    keywords: ['ardene', 'sebuma', 'moisturizer', 'آردن', 'سبوما', 'آبرسان', 'مرطوب کننده', 'ژل کرم'],
  },
  {
    id: 'ir-ardene-pigment-azelaic',
    name: 'کرم ضدلک و روشن‌کننده پیگمنتا آردن (دارای آزلائیک اسید)',
    brand: 'آردن (Ardene)',
    origin: 'iran',
    cat: 'سرم',
    skin: 'مستعد لک و جای جوش',
    concerns: ['لک', 'PIH', 'روشنایی', 'جوش'],
    actives: 'آزلائیک اسید، آربوتین، نیاسینامید، ویتامین C',
    howto: 'شب‌ها روی لک‌های جای جوش و نواحی تیره بزنید و صبح حتماً ضدآفتاب بزنید.',
    keywords: ['ardene', 'pigmenta', 'azelaic', 'dark spot', 'آردن', 'پیگمنتا', 'ضدلک', 'آزلائیک', 'لک', 'جای جوش'],
  },
  {
    id: 'ir-hydroderm-oilfree',
    name: 'فلوئید مرطوب‌کننده فاقد چربی هیدرودرم',
    brand: 'هیدرودرم (Hydroderm)',
    origin: 'iran',
    cat: 'مرطوب‌کننده',
    skin: 'چرب و مختلط',
    concerns: ['آبرسانی', 'سد دفاعی', 'چربی'],
    actives: 'هیالورونیک اسید، سرامید، آلانتوئین',
    howto: 'صبح و شب به‌عنوان مرطوب‌کننده سبک و غیرکومدوژنیک استفاده شود.',
    keywords: ['hydroderm', 'moisturizer', 'fluid', 'هیدرودرم', 'مرطوب کننده', 'فلوئید', 'آبرسان', 'فاقد چربی'],
  },
  {
    id: 'ir-hydroderm-sun-acne',
    name: 'کرم ضدآفتاب اویل‌فری هیدرودرم SPF50 (مخصوص پوست چرب)',
    brand: 'هیدرودرم (Hydroderm)',
    origin: 'iran',
    cat: 'ضدآفتاب',
    skin: 'چرب و مستعد آکنه',
    concerns: ['ضدآفتاب', 'چربی', 'جوش'],
    actives: 'فیلترهای UVA/UVB فاقد چربی، آنتی‌اکسیدان، کنترل‌کننده براقی',
    howto: 'هر روز صبح به مقدار کافی قبل از خروج از منزل.',
    keywords: ['hydroderm', 'sunscreen', 'oil free', 'هیدرودرم', 'ضدآفتاب', 'فاقد چربی', 'پوست چرب'],
  },
  {
    id: 'ir-hydroderm-bha-toner',
    name: 'تونر پاک‌کننده منافذ و کنترل چربی هیدرودرم',
    brand: 'هیدرودرم (Hydroderm)',
    origin: 'iran',
    cat: 'تونر',
    skin: 'چرب و مختلط',
    concerns: ['منافذ', 'کومدون', 'چربی'],
    actives: 'سالیسیلیک اسید، عصاره ویچ هزل، آلانتوئین',
    howto: 'شب‌ها ۲ تا ۳ بار در هفته با پد روی نواحی کومدون‌دار بزنید.',
    keywords: ['hydroderm', 'toner', 'bha', 'pore', 'هیدرودرم', 'تونر', 'منافذ', 'کومدون'],
  },
  {
    id: 'ir-deepsense-serum-ha',
    name: 'سرم آبرسان هیالورونیک اسید دیپ سنس (Deep Sense)',
    brand: 'دیپ سنس (Deep Sense)',
    origin: 'iran',
    cat: 'سرم',
    skin: 'انواع پوست (به‌خصوص دهیدراته و چرب)',
    concerns: ['آبرسانی', 'کدری', 'سد دفاعی'],
    actives: 'هیالورونیک اسید مولکول‌کوچک، عصاره بامبو و ویتامین B5',
    howto: 'روی پوست مرطوب صبح و شب، سپس با مرطوب‌کننده قفل شود.',
    keywords: ['deep sense', 'hyaluronic', 'serum', 'دیپ سنس', 'سرم', 'هیالورونیک', 'آبرسان'],
  },
  {
    id: 'ir-deepsense-wash-teatree',
    name: 'ژل شست‌وشوی صورت درخت چای دیپ سنس',
    brand: 'دیپ سنس (Deep Sense)',
    origin: 'iran',
    cat: 'شوینده',
    skin: 'چرب و مستعد جوش',
    concerns: ['جوش', 'چربی', 'پاکسازی'],
    actives: 'عصاره درخت چای، نیاسینامید، آملا',
    howto: 'صبح و شب پوست را شسته و خوب آبکشی کنید.',
    keywords: ['deep sense', 'tea tree', 'wash', 'دیپ سنس', 'ژل شستشو', 'شوینده', 'درخت چای'],
  },
  {
    id: 'ir-my-niacinamide',
    name: 'سرم نیاسینامید ۱۰٪ و زینک ۱٪ مای (My)',
    brand: 'مای (My)',
    origin: 'iran',
    cat: 'سرم',
    skin: 'چرب و مختلط',
    concerns: ['منافذ', 'لک', 'چربی', 'جوش'],
    actives: 'نیاسینامید ۱۰٪، زینک PCA ۱٪',
    howto: 'صبح یا شب بعد از تونر روی پوست خشک/نیمه‌مرطوب بزنید.',
    keywords: ['my', 'niacinamide', 'zinc', 'serum', 'مای', 'سرم', 'نیاسینامید', 'زینک'],
  },
  {
    id: 'ir-my-hyaluronic',
    name: 'سرم هیالورونیک اسید و B5 مای (My)',
    brand: 'مای (My)',
    origin: 'iran',
    cat: 'سرم',
    skin: 'انواع پوست',
    concerns: ['آبرسانی', 'سد دفاعی'],
    actives: 'هیالورونیک اسید، پنتنول (B5)',
    howto: 'صبح و شب روی پوست نمدار بزنید.',
    keywords: ['my', 'hyaluronic', 'b5', 'مای', 'سرم', 'هیالورونیک', 'آبرسان'],
  },
  {
    id: 'ir-my-sun-fluid',
    name: 'فلوئید ضدآفتاب بی‌رنگ مای SPF50 (مخصوص پوست چرب)',
    brand: 'مای (My)',
    origin: 'iran',
    cat: 'ضدآفتاب',
    skin: 'چرب و مختلط',
    concerns: ['ضدآفتاب', 'چربی', 'سبک'],
    actives: 'فیلترهای سبک و زودجذب UVA/UVB بدون رد سفیدی',
    howto: 'صبح‌ها دو بند انگشت کامل؛ مناسب زیر آرایش.',
    keywords: ['my', 'sunscreen', 'fluid', 'مای', 'فلوئید', 'ضدآفتاب', 'ضد آفتاب', 'بی رنگ', 'سبک'],
  },
  {
    id: 'ir-vitalayer-vitc',
    name: 'سرم ویتامین C و هیالورونیک ویتالایر (Active Vit C)',
    brand: 'ویتالایر (Vitalayer)',
    origin: 'iran',
    cat: 'سرم',
    skin: 'کدر و دارای لک',
    concerns: ['لک', 'PIH', 'روشنایی', 'آنتی‌اکسیدان'],
    actives: 'ویتامین C پایدار، هیالورونیک اسید، فرولیک اسید',
    howto: 'صبح‌ها روی پوست تمیز، حتماً همراه با ضدآفتاب.',
    keywords: ['vitalayer', 'vitamin c', 'serum', 'ویتالایر', 'سرم', 'ویتامین سی', 'ویتامین C', 'ضدلک'],
  },
  {
    id: 'ir-vitalayer-niacinamide',
    name: 'سرم نیاسینامید ۱۰٪ ویتالایر (Active B3)',
    brand: 'ویتالایر (Vitalayer)',
    origin: 'iran',
    cat: 'سرم',
    skin: 'چرب و منافذ باز',
    concerns: ['منافذ', 'چربی', 'لک', 'PIH'],
    actives: 'نیاسینامید ۱۰٪، زینک PCA، پنتنول',
    howto: 'روزی ۱ تا ۲ بار پس از شست‌وشو و قبل از مرطوب‌کننده.',
    keywords: ['vitalayer', 'niacinamide', 'b3', 'serum', 'ویتالایر', 'سرم', 'نیاسینامید', 'منافذ'],
  },
  {
    id: 'ir-vitalayer-retinol',
    name: 'سرم رتینول ۱٪ ویتالایر (به‌صورت تدریجی)',
    brand: 'ویتالایر (Vitalayer)',
    origin: 'iran',
    cat: 'سرم',
    skin: 'چرب، کومدون‌دار و دارای لک',
    concerns: ['کومدون', 'لک', 'PIH', 'بافت پوست', 'ضدپیری'],
    actives: 'رتینول کپسوله، سرامید، اسکوالان',
    howto: 'فقط شب‌ها، ابتدا هفته‌ای ۲ شب، روی پوست کاملاً خشک؛ همراه با ضدآفتاب صبحگاهی.',
    keywords: ['vitalayer', 'retinol', 'serum', 'ویتالایر', 'سرم', 'رتینول', 'جوش', 'کومدون', 'لک'],
  },
  {
    id: 'ir-vitalayer-salicylic',
    name: 'ژل ضدجوش و لایه‌بردار سالیسیلیک اسید ۲٪ ویتالایر',
    brand: 'ویتالایر (Vitalayer)',
    origin: 'iran',
    cat: 'سرم',
    skin: 'چرب و کومدون‌دار',
    concerns: ['کومدون', 'جوش', 'منافذ'],
    actives: 'سالیسیلیک اسید ۲٪، نیاسینامید، آلانتوئین',
    howto: 'شب‌ها هفته‌ای ۲ تا ۳ بار روی نواحی مستعد کومدون؛ با رتینول در یک شب مصرف نشود.',
    keywords: ['vitalayer', 'salicylic', 'bha', 'ویتالایر', 'سالیسیلیک', 'کومدون', 'جوش', 'سرم'],
  },
  {
    id: 'ir-genobiotic-sun-gel',
    name: 'فلوئید ضدآفتاب بی‌رنگ ژنوبایوتیک (پوست چرب و آکنه‌دار)',
    brand: 'ژنوبایوتیک (Genobiotic)',
    origin: 'iran',
    cat: 'ضدآفتاب',
    skin: 'چرب و مستعد آکنه',
    concerns: ['ضدآفتاب', 'چربی', 'پروبیوتیک'],
    actives: 'پری‌بیوتیک و پروبیوتیک پوستی، فیلترهای ضدآفتاب فاقد چربی، نیاسینامید',
    howto: 'هر روز صبح به مقدار کافی قبل از آفتاب.',
    keywords: ['genobiotic', 'sunscreen', 'fluid', 'ژنوبایوتیک', 'ضدآفتاب', 'فلوئید', 'پوست چرب'],
  },
  {
    id: 'ir-genobiotic-wash',
    name: 'ژل شست‌وشوی صورت پوست چرب و آکنه‌دار ژنوبایوتیک',
    brand: 'ژنوبایوتیک (Genobiotic)',
    origin: 'iran',
    cat: 'شوینده',
    skin: 'چرب و مستعد جوش',
    concerns: ['جوش', 'چربی', 'سد دفاعی'],
    actives: 'ترکیبات میکروبیوم‌دوست، سالیسیلیک اسید ملایم، زینک PCA',
    howto: 'صبح و شب به آرامی شست‌وشو داده و آبکشی کنید.',
    keywords: ['genobiotic', 'cleanser', 'wash', 'ژنوبایوتیک', 'ژل شستشو', 'شوینده', 'پوست چرب'],
  },
  {
    id: 'ir-dermasafe-repair',
    name: 'کرم ترمیم‌کننده و تسکین‌دهنده درماسیف (Dermasafe)',
    brand: 'درماسیف (Dermasafe)',
    origin: 'iran',
    cat: 'مرطوب‌کننده',
    skin: 'حساس، تحریک‌شده یا بعد از اکتیوها',
    concerns: ['سد دفاعی', 'ترمیم', 'التهاب'],
    actives: 'سرامید، مادکاسوساید (سنتلا)، پنتنول، زینک',
    howto: 'در شب‌های استراحت از رتینول/اسید یا هنگام التهاب پوست لایه نازکی بزنید.',
    keywords: ['dermasafe', 'repair', 'cica', 'درماسیف', 'ترمیم کننده', 'سرامید', 'التهاب'],
  },
  {
    id: 'ir-medilann-sun',
    name: 'کرم ضدآفتاب فاقد چربی مدیلن SPF50',
    brand: 'مدیلن (Medilann)',
    origin: 'iran',
    cat: 'ضدآفتاب',
    skin: 'چرب و مختلط',
    concerns: ['ضدآفتاب', 'چربی'],
    actives: 'فیلترهای UVA/UVB، ویتامین E، ترکیبات مات‌کننده',
    howto: 'صبح‌ها ۱۵ دقیقه قبل از خروج از منزل.',
    keywords: ['medilann', 'sunscreen', 'مدیلن', 'ضدآفتاب', 'فاقد چربی'],
  },
  {
    id: 'ir-seagull-cleanser',
    name: 'ژل شست‌وشوی صورت پوست چرب سیگل (Seagull)',
    brand: 'سیگل (Seagull)',
    origin: 'iran',
    cat: 'شوینده',
    skin: 'چرب و جوش‌دار',
    concerns: ['جوش', 'چربی', 'منافذ'],
    actives: 'روغن درخت چای، ویتامین E، شوینده‌های ملایم فاقد صابون',
    howto: 'صبح و شب به مدت ۳۰ ثانیه روی پوست مرطوب ماساژ و آبکشی شود.',
    keywords: ['seagull', 'cleanser', 'gel', 'سیگل', 'ژل شستشو', 'شوینده', 'پوست چرب'],
  },
  {
    id: 'ir-drjila-sun-oilfree',
    name: 'کرم ضدآفتاب فاقد چربی دکتر ژیلا (SPF50)',
    brand: 'دکتر ژیلا (Dr. Jila)',
    origin: 'iran',
    cat: 'ضدآفتاب',
    skin: 'چرب و مختلط',
    concerns: ['ضدآفتاب', 'چربی'],
    actives: 'فیلترهای فیزیکی و شیمیایی، عصاره گیاهان تسکین‌دهنده',
    howto: 'هر ۲ تا ۳ ساعت روی پوست تمدید شود.',
    keywords: ['dr jila', 'sunscreen', 'دکتر ژیلا', 'ضدآفتاب', 'فاقد چربی'],
  },
  {
    id: 'ir-sainskin-tranexamic',
    name: 'سرم ضدلک ترانکسامیک اسید ساین اسکین / درمالیفت',
    brand: 'ساین اسکین (Sain Skin)',
    origin: 'iran',
    cat: 'سرم',
    skin: 'مستعد لک و PIH',
    concerns: ['لک', 'PIH', 'روشنایی'],
    actives: 'ترانکسامیک اسید، نیاسینامید، آلفا آربوتین',
    howto: 'صبح و شب قبل از مرطوب‌کننده روی کل صورت یا نواحی دارای لک جای جوش.',
    keywords: ['sainskin', 'tranexamic', 'serum', 'ساین اسکین', 'ترانکسامیک', 'ضدلک', 'سرم', 'لک', 'PIH'],
  },
  {
    id: 'ir-dermalift-azelaic',
    name: 'سرم / کرم ضدلک و ضدجوش آزلائیک درمالیفت',
    brand: 'درمالیفت (Dermalift)',
    origin: 'iran',
    cat: 'سرم',
    skin: 'چرب، مستعد آکنه و جای جوش',
    concerns: ['جوش', 'لک', 'PIH', 'قرمزی'],
    actives: 'آزلائیک اسید، نیاسینامید، آلانتوئین',
    howto: 'شب‌ها بعد از آبرسان یا روی پوست خشک، هفته‌ای ۳ شب و سپس افزایش تدریجی.',
    keywords: ['dermalift', 'azelaic', 'درمالیفت', 'آزلائیک', 'ضدلک', 'ضدجوش', 'جای جوش'],
  },
  {
    id: 'ir-fulica-shampoo-oily',
    name: 'شامپو کنترل‌کننده چربی پوست سر فولیکا (مخصوص موهای چرب و آسیب‌دیده)',
    brand: 'فولیکا (Fulica)',
    origin: 'iran',
    cat: 'مراقبت مو',
    skin: 'پوست سر چرب',
    concerns: ['مو', 'پوست سر چرب', 'ریزش'],
    actives: 'عصاره گزنه، زینک پیرتیون، ویتامین B5 و B6',
    howto: 'فقط روی کف سر و ریشه ماساژ دهید؛ روی ساقهٔ دکلره نکشید.',
    keywords: ['fulica', 'shampoo', 'oily scalp', 'فولیکا', 'شامپو', 'مو', 'پوست سر چرب', 'ریزش'],
  },
  {
    id: 'ir-fulica-hairmask-repair',
    name: 'ماسک موی ترمیم‌کننده بدون آبکشی فولیکا (مخصوص موی دکلره و رنگ‌شده)',
    brand: 'فولیکا (Fulica)',
    origin: 'iran',
    cat: 'مراقبت مو',
    skin: 'ساقه دکلره و آسیب‌دیده',
    concerns: ['مو', 'دکلره', 'آسیب‌دیده', 'ترمیم'],
    actives: 'کراتین هیدرولیزشده، سرامید، روغن آرگان و پروتئین ابریشم',
    howto: 'بعد از حمام فقط از میانه تا انتهای ساقهٔ نم‌دار مو بزنید؛ به ریشه نزنید.',
    keywords: ['fulica', 'hair mask', 'keratin', 'فولیکا', 'ماسک مو', 'دکلره', 'ترمیم', 'ساقه'],
  },
  {
    id: 'ir-cerita-hair-serum',
    name: 'سرم ترمیم‌کننده و ضدوز ساقه مو سریتا (Cerita)',
    brand: 'سریتا (Cerita)',
    origin: 'iran',
    cat: 'مراقبت مو',
    skin: 'موهای دکلره و شکننده',
    concerns: ['مو', 'دکلره', 'وز', 'محافظ حرارتی'],
    actives: 'پروتئین ابریشم، روغن‌های سبک سیلیکونی، فیلتر حرارتی',
    howto: '۲ قطره روی ساقه مرطوب قبل از سشوار یا براشینگ.',
    keywords: ['cerita', 'hair serum', 'سریتا', 'سرم مو', 'دکلره', 'ضدوز', 'حرارتی'],
  },
  {
    id: 'ir-cerita-tonic',
    name: 'تونیک ضدریزش مو سریتا (فاقد ماینوکسیدیل)',
    brand: 'سریتا (Cerita)',
    origin: 'iran',
    cat: 'مراقبت مو',
    skin: 'انواع پوست سر',
    concerns: ['مو', 'ریزش', 'تقویت'],
    actives: 'کافئین، عصاره رزماری، ساوپالمتو، نیاسینامید',
    howto: 'شب‌ها روی پوست سر تمیز اسپری و به آرامی ماساژ دهید.',
    keywords: ['cerita', 'tonic', 'hair loss', 'سریتا', 'تونیک', 'ضدریزش', 'مو'],
  },
  {
    id: 'ir-eucerin-alt-ardene-body',
    name: 'شامپو کتوکونازول / ضدشوره ملایم فولیکا (کنترل چربی و درماتیت)',
    brand: 'فولیکا (Fulica)',
    origin: 'iran',
    cat: 'مراقبت مو',
    skin: 'پوست سر چرب و حساس',
    concerns: ['مو', 'پوست سر چرب', 'شوره'],
    actives: 'کتوکونازول/پیروکتون اولامین ملایم، پنتنول',
    howto: 'هفته‌ای ۲ بار فقط روی کف سر، ۳ دقیقه مکث و آبکشی کامل.',
    keywords: ['fulica', 'ketoconazole', 'shampoo', 'فولیکا', 'شامپو', 'ضدشوره', 'چرب'],
  },

  // ─── International Brands Popular in Iran (NO The Ordinary!) ────────────
  {
    id: 'in-boj-relief-sun',
    name: 'Beauty of Joseon Relief Sun: Rice + Probiotics SPF50+ PA++++',
    brand: 'Beauty of Joseon',
    origin: 'intl',
    cat: 'ضدآفتاب',
    skin: 'نرمال، مختلط و چرب دهیدراته',
    concerns: ['ضدآفتاب', 'سد دفاعی', 'لک'],
    actives: 'عصاره برنج ۳۰٪، پروبیوتیک غلات، نیاسینامید، فیلترهای نسل جدید کره‌ای',
    howto: 'مرحله آخر روتین صبح؛ دو بند انگشت کامل بدون رد سفیدی.',
    keywords: ['beauty of joseon', 'relief sun', 'rice', 'spf', 'بیوتی آو جوسان', 'ضدآفتاب', 'برنج', 'کره ای'],
  },
  {
    id: 'in-boj-aqua-fresh',
    name: 'Beauty of Joseon Relief Sun Aqua-Fresh (Rice + B5) SPF50+',
    brand: 'Beauty of Joseon',
    origin: 'intl',
    cat: 'ضدآفتاب',
    skin: 'چرب و مختلط',
    concerns: ['ضدآفتاب', 'چربی', 'منافذ'],
    actives: 'آب دانه برنج، پنتنول (B5)، فیلترهای سبک و مات‌کننده',
    howto: 'عالی برای پوست چرب در هوای گرم؛ هر ۲ تا ۳ ساعت تمدید شود.',
    keywords: ['beauty of joseon', 'aqua fresh', 'sunscreen', 'بیوتی آو جوسان', 'آکوا فرش', 'ضدآفتاب', 'پوست چرب'],
  },
  {
    id: 'in-boj-glow-serum',
    name: 'Beauty of Joseon Glow Serum: Propolis + Niacinamide',
    brand: 'Beauty of Joseon',
    origin: 'intl',
    cat: 'سرم',
    skin: 'چرب، مختلط و مستعد جوش',
    concerns: ['منافذ', 'جوش', 'لک', 'روشنایی'],
    actives: 'عصاره پروپولیس ۶۰٪، نیاسینامید ۲٪، BHA ملایم (۰.۵٪)',
    howto: 'صبح و شب ۲ تا ۳ قطره بعد از تونر و قبل از مرطوب‌کننده.',
    keywords: ['beauty of joseon', 'glow serum', 'propolis', 'niacinamide', 'بیوتی آو جوسان', 'سرم', 'پروپولیس', 'نیاسینامید'],
  },
  {
    id: 'in-boj-revive-eye',
    name: 'Beauty of Joseon Revive Eye Serum: Ginseng + Retinal',
    brand: 'Beauty of Joseon',
    origin: 'intl',
    cat: 'سرم دور چشم',
    skin: 'انواع پوست',
    concerns: ['دور چشم', 'چروک', 'تیرگی'],
    actives: 'رتینال لیپوزومال ۲٪ (معادل ۰.۰۲٪ فعال)، عصاره جینسینگ ۱۰٪، نیاسینامید',
    howto: 'شب‌ها اندازه یک عدس روی استخوان زیر چشم؛ هفته اول ۲ تا ۳ شب.',
    keywords: ['beauty of joseon', 'eye serum', 'retinal', 'ginseng', 'بیوتی آو جوسان', 'دور چشم', 'رتینال', 'جینسینگ'],
  },
  {
    id: 'in-anua-niacinamide-txa',
    name: 'Anua Niacinamide 10% + TXA 4% Serum',
    brand: 'Anua',
    origin: 'intl',
    cat: 'سرم',
    skin: 'چرب، مختلط و مستعد لک (PIH)',
    concerns: ['لک', 'PIH', 'منافذ', 'چربی'],
    actives: 'نیاسینامید ۱۰٪، ترانکسامیک اسید ۴٪، آربوتین ۲٪، سرامید',
    howto: 'صبح یا شب چند قطره بعد از شوینده؛ عالی برای لک قرمز/قهوه‌ای بعد از جوش.',
    keywords: ['anua', 'niacinamide', 'txa', 'tranexamic', 'serum', 'آنوآ', 'انوا', 'سرم', 'نیاسینامید', 'ترانکسامیک', 'لک', 'PIH'],
  },
  {
    id: 'in-anua-azelaic-10',
    name: 'Anua Azelaic Acid 10% + Hyaluron Redness Soothing Serum',
    brand: 'Anua',
    origin: 'intl',
    cat: 'سرم',
    skin: 'چرب، حساس، آکنه‌ای و دارای قرمزی',
    concerns: ['جوش', 'لک', 'PIH', 'قرمزی', 'کومدون'],
    actives: 'آزلائیک اسید ۱۰٪، هیالورونیک اسید، سنتلا',
    howto: 'شب‌ها هفته‌ای ۲ تا ۳ بار روی پوست تمیز، سپس مرطوب‌کننده سبک.',
    keywords: ['anua', 'azelaic', 'redness', 'serum', 'آنوآ', 'آزلائیک', 'قرمزی', 'جای جوش', 'سرم'],
  },
  {
    id: 'in-cosrx-snail-mucin',
    name: 'COSRX Advanced Snail 96 Mucin Power Essence',
    brand: 'COSRX',
    origin: 'intl',
    cat: 'اسنس / سرم',
    skin: 'انواع پوست و دهیدراته',
    concerns: ['آبرسانی', 'ترمیم', 'سد دفاعی', 'لک'],
    actives: 'موسین حلزون ۹۶٪، آلانتوئین، پنتنول',
    howto: 'صبح و شب روی پوست مرطوب بعد از تونر و قبل از کرم.',
    keywords: ['cosrx', 'snail', 'mucin', 'essence', 'کوزارکس', 'حلزون', 'اسنس', 'آبرسان'],
  },
  {
    id: 'in-cosrx-bha-liquid',
    name: 'COSRX BHA Blackhead Power Liquid',
    brand: 'COSRX',
    origin: 'intl',
    cat: 'تونر لایه‌بردار',
    skin: 'چرب و کومدون‌دار',
    concerns: ['کومدون', 'منافذ', 'جوش سرسیاه', 'چربی'],
    actives: 'بتائین سالیسیلات ۴٪، آب پوست درخت بید، نیاسینامید ۲٪',
    howto: 'شب‌ها ۲ تا ۳ بار در هفته با پد؛ با رتینول هم‌زمان استفاده نشود.',
    keywords: ['cosrx', 'bha', 'blackhead', 'toner', 'کوزارکس', 'تونر', 'سرسیاه', 'کومدون', 'منافذ'],
  },
  {
    id: 'in-cosrx-salicylic-wash',
    name: 'COSRX Salicylic Acid Daily Gentle Cleanser',
    brand: 'COSRX',
    origin: 'intl',
    cat: 'شوینده',
    skin: 'چرب و مستعد جوش',
    concerns: ['جوش', 'کومدون', 'چربی'],
    actives: 'سالیسیلیک اسید ۰.۵٪، روغن درخت چای',
    howto: 'روزانه یک بار (ترجیحاً شب) با مقدار کم و کف فراوان.',
    keywords: ['cosrx', 'salicylic', 'cleanser', 'کوزارکس', 'شوینده', 'سالیسیلیک', 'پوست چرب'],
  },
  {
    id: 'in-skin1004-centella-ampoule',
    name: 'SKIN1004 Madagascar Centella Ampoule',
    brand: 'SKIN1004',
    origin: 'intl',
    cat: 'سرم',
    skin: 'حساس، تحریک‌شده و چرب',
    concerns: ['سد دفاعی', 'التهاب', 'قرمزی', 'آبرسانی'],
    actives: 'عصاره خالص سنتلا آسیاتیکا ماداگاسکار ۱۰۰٪',
    howto: 'صبح و شب برای آرام‌سازی پوست کنار اکتیوهای قوی مثل رتینول.',
    keywords: ['skin1004', 'centella', 'ampoule', 'اسکین 1004', 'سنتلا', 'سرم', 'آمپول', 'التهاب'],
  },
  {
    id: 'in-skin1004-hyalu-cica-sun',
    name: 'SKIN1004 Hyalu-Cica Water-Fit Sun Serum SPF50+',
    brand: 'SKIN1004',
    origin: 'intl',
    cat: 'ضدآفتاب',
    skin: 'مختلط، چرب و دهیدراته',
    concerns: ['ضدآفتاب', 'آبرسانی', 'سبک'],
    actives: 'هیالورونیک اسید، سنتلا، نیاسینامید، فیلترهای سبک شیمیایی',
    howto: 'صبح‌ها دو بند انگشت؛ بافت سرمی بسیار سبک و بدون سفیدی.',
    keywords: ['skin1004', 'hyalu cica', 'sun serum', 'spf', 'اسکین 1004', 'ضدآفتاب', 'سرم ضدآفتاب'],
  },
  {
    id: 'in-medicube-pdrn-serum',
    name: 'Medicube PDRN Pink Peptide Serum',
    brand: 'Medicube',
    origin: 'intl',
    cat: 'سرم',
    skin: 'انواع پوست (کدر، دارای جای جوش)',
    concerns: ['ترمیم', 'لک', 'PIH', 'بافت پوست', 'سد دفاعی'],
    actives: 'سالمون PDRN، پپتید کمپلکس، نیاسینامید، آدنوزین',
    howto: 'صبح و شب ۲ تا ۳ قطره برای ترمیم سد پوستی و بهبود لک و بافت.',
    keywords: ['medicube', 'pdrn', 'pink peptide', 'serum', 'مدیکیوب', 'سرم', 'پپتید', 'ترمیم', 'لک'],
  },
  {
    id: 'in-medicube-zero-pore',
    name: 'Medicube Zero Pore Pad 2.0',
    brand: 'Medicube',
    origin: 'intl',
    cat: 'تونر لایه‌بردار',
    skin: 'چرب و منافذ باز',
    concerns: ['منافذ', 'کومدون', 'بافت پوست'],
    actives: 'AHA (لاکتیک اسید)، BHA (سالیسیلیک اسید)، عصاره انار و درخت چای',
    howto: 'هفته‌ای ۲ تا ۳ شب روی پوست خشک بعد از شوینده؛ بعدش مرطوب‌کننده.',
    keywords: ['medicube', 'zero pore', 'pad', 'مدیکیوب', 'زیرو پور', 'منافذ', 'پد', 'تونر'],
  },
  {
    id: 'in-cerave-foaming',
    name: 'CeraVe Foaming Facial Cleanser (پوست نرمال تا چرب)',
    brand: 'CeraVe',
    origin: 'intl',
    cat: 'شوینده',
    skin: 'چرب و مختلط',
    concerns: ['پاکسازی', 'سد دفاعی', 'چربی'],
    actives: '۳ سرامید ضروری، نیاسینامید، هیالورونیک اسید',
    howto: 'صبح و شب روی پوست خیس ماساژ و آبکشی کنید؛ بدون خشک‌کردن سد پوستی.',
    keywords: ['cerave', 'foaming', 'cleanser', 'سراوی', 'فومینگ', 'شوینده', 'پوست چرب'],
  },
  {
    id: 'in-cerave-pm',
    name: 'CeraVe PM Facial Moisturizing Lotion',
    brand: 'CeraVe',
    origin: 'intl',
    cat: 'مرطوب‌کننده',
    skin: 'چرب، مختلط و مستعد جوش',
    concerns: ['آبرسانی', 'سد دفاعی', 'لک'],
    actives: 'نیاسینامید، ۳ سرامید ضروری، هیالورونیک اسید (فاقد چربی)',
    howto: 'شب‌ها (و حتی صبح زیر ضدآفتاب) به‌عنوان مرطوب‌کننده سبک و ترمیم‌کننده.',
    keywords: ['cerave', 'pm', 'lotion', 'moisturizer', 'سراوی', 'مرطوب کننده', 'لوسیون', 'پوست چرب'],
  },
  {
    id: 'in-cerave-resurfacing-retinol',
    name: 'CeraVe Resurfacing Retinol Serum',
    brand: 'CeraVe',
    origin: 'intl',
    cat: 'سرم',
    skin: 'چرب و دارای جای جوش (PIH)',
    concerns: ['لک', 'PIH', 'منافذ', 'کومدون', 'بافت پوست'],
    actives: 'رتینول کپسوله، نیاسینامید، عصاره شیرین‌بیان، ۳ سرامید',
    howto: 'شب‌ها، شروع با هفته‌ای ۲ شب، فقط روی پوست خشک؛ صبح حتماً SPF.',
    keywords: ['cerave', 'retinol', 'resurfacing', 'سراوی', 'رتینول', 'سرم', 'جای جوش', 'منافذ'],
  },
  {
    id: 'in-lrp-effaclar-gel',
    name: 'La Roche-Posay Effaclar Purifying Foaming Gel',
    brand: 'La Roche-Posay',
    origin: 'intl',
    cat: 'شوینده',
    skin: 'چرب و مستعد آکنه',
    concerns: ['جوش', 'چربی', 'منافذ'],
    actives: 'زینک PCA، آب حرارتی لاروش پوزای',
    howto: 'صبح و شب برای کنترل چربی بدون تحریک بیش‌ازحد.',
    keywords: ['la roche posay', 'effaclar', 'gel', 'cleanser', 'لاروش', 'افکلار', 'شوینده', 'پوست چرب'],
  },
  {
    id: 'in-lrp-effaclar-duo-m',
    name: 'La Roche-Posay Effaclar Duo+ M',
    brand: 'La Roche-Posay',
    origin: 'intl',
    cat: 'کرم ضدجوش و ضدلک',
    skin: 'چرب و مستعد آکنه',
    concerns: ['جوش', 'کومدون', 'لک', 'PIH'],
    actives: 'نیاسینامید، پروسرماید، سالیسیلیک اسید، Phylobioma',
    howto: 'صبح یا شب لایه نازک روی نواحی مستعد جوش و جای جوش.',
    keywords: ['la roche posay', 'effaclar duo', 'لاروش', 'افکلار دوئو', 'ضدجوش', 'ضدلک'],
  },
  {
    id: 'in-lrp-anthelios-uvmune',
    name: 'La Roche-Posay Anthelios UVMune 400 Oil Control Fluid SPF50+',
    brand: 'La Roche-Posay',
    origin: 'intl',
    cat: 'ضدآفتاب',
    skin: 'چرب و مختلط',
    concerns: ['ضدآفتاب', 'لک', 'PIH', 'چربی'],
    actives: 'Mexoryl 400، Airlicium (کنترل چربی)، فیلترهای بسیار قوی UVA',
    howto: 'صبح‌ها دو بند انگشت؛ قبل از مصرف تکان دهید.',
    keywords: ['la roche posay', 'anthelios', 'uvmune', 'oil control', 'لاروش', 'آنتلیوس', 'ضدآفتاب'],
  },
  {
    id: 'in-lrp-cicaplast-b5',
    name: 'La Roche-Posay Cicaplast Baume B5+',
    brand: 'La Roche-Posay',
    origin: 'intl',
    cat: 'کرم ترمیم‌کننده',
    skin: 'تحریک‌شده و سد پوستی آسیب‌دیده',
    concerns: ['سد دفاعی', 'ترمیم', 'التهاب'],
    actives: 'پنتنول ۵٪، مادکاسوساید، Tribioma، زینک',
    howto: 'به‌صورت موضعی روی نواحی ملتهب یا بعد از لایه‌برداری و درمان کلینیکی.',
    keywords: ['la roche posay', 'cicaplast', 'b5', 'لاروش', 'سیکاپلاست', 'ترمیم کننده'],
  },
  {
    id: 'in-bioderma-sebium-h2o',
    name: 'Bioderma Sensibio / Sébium H2O Micellar Water',
    brand: 'Bioderma',
    origin: 'intl',
    cat: 'پاک‌کننده',
    skin: 'چرب، مختلط و حساس',
    concerns: ['پاکسازی', 'آرایش', 'چربی'],
    actives: 'میسل‌های ملایم، زینک گلوکونات (در نسخه سبیوم)',
    howto: 'مرحله اول روتین شب با پد پنبه‌ای برای پاکسازی ضدآفتاب و آرایش.',
    keywords: ['bioderma', 'sebium', 'sensibio', 'micellar', 'بایودرما', 'میسلار', 'پاک کننده', 'سبیوم'],
  },
  {
    id: 'in-isdin-fusion-water',
    name: 'ISDIN Fusion Water Magic SPF50',
    brand: 'ISDIN',
    origin: 'intl',
    cat: 'ضدآفتاب',
    skin: 'چرب، مختلط و حساس',
    concerns: ['ضدآفتاب', 'سبک', 'دور چشم'],
    actives: 'فیلترهای فوق‌سبک بر پایه آب، هیالورونیک اسید، ویتامین E',
    howto: 'صبح‌ها دو بند انگشت؛ نمی‌سوزاند و سبک است.',
    keywords: ['isdin', 'fusion water', 'spf', 'ایزدین', 'فیوژن واتر', 'ضدآفتاب'],
  },
  {
    id: 'in-svr-sebiaclear-serum',
    name: 'SVR Sebiaclear Serum',
    brand: 'SVR',
    origin: 'intl',
    cat: 'سرم',
    skin: 'چرب، مستعد جوش و دارای لک',
    concerns: ['جوش', 'لک', 'PIH', 'منافذ', 'کومدون'],
    actives: 'گلوکونولاکتون ۱۴٪ (PHA)، نیاسینامید ۴٪، رتینوئیدلایک',
    howto: 'صبح و/یا شب؛ مناسب برای کنترل هم‌زمان جوش و جای لک در پوست بالغ.',
    keywords: ['svr', 'sebiaclear', 'serum', 'اس وی آر', 'سبیاکلیر', 'سرم', 'جوش', 'لک'],
  },
  {
    id: 'in-neutrogena-hydroboost',
    name: 'Neutrogena Hydro Boost Water Gel (فاقد چربی)',
    brand: 'Neutrogena',
    origin: 'intl',
    cat: 'مرطوب‌کننده',
    skin: 'چرب و دهیدراته',
    concerns: ['آبرسانی', 'سبک', 'چربی'],
    actives: 'هیالورونیک اسید، گلیسیرین، آمینواسیدها',
    howto: 'صبح و شب روی پوست کمی مرطوب تا رطوبت را قفل کند.',
    keywords: ['neutrogena', 'hydro boost', 'water gel', 'نوتروژینا', 'هیدروبوست', 'آبرسان', 'مرطوب کننده'],
  },
  {
    id: 'in-differin-adapalene',
    name: 'Adapalene Gel 0.1% (دیفرین / پالندیل ایرانی)',
    brand: 'Galderma / ایرانی',
    origin: 'intl',
    cat: 'رتینوئید درمانی',
    skin: 'چرب، کومدون‌دار و آکنه‌ای',
    concerns: ['کومدون', 'جوش', 'منافذ', 'PIH'],
    actives: 'آداپالن ۰.۱٪ (رتینوئید موضعی)',
    howto: 'فقط شب‌ها، اندازه یک نخود روی پوست خشک؛ هفته‌ای ۲ شب شروع کنید (روش ساندویچ). در بارداری/شیردهی ممنوع.',
    keywords: ['adapalene', 'differin', 'آداپالن', 'دیفرین', 'پالندیل', 'کومدون', 'جوش', 'رتینوئید'],
  },
  {
    id: 'in-olaplex-no3',
    name: 'Olaplex No.3 Hair Perfector (ترمیم پیوند ساقه مو)',
    brand: 'Olaplex',
    origin: 'intl',
    cat: 'مراقبت مو',
    skin: 'موهای دکلره و آسیب‌دیده',
    concerns: ['مو', 'دکلره', 'آسیب‌دیده', 'ترمیم'],
    actives: 'Bis-Aminopropyl Diglycol Dimaleate (ترمیم پیوند دی‌سولفید)',
    howto: 'هفته‌ای ۱ بار قبل از شامپو فقط روی ساقهٔ مرطوب به مدت ۱۰ تا ۲۰ دقیقه.',
    keywords: ['olaplex', 'no3', 'hair', 'bleach', 'اولاپلکس', 'مو', 'دکلره', 'ترمیم'],
  },
  // ─── Extended Iranian Pharmacy Brands ───────────────────────────────────
  {
    id: 'ir-ellaro-sun-matte-spf50',
    name: 'کرم ضدآفتاب مینرال و مات‌کننده الارو SPF50 (فاقد چربی)',
    brand: 'الارو (Ellaro)',
    origin: 'iran',
    cat: 'ضدآفتاب',
    skin: 'چرب و مختلط',
    concerns: ['ضدآفتاب', 'چربی', 'منافذ', 'مات'],
    actives: 'Zinc Oxide، Titanium Dioxide، ویتامین E، فیلترهای UVA/UVB',
    howto: 'صبح‌ها ۱۵ دقیقه قبل از خروج روی پوست تمیز؛ هر ۲ تا ۳ ساعت تمدید شود.',
    keywords: ['ellaro', 'sunscreen', 'spf50', 'matte', 'الارو', 'ضدآفتاب', 'مینرال', 'مات', 'چرب'],
  },
  {
    id: 'ir-ellaro-hyal-serum',
    name: 'سرم آبرسان هیالورونیک اسید الارو',
    brand: 'الارو (Ellaro)',
    origin: 'iran',
    cat: 'سرم',
    skin: 'انواع پوست (حتی دهیدراته و چرب)',
    concerns: ['آبرسان', 'دهیدراته', 'سد پوستی'],
    actives: 'سدیم هیالورونات با وزن مولکولی چندگانه، پانتنول (B5)',
    howto: 'صبح و شب ۲ تا ۳ قطره روی پوست مرطوب قبل از مرطوب‌کننده.',
    keywords: ['ellaro', 'hyaluronic', 'serum', 'الارو', 'سرم', 'هیالورونیک', 'آبرسان'],
  },
  {
    id: 'ir-shon-micellar-cucumber',
    name: 'محلول میسلار واتر خیار و آلوئه‌ورا شون',
    brand: 'شون (Shon)',
    origin: 'iran',
    cat: 'پاک‌کننده',
    skin: 'چرب و مختلط',
    concerns: ['پاک‌کننده', 'آرایش', 'آبرسان'],
    actives: 'عصاره خیار، آلوئه‌ورا، میسل‌های ملایم فاقد الکل',
    howto: 'شب‌ها با پد پنبه‌ای روی صورت بزنید؛ در پوست چرب ترجیحاً با شوینده آبکشی شود.',
    keywords: ['shon', 'micellar', 'cucumber', 'شون', 'میسلار', 'پاک کننده', 'خیار'],
  },
  {
    id: 'ir-shon-tea-tree-wash',
    name: 'ژل شست‌وشوی صورت تی‌تری (درخت چای) شون',
    brand: 'شون (Shon)',
    origin: 'iran',
    cat: 'شوینده',
    skin: 'چرب و مستعد جوش',
    concerns: ['جوش', 'چربی', 'منافذ'],
    actives: 'روغن درخت چای، سالیسیلیک اسید ملایم، عصاره بابونه',
    howto: 'صبح و شب روی پوست مرطوب ماساژ داده و آبکشی کنید.',
    keywords: ['shon', 'tea tree', 'wash', 'cleanser', 'شون', 'شوینده', 'ژل شستشو', 'درخت چای', 'جوش'],
  },
  {
    id: 'ir-trust-niacinamide-10',
    name: 'سرم نیاسینامید ۱۰٪ + زینک ۱٪ تراست',
    brand: 'تراست (Trust)',
    origin: 'iran',
    cat: 'سرم',
    skin: 'چرب و مستعد آکنه',
    concerns: ['منافذ', 'چربی', 'لک', 'PIH', 'کومدون'],
    actives: 'نیاسینامید ۱۰٪، زینک PCA ۱٪، هیالورونیک اسید',
    howto: 'صبح یا شب ۲ تا ۳ قطره روی پوست تمیز قبل از کرم مرطوب‌کننده.',
    keywords: ['trust', 'niacinamide', 'zinc', 'serum', 'تراست', 'سرم', 'نیاسینامید', 'زینک', 'منافذ'],
  },
  {
    id: 'ir-trust-smart-bha-serum',
    name: 'سرم سالیسیلیک اسید ۲٪ تراست اسمارت',
    brand: 'تراست (Trust)',
    origin: 'iran',
    cat: 'سرم',
    skin: 'چرب، کومدون‌دار و مختلط',
    concerns: ['کومدون', 'جوش', 'منافذ', 'سرسیاه'],
    actives: 'سالیسیلیک اسید ۲٪ (BHA)، نیاسینامید، آلانتوئین',
    howto: 'شب‌ها هفته‌ای ۲ تا ۳ بار روی پوست خشک؛ صبح فردا ضدآفتاب الزامی است.',
    keywords: ['trust', 'salicylic', 'bha', 'serum', 'تراست', 'سالیسیلیک', 'کومدون', 'سرسیاه', 'جوش'],
  },
  {
    id: 'ir-trust-sun-fluid-oily',
    name: 'ضدآفتاب فلوئیدی بی‌رنگ تراست SPF50 (پوست چرب)',
    brand: 'تراست (Trust)',
    origin: 'iran',
    cat: 'ضدآفتاب',
    skin: 'چرب و مختلط',
    concerns: ['ضدآفتاب', 'چربی', 'بی‌رنگ', 'سبک'],
    actives: 'فیلترهای شیمیایی نسل جدید UVA/UVB، ویتامین E، زینک',
    howto: 'صبح‌ها ۱۵ دقیقه قبل از آفتاب به اندازه ۲ بند انگشت روی پوست.',
    keywords: ['trust', 'sunscreen', 'fluid', 'spf50', 'تراست', 'ضدآفتاب', 'فلوئید', 'بی رنگ'],
  },
  {
    id: 'ir-neuderm-azelaic-cream',
    name: 'کرم ضدجوش و کنترل چربی نئودرم (سری Sebomat)',
    brand: 'نئودرم (Neuderm)',
    origin: 'iran',
    cat: 'ضدجوش',
    skin: 'چرب و مستعد آکنه',
    concerns: ['جوش', 'چربی', 'منافذ', 'التهاب'],
    actives: 'نیاسینامید، زینک گلوکونات، عصاره درخت چای، آزلائیک گلیسین',
    howto: 'شب‌ها روی پوست تمیز در نواحی مستعد جوش استفاده شود.',
    keywords: ['neuderm', 'sebomat', 'acne', 'نئودرم', 'ضدجوش', 'آکنه', 'سبومات', 'چرب'],
  },
  {
    id: 'ir-neuderm-oilfree-moist',
    name: 'کرم آبرسان و مرطوب‌کننده فاقد چربی نئودرم',
    brand: 'نئودرم (Neuderm)',
    origin: 'iran',
    cat: 'مرطوب‌کننده',
    skin: 'چرب و مختلط',
    concerns: ['آبرسان', 'مرطوب‌کننده', 'فاقد چربی'],
    actives: 'هیالورونیک اسید، پانتنول، عصاره آلوئه‌ورا، ویتامین B5',
    howto: 'صبح و شب بعد از سرم و قبل از ضدآفتاب در روز.',
    keywords: ['neuderm', 'moisturizer', 'oil free', 'نئودرم', 'آبرسان', 'مرطوب کننده', 'فاقد چربی'],
  },
  {
    id: 'ir-proderma-sun-acne',
    name: 'کرم ضدآفتاب فاقد چربی پرودرما SPF50 (مخصوص پوست آکنه‌ای)',
    brand: 'پرودرما (Proderma)',
    origin: 'iran',
    cat: 'ضدآفتاب',
    skin: 'چرب و مستعد آکنه',
    concerns: ['ضدآفتاب', 'آکنه', 'چربی', 'مات'],
    actives: 'فیلترهای UVA/UVB، زینک PCA، عصاره گیاهی کنترل سبوم',
    howto: 'صبح‌ها ۱۵ دقیقه قبل از خروج؛ هر ۲ تا ۳ ساعت تمدید شود.',
    keywords: ['proderma', 'sunscreen', 'acne', 'spf50', 'پرودرما', 'ضدآفتاب', 'آکنه', 'فاقد چربی'],
  },
  {
    id: 'ir-medisan-sun-oilfree',
    name: 'کرم ژل ضدآفتاب بی‌رنگ مدیسان SPF40 (پوست چرب)',
    brand: 'مدیسان (Medisan)',
    origin: 'iran',
    cat: 'ضدآفتاب',
    skin: 'چرب و مستعد جوش',
    concerns: ['ضدآفتاب', 'بی‌رنگ', 'سبک', 'چربی'],
    actives: 'فیلترهای UVA/UVB، نیاسینامید، آنتی‌اکسیدان ویتامین E',
    howto: 'روزانه ۱۵ دقیقه قبل از آفتاب؛ مناسب زیر آرایش و پوست‌های مستعد جوش.',
    keywords: ['medisan', 'sunscreen', 'gel', 'oil free', 'مدیسان', 'ضدآفتاب', 'بی رنگ', 'چرب'],
  },
  {
    id: 'ir-cyspersa-cysteamine',
    name: 'کرم ضدلک سیستئامین سیسپرسا (مدیپرا)',
    brand: 'سیسپرسا (Cyspersa)',
    origin: 'iran',
    cat: 'سرم',
    skin: 'لک‌دار، ملاسما و جای جوش (PIH)',
    concerns: ['لک', 'PIH', 'ملاسما', 'روشن‌کننده'],
    actives: 'سیستئامین ۵٪، نیاسینامید، آیزوبوتیل آمیدو تیازولیل رزورسینول',
    howto: 'شب‌ها یک لایه نازک روی لک‌ها به مدت ۱۵ دقیقه و سپس شست‌وشو با شوینده ملایم؛ صبح ضدآفتاب الزامی.',
    keywords: ['cyspersa', 'cysteamine', 'spot', 'pigment', 'سیسپرسا', 'سیستئامین', 'ضدلک', 'ملاسما', 'لک'],
  },
  {
    id: 'ir-capilla-hair-mask',
    name: 'ماسک موی کراتین و آرگان کاپیلا (بدون سولفات)',
    brand: 'کاپیلا (Capilla)',
    origin: 'iran',
    cat: 'مراقبت مو',
    skin: 'موهای دکلره، خشک و آسیب‌دیده',
    concerns: ['مو', 'دکلره', 'آسیب‌دیده', 'نرم‌کننده'],
    actives: 'کراتین هیدرولیز شده، روغن آرگان، پروویتامین B5',
    howto: 'هفته‌ای ۲ بار فقط روی ساقه و نوک مو به مدت ۵ دقیقه؛ سپس آبکشی کامل.',
    keywords: ['capilla', 'hair mask', 'keratin', 'argan', 'کاپیلا', 'ماسک مو', 'کراتین', 'دکلره'],
  },
  // ─── Extended International K-Beauty & EU Pharmacy Brands ───────────────
  {
    id: 'in-roundlab-birch-sun',
    name: 'Birch Juice Moisturizing Sunscreen SPF50+ PA++++',
    brand: 'Round Lab',
    origin: 'intl',
    cat: 'ضدآفتاب',
    skin: 'مختلط، چرب و دهیدراته',
    concerns: ['ضدآفتاب', 'آبرسان', 'سبک', 'بدون رد سفیدی'],
    actives: 'Birch Sap، هیالورونیک اسید، نیاسینامید، فیلترهای کره‌ای UVA/UVB',
    howto: 'صبح‌ها ۲ بند انگشت به‌عنوان آخرین قدم روتین صبح.',
    keywords: ['round lab', 'birch', 'sunscreen', 'spf50', 'راند لب', 'ضدآفتاب', 'کره ای', 'آبرسان'],
  },
  {
    id: 'in-torriden-divein-serum',
    name: 'DIVE-IN Low Molecular Hyaluronic Acid Serum',
    brand: 'Torriden',
    origin: 'intl',
    cat: 'سرم',
    skin: 'انواع پوست (به‌ویژه دهیدراته و چرب)',
    concerns: ['آبرسان', 'دهیدراته', 'سد پوستی', 'التهاب'],
    actives: '5D Hyaluronic Acid، پانتنول (B5)، آلانتوئین، مالاکیت',
    howto: 'صبح و شب ۲ تا ۳ قطره روی پوست کمی مرطوب قبل از مرطوب‌کننده.',
    keywords: ['torriden', 'dive in', 'hyaluronic', 'serum', 'توریدن', 'سرم', 'هیالورونیک', 'آبرسان'],
  },
  {
    id: 'in-axisy-darkspot-serum',
    name: 'Dark Spot Correcting Glow Serum (Niacinamide 5%)',
    brand: 'AXIS-Y',
    origin: 'intl',
    cat: 'سرم',
    skin: 'چرب، مختلط و مستعد لک جای جوش',
    concerns: ['لک', 'PIH', 'منافذ', 'روشنایی'],
    actives: 'نیاسینامید ۵٪، اسکوالان، گلوتاتیون، سبوس برنج، پاپایا',
    howto: 'صبح و شب ۲ تا ۳ قطره روی کل صورت یا نواحی دارای جای جوش.',
    keywords: ['axis-y', 'axis y', 'dark spot', 'glow', 'niacinamide', 'اکسیس وای', 'سرم', 'ضدلک', 'نیاسینامید'],
  },
  {
    id: 'in-tocobo-cotton-sunstick',
    name: 'Cotton Soft Sun Stick SPF50+ PA++++',
    brand: 'TOCOBO',
    origin: 'intl',
    cat: 'ضدآفتاب',
    skin: 'چرب و مختلط',
    concerns: ['ضدآفتاب', 'مات', 'تمدید ضدآفتاب'],
    actives: 'عصاره پنبه، فیلترهای UVA/UVB، کمپلکس گیاهی ضدچربی',
    howto: 'برای تمدید ضدآفتاب روی پوست یا آرایش هر ۲ تا ۳ ساعت بکشید.',
    keywords: ['tocobo', 'sun stick', 'spf50', 'توکوبو', 'ضدآفتاب', 'استیک', 'مات'],
  },
  {
    id: 'in-avene-cleanance-gel',
    name: 'Cleanance Cleansing Gel (پوست چرب و حساس)',
    brand: 'Avène',
    origin: 'intl',
    cat: 'شوینده',
    skin: 'چرب، حساس و مستعد جوش',
    concerns: ['جوش', 'چربی', 'حساس', 'کومدون'],
    actives: 'Comedoclastin، آب چشمه اون، زینک گلوکونات',
    howto: 'صبح و شب روی پوست مرطوب ماساژ و آبکشی کنید.',
    keywords: ['avene', 'cleanance', 'cleanser', 'gel', 'اون', 'شوینده', 'کلینانس', 'جوش', 'چرب'],
  },
  {
    id: 'in-ducray-keracnyl-pp',
    name: 'Keracnyl PP+ Anti-Blemish Cream',
    brand: 'Ducray',
    origin: 'intl',
    cat: 'ضدجوش',
    skin: 'چرب، آکنه‌ای و مستعد جای جوش',
    concerns: ['جوش', 'لک', 'PIH', 'التهاب'],
    actives: 'Myrtacine، نیاسینامید (ویتامین PP)، Celastrol',
    howto: 'صبح و شب روی پوست تمیز؛ برای کاهش قرمزی و جای جوش التهابی بسیار مفید.',
    keywords: ['ducray', 'keracnyl', 'acne', 'دوکری', 'کراکنل', 'ضدجوش', 'آکنه', 'لک'],
  },
  {
    id: 'in-vichy-mineral89',
    name: 'Minéral 89 Hyaluronic Acid Booster Serum',
    brand: 'Vichy',
    origin: 'intl',
    cat: 'سرم',
    skin: 'انواع پوست (حتی حساس و چرب)',
    concerns: ['آبرسان', 'سد پوستی', 'حساس'],
    actives: '۸۹٪ آب معدنی آتشفشانی ویشی، هیالورونیک اسید خالص',
    howto: 'صبح و شب ۱ تا ۲ پمپ روی پوست تمیز به عنوان اولین قدم بعد از شست‌وشو.',
    keywords: ['vichy', 'mineral 89', 'serum', 'hyaluronic', 'ویشی', 'مینرال 89', 'سرم', 'آبرسان'],
  },
  {
    id: 'in-eucerin-dermo-purifyer',
    name: 'DermoPure Oil Control Triple Effect Serum (Thiamidol)',
    brand: 'Eucerin',
    origin: 'intl',
    cat: 'سرم',
    skin: 'چرب و دارای جای جوش تیره (PIH)',
    concerns: ['لک', 'PIH', 'جوش', 'مات'],
    actives: 'Thiamidol انحصاری، سالیسیلیک اسید، Licochalcone A',
    howto: 'صبح یا شب (حداکثر ۲ بار در روز) همراه با ضدآفتاب؛ با رتینوئید همزمان نشود.',
    keywords: ['eucerin', 'dermopure', 'thiamidol', 'serum', 'اوسرین', 'درموپیور', 'تیامیدول', 'ضدلک', 'جوش'],
  },
  {
    id: 'in-cetaphil-oily-cleanser',
    name: 'Oily Skin Cleanser (ژل شوینده ملایم پوست چرب و مختلط)',
    brand: 'Cetaphil',
    origin: 'intl',
    cat: 'شوینده',
    skin: 'چرب، مختلط و حساس',
    concerns: ['چربی', 'منافذ', 'ملایم', 'سد پوستی'],
    actives: 'نیاسینامید، پانتنول (B5)، گلیسیرین',
    howto: 'صبح و شب با آب ولرم روی صورت ماساژ و آبکشی کنید.',
    keywords: ['cetaphil', 'oily', 'cleanser', 'ستافیل', 'شوینده', 'پوست چرب', 'ملایم'],
  },
  {
    id: 'in-klairs-freshly-juiced-vitc',
    name: 'Freshly Juiced Vitamin Drop (سرم ویتامین C ۵٪ ملایم)',
    brand: 'Dear, Klairs',
    origin: 'intl',
    cat: 'سرم',
    skin: 'مختلط، حساس و دارای لک',
    concerns: ['لک', 'PIH', 'روشنایی', 'آنتی‌اکسیدان'],
    actives: 'اسید اسکوربیک ۵٪، عصاره سنتلا، یوزو',
    howto: 'صبح‌ها ۲ تا ۳ قطره روی پوست تمیز، سپس مرطوب‌کننده و ضدآفتاب SPF50.',
    keywords: ['klairs', 'vitamin c', 'serum', 'کلرز', 'ویتامین سی', 'سرم', 'روشن کننده'],
  },
  {
    id: 'in-kerastase-resistance-serum',
    name: 'Résistance Sérum Thérapiste (سرم ترمیم‌کننده موی دکلره)',
    brand: 'Kérastase',
    origin: 'intl',
    cat: 'مراقبت مو',
    skin: 'موهای دکلره و به‌شدت آسیب‌دیده',
    concerns: ['مو', 'دکلره', 'آسیب‌دیده', 'حرارت'],
    actives: 'FIBRA-KAP، اسیدهای آمینه، محافظ حرارتی تا ۲۳۰ درجه',
    howto: '۱ تا ۲ پمپ روی ساقه و نوک موی نم‌دار (هرگز روی پوست سر چرب نزنید).',
    keywords: ['kerastase', 'resistance', 'therapiste', 'hair serum', 'کراستاس', 'سرم مو', 'دکلره', 'آسیب دیده'],
  },
]

const normText = (s: string) =>
  String(s || '')
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

export function isForbiddenBrand(text: string): boolean {
  const n = normText(text)
  return n.includes('the ordinary') || n.includes('دی اوردینری') || n.includes('اوردینری')
}

export function searchBeautyCatalog(
  query: string,
  origin: 'all' | BeautyOrigin = 'all',
  limit = 16
): BeautyCatalogItem[] {
  const pool = BEAUTY_CATALOG.filter(
    (item) =>
      (origin === 'all' || item.origin === origin) &&
      !isForbiddenBrand(`${item.name} ${item.brand}`)
  )
  const q = normText(query)
  if (!q) return pool.slice(0, limit)

  const STOPWORDS = new Set(['the', 'and', 'for', 'with', 'plus', 'از', 'با', 'در', 'به', 'برای'])
  const tokens = q.split(' ').filter((t) => t.length >= 2 && !STOPWORDS.has(t))
  const scored: Array<{ item: BeautyCatalogItem; score: number }> = []

  for (const item of pool) {
    const hay = normText(
      [
        item.name,
        item.brand,
        item.cat,
        item.skin,
        item.actives,
        ...item.concerns,
        ...item.keywords,
      ].join(' ')
    )
    let score = 0
    if (hay.includes(q)) score += 12
    let matchedToks = 0
    let matchedStrong = false
    for (const tok of tokens) {
      if (hay.includes(tok)) {
        matchedToks++
        const inName = normText(item.name).includes(tok)
        const inBrand = normText(item.brand).includes(tok)
        const inCat = normText(item.cat).includes(tok)
        if (tok.length >= 3 || inCat) matchedStrong = true
        score += tok.length >= 3 ? 4 : 2
        if (inName) score += 3
        if (inBrand) score += 3
        if (inCat) score += 2
      }
    }
    if (tokens.length >= 2 && matchedToks === 1 && !matchedStrong) score = 0
    if (tokens.length >= 2 && matchedToks === tokens.length) score += 5
    if (score > 0) scored.push({ item, score })
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.item)
}

export interface LocalBeautyRecommendation {
  name: string
  brand: string
  origin: BeautyOrigin
  cat: string
  skin: string
  actives: string
  howto: string
  why: string
  step?: string
  when?: 'am' | 'pm' | 'both'
}

export interface LocalBeautyRoutineResult {
  answer: string
  am: LocalBeautyRecommendation[]
  pm: LocalBeautyRecommendation[]
  weeklyTips: string[]
  hairTips: string[]
}

function toRec(
  item: BeautyCatalogItem,
  why: string,
  extra?: { step?: string; when?: 'am' | 'pm' | 'both' }
): LocalBeautyRecommendation {
  return {
    name: item.name,
    brand: item.brand,
    origin: item.origin,
    cat: item.cat,
    skin: item.skin,
    actives: item.actives,
    howto: item.howto,
    why,
    step: extra?.step,
    when: extra?.when,
  }
}

export function buildLocalBeautyRoutine(
  skinType = 'چرب و مختلط',
  origin: 'all' | BeautyOrigin = 'all',
  currentProducts: string[] = []
): LocalBeautyRoutineResult {
  const ownedNorm = currentProducts.map((p) => normText(p)).filter(Boolean)
  const pool = BEAUTY_CATALOG.filter(
    (item) => (origin === 'all' || item.origin === origin) && !isForbiddenBrand(`${item.name} ${item.brand}`)
  )
  const fallbackPool = BEAUTY_CATALOG.filter((item) => !isForbiddenBrand(`${item.name} ${item.brand}`))

  const usedIds = new Set<string>()
  const pick = (cats: string[], preferKeywords: string[] = [], allowOwned = false): BeautyCatalogItem | undefined => {
    const search = (src: BeautyCatalogItem[], skipOwned: boolean) => {
      const candidates = src.filter((item) => {
        if (usedIds.has(item.id)) return false
        const catNorm = normText(item.cat)
        if (!cats.some((c) => catNorm.includes(normText(c)))) return false
        if (skipOwned) {
          const itemName = normText(`${item.brand} ${item.name}`)
          if (ownedNorm.some((ow) => ow.length > 3 && itemName.includes(ow))) return false
        }
        return true
      })
      if (!candidates.length) return undefined
      if (!preferKeywords.length) return candidates[0]
      const scored = candidates.map((item) => {
        const hay = normText(`${item.name} ${item.actives} ${item.concerns.join(' ')} ${item.keywords.join(' ')}`)
        let sc = 0
        for (const kw of preferKeywords) {
          if (hay.includes(normText(kw))) sc += 3
        }
        if (skinType && normText(item.skin).includes(normText(skinType.split(' ')[0] || ''))) sc += 2
        return { item, sc }
      })
      scored.sort((a, b) => b.sc - a.sc)
      return scored[0]?.item
    }

    const found =
      search(pool, !allowOwned) ||
      search(pool, false) ||
      search(fallbackPool, !allowOwned) ||
      search(fallbackPool, false)
    if (found) usedIds.add(found.id)
    return found
  }

  const am: LocalBeautyRecommendation[] = []
  const pm: LocalBeautyRecommendation[] = []

  const amWash = pick(['شوینده'], ['ملایم', 'پوست چرب', 'سالیسیلیک'])
  if (amWash) am.push(toRec(amWash, 'پاک‌سازی ملایم چربی شبانه بدون آسیب به سد دفاعی پوست.', { step: '۱. شوینده', when: 'am' }))

  const amSerum = pick(['سرم'], ['نیاسینامید', 'ویتامین c', 'روشنایی', 'منافذ'])
  if (amSerum) am.push(toRec(amSerum, 'کمک به کنترل منافذ، کاهش براقی و کمرنگ‌کردن جای لک (PIH).', { step: '۲. سرم صبح', when: 'am' }))

  const amMoist = pick(['مرطوب‌کننده', 'آبرسان'], ['فاقد چربی', 'ژل', 'چرب'])
  if (amMoist) am.push(toRec(amMoist, 'آبرسانی سبک و غیرکومدوژنیک برای پوست مستعد جوش.', { step: '۳. مرطوب‌کننده', when: 'am' }))

  const amSun = pick(['ضدآفتاب'], ['چرب', 'مات', 'بی‌رنگ', 'spf50'])
  if (amSun) am.push(toRec(amSun, 'مهم‌ترین قدم برای پیشگیری از تیره‌ترشدن جای جوش و لک.', { step: '۴. ضدآفتاب', when: 'am' }))

  const pmFirst = pick(['پاک‌کننده', 'میسلار'], ['میسلار', 'چرب', 'پاک‌کننده'])
  if (pmFirst) pm.push(toRec(pmFirst, 'حل‌کردن ضدآفتاب و آلودگی روزانه در مرحلهٔ اول شست‌وشو.', { step: '۱. پاک‌کننده اول', when: 'pm' }))

  const pmWash = pick(['شوینده'], ['سالیسیلیک', 'آکنه', 'کومدون'], true)
  if (pmWash) pm.push(toRec(pmWash, 'کمک به تخلیهٔ منافذ و کنترل کومدون‌ها.', { step: '۲. شوینده', when: 'pm' }))

  const pmActive = pick(['سرم', 'تونر', 'ضدجوش'], ['آزلائیک', 'سالیسیلیک', 'آداپالن', 'رتینول', 'bha'])
  if (pmActive) pm.push(toRec(pmActive, 'اکتیو درمانی شبانه برای جوش‌های زیرپوستی، کومدون و جای لک.', { step: '۳. اکتیو شب', when: 'pm' }))

  const pmMoist = pick(['مرطوب‌کننده', 'آبرسان', 'ترمیم'], ['سرامید', 'آبرسان', 'چرب', 'فاقد چربی'], true)
  if (pmMoist) pm.push(toRec(pmMoist, 'حفظ رطوبت و کاهش احتمال تحریک هنگام مصرف اکتیوهای شبانه.', { step: '۴. مرطوب‌کننده', when: 'pm' }))

  return {
    answer: `این روتین کامل صبح و شب بر اساس نوع پوست «${skinType}» از بانک تخصصی برندهای ${
      origin === 'iran' ? 'ایرانی داروخانه‌ای' : origin === 'intl' ? 'خارجی در دسترس ایران' : 'ایرانی و خارجی معتبر'
    } LUNAR (بدون محصولات The Ordinary) چیده شده است.`,
    am,
    pm,
    weeklyTips: [
      'اکتیوهای قوی مثل سالیسیلیک اسید، رتینوئید/آداپالن و ویتامین C را هم‌زمان در یک نوبت لایه‌گذاری نکنید؛ شروع را از ۲ تا ۳ شب در هفته بگذارید.',
      'صبح‌ها ضدآفتاب را به مقدار ۲ بند انگشت بزنید تا جای لک (PIH) تیره نشود.',
      'در صورت خشکی یا پوسته‌ریزی، یک شب استراحت دهید و فقط شویندهٔ ملایم + مرطوب‌کننده استفاده کنید.',
    ],
    hairTips: [
      'شامپوی کنترل چربی را فقط روی پوست سر بزنید و به ساقهٔ دکلره نمالید.',
      'برای ساقهٔ آسیب‌دیده هفته‌ای ۱ تا ۲ بار از ماسک ترمیم‌کننده و سرم بدون آبکشی استفاده کنید.',
    ],
  }
}

export function recommendLocalBeautyProducts(
  query: string,
  skinType = 'چرب و مختلط',
  origin: 'all' | BeautyOrigin = 'all',
  currentProducts: string[] = [],
  limit = 6
): { answer: string; recommendations: LocalBeautyRecommendation[] } {
  const ownedNorm = currentProducts.map((p) => normText(p)).filter(Boolean)
  const hits = searchBeautyCatalog(query || skinType, origin, limit + 8)
  const filtered = hits.filter((item) => {
    const key = normText(`${item.brand} ${item.name}`)
    return !ownedNorm.some((ow) => ow.length > 3 && key.includes(ow))
  })
  const finalPool = (filtered.length >= 2 ? filtered : hits).slice(0, limit)
  const list = finalPool.map((item) =>
    toRec(
      item,
      `مناسب برای ${item.skin} · هدف: ${item.concerns.slice(0, 3).join('، ')}`,
      {
        when: /ضدآفتاب|ویتامین c|ویتامین C/i.test(`${item.cat} ${item.name}`)
          ? 'am'
          : /رتین|آداپالن|بها|bha|شب/i.test(`${item.name} ${item.howto}`)
            ? 'pm'
            : 'both',
      }
    )
  )
  return {
    answer: `پیشنهادهای زیر از بانک تخصصی محصولات ${
      origin === 'iran' ? 'ایرانی داروخانه‌ای' : origin === 'intl' ? 'خارجی در دسترس ایران' : 'ایرانی و خارجی معتبر'
    } LUNAR (بدون The Ordinary) انتخاب شده‌اند.`,
    recommendations: list,
  }
}

export function checkLocalRoutineInteractions(
  currentProducts: string[],
  skinType = 'چرب و مختلط'
): string {
  const all = normText(currentProducts.join(' '))
  const hasRetinoid = /retinol|retinal|adapalene|tretinoin|رتین|آداپالن|دیفرین|ترتینوئین/.test(all)
  const hasBha = /salicylic|bha|سالیسیلیک/.test(all)
  const hasAha = /glycolic|lactic|mandelic|aha|گلیکولیک|لاکتیک|مندلیک/.test(all)
  const hasVitC = /vitamin c|vit c|ascorbic|ویتامین c|ویتامین سی/.test(all)
  const hasAzelaic = /azelaic|آزلائیک|پیگمنتا/.test(all)
  const hasBp = /benzoyl|بنزوئیل/.test(all)
  const hasSunscreen = /spf|sunscreen|ضدآفتاب|ضد آفتاب/.test(all)

  const notes: string[] = []
  notes.push(`بررسی علمی محلی برای ${currentProducts.length} محصول (پوست: ${skinType}):`)
  if ((hasRetinoid && (hasBha || hasAha)) || (hasRetinoid && hasBp)) {
    notes.push('• تداخل مهم: رتینوئید را در یک شب با اسیدهای لایه‌بردار (BHA/AHA) یا بنزوئیل پراکسید ترکیب نکنید؛ آن‌ها را در شب‌های متناوب مصرف کنید.')
  }
  if (hasVitC && (hasRetinoid || hasBha || hasAha)) {
    notes.push('• تفکیک زمان: ویتامین C را ترجیحاً صبح‌ها و رتینوئید یا اسیدها را شب‌ها بزنید تا احتمال تحریک کاهش یابد.')
  }
  if (hasAzelaic) {
    notes.push('• آزلائیک اسید ترکیب خوبی برای جای لک (PIH) و جوش است و معمولاً با نیاسینامید سازگار است.')
  }
  if (!hasSunscreen) {
    notes.push('• کمبود کلیدی: در لیست فعلی ضدآفتاب دیده نمی‌شود! بدون ضدآفتاب SPF50 روزانه، درمان لک و مصرف اکتیوها نتیجه معکوس می‌دهد.')
  }
  notes.push('• ترتیب استاندارد: صبح (شوینده ← سرم ← مرطوب‌کننده ← ضدآفتاب) | شب (پاک‌کننده ← شوینده ← اکتیو ← مرطوب‌کننده).')
  return notes.join('\n')
}
