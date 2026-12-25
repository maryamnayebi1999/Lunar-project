import { State } from './store'
import { dnOfIso, isoOf, todayIso, weekdayIdx, d2j, j2d, monthLen } from './jalali'
export const sessXp=(a:{mins:number;at?:number}[])=>[...a].sort((p,q)=>(p.at||0)-(q.at||0)).reduce((t,q,i)=>t+q.mins+10+Math.min(20,5*i),0)
export const pad2=(n:number)=>String(n).padStart(2,'0')
export const levelOf=(xp:number)=>Math.floor((1+Math.sqrt(1+xp/12.5))/2)
export const needFor=(L:number)=>50*(L-1)*L
export const TITLES:[number,string,string][]=[[1,'کارآموز ماه','🌱'],[3,'ستاره‌شناس','🔭'],[5,'نگهبان شب','🛡️'],[8,'جادوگر ماه','🧙‍♀️'],[12,'شاهزادهٔ ماه','👑'],[18,'ملکهٔ کهکشان','🌌']]
export const titleOf=(L:number)=>{let r=TITLES[0];for(const t of TITLES)if(L>=t[0])r=t;return r}
export type Skill={focus:number;tasks:number;habits:number;body:number}
export function dayStats(s:State,d:string){
  const sess=s.sessions.filter(x=>x.date===d);const focus=sess.reduce((a,b)=>a+b.mins,0)
  const tasks=s.tasks.filter(t=>(t.repeat&&t.repeat!=='none')?(t.doneDates||[]).includes(d):(t.done&&t.date===d)).length
  const habits=s.habits.filter(h=>h.days.includes(d)).length
  const pages=s.readLog[d]||0;const water=+(s.dayNotes['water:'+d]||0);const routine=(s.routineLog[d]||[]).length
  const work=s.workouts.filter(w=>w.date===d).reduce((a,b)=>a+b.mins,0)
  return{focus,sessions:sess.length,tasks,habits,pages,water,routine,work}}
export function xpOf(s:State){
  const day:Record<string,number>={};const add=(d:string,v:number)=>{if(v)day[d]=(day[d]||0)+v}
  const sk:Skill={focus:0,tasks:0,habits:0,body:0}
  const byD:Record<string,{mins:number;at?:number}[]>={};s.sessions.forEach(q=>{(byD[q.date]=byD[q.date]||[]).push(q)});Object.entries(byD).forEach(([d,a])=>{const v=sessXp(a);add(d,v);sk.focus+=v})
  s.tasks.forEach(t=>{const v=10+5*(t.prio||1);if(t.repeat&&t.repeat!=='none')(t.doneDates||[]).forEach(d=>{add(d,v);sk.tasks+=v});else if(t.done){add(t.date,v);sk.tasks+=v}})
  s.habits.forEach(h=>h.days.forEach(d=>{add(d,5);sk.habits+=5}))
  Object.entries(s.readLog).forEach(([d,p])=>{const v=Math.min(30,Math.round((+p||0)/2));add(d,v);sk.habits+=v})
  s.workouts.forEach(w=>{const v=Math.min(40,Math.round(w.mins/2));add(w.date,v);sk.body+=v})
  Object.entries(s.routineLog).forEach(([d,a])=>{const v=a.length*3;add(d,v);sk.body+=v})
  Object.entries(s.dayNotes).forEach(([k,v])=>{if(k.startsWith('water:')&&+v>=8){add(k.slice(6),10);sk.body+=10}})
  let bonus=0;Object.entries(s.dayNotes).forEach(([k,v])=>{if(k.startsWith('xpb:'))bonus+=+v||0})
  const base=Object.values(day).reduce((a,b)=>a+b,0);const total=base+bonus;const level=levelOf(total)
  const lo=needFor(level),hi=needFor(level+1)
  return{total,base,bonus,level,into:total-lo,span:hi-lo,pct:Math.max(0,Math.min(100,(total-lo)/(hi-lo)*100)),day,sk,frozen:new Set(Object.keys(s.dayNotes).filter(k=>k.startsWith('xpfz:')).map(k=>k.slice(5)))}}
