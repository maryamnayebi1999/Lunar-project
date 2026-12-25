import { State } from './store'
import { dnOfIso, isoOf } from './jalali'
import { dayStats, recordsOf, petOf, PET_AT, shopOf, coinsOf, COSM } from './xp'
export type Rar='c'|'r'|'e'|'l'
export const RN:Record<Rar,string>={c:'عادی',r:'کمیاب',e:'حماسی',l:'افسانه‌ای'}
export const RW:Record<Rar,[number,number]>={c:[20,5],r:[60,15],e:[150,40],l:[400,100]}
export function gaCtx(s:State,X:{total:number;level:number;day:Record<string,number>}){
  const keys=Object.keys(s.dayNotes);const cnt=(p:string)=>keys.filter(k=>k.startsWith(p)).length
  const rec=recordsOf(s,X.day);const pet=petOf(s)
  const mg=keys.filter(k=>k.startsWith('mg:')).map(k=>+s.dayNotes[k]||0);const mm=keys.filter(k=>k.startsWith('mm:')).map(k=>+s.dayNotes[k]||0).filter(v=>v>0)
  const byD:Record<string,number>={};s.sessions.forEach(x=>{byD[x.date]=(byD[x.date]||0)+1})
  return{level:X.level,total:X.total,longest:rec.longest,focusH:rec.focus/60,dq:cnt('xpb:q:'),allq:cnt('xpb:allq:'),wq:cnt('xpb:wq:'),mq:cnt('xpb:mq:'),boss:cnt('xpb:boss:'),spins:cnt('spin:'),logins:cnt('coinb:login:'),
    moonBest:Math.max(0,...mg),memBest:mm.length?Math.min(...mm):99,games:cnt('mg:')+cnt('mm:'),stage:pet.sp?PET_AT.filter(t=>X.total>=t).length-1:0,owned:shopOf(s).owned.length,
    maxCombo:Math.max(0,...Object.values(byD)),chDone:cnt('xpb:ch:'),earned:coinsOf(s,X.total).earned,chests:cnt('xpb:chest:'),tiers:cnt('xpb:ss:')}}
