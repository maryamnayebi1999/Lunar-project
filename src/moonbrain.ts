import { dnOfIso, isoOf, weekdayIdx, WEEKDAYS } from './jalali'
import { AREAS, Area } from './profile'
const FA='۰۱۲۳۴۵۶۷۸۹',AR='٠١٢٣٤٥٦٧٨٩'
export const clean=(s:string)=>s.replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u200c\u200f]/g,' ').replace(/[۰-۹]/g,d=>String(FA.indexOf(d))).replace(/[٠-٩]/g,d=>String(AR.indexOf(d))).replace(/\s+/g,' ').trim()
export type When={iso:string;time?:string;mins?:number;prio?:1|2|3;title:string;dateWord:boolean}
export function parseWhen(raw:string,today:string):When{
  let t=' '+clean(raw)+' ';let off=0;let dateWord=false;let time:string|undefined;let mins:number|undefined;let prio:1|2|3|undefined
  const del=(re:RegExp)=>{t=t.replace(re,' ')}
  if(/ پس ?فردا /.test(t)){off=2;dateWord=true;del(/ پس ?فردا /)}
  else if(/ فردا /.test(t)){off=1;dateWord=true;del(/ فردا /)}
  else if(/ امروز /.test(t)){off=0;dateWord=true;del(/ امروز /)}
  else{const m=t.match(/ (\d{1,2}) روز (?:دیگه|دیگر|بعد) /);if(m){off=+m[1];dateWord=true;del(/ \d{1,2} روز (?:دیگه|دیگر|بعد) /)}
    else{const t0=dnOfIso(today);const wi=WEEKDAYS.findIndex(w=>t.includes(' '+w+' ')||t.includes(' '+w.replace('‌','')+' '));if(wi>=0){for(let i=1;i<=7;i++)if(weekdayIdx(t0+i)===wi){off=i;break}dateWord=true;del(new RegExp(' '+WEEKDAYS[wi]+' (?:آینده )?'))}}}
  const per=/(صبح|ظهر|بعد ?از ?ظهر|عصر|شب)/.exec(t)?.[1]||''
  let m=t.match(/ ساعت (\d{1,2})(?::(\d{2}))?(?: و (نیم|ربع))? ?(صبح|ظهر|بعد ?از ?ظهر|عصر|شب)?/)||t.match(/ (\d{1,2}):(\d{2}) ?(صبح|ظهر|بعد ?از ?ظهر|عصر|شب)?/)
  if(m){let h=+m[1];let mi=m[2]&&/^\d+$/.test(m[2])?+m[2]:0;if(m[3]==='نیم')mi=30;if(m[3]==='ربع')mi=15
    if(h<12&&/عصر|بعد ?از ?ظهر|شب/.test(per)&&!(per==='شب'&&h<5))h+=12;if(per==='شب'&&h===12)h=0
    if(h>=0&&h<24&&mi<60){time=String(h).padStart(2,'0')+':'+String(mi).padStart(2,'0')}
    t=t.replace(m[0],' ')}
  const dm=t.match(/ (\d{1,3}) ?دقیقه(?: ?ای)? /);if(dm){mins=Math.min(480,+dm[1]);t=t.replace(dm[0],' ')}
  if(/ (مهم|فوری|ضروری) /.test(t)){prio=1;del(/ (مهم|فوری|ضروری) /)}else if(/ (کم ?اولویت|بعدا|بعداً) /.test(t)){prio=3;del(/ (کم ?اولویت|بعدا|بعداً) /)}
  t=t.replace(/(?:^| )(?:لطفا|لطفاً|برام|برای من|برایم|یادم بنداز|یادم باش|یادآوری|یادآور|اضافه کن|اضافه|ثبت کن|بساز|بنویس|بذار|کار|تسک|که|را|رو)(?= |$)/g,' ').replace(/ +/g,' ').replace(/^[\s:،,\-–]+|[\s:،,\-–]+$/g,'')
  return{iso:isoOf(dnOfIso(today)+off),time,mins,prio,title:t,dateWord}}