export function streakOf(day:Record<string,number>,frozen:Set<string>=new Set()){const t=dnOfIso(todayIso());const on=(i:number)=>!!day[isoOf(t-i)]||frozen.has(isoOf(t-i));let n=0,i=on(0)?0:1;while(on(i)){n++;i++}return n}
export const weekStart=(dn:number)=>dn-weekdayIdx(dn)
export const BOSSES=[
 {e:'🐲',n:'اژدهای تعلل',hp:300,col:'#ff7a4a',relic:'🔱',l:['بیا جلو! امروز هم کار را به فردا می‌اندازی… 🔥','زرهم را شکستی! ولی هنوز نمی‌افتم 😠','نه! آتشم دارد خاموش می‌شود… 😵']},
 {e:'👾',n:'هیولای حواس‌پرتی',hp:260,col:'#7fe0ff',relic:'📡',l:['یک اعلان بیا! فقط یکی! 📱','بی‌خیال تمرکز شو، بیا بازی کنیم 😈','سیگنالم قطع می‌شود… 😵']},
 {e:'🦇',n:'خفاش بی‌نظمی',hp:280,col:'#c79bff',relic:'🦴',l:['میزت شلوغ است، من اینجا خوشم 🦇','پرواز می‌کنم و همه‌چیز را به هم می‌ریزم 😠','بال‌هایم… دارند می‌شکنند 😵']},
 {e:'🌑',n:'سایهٔ کسالت',hp:240,col:'#8fb4ff',relic:'🌘',l:['خسته‌ای؟ بخواب… 😴','نورت اذیتم می‌کند! 😠','دارم محو می‌شوم… 😵']},
 {e:'🧟',n:'زامبی عقب‌انداختن',hp:270,col:'#a8f0c0',relic:'🧠',l:['بعداً… بعداً… بعداً… 🧟','بیدار شده‌ام! نمی‌گذارم شروع کنی 😠','مغزم… دارد کار می‌کند! 😵']},
 {e:'🕷️',n:'عنکبوت شبکه‌های مجازی',hp:250,col:'#ff9ed2',relic:'🕸️',l:['فقط ۵ دقیقه اسکرول کن 🕸️','تارهایم را محکم‌تر می‌تنم 😠','تارها پاره می‌شود… 😵']}]
export type Quest={id:string;icon:string;title:string;target:number;xp:number;val:(d:ReturnType<typeof dayStats>)=>number}
export const QUESTS:Quest[]=[
 {id:'f25',icon:'🍅',title:'۲۵ دقیقه تمرکز',target:25,xp:40,val:d=>d.focus},
 {id:'f60',icon:'🧠',title:'۶۰ دقیقه تمرکز',target:60,xp:80,val:d=>d.focus},
 {id:'t3',icon:'✅',title:'۳ کار انجام بده',target:3,xp:40,val:d=>d.tasks},
 {id:'t5',icon:'🏁',title:'۵ کار انجام بده',target:5,xp:70,val:d=>d.tasks},
 {id:'h2',icon:'🔁',title:'۲ عادت را تیک بزن',target:2,xp:25,val:d=>d.habits},
 {id:'p10',icon:'📖',title:'۱۰ صفحه بخوان',target:10,xp:25,val:d=>d.pages},
 {id:'w8',icon:'💧',title:'۸ لیوان آب',target:8,xp:20,val:d=>d.water},
 {id:'s2',icon:'⚡',title:'۲ جلسهٔ تمرکز کامل',target:2,xp:45,val:d=>d.sessions}]
export const todayQuests=(dn:number)=>[QUESTS[dn%2],QUESTS[2+(dn>>1)%2],QUESTS[4+(dn>>2)%2],QUESTS[6+(dn>>3)%2]]
export const COLLECT:[number,string,string][]=[[1,'🕯️','شمع ماه'],[2,'📜','طومار'],[3,'🔮','گوی کریستال'],[4,'🪄','عصای جادو'],[5,'🦉','جغد نگهبان'],[6,'🗝️','کلید رازها'],[8,'🧿','چشم شب'],[10,'🐉','اژدهای کوچک'],[12,'👑','تاج ماه'],[15,'🪐','سیارهٔ شخصی'],[18,'🌌','کهکشان'],[22,'☄️','ستارهٔ دنباله‌دار']]

export type Range={focus:number;tasks:number;habits:number;pages:number;work:number;sessions:number;active:number;water8:number}
export function rangeStats(s:State,a:number,b:number,day:Record<string,number>):Range{const r:Range={focus:0,tasks:0,habits:0,pages:0,work:0,sessions:0,active:0,water8:0}
  for(let d=a;d<=b;d++){const iso=isoOf(d);const t=dayStats(s,iso);r.focus+=t.focus;r.tasks+=t.tasks;r.habits+=t.habits;r.pages+=t.pages;r.work+=t.work;r.sessions+=t.sessions;if(day[iso])r.active++;if(t.water>=8)r.water8++}return r}