export type Ctx=ReturnType<typeof gaCtx>
export type GA={id:string;icon:string;title:string;desc:string;r:Rar;target:number;val:(c:Ctx)=>number}
const g=(id:string,icon:string,title:string,desc:string,r:Rar,target:number,val:(c:Ctx)=>number):GA=>({id,icon,title,desc,r,target,val})
export const GAS:GA[]=[
 g('lv5','⭐','تازه‌وارد','به سطح ۵ برس','c',5,c=>c.level),g('lv10','🌟','ماجراجو','به سطح ۱۰ برس','r',10,c=>c.level),g('lv20','💫','قهرمان','به سطح ۲۰ برس','e',20,c=>c.level),g('lv30','👑','افسانه','به سطح ۳۰ برس','l',30,c=>c.level),
 g('xp1k','✨','هزار XP','۱۰۰۰ XP جمع کن','r',1000,c=>c.total),g('xp5k','🔥','پنج هزار XP','۵۰۰۰ XP جمع کن','e',5000,c=>c.total),g('xp20k','🌌','بیست هزار XP','۲۰۰۰۰ XP جمع کن','l',20000,c=>c.total),
 g('st7','📅','هفتهٔ پیاپی','۷ روز پیاپی فعال باش','c',7,c=>c.longest),g('st30','🏔️','ماه استوار','۳۰ روز پیاپی فعال باش','r',30,c=>c.longest),g('st100','🗿','صد روز بی‌وقفه','۱۰۰ روز پیاپی فعال باش','l',100,c=>c.longest),
 g('dq10','🗡','شکارچی ماموریت','۱۰ ماموریت روزانه بگیر','c',10,c=>c.dq),g('dq50','⚔️','سرباز وفادار','۵۰ ماموریت روزانه بگیر','r',50,c=>c.dq),g('dq200','🛡️','فرمانده','۲۰۰ ماموریت روزانه بگیر','e',200,c=>c.dq),
 g('allq7','🌟','روزهای بی‌نقص','۷ بار همهٔ ماموریت‌های یک روز را کامل کن','r',7,c=>c.allq),g('wq10','📆','هفته‌ساز','۱۰ ماموریت هفتگی بگیر','r',10,c=>c.wq),g('mq3','🏰','فاتح ماه','۳ ماموریت ماهانه بگیر','e',3,c=>c.mq),
 g('boss1','🐲','باس‌شکن','اولین باس را شکست بده','c',1,c=>c.boss),g('boss5','🐉','شکارچی اژدها','۵ باس را شکست بده','r',5,c=>c.boss),g('boss20','☠️','کابوس باس‌ها','۲۰ باس را شکست بده','e',20,c=>c.boss),
 g('spin7','🎡','شانس‌آزما','۷ بار گردونه را بچرخان','c',7,c=>c.spins),g('spin30','🎰','شانس‌دوست','۳۰ بار گردونه را بچرخان','r',30,c=>c.spins),
 g('log7','🎁','مهمان همیشگی','۷ بار پاداش ورود بگیر','c',7,c=>c.logins),g('log30','🏠','ساکن ماه','۳۰ بار پاداش ورود بگیر','r',30,c=>c.logins),
 g('moon30','🌙','ماه‌گیر مبتدی','در ماه‌گیر ۳۰ امتیاز بگیر','c',30,c=>c.moonBest),g('moon60','🌕','ماه‌گیر ماهر','در ماه‌گیر ۶۰ امتیاز بگیر','r',60,c=>c.moonBest),g('moon100','🚀','ماه‌گیر افسانه‌ای','در ماه‌گیر ۱۰۰ امتیاز بگیر','e',100,c=>c.moonBest),
 g('mem8','🃏','حافظهٔ تیز','حافظهٔ ستاره‌ها را با ۸ حرکت یا کمتر ببر','r',1,c=>c.memBest<=8?1:0),g('mem7','🧠','حافظهٔ فوق‌العاده','حافظهٔ ستاره‌ها را با ۷ حرکت یا کمتر ببر','e',1,c=>c.memBest<=7?1:0),
 g('play10','🎮','بازیکن','۱۰ دور بازی کن','c',10,c=>c.games),g('play50','🕹️','گیمر','۵۰ دور بازی کن','r',50,c=>c.games),
 g('pet2','🐾','دوست همراه','همراهت را به مرحلهٔ ۳ برسان','c',2,c=>c.stage),g('pet4','🦄','همراه افسانه‌ای','همراهت را به آخرین مرحله برسان','e',4,c=>c.stage),
 g('shop5','🛍','مشتری','۵ آیتم از فروشگاه بخر','r',5,c=>c.owned),g('shop10','💎','کلکسیونر','۱۰ آیتم از فروشگاه بخر','e',10,c=>c.owned),g('shop14','🏪','صاحب بازار','همهٔ آیتم‌های ظاهری بازار را بخر','l',COSM.length,c=>c.owned),
 g('cmb3','⚡','کمبوکار','در یک روز ۳ جلسهٔ تمرکز انجام بده','c',3,c=>c.maxCombo),g('cmb5','🔥','کمبوی سنگین','در یک روز ۵ جلسهٔ تمرکز انجام بده','r',5,c=>c.maxCombo),
 g('foc10','⏱','ده ساعت تمرکز','در مجموع ۱۰ ساعت تمرکز کن','c',10,c=>c.focusH),g('foc50','🧘','پنجاه ساعت تمرکز','در مجموع ۵۰ ساعت تمرکز کن','r',50,c=>c.focusH),g('foc200','🏛','دویست ساعت تمرکز','در مجموع ۲۰۰ ساعت تمرکز کن','e',200,c=>c.focusH),
 g('ch1','🏁','چالش‌پذیر','اولین چالش را تمام کن','c',1,c=>c.chDone),g('ch5','🥇','چالش‌باز','۵ چالش را تمام کن','r',5,c=>c.chDone),g('ch15','🏆','قهرمان چالش‌ها','۱۵ چالش را تمام کن','e',15,c=>c.chDone),
 g('coin500','🪙','ثروتمند','در مجموع ۵۰۰ سکه جمع کن','r',500,c=>c.earned),g('coin2k','💰','گنج‌دار','در مجموع ۲۰۰۰ سکه جمع کن','e',2000,c=>c.earned),
 g('chest4','📦','صندوق‌باز','همهٔ ۴ صندوق پیاپی را باز کن','e',4,c=>c.chests),g('tier10','🏵','پاس کامل','همهٔ پله‌های یک فصل را بگیر','e',10,c=>c.tiers)]
