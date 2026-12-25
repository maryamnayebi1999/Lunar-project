import { State } from './store'
import { dnOfIso } from './jalali'
export type Ach={id:string;icon:string;title:string;desc:string;p:(s:State)=>[number,number]}
const maxRun=(days:string[])=>{const u=Array.from(new Set(days)).map(dnOfIso).sort((a,b)=>a-b);let best=0,run=0,prev=-9;for(const d of u){run=d===prev+1?run+1:1;prev=d;if(run>best)best=run}return best}
const doneTasks=(s:State)=>s.tasks.filter(t=>t.done||(t.doneDates&&t.doneDates.length>0)).length
const cap=(v:number,m:number):[number,number]=>[Math.min(v,m),m]
export const ACH:Ach[]=[
 {id:'first',icon:'🌱',title:'اولین قدم',desc:'اولین کار را انجام بده',p:s=>cap(doneTasks(s),1)},
 {id:'tasks50',icon:'✅',title:'پرکار',desc:'۵۰ کار انجام بده',p:s=>cap(doneTasks(s),50)},
 {id:'focus10',icon:'🍅',title:'تمرکز تازه‌کار',desc:'۱۰ جلسهٔ تمرکز کامل کن',p:s=>cap(s.sessions.length,10)},
 {id:'focus1000',icon:'🧠',title:'هزار دقیقه تمرکز',desc:'در مجموع ۱۰۰۰ دقیقه تمرکز کن',p:s=>cap(s.sessions.reduce((a,b)=>a+b.mins,0),1000)},
 {id:'streak7',icon:'🔥',title:'هفتهٔ آتشین',desc:'یک عادت را ۷ روز پیاپی انجام بده',p:s=>cap(Math.max(0,...s.habits.map(h=>maxRun(h.days))),7)},
 {id:'streak30',icon:'🏔️',title:'سی روز استوار',desc:'یک عادت را ۳۰ روز پیاپی انجام بده',p:s=>cap(Math.max(0,...s.habits.map(h=>maxRun(h.days))),30)},
 {id:'books5',icon:'📚',title:'کتاب‌خوان',desc:'۵ کتاب را تمام کن',p:s=>cap(s.books.filter(b=>b.status==='done').length,5)},
 {id:'pages500',icon:'📖',title:'۵۰۰ صفحه',desc:'در مجموع ۵۰۰ صفحه بخوان',p:s=>cap(Object.values(s.readLog).reduce((a,b)=>a+(+b||0),0),500)},
 {id:'journal7',icon:'📓',title:'ژورنال‌نویس',desc:'۷ ژورنال بنویس',p:s=>cap(s.journal.length,7)},
 {id:'artist',icon:'🎨',title:'هنرمند',desc:'۵ صفحهٔ دست‌نویس یا نقاشی بساز',p:s=>cap(Object.keys(s.ink).filter(k=>k.startsWith('sk:')).length,5)},
 {id:'saver',icon:'🏺',title:'پس‌اندازکار',desc:'یک هدف پس‌انداز را کامل کن',p:s=>cap(s.savings.filter(g=>g.saved>=g.target).length,1)},
 {id:'tx30',icon:'💰',title:'حسابدار ماه',desc:'۳۰ تراکنش ثبت کن',p:s=>cap(s.txs.length,30)},
 {id:'movies10',icon:'🎬',title:'سینمادوست',desc:'۱۰ فیلم یا سریال را ببین',p:s=>cap(s.media.filter(m=>m.status==='done').length,10)},
 {id:'routine7',icon:'🪞',title:'پوست درخشان',desc:'روتین پوست را در ۷ روز ثبت کن',p:s=>cap(Object.values(s.routineLog).filter(v=>v.length>0).length,7)},
 {id:'work10',icon:'💪',title:'ورزشکار',desc:'۱۰ تمرین ثبت کن',p:s=>cap(s.workouts.length,10)},
 {id:'goal1',icon:'🎯',title:'هدف‌گذار',desc:'یک هدف بزرگ زندگی را کامل کن',p:s=>cap(s.goals.filter(g=>g.area.startsWith('life:')&&g.steps.length>0&&g.steps.every(x=>x.done)).length,1)},
 {id:'moon30',icon:'🌙',title:'ماه کامل',desc:'در ۳۰ روز مختلف داده ثبت کن',p:s=>{const d=new Set<string>();s.sessions.forEach(x=>d.add(x.date));s.journal.forEach(x=>d.add(x.date));s.txs.forEach(x=>d.add(x.date));s.rest.forEach(x=>d.add(x.date));s.workouts.forEach(x=>d.add(x.date));s.weights.forEach(x=>d.add(x.date));Object.keys(s.routineLog).forEach(k=>d.add(k));return cap(d.size,30)}}
]
export const unlockedIds=(s:State)=>ACH.filter(a=>{const[p,m]=a.p(s);return p>=m}).map(a=>a.id)