export type LQ={id:string;icon:string;title:string;target:number;xp:number;coin:number;val:(r:Range)=>number}
export const WQ:LQ[]=[
 {id:'wf5',icon:'🧠',title:'۵ ساعت تمرکز در هفته',target:300,xp:200,coin:20,val:r=>r.focus},
 {id:'wt20',icon:'✅',title:'۲۰ کار در هفته',target:20,xp:150,coin:15,val:r=>r.tasks},
 {id:'wa5',icon:'📅',title:'۵ روز فعال',target:5,xp:120,coin:12,val:r=>r.active},
 {id:'wh15',icon:'🔁',title:'۱۵ تیک عادت',target:15,xp:100,coin:10,val:r=>r.habits},
 {id:'ww90',icon:'💪',title:'۹۰ دقیقه ورزش',target:90,xp:100,coin:10,val:r=>r.work},
 {id:'wp60',icon:'📖',title:'۶۰ صفحه مطالعه',target:60,xp:100,coin:10,val:r=>r.pages}]
export const MQ:LQ[]=[
 {id:'mf20',icon:'⏳',title:'۲۰ ساعت تمرکز در ماه',target:1200,xp:600,coin:60,val:r=>r.focus},
 {id:'mt60',icon:'🏆',title:'۶۰ کار در ماه',target:60,xp:500,coin:50,val:r=>r.tasks},
 {id:'ma20',icon:'🌙',title:'۲۰ روز فعال در ماه',target:20,xp:400,coin:40,val:r=>r.active}]