export type Cs={focusDays25:number;taskDays:number;early:number;night:number;maxSess:number;pages:number;water8:number;work:number;habitDays:number;focusTotal:number;tasksTotal:number}
export function chStats(s:State,a:number,b:number):Cs{const r:Cs={focusDays25:0,taskDays:0,early:0,night:0,maxSess:0,pages:0,water8:0,work:0,habitDays:0,focusTotal:0,tasksTotal:0}
  for(let d=a;d<=b;d++){const iso=isoOf(d);const t=dayStats(s,iso);const ss=s.sessions.filter(x=>x.date===iso)
    if(t.focus>=25)r.focusDays25++;if(t.tasks>=1)r.taskDays++;if(t.water>=8)r.water8++;if(t.habits>=2)r.habitDays++
    ss.forEach(x=>{if(x.at){const h=new Date(x.at).getHours();if(h<9)r.early++;if(h>=21)r.night++}});r.maxSess=Math.max(r.maxSess,ss.length)
    r.pages+=t.pages;r.work+=t.work;r.focusTotal+=t.focus;r.tasksTotal+=t.tasks}
  return r}
export type CH={id:string;icon:string;title:string;desc:string;len:number;target:number;xp:number;coin:number;star:1|2|3;val:(c:Cs)=>number}
export const CHS:CH[]=[
 {id:'marathon',icon:'🏃',title:'ماراتن تمرکز',desc:'در ۵ روز از ۷ روز، حداقل ۲۵ دقیقه تمرکز کن',len:7,target:5,xp:180,coin:25,star:2,val:c=>c.focusDays25},
 {id:'taskdays',icon:'📋',title:'هر روز یک قدم',desc:'در ۶ روز از ۷ روز، حداقل یک کار انجام بده',len:7,target:6,xp:150,coin:20,star:2,val:c=>c.taskDays},
 {id:'early',icon:'🌅',title:'سحرخیز',desc:'۳ جلسهٔ تمرکز قبل از ساعت ۹ صبح انجام بده',len:7,target:3,xp:140,coin:18,star:2,val:c=>c.early},
 {id:'owl',icon:'🦉',title:'شب‌زنده‌دار',desc:'۳ جلسهٔ تمرکز بعد از ساعت ۹ شب انجام بده',len:7,target:3,xp:140,coin:18,star:2,val:c=>c.night},
 {id:'combo4',icon:'⚡',title:'استاد کمبو',desc:'در یک روز ۴ جلسهٔ تمرکز انجام بده',len:7,target:4,xp:200,coin:30,star:3,val:c=>c.maxSess},
 {id:'reader',icon:'📚',title:'غرق در کتاب',desc:'۱۲۰ صفحه کتاب بخوان',len:7,target:120,xp:150,coin:20,star:2,val:c=>c.pages},
 {id:'zen',icon:'💧',title:'هفتهٔ آبی',desc:'در ۵ روز، ۸ لیوان آب بنوش',len:7,target:5,xp:120,coin:15,star:1,val:c=>c.water8},
 {id:'iron',icon:'💪',title:'آهنین',desc:'۱۵۰ دقیقه ورزش کن',len:7,target:150,xp:160,coin:22,star:2,val:c=>c.work},
 {id:'habit5',icon:'🔁',title:'عادت‌ساز',desc:'در ۵ روز، حداقل ۲ عادت را تیک بزن',len:7,target:5,xp:150,coin:20,star:2,val:c=>c.habitDays},
 {id:'sprint',icon:'🚀',title:'اسپرینت ۴۸ ساعته',desc:'در ۲ روز، ۱۲۰ دقیقه تمرکز کن',len:2,target:120,xp:220,coin:30,star:3,val:c=>c.focusTotal},
 {id:'tasks30',icon:'🏁',title:'سی کار در ده روز',desc:'در ۱۰ روز، ۳۰ کار انجام بده',len:10,target:30,xp:300,coin:40,star:3,val:c=>c.tasksTotal}]
export type ChE={start:string;claimed?:boolean}
export const chOf=(s:State):Record<string,ChE>=>{try{const v=JSON.parse(s.dayNotes['ch']||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}catch(e){return{}}}
export const chRange=(e:ChE,len:number)=>{const a=dnOfIso(e.start);return{a,b:a+len-1}}