const KW:[string,RegExp][]=[['medical',/پزشک|بیمار|بالین|گایدلاین|کیس|اورژانس|داخلی|قلب|نورولوژی|ام ?سی ?کیو|mcq/i],['phd',/phd|پی ?اچ ?دی|اپلای|دانشگاه|استاد راهنما|بورسیه|مهاجرت|sop|cv/i],['research',/مقاله|تز|پژوهش|پابمد|pubmed|spss|مرور سیستماتیک/i],['aesthetic',/فیلر|بوتاکس|مزوتراپی|prp|زیبایی|تزریق/i],['ai',/پایتون|python|کد|برنامه ?نویسی|react|گیت ?هاب|github|هوش مصنوعی/i],['lang',/انگلیسی|اسپانیایی|آیلتس|ielts|oet|لغت|زبان/i],['health',/ورزش|یوگا|پیاده ?روی|وزنه|کششی|باشگاه/],['beauty',/پوست|مو|سرم|ضدآفتاب|روتین|ماسک/],['finance',/مالی|پول|بودجه|سرمایه|قبض|هزینه/],['personal',/همسر|قرار|خانواده|مهمانی|سفر/],['library',/کتاب|مطالعه رمان|خواندن/],['cinema',/فیلم|سریال|بازی/],['journal',/ژورنال|بازتاب|یادداشت روز/]]
export const areaOf=(text:string):Area|undefined=>{const t=clean(text);const k=KW.find(([,re])=>re.test(t));return k?AREAS.find(a=>a.id===k[0]):undefined}
const MOODS:[string,RegExp][]=[['😄',/خوشحال|عالی|سرحال|شاد|دلشاد/],['🙂',/خوبم|خوب هستم|حالم خوبه|بد نیستم/],['😐',/معمولی|بی ?حال|نه خوب نه بد/],['😴',/خسته|خوابم|بی ?انرژی|کسل/],['😔',/غمگین|دلگیر|ناراحت|حالم بد|حالم خوب نیست|افسرده/],['😡',/عصبانی|کلافه|خشمگین|عصبی/]]
export const moodOf=(text:string)=>{const t=clean(text);return MOODS.find(([,re])=>re.test(t))?.[0]||''}
const PE=['🌑','🌒','🌓','🌔','🌕','🌖','🌗','🌘'],PN=['ماه نو (محاق)','هلال نو','تربیع اول','ماه در حال بزرگ‌شدن','بدر (ماه کامل)','ماه در حال کوچک‌شدن','تربیع آخر','هلال پایانی']
export const moonPhase=(ms=Date.now())=>{const P=29.530588;const d=(ms-Date.UTC(2000,0,6,18,14))/86400000;const p=(((d%P)+P)%P)/P;const i=Math.floor(p*8+.5)%8;return{emoji:PE[i],name:PN[i],pct:Math.round((1-Math.cos(p*2*Math.PI))/2*100)}}
const AFF=['یک قدم کوچک هم قدم است.','امروز لازم نیست کامل باشی؛ فقط ادامه بده.','بدنت و ذهنت هم به استراحت حق دارند.','کار مهم را اول انجام بده، بقیه می‌توانند صبر کنند.','پیشرفتِ آرام هم پیشرفت است.','امروز یک چیز را خوب انجام بده.','مهربانی با خودت بخشی از برنامه است.','ثبات از شدت مهم‌تر است.','هر روز یک خشت روی آیندهٔ تو.','ناتمام‌ماندنِ یک کار یعنی فردا فرصتی دیگر.','نفس بکش، بعد ادامه بده.','تو داری ساخته می‌شوی؛ عجله نکن.','کم و پیوسته، بیشتر از زیاد و گاه‌به‌گاه.','امشب هم یک روز دیگر به هدفت نزدیک‌تر شده‌ای.']
export const affirm=(iso:string)=>AFF[dnOfIso(iso)%AFF.length]
export const fmtNum=(n:number)=>Math.round(n).toLocaleString('fa-IR')
export const bullets=(t:string)=>t.split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(l=>{const m=l.match(/^(?:[-•*●▪☐□✅✔]|\d+\s*[.)\-–]|[۰-۹]+\s*[.)\-–])\s*(.+)$/);return m?{b:true,t:m[1].trim()}:{b:false,t:l.replace(/[:：]$/,'')}})

export function parseToman(raw:string):number{const t=clean(raw).replace(/[,٬،]/g,'');const U:Record<string,number>={میلیارد:1e9,میلیون:1e6,ملیون:1e6,هزار:1e3};let tot=0,found=false;const re=/(\d+(?:\.\d+)?)\s*(میلیارد|میلیون|ملیون|هزار)/g;let m:RegExpExecArray|null
  while((m=re.exec(t))){tot+=parseFloat(m[1])*U[m[2]];found=true}
  if(!found){const m2=t.match(/(\d{4,})/);if(m2){tot=+m2[1];found=true}}
  return found?Math.round(tot):0}
const CK:[string,RegExp][]=[['اجاره',/اجاره|رهن/],['قبوض',/قبض|برق|گاز|اینترنت|شارژ|موبایل|تلفن/],['حمل‌ونقل',/تاکسی|اسنپ|تپسی|بنزین|مترو|اتوبوس|کرایه|پارکینگ/],['سلامت',/دارو|دکتر|ویزیت|درمان|آزمایش|بیمارستان|ویتامین|دندان/],['زیبایی',/آرایشگاه|ناخن|سرم|کرم|لیزر|عطر|آرایش|مژه|رنگ مو|کراتین|پوست/],['آموزش',/دوره|کتاب|کلاس|آیلتس|ielts|oet|کارگاه|آموزش|ثبت.?نام/],['سرگرمی',/سینما|فیلم|بازی|کنسرت|سفر|تفریح|نتفلیکس|کافه/],['خوراک',/غذا|ناهار|شام|صبحانه|رستوران|قهوه|میوه|سوپر|نان|خوراک|سبزی|گوشت|مرغ|خرید روزانه/],['خرید',/خرید|لباس|کفش|مانتو|کیف|لوازم/]]
export const finCatOf=(raw:string)=>{const t=clean(raw);return CK.find(([,re])=>re.test(t))?.[0]||'سایر'}
export const incCatOf=(raw:string)=>{const t=clean(raw);return/حقوق/.test(t)?'حقوق':/پروژه|فریلنس|کار/.test(t)?'پروژه':/هدیه|عیدی/.test(t)?'هدیه':/سود|سرمایه/.test(t)?'سرمایه‌گذاری':'سایر'}