export const monthRange=(dn:number)=>{const j=d2j(dn);const a=j2d(j.jy,j.jm,1);return{a,b:a+monthLen(j.jy,j.jm)-1,key:j.jy+'-'+j.jm}}
export type Item={id:string;kind:'skin'|'aura'|'title'|'frame'|'freeze'|'ticket'|'box';name:string;icon:string;price:number;val?:string;lvl?:number}
export const SHOP:Item[]=[
 {id:'sk-cat',kind:'skin',name:'گربهٔ ماه',icon:'🐱',price:40},{id:'sk-fox',kind:'skin',name:'روباه ستاره',icon:'🦊',price:60},{id:'sk-panda',kind:'skin',name:'پاندای آرام',icon:'🐼',price:70},{id:'sk-owl',kind:'skin',name:'جغد دانا',icon:'🦉',price:80},
 {id:'sk-bfly',kind:'skin',name:'پروانهٔ شب',icon:'🦋',price:90,lvl:3},{id:'sk-octo',kind:'skin',name:'اختاپوس خیال‌باف',icon:'🐙',price:100,lvl:5},{id:'sk-uni',kind:'skin',name:'تک‌شاخ',icon:'🦄',price:120,lvl:6},
 {id:'sk-rex',kind:'skin',name:'دایناسور بامزه',icon:'🦖',price:130,lvl:7},{id:'sk-fairy',kind:'skin',name:'پری جنگل',icon:'🧚‍♀️',price:140,lvl:8},{id:'sk-ghost',kind:'skin',name:'شبح مهربان',icon:'👻',price:150,lvl:8},
 {id:'sk-bot',kind:'skin',name:'ربات فضایی',icon:'🤖',price:160,lvl:9},{id:'sk-peac',kind:'skin',name:'طاووس سلطنتی',icon:'🦚',price:180,lvl:10},{id:'sk-dragon',kind:'skin',name:'اژدهای کوچک',icon:'🐉',price:200,lvl:10},
 {id:'fr-gold',kind:'frame',name:'حلقهٔ طلایی',icon:'🟡',price:60,val:'fr-gold'},{id:'fr-ice',kind:'frame',name:'قاب یخی',icon:'🧊',price:120,val:'fr-ice',lvl:4},{id:'fr-rune',kind:'frame',name:'دایرهٔ رون‌ها',icon:'🔯',price:100,val:'fr-rune',lvl:3},
 {id:'fr-flame',kind:'frame',name:'حلقهٔ آتش',icon:'🔥',price:140,val:'fr-flame',lvl:7},{id:'fr-star',kind:'frame',name:'تاج ستاره‌ای',icon:'🌠',price:200,val:'fr-star',lvl:10},
 {id:'au-gold',kind:'aura',name:'هالهٔ طلایی',icon:'🟡',price:50,val:'#ffe9a8'},{id:'au-rose',kind:'aura',name:'هالهٔ گل‌سرخی',icon:'🌸',price:50,val:'#ff9ed2'},{id:'au-violet',kind:'aura',name:'هالهٔ بنفش',icon:'🔮',price:60,val:'#b57bff'},
 {id:'au-aqua',kind:'aura',name:'هالهٔ اقیانوسی',icon:'🌊',price:70,val:'#7fe0ff'},{id:'au-mint',kind:'aura',name:'هالهٔ نعنایی',icon:'🍃',price:70,val:'#a8f0c0'},{id:'au-ice',kind:'aura',name:'هالهٔ یخ',icon:'❄️',price:90,val:'#bfe9ff',lvl:4},
 {id:'au-fire',kind:'aura',name:'هالهٔ آتشین',icon:'🔥',price:110,val:'#ff7a4a',lvl:5},{id:'au-void',kind:'aura',name:'هالهٔ خلأ',icon:'🌑',price:130,val:'#6b3fa0',lvl:7},{id:'au-rainbow',kind:'aura',name:'هالهٔ رنگین‌کمان',icon:'🌈',price:220,val:'rainbow',lvl:12},
 {id:'ti-flame',kind:'title',name:'لقب شعلهٔ تمرکز',icon:'🔥',price:80,val:'شعلهٔ تمرکز'},{id:'ti-boss',kind:'title',name:'لقب شکارچی باس',icon:'⚔️',price:90,val:'شکارچی باس'},{id:'ti-owl',kind:'title',name:'لقب جغد شب',icon:'🦉',price:90,val:'جغد شب'},
 {id:'ti-moon',kind:'title',name:'لقب فرزند ماه',icon:'🌙',price:110,val:'فرزند ماه',lvl:4},{id:'ti-zen',kind:'title',name:'لقب استاد آرامش',icon:'🧘',price:120,val:'استاد آرامش'},{id:'ti-star',kind:'title',name:'لقب ستاره‌باران',icon:'🌠',price:150,val:'ستاره‌باران',lvl:6},
 {id:'ti-king',kind:'title',name:'لقب فرمانروای وقت',icon:'⏳',price:250,val:'فرمانروای وقت',lvl:12},{id:'ti-sage',kind:'title',name:'لقب حکیم کهکشان',icon:'🌌',price:300,val:'حکیم کهکشان',lvl:15},
 {id:'freeze',kind:'freeze',name:'یخ‌زن استریک',icon:'❄️',price:60},{id:'ticket',kind:'ticket',name:'بلیت بازی',icon:'🎟️',price:25},{id:'box',kind:'box',name:'صندوق اسرارآمیز',icon:'🎁',price:40}]
export const isCosm=(i:Item)=>i.kind==='skin'||i.kind==='aura'||i.kind==='title'||i.kind==='frame'
export const COSM=SHOP.filter(isCosm)
export const rarOf=(i:Item):'c'|'r'|'e'|'l'=>i.price<60?'c':i.price<110?'r':i.price<200?'e':'l'
export type Shop={owned:string[];freezes:number;spent:number;tk:number;equip:{skin:string;aura:string;title:string;frame:string}}
export const shopOf=(s:State):Shop=>{let v:any={};try{v=JSON.parse(s.dayNotes['shop']||'{}')||{}}catch(e){v={}}
  const e=v.equip||{};return{owned:Array.isArray(v.owned)?v.owned:[],freezes:+v.freezes||0,spent:+v.spent||0,tk:+v.tk||0,equip:{skin:String(e.skin||''),aura:String(e.aura||''),title:String(e.title||''),frame:String(e.frame||'')}}}
export const coinsOf=(s:State,total:number)=>{let b=0;Object.entries(s.dayNotes).forEach(([k,v])=>{if(k.startsWith('coinb:'))b+=+v||0});const earned=Math.floor(total/8)+b;const spent=shopOf(s).spent;return{earned,spent,coins:Math.max(0,earned-spent)}}
export function profileOf(s:State,level:number){const h=shopOf(s);const f=(id:string)=>SHOP.find(i=>i.id===id);const sk=f(h.equip.skin),au=f(h.equip.aura),ti=f(h.equip.title),fr=f(h.equip.frame);const t=titleOf(level)
  const rb=au?.val==='rainbow'
  return{emoji:sk?sk.icon:t[2],title:ti?(ti.val||ti.name):t[1],aura:rb?'#ff9ed2':(au?.val||'#ffe9a8'),frame:fr?.val||'',rainbow:rb}}
export function dayParts(s:State,d:string):[string,string,number][]{
  const st=dayStats(s,d);const focus=sessXp(s.sessions.filter(x=>x.date===d))
  const tasks=s.tasks.reduce((a,t)=>{const ok=(t.repeat&&t.repeat!=='none')?(t.doneDates||[]).includes(d):(t.done&&t.date===d);return a+(ok?10+5*(t.prio||1):0)},0)
  const body=s.workouts.filter(w=>w.date===d).reduce((a,w)=>a+Math.min(40,Math.round(w.mins/2)),0)+st.routine*3+(st.water>=8?10:0)
  const r:[string,string,number][]=[['🍅','تمرکز',focus],['✅','کارها',tasks],['🔁','عادت‌ها',st.habits*5],['📖','مطالعه',Math.min(30,Math.round(st.pages/2))],['💪','بدن و آرامش',body]]
  return r.filter(q=>q[2]>0)}
export function recordsOf(s:State,day:Record<string,number>){const keys=Object.keys(day).filter(k=>day[k]>0).sort();let best=0,run=0,prev=-9
  for(const k of keys){const d=dnOfIso(k);run=d===prev+1?run+1:1;prev=d;if(run>best)best=run}
  let bd='',bv=0;keys.forEach(k=>{if(day[k]>bv){bv=day[k];bd=k}})
  return{longest:best,bestDay:bd,bestXp:bv,days:keys.length,focus:s.sessions.reduce((a,b)=>a+b.mins,0),sessions:s.sessions.length,tasks:s.tasks.reduce((a,t)=>a+((t.repeat&&t.repeat!=='none')?(t.doneDates||[]).length:t.done?1:0),0)}}
export const WORLDS:[number,string,string][]=[[1,'جنگل مهتاب','🌲'],[5,'قلهٔ ستاره‌ها','🏔️'],[9,'دریای رؤیا','🌊'],[13,'شهر شیشه‌ای','🏙️'],[18,'کهکشان بی‌پایان','🌌']]
export const worldOf=(L:number)=>{let w=WORLDS[0];for(const q of WORLDS)if(L>=q[0])w=q;return w}
export const SKILL_RANK=(L:number)=>L<2?'تازه‌کار':L<4?'ماهر':L<7?'استاد':L<11?'افسانه‌ای':'اسطوره'
export const BOSS_LINES=['هنوز تازه‌نفسم، بیا جلو! 😈','آخ! این ضربه‌ها دردناکه… 😠','دارم از پا درمیام، یک جلسهٔ دیگر! 😵']

export const SEASONS=['بهار','تابستان','پاییز','زمستان']
export const seasonRange=(dn:number)=>{const j=d2j(dn);const q=Math.floor((j.jm-1)/3);const a=j2d(j.jy,q*3+1,1);const lm=q*3+3;const b=j2d(j.jy,lm,1)+monthLen(j.jy,lm)-1;return{a,b,key:j.jy+'-'+q,name:SEASONS[q]}}
export const TIERS:[number,number][]=[[100,10],[250,15],[450,20],[700,25],[1000,30],[1400,40],[1900,50],[2500,60],[3200,80],[4000,120]]

export const PET_SP:Record<string,{n:string;st:string[]}>={cat:{n:'گربهٔ ماه',st:['🥚','🐱','😺','🐈','🦁']},dragon:{n:'اژدهای کوچک',st:['🥚','🐲','🐉','🐲','🔥']},bunny:{n:'خرگوش ستاره',st:['🥚','🐰','🐇','🦄','🌈']}}
export const PET_AT=[0,100,500,1500,4000]
export type Pet={sp:string;name:string;bond:number;fed:Record<string,number>;pet:string}
export const petOf=(s:State):Pet=>{let v:any={};try{v=JSON.parse(s.dayNotes['pet']||'{}')||{}}catch(e){v={}}return{sp:String(v.sp||''),name:String(v.name||''),bond:+v.bond||0,fed:(v.fed&&typeof v.fed==='object')?v.fed:{},pet:String(v.pet||'')}}
export const LOGIN:[number,number][]=[[5,0],[5,0],[10,0],[10,20],[15,0],[15,30],[30,100]]
