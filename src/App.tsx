import { useEffect, useMemo, useRef, useState } from 'react'
import Hot from './Hot'
import { blip, setSound, soundPref } from './sound'
import { usePlayer, toggle as toggleMusic } from './music'
import { useS, useL, uid } from './store'
import { confetti } from './ui'
import { ACH, unlockedIds } from './achievements'
import Tour from './Tour'
import Portal from './Portal'
import FxLayer from './FxLayer'
import DietPlanner from './sections/DietPlanner'
import { Ico, IconDefs, menuIconKey } from './Icons'
import Dock from './Dock'
import RoomNav from './RoomNav'
import HomeHub from './HomeHub'
import { fx } from './fx'
import { xpOf, titleOf } from './xp'
import Quest from './sections/Quest'
import Player, { MiniPlayer } from './sections/Player'
import Library from './sections/Library'
import Workspace from './sections/Workspace'
import FocusRoom from './sections/FocusRoom'
import Study from './sections/Study'
import Beauty from './sections/Beauty'
import Rest from './sections/Rest'
import Wardrobe from './sections/Wardrobe'
import Companion from './sections/Companion'
import Settings from './sections/Settings'
import Finance from './sections/Finance'
import Cinema from './sections/Cinema'
import Widgets from './sections/Widgets'
import Habits from './sections/Habits'
import Lists from './sections/Lists'
import Health from './sections/Health'
import Goals from './sections/Goals'
import Universe from './sections/Universe'
import Insights from './sections/Insights'
import Review from './sections/Review'
import Achievements from './sections/Achievements'
import AllMenu, { MenuItem } from './Menu'
import BeautyFx from './BeautyFx'
import StudyFx from './StudyFx'
import { todayIso, faDate, fa } from './jalali'
type Zone='library'|'workspace'|'study'|'beauty'|'rest'
type Spot={label:string;x:number;y:number;w:number;h:number;sub:string}
type ZoneDef={id:Zone;label:string;x:number;y:number;w:number;h:number;zx:number;zy:number;def:string;spots:Spot[]}
const ZONES:ZoneDef[]=[
 {id:'rest',label:'تخت و چرخه',x:2,y:24,w:32,h:66,zx:18,zy:58,def:'sleep',spots:[
  {label:'خواب',x:12,y:46,w:52,h:38,sub:'sleep'},{label:'چرخه',x:70,y:8,w:28,h:50,sub:'cycle'},{label:'یادداشت',x:68,y:58,w:27,h:24,sub:'notes'},{label:'خلق و انرژی',x:32,y:43,w:26,h:16,sub:'mood'}]},
 {id:'beauty',label:'استودیو زیبایی',x:36,y:38,w:28,h:32,zx:50,zy:52,def:'products',spots:[
  {label:'محصولات',x:30,y:44,w:11,h:13,sub:'products'},{label:'AI پوست',x:2,y:65,w:23,h:33,sub:'ai'},{label:'روتین شب',x:52,y:48,w:46,h:50,sub:'pm'},{label:'آکادمی تزریق',x:41,y:51,w:20,h:10,sub:'academy'}]},
 {id:'library',label:'کتابخانه ماه',x:68,y:14,w:30,h:48,zx:82,zy:38,def:'shelf',spots:[
  {label:'قفسهٔ فانتزی',x:55,y:73,w:24,h:15,sub:'shelf'},{label:'برای خواندن',x:72,y:26,w:15,h:34,sub:'toread'},{label:'افزودن',x:45,y:12,w:24,h:18,sub:'add'},{label:'اهداف',x:45,y:32,w:23,h:20,sub:'goals'}]},
 {id:'workspace',label:'فضای کار',x:72,y:53,w:26,h:24,zx:84,zy:64,def:'tasks',spots:[
  {label:'کارها',x:35,y:50,w:33,h:25,sub:'tasks'},{label:'تایمر',x:62,y:52,w:8,h:15,sub:'timer'},{label:'گزارش',x:6,y:65,w:27,h:17,sub:'report'},{label:'اتاق تمرکز',x:74,y:48,w:21,h:23,sub:'world'}]},
 {id:'study',label:'میز مطالعه',x:0,y:60,w:24,h:34,zx:12,zy:76,def:'calendar',spots:[
  {label:'ژورنال',x:3,y:56,w:20,h:32,sub:'journal'},{label:'تقویم',x:36,y:71,w:28,h:20,sub:'calendar'},{label:'برنامه',x:15,y:79,w:22,h:18,sub:'tasks'},{label:'استیکر',x:88,y:68,w:11,h:22,sub:'stickers'}]}]
const CROP:Record<string,number[]>={library:[0,0,100],study:[0,0,100],workspace:[0,0,100],beauty:[0,0,100],rest:[0,0,100]}
const mapSpot=(zid:string,p:Spot):Spot=>{const[cx,cy,cs]=CROP[zid];return{...p,x:(p.x-cx)/cs*100,y:(p.y-cy)/cs*100,w:p.w/cs*100,h:p.h/cs*100}}
const OBJ:Record<string,Spot[]>={
 library:[
  {label:'کتاب باز · در حال خواندن',x:55,y:73,w:24,h:15,sub:'reading'},
  {label:'ساعت شنی · پومودورو مطالعه',x:70,y:65,w:9,h:13,sub:'pomo'},
  {label:'قفسهٔ بالا · افزودن کتاب',x:45,y:12,w:24,h:18,sub:'add'},
  {label:'اسطرلاب و کریستال · اهداف',x:45,y:32,w:23,h:20,sub:'goals'},
  {label:'نردبان چوبی · برای خواندن',x:72,y:26,w:15,h:34,sub:'toread'},
  {label:'قفسهٔ چپ · تمام‌شده',x:45,y:51,w:23,h:11,sub:'done'},
  {label:'صندلی مخملی · علاقه‌مندی',x:4,y:57,w:36,h:38,sub:'fav'},
  {label:'شومینه و قلم · یادداشت‌ها',x:79,y:66,w:18,h:20,sub:'notes'}],
 study:[{label:'تبلت جادویی · تقویم',x:36,y:71,w:28,h:20,sub:'calendar'},{label:'کرهٔ آسمان · تقویم',x:63,y:27,w:18,h:50,sub:'calendar'},{label:'دسته کتاب · ژورنال',x:3,y:56,w:20,h:32,sub:'journal'},{label:'کتاب‌های باز · یادداشت روز',x:22,y:50,w:18,h:22,sub:'notes'},{label:'کتاب‌های قدیمی · یادداشت روز',x:80,y:58,w:18,h:26,sub:'notes'},{label:'نقشهٔ ستارگان · برنامهٔ روز',x:15,y:79,w:22,h:18,sub:'tasks'},{label:'طالع‌بینی · یادداشت روز',x:68,y:78,w:22,h:19,sub:'notes'},{label:'گوی کریستال · استیکر',x:88,y:68,w:11,h:22,sub:'stickers'},{label:'تلسکوپ · یادداشت روز',x:0,y:26,w:9,h:18,sub:'notes'},{label:'قفسهٔ چپ بالا · برنامهٔ روز',x:2,y:4,w:20,h:18,sub:'tasks'},{label:'قفسهٔ چپ پایین · استیکر',x:2,y:21,w:20,h:15,sub:'stickers'},{label:'شمع‌ها · استیکر',x:80,y:4,w:18,h:22,sub:'stickers'},{label:'معجون‌ها · استیکر',x:80,y:27,w:18,h:22,sub:'stickers'},{label:'پنجرهٔ ماه · ژورنال',x:36,y:0,w:28,h:40,sub:'journal'},{label:'ظرف‌های لب پنجره · برنامهٔ روز',x:38,y:41,w:32,h:11,sub:'tasks'},{label:'ساعت جیبی · برنامهٔ روز',x:14,y:49,w:8,h:12,sub:'tasks'},{label:'دوات · ژورنال',x:9,y:55,w:8,h:10,sub:'journal'},{label:'قاب نقاشی · استیکر',x:26,y:34,w:12,h:26,sub:'stickers'},{label:'قاب راست · یادداشت روز',x:66,y:6,w:10,h:26,sub:'notes'},{label:'قطب‌نما · برنامهٔ روز',x:40,y:64,w:10,h:6,sub:'tasks'},{label:'جعبهٔ چوبی · استیکر',x:66,y:66,w:8,h:9,sub:'stickers'},{label:'گیاهان خشک · یادداشت روز',x:21,y:3,w:10,h:17,sub:'notes'},{label:'گیاهان خشک · ژورنال',x:72,y:3,w:8,h:16,sub:'journal'}],
 workspace:[
  {label:'لپ‌تاپ · کارها و درس‌ها',x:35,y:50,w:33,h:25,sub:'tasks'},
  {label:'ساعت شنی بنفش · تایمر تمرکز',x:62,y:52,w:8,h:15,sub:'timer'},
  {label:'کتاب‌های آناتومی و پزشکی · گزارش',x:6,y:65,w:27,h:17,sub:'report'},
  {label:'گوی ماه و کهکشان · اتاق تمرکز',x:74,y:48,w:21,h:23,sub:'world'},
  {label:'پنجرهٔ رصدخانه · اتاق تمرکز',x:22,y:4,w:56,h:46,sub:'world'},
  {label:'چراغ مطالعه مسی · کارها',x:13,y:28,w:28,h:40,sub:'tasks'}],
 beauty:[
  {label:'آینه · حال پوست',x:23,y:7,w:34,h:44,sub:'skin'},
  {label:'سرم‌ها · محصولات',x:30,y:44,w:11,h:13,sub:'products'},
  {label:'شیشه‌های مراقبت · محصولات',x:50,y:42,w:12,h:13,sub:'products'},
  {label:'شیشهٔ عطر · انقضا',x:22,y:46,w:9,h:14,sub:'expiry'},
  {label:'سینی جواهر · لیست خرید',x:28,y:56,w:14,h:7,sub:'wish'},
  {label:'دفتر زیبایی · آکادمی تزریق',x:41,y:51,w:20,h:10,sub:'academy'},
  {label:'شمعدان چپ · تایمر ماسک',x:14,y:34,w:8,h:26,sub:'timer'},
  {label:'شمعدان راست · تایمر ماسک',x:60,y:32,w:10,h:25,sub:'timer'},
  {label:'کشوی چپ · افزودن محصول',x:26,y:63,w:16,h:15,sub:'add'},
  {label:'کشوی وسط · علاقه‌مندی‌ها',x:42,y:59,w:24,h:12,sub:'fav'},
  {label:'کشوی راست · تمدید خرید',x:67,y:53,w:12,h:15,sub:'reorder'},
  {label:'تابلوها · الهام و مراقبت مو',x:66,y:2,w:14,h:38,sub:'hair'},
  {label:'گلدان رز · AI پوست و پزشکی',x:2,y:65,w:23,h:33,sub:'ai'},
  {label:'کاناپه مخمل · روتین شب',x:52,y:48,w:46,h:50,sub:'pm'}],
 rest:[
  {label:'تخت خواب ماه · خواب',x:12,y:46,w:52,h:38,sub:'sleep'},
  {label:'بالش‌ها · خلق و انرژی',x:32,y:43,w:26,h:16,sub:'mood'},
  {label:'دفتر و دمنوش · یادداشت',x:68,y:58,w:27,h:24,sub:'notes'},
  {label:'پنجرهٔ فازهای ماه · چرخه',x:70,y:8,w:28,h:50,sub:'cycle'},
  {label:'قفسهٔ آرامش · خلق و انرژی',x:1,y:24,w:17,h:36,sub:'mood'}]}
const NAV=[['🏠','خانه','Home'],['📖','ژورنال','Journal'],['📅','تقویم','Calendar'],['🩸','چرخه','Cycle'],['✨','استیکر','Stickers'],['🌙','همراه','Companion'],['⚙️','تنظیمات','Settings'],['💰','امور مالی','Finance'],['🎬','فیلم و سریال','Cinema'],['🧩','ویجت‌ها','Widgets'],['🔁','عادت‌ها','Habits'],['🛒','لیست و برنامهٔ غذایی','Lists'],['💪','سلامت','Health'],['🎯','اهداف','Goals'],['🕸️','چرخهٔ زندگی','Insights']]
const hhmm=(d:Date)=>`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`
export default function App(){
  const{s,set}=useS();const l=useL();const musicP=usePlayer()
  const[sec,setSec]=useState<string|null>(null);const[zone,setZone]=useState<ZoneDef|null>(null);const[sub,setSub]=useState('')
  const[fly,setFly]=useState<{id:number;x:number;y:number;e:string}[]>([]);const[menu,setMenu]=useState(false);const[pins,setPinsS]=useState<string[]>(()=>{try{const v=JSON.parse(localStorage.getItem('lunar-pins')||'');if(Array.isArray(v))return v}catch{}return['journal','calendar','pomo','finance']});const[recent,setRecent]=useState<string[]>(()=>{try{const v=JSON.parse(localStorage.getItem('lunar-recent')||'');if(Array.isArray(v))return v}catch{}return[]})
  const setPins=(p:string[])=>{setPinsS(p);try{localStorage.setItem('lunar-pins',JSON.stringify(p))}catch{}}
  const[toasts,setToasts]=useState<string[]>([]);const[edit,setEdit]=useState(false);const[snd,setSnd]=useState(soundPref());const roomRef=useRef<HTMLDivElement>(null);const sceneRef=useRef<HTMLDivElement>(null)
  const[bursts,setBursts]=useState<{id:number;x:number;y:number;w:string}[]>([]);const[hr,setHr]=useState(new Date().getHours())
  useEffect(()=>{const i=setInterval(()=>setHr(new Date().getHours()),60000);return()=>clearInterval(i)},[])
  const boom=(w:string)=>(x:number,y:number)=>{const id=Date.now()+Math.random();setBursts(a=>[...a,{id,x,y,w}]);setTimeout(()=>setBursts(a=>a.filter(b=>b.id!==id)),800)}
  const burstEls=(w:string)=>bursts.filter(b=>b.w===w).map(b=><div key={b.id} className="burst" style={{left:b.x+'%',top:b.y+'%'}}><u className="ring"/>{Array.from({length:8},(_,k)=><i key={k} style={{['--dx' as any]:Math.round(Math.cos(k*Math.PI/4)*44)+'px',['--dy' as any]:Math.round(Math.sin(k*Math.PI/4)*44)+'px'} as any}/>)}</div>)
  const tint=hr>=21||hr<5?'rgba(8,8,70,.38)':hr<8?'rgba(255,170,120,.14)':hr<17?'rgba(255,245,210,.05)':hr<21?'rgba(255,110,80,.16)':'transparent'
  const pts=s.tasks.filter(k=>k.done).length+s.sessions.length*2+s.journal.length*3+Object.keys(s.readLog).length*2+Object.keys(s.routineLog).length*2+s.rest.length+Object.keys(s.cycleLogs).length
  const lvl=Math.min(1,pts/120);const level=Math.floor(Math.sqrt(pts/2))+1;const nextAt=2*level*level
  const openT=s.tasks.filter(k=>!k.done&&k.date<=todayIso()).length
  const nextRem=[...s.reminders].filter(r=>r.on&&(r.date+r.time)>=(todayIso()+hhmm(new Date()))).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))[0]
  const ZC:Record<string,string>={rest:'#8fb4ff',workspace:'#ffd27a',library:'#ffb870',study:'#9fd0ff',beauty:'#ff9ed2'}
  const[pop,setPop]=useState(false)
  const[portal,setPortal]=useState<{id:number;x:number;y:number;c:string;out:boolean}|null>(null);const lastPt=useRef({x:window.innerWidth/2,y:window.innerHeight/2})
  useEffect(()=>{const f=(e:PointerEvent)=>{lastPt.current={x:e.clientX,y:e.clientY}};window.addEventListener('pointerdown',f,true);return()=>window.removeEventListener('pointerdown',f,true)},[])
  const fire=(c:string,out:boolean)=>{const id=Date.now();setPortal({id,x:lastPt.current.x,y:lastPt.current.y,c,out});setTimeout(()=>setPortal(p=>p&&p.id===id?null:p),1600)}
  const go=(z:string,sb?:string)=>{blip(520);const d=ZONES.find(q=>q.id===z)||null;if(d&&(!zone||zone.id!==d.id)){fire(ZC[d.id]||'#c79bff',false);spanRef.current=0}setPop(!!sb&&!!d);setZone(d);setSub(sb||(d?d.def:''));setSec(z)}
  const back=()=>{blip(400);if(zone)fire(ZC[zone.id]||'#c79bff',true);setPop(false);setSec(null);setZone(null);setEdit(false)}
  const X=useMemo(()=>xpOf(s),[s]);const prevXp=useRef<number|null>(null);const[gain,setGain]=useState(0);const[lvlUp,setLvlUp]=useState(0)
  useEffect(()=>{const p=prevXp.current;prevXp.current=X.total;let tm=0;if(p!==null&&X.total>p){setGain(X.total-p);fx('orbs',window.innerWidth/2,window.innerHeight*.6);tm=window.setTimeout(()=>setGain(0),2000)}return()=>window.clearTimeout(tm)},[X.total])
  useEffect(()=>{const v=+(s.dayNotes['xplv']||0);if(!v){set(x=>({...x,dayNotes:{...x.dayNotes,xplv:String(X.level)}}));return}
    if(X.level>v){setLvlUp(X.level);confetti();fx('levelup');blip(990);set(x=>({...x,dayNotes:{...x.dayNotes,xplv:String(X.level)}}))}},[X.level])
  const toggleSnd=()=>{const v=!snd;setSnd(v);setSound(v);if(v)setTimeout(()=>blip(740),50)}
  useEffect(()=>{if(!soundPref())return;const f=()=>setSound(true);window.addEventListener('pointerdown',f,{once:true});return()=>window.removeEventListener('pointerdown',f)},[])
  useEffect(()=>{
    const fix=()=>{
      document.querySelectorAll<HTMLElement>('input:not([type=hidden]),textarea,select').forEach(el=>{
        if(el.getAttribute('aria-label')||el.closest('label'))return
        const t=el.getAttribute('placeholder')||el.getAttribute('title')||(el instanceof HTMLSelectElement?el.options[0]?.text:'')||el.getAttribute('type')||'input'
        el.setAttribute('aria-label',t)})
      document.querySelectorAll<HTMLElement>('button:not([aria-label])').forEach(b=>{const t=b.getAttribute('title');if(t)b.setAttribute('aria-label',t)})
      document.querySelectorAll<HTMLElement>('.modal,.allmenu,.cine,.pfx,.focusmode,.nfintro').forEach(d=>{if(!d.getAttribute('role')){d.setAttribute('role','dialog');d.setAttribute('aria-modal','true')}})}
    let raf=0;const mo=new MutationObserver(()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(fix)})
    mo.observe(document.body,{childList:true,subtree:true});fix();return()=>{mo.disconnect();cancelAnimationFrame(raf)}},[])
  const[tour,setTour]=useState(()=>!localStorage.getItem('lunar-tour'))
  const closeTour=()=>{try{localStorage.setItem('lunar-tour','1')}catch{}setTour(false)}
  const addDemo=()=>{const d=todayIso();set(x=>({...x,
    tasks:[...x.tasks,{id:uid(),title:'مرور درس انگلیسی',cat:'انگلیسی',date:d,mins:30,prio:2,done:false,repeat:'none'},{id:uid(),title:'خرید لوازم هفته',cat:'کارها و پروژه‌ها',date:d,mins:45,prio:3,done:false,repeat:'none'},{id:uid(),title:'ورزش سبک',cat:'کارها و پروژه‌ها',date:d,mins:20,prio:2,done:false,repeat:'daily'}],
    habits:[...x.habits,{id:uid(),name:'آب کافی',emoji:'💧',target:7,days:[]},{id:uid(),name:'مطالعه',emoji:'📖',target:5,days:[]}],
    books:[...x.books,{id:uid(),title:'ماه و ستاره‌ها',author:'نمونه',category:'رمان',status:'reading',progress:30,fav:false,notes:''}],
    media:[...x.media,{id:uid(),title:'Spirited Away',kind:'movie',year:'2001',genre:'انیمیشن',status:'want',rating:0,ep:0,total:0,notes:'',blurb:'',fav:false}],
    lists:[...x.lists,{id:uid(),title:'خرید',emoji:'🛒',items:[{id:uid(),text:'میوه',done:false},{id:uid(),text:'نان',done:false}]}]}))}
  useEffect(()=>{const done=unlockedIds(s);let known:string[]|null=null;try{const v=JSON.parse(s.dayNotes['ach']||'null');if(Array.isArray(v))known=v}catch{}
    if(known===null){set(x=>({...x,dayNotes:{...x.dayNotes,ach:JSON.stringify(done)}}));return}
    const fresh=done.filter(id=>!known!.includes(id))
    if(fresh.length){fresh.forEach(id=>{const a=ACH.find(q=>q.id===id);if(a)setToasts(t=>[...t,`🏆 نشان جدید: ${a.icon} ${a.title}`])});confetti();fx('stars',window.innerWidth/2,window.innerHeight*.4);blip(880);set(x=>({...x,dayNotes:{...x.dayNotes,ach:JSON.stringify(done)}}))}},[s])
  useEffect(()=>{const tm=setTimeout(()=>{const last=+(localStorage.getItem('lunar-lastbackup')||0);const day=localStorage.getItem('lunar-backup-nudge');const filled=s.tasks.length+s.journal.length+s.txs.length+s.books.length>8
    if(filled&&Date.now()-last>14*864e5&&day!==todayIso()){try{localStorage.setItem('lunar-backup-nudge',todayIso())}catch{}setToasts(a=>[...a,'💾 مدتی است پشتیبان نگرفته‌اید؛ از تنظیمات پشتیبان بگیرید'])}},4000);return()=>clearTimeout(tm)},[])
  const opn=(x:string)=>{
    const k=(x||'').trim().toLowerCase()
    if(['calendar','occasions','journal','stickers','tasks','notes'].includes(k)){go('study',k);return}
    if(k==='pomo'||k==='timer'){go('workspace','timer');return}
    if(k==='sleep'||k==='cycle'){go('rest',k);return}
    if(k==='library'||k==='books'){go('library');return}
    if(k==='beauty'||k==='skincare'){go('beauty');return}
    if(k==='workspace'||k==='study'||k==='rest'){go(k);return}
    setZone(null);setPop(false);setSec(x)
  }
  const ITEMS:MenuItem[]=[
    {id:'universe',icon:'🪐',title:'جهان من',group:'روزانه',color:'#c79bff',kw:'universe life os profile phd goals roya',run:()=>opn('universe')},
    {id:'journal',icon:'📖',title:'ژورنال و اسکچ‌بوک',group:'روزانه',color:'#ffd1f0',kw:'journal sketch diary',run:()=>go('study','journal')},
    {id:'calendar',icon:'📅',title:'تقویم',group:'روزانه',color:'#c79bff',kw:'calendar planner',run:()=>go('study','calendar')},
    {id:'occasions',icon:'🎁',title:'مناسبت‌ها و کادوها',group:'روزانه',color:'#ff9ed2',kw:'occasions birthday anniversary holiday gifts کادو هدیه تولد مناسبت سالگرد',run:()=>go('study','occasions')},
    {id:'widgets',icon:'🧩',title:'ویجت‌ها',group:'روزانه',color:'#d0b0ff',kw:'widgets today',run:()=>opn('widgets')},
    {id:'habits',icon:'🔁',title:'عادت‌ها',group:'روزانه',color:'#a8f0c0',kw:'habits streak',run:()=>opn('habits')},
    {id:'lists',icon:'🛒',title:'لیست و برنامهٔ غذایی',group:'روزانه',color:'#ffd29a',kw:'lists shopping meal',run:()=>opn('lists')},
    {id:'companion',icon:'🌙',title:'همراه و یادآورها',group:'روزانه',color:'#b0f0d8',kw:'companion reminders',run:()=>opn('companion')},
    {id:'quest',icon:'🎮',title:'ماجراجویی XP',group:'روزانه',color:'#ffe9a8',kw:'game xp level quest boss rpg',run:()=>opn('quest')},
    {id:'player',icon:'🎧',title:'موسیقی و پادکست',group:'روزانه',color:'#9fd0ff',kw:'music podcast radio player',run:()=>opn('player')},
    {id:'review',icon:'🗓',title:'مرور هفته',group:'روزانه',color:'#ffd1f0',kw:'weekly review report share',run:()=>opn('review')},
    {id:'achievements',icon:'🏆',title:'نشان‌ها',group:'روزانه',color:'#ffe9a8',kw:'achievements badges trophies',run:()=>opn('achievements')},
    {id:'study',icon:'🪑',title:'میز مطالعه',group:'کار و یادگیری',color:'#c79bff',kw:'study desk',run:()=>go('study')},
    {id:'workspace',icon:'💼',title:'فضای کار',group:'کار و یادگیری',color:'#ffd29a',kw:'work tasks',run:()=>go('workspace')},
    {id:'focusroom',icon:'🌸',title:'اتاق تمرکز انیمه‌ای',group:'کار و یادگیری',color:'#ff9ed2',kw:'focus room anime lofi study rain cat coffee',run:()=>opn('focusroom')},
    {id:'pomo',icon:'🍅',title:'پومودورو و تمرکز',group:'کار و یادگیری',color:'#ff9aa8',kw:'pomodoro focus timer',run:()=>go('workspace','timer')},
    {id:'library',icon:'📚',title:'کتابخانه',group:'کار و یادگیری',color:'#ffb3e0',kw:'library books',run:()=>go('library')},
    {id:'goals',icon:'🎯',title:'اهداف',group:'کار و یادگیری',color:'#ffe9a8',kw:'goals',run:()=>opn('goals')},
    {id:'sleep',icon:'😴',title:'خواب و استراحت',group:'سلامت و زیبایی',color:'#8fd0ff',kw:'sleep rest',run:()=>go('rest','sleep')},
    {id:'cycle',icon:'🩸',title:'چرخه',group:'سلامت و زیبایی',color:'#ff9ed2',kw:'cycle period',run:()=>go('rest','cycle')},
    {id:'beauty',icon:'💄',title:'استودیوی زیبایی',group:'سلامت و زیبایی',color:'#ffb3e0',kw:'beauty skincare',run:()=>go('beauty')},
    {id:'wardrobe',icon:'👗',title:'کمد لباس و استایل',group:'سلامت و زیبایی',color:'#f6a8e0',kw:'wardrobe closet clothes outfit stylist fashion کمد لباس استایل',run:()=>opn('wardrobe')},
    {id:'health',icon:'💪',title:'سلامت',group:'سلامت و زیبایی',color:'#ff9aa8',kw:'health weight workout',run:()=>opn('health')},
    {id:'diet',icon:'🥗',title:'رژیم و برنامه غذایی بین‌المللی',group:'سلامت و زیبایی',color:'#8fe3ff',kw:'diet nutrition international recipes grocery lists رژیم غذایی بین المللی لیست خرید',run:()=>opn('diet')},
    {id:'insights',icon:'🕸️',title:'چرخهٔ زندگی',group:'سلامت و زیبایی',color:'#8fd0ff',kw:'insights wheel',run:()=>opn('insights')},
    {id:'finance',icon:'💰',title:'امور مالی',group:'پول و سرگرمی',color:'#a8f0c0',kw:'finance money budget',run:()=>opn('finance')},
    {id:'cinema',icon:'🎬',title:'فیلم و سریال',group:'پول و سرگرمی',color:'#ff6b81',kw:'movies series netflix',run:()=>opn('cinema')},
    {id:'stickers',icon:'✨',title:'استودیوی استیکر',group:'پول و سرگرمی',color:'#ffe9a8',kw:'stickers',run:()=>go('study','stickers')},
    {id:'tour',icon:'🧭',title:'راهنمای شروع',group:'سیستم',color:'#b0f0d8',kw:'tour help guide onboarding',run:()=>setTour(true)},
    {id:'settings',icon:'⚙️',title:'تنظیمات',group:'سیستم',color:'#b0c0d0',kw:'settings backup',run:()=>opn('settings')},
    {id:'hot',icon:'✏️',title:'ویرایش هات‌اسپات‌ها',group:'سیستم',color:'#d0d0d0',kw:'edit hotspots',run:()=>{setSec(null);setZone(null);setEdit(true)}}]
  const runItem=(i:MenuItem)=>{setMenu(false);blip(520);const r=[i.id,...recent.filter(x=>x!==i.id)].slice(0,4);setRecent(r);try{localStorage.setItem('lunar-recent',JSON.stringify(r))}catch{}i.run()}
  useEffect(()=>{const f=(e:KeyboardEvent)=>{if(e.key==='Escape'){if(menu)setMenu(false);else if(zone&&pop)setPop(false);else if(sec)back()}else if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setMenu(true)}};window.addEventListener('keydown',f);return()=>window.removeEventListener('keydown',f)},[sec,menu])
  const nav=(i:number)=>{if(i===0)back();else if(i===1)go('study','journal');else if(i===2)go('study','calendar');else if(i===3)go('rest','cycle');else if(i===4)go('study','stickers');else if(i===5){setZone(null);setSec('companion')}else if(i===6){setZone(null);setSec('settings')}else if(i===7){setZone(null);setSec('finance')}else if(i===8){setZone(null);setSec('cinema')}else if(i===9){setZone(null);setSec('widgets')}else if(i===10){setZone(null);setSec('habits')}else if(i===11){setZone(null);setSec('lists')}else if(i===12){setZone(null);setSec('health')}else if(i===13){setZone(null);setSec('goals')}else{setZone(null);setSec('insights')}}
  useEffect(()=>{const mq=window.matchMedia('(prefers-color-scheme: light)');const ap=()=>{const m=s.settings.mode==='auto'?(mq.matches?'light':'dark'):s.settings.mode;document.documentElement.dataset.mode=m;document.querySelector('meta[name=theme-color]')?.setAttribute('content',m==='light'?'#f5eeff':'#1a0b33')}
    ap();mq.addEventListener?.('change',ap);return()=>mq.removeEventListener?.('change',ap)},[s.settings.mode])
  useEffect(()=>{document.documentElement.dir=s.settings.lang==='fa'?'rtl':'ltr';document.documentElement.lang=s.settings.lang;document.documentElement.dataset.theme=s.settings.theme},[s.settings.lang,s.settings.theme])
  useEffect(()=>{
    if(!s.settings.scheduled)return
    const tick=()=>{
      const n=new Date();const t=hhmm(n);const iso=todayIso();const fired:string[]=[];const keys:string[]=[]
      const q=s.settings.quietFrom,e=s.settings.quietTo;const quiet=q>e?(t>=q||t<e):(t>=q&&t<e)
      for(const r of s.reminders){const k=`r:${r.id}:${iso}`;if(r.on&&r.date===iso&&r.time<=t&&!s.notified[k]){fired.push('🔔 '+r.title);keys.push(k)}}
      if(t>=s.settings.morning&&t<s.settings.evening&&!s.notified['m:'+iso]){fired.push('🌅 Morning Brief');keys.push('m:'+iso)}
      if(t>=s.settings.evening&&!s.notified['e:'+iso]){fired.push('🌙 Evening Review');keys.push('e:'+iso)}
      if(!fired.length)return
      set(x=>{const nn={...x.notified};keys.forEach(k=>{nn[k]=true});return{...x,notified:nn}})
      setToasts(a=>[...a,...fired])
      if(!quiet&&s.settings.notify&&typeof Notification!=='undefined'&&Notification.permission==='granted')fired.forEach(f=>{try{new Notification('LUNAR',{body:f})}catch(err){console.error(err)}})}
    tick();const i=setInterval(tick,20000);return()=>clearInterval(i)},[s.reminders,s.notified,s.settings])
  const nextT=[...s.tasks].filter(k=>!k.done).sort((a,b)=>a.date.localeCompare(b.date))[0]?.title||''
  useEffect(()=>{if(localStorage.getItem('lunar-scenes-v3'))return;try{localStorage.setItem('lunar-scenes-v3','1')}catch{};set(x=>({...x,hot:{}}))},[])
  const panRef=useRef(0);const spanRef=useRef(0);const rafRef=useRef(0);const drg=useRef({down:false,moved:false,sx:0,sp:0,lx:0,lt:0,v:0})
  const panEl=()=>zone?sceneRef.current:roomRef.current
  const maxPan=()=>{const el=panEl();if(zone&&zone.id==='study')return 0;const w=el?el.offsetWidth:Math.max(window.innerWidth,window.innerHeight);return Math.max(0,(w-window.innerWidth)/2)}
  const baseT=(px:number)=>zone?`translate(calc(-50% + ${px}px),-50%)`:`translate3d(${px}px,0,0)`
  const setPan=(v:number)=>{const m=maxPan();const R=zone?spanRef:panRef;R.current=Math.max(-m,Math.min(m,v));const el=panEl();if(el&&!(zone&&zone.id==='study'))el.style.transform=baseT(R.current)}
  const[vp,setVp]=useState({w:window.innerWidth,h:window.innerHeight});const[rs,setRs]=useState({b:76,t:0,l:0,r:0});const[hintOn,setHintOn]=useState(()=>!localStorage.getItem('lunar-pan1'))
  const lay=(vp.w<600||vp.h<500)?(vp.w>vp.h?'phoneL':'phoneP'):(vp.w>vp.h?'tabL':'tabP')
  useEffect(()=>{const f=()=>setVp({w:window.innerWidth,h:window.innerHeight});window.addEventListener('resize',f);window.addEventListener('orientationchange',f);return()=>{window.removeEventListener('resize',f);window.removeEventListener('orientationchange',f)}},[])
  useEffect(()=>{const f=()=>setPan((zone?spanRef:panRef).current);window.addEventListener('resize',f);return()=>window.removeEventListener('resize',f)},[zone])
  const stageDown=(e:{clientX:number})=>{if(edit)return;const d=drg.current;const R=zone?spanRef:panRef;cancelAnimationFrame(rafRef.current);d.down=true;d.moved=false;d.sx=e.clientX;d.sp=R.current;d.lx=e.clientX;d.lt=performance.now();d.v=0
    const mv=(ev:PointerEvent)=>{if(!d.down)return;const dx=ev.clientX-d.sx;if(!d.moved&&Math.abs(dx)>7){d.moved=true;const r=panEl();if(r)r.style.transition='none';if(hintOn){setHintOn(false);try{localStorage.setItem('lunar-pan1','1')}catch(err){}}}
      if(d.moved){setPan(d.sp+dx);const n=performance.now();d.v=(ev.clientX-d.lx)/Math.max(1,n-d.lt);d.lx=ev.clientX;d.lt=n}}
    const up=()=>{d.down=false;window.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up)
      if(!d.moved)return;let v=d.v*16;const step=()=>{v*=.94;const want=R.current+v;setPan(want);if(Math.abs(v)>.4&&Math.abs(R.current-want)<.01)rafRef.current=requestAnimationFrame(step);else{const r=panEl();if(r)r.style.transition=''}};rafRef.current=requestAnimationFrame(step)}
    window.addEventListener('pointermove',mv);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up)}
  const ZS:Record<string,[string,string,string][]>={
    study:[['calendar','📅','تقویم'],['occasions','🎁','مناسبت‌ها و کادوها'],['tasks','📝','برنامهٔ روز'],['journal','📖','ژورنال'],['stickers','✨','استیکر'],['notes','🗒️','یادداشت روز']],
    library:[['shelf','🏛','قفسهٔ فانتزی'],['reading','📖','در حال خواندن'],['discover','✨','پیشنهاد فارسی'],['pomo','⏱','پومودورو مطالعه'],['toread','📚','برای خواندن'],['done','✅','تمام‌شده'],['fav','💜','علاقه‌مندی'],['add','➕','افزودن'],['notes','🗒️','یادداشت‌ها'],['goals','🎯','اهداف و ردیاب']],
    beauty:[['products','🧴','محصولات'],['ai','✨','AI پوست'],['am','☀️','روتین صبح'],['pm','🌙','روتین شب'],['skin','🫧','پوست من'],['hair','💇‍♀️','مراقبت مو'],['academy','💉','آکادمی زیبایی'],['add','📦','افزودن'],['fav','💜','علاقه‌مندی‌ها'],['inspo','🖼️','الهام'],['wish','💎','لیست خرید'],['reorder','🔄','تمدید خرید'],['expiry','🧪','انقضا'],['timer','🕯️','تایمر ماسک']],
    rest:[['sleep','😴','خواب'],['mood','💜','خلق و انرژی'],['notes','🗒️','یادداشت'],['cycle','🌸','چرخه'],['wardrobe','👗','کمد لباس']],
    workspace:[['tasks','✅','کارها و درس‌ها'],['timer','🍅','تایمر تمرکز'],['report','📊','گزارش'],['world','🌍','اتاق تمرکز و دنیا']]}
  const roomBg={backgroundImage:'url(room.jpg), linear-gradient(160deg,#2a1450,#5b2d91)',backgroundSize:'100% 100%',backgroundPosition:'center'}
  const room:any=zone?{...roomBg,transformOrigin:`${zone.zx}% ${zone.zy}%`,transform:`translate(${50-zone.zx}%,${30-zone.zy}%) scale(2.4)`}:{...roomBg,transform:`translate3d(${panRef.current}px,0,0)`}
  const titles:Record<string,string>={library:'📚 Moon Library',workspace:'💻 Moon Workspace',focusroom:'🌸 اتاق تمرکز انیمه‌ای',study:'📅 Moon Study',calendar:'📅 تقویم ماه',occasions:'🎁 مناسبت‌ها و کادوها',journal:'📖 ژورنال و اسکچ‌بوک',beauty:'🪞 Moon Beauty',wardrobe:'👗 کمد لباس و استایل',rest:'🌙 Moon Rest & Cycle',companion:'🌙 Moon Companion',settings:'⚙️ '+l('تنظیمات','Settings'),finance:'💰 Moon Finance',cinema:'🎬 LUNARFLIX',widgets:'🧩 Moon Widgets',habits:'🔁 عادت‌ها',lists:'🛒 لیست‌ها و برنامهٔ غذایی',health:'💪 سلامت',diet:'🥗 رژیم و برنامهٔ غذایی بین‌المللی',goals:'🎯 اهداف',insights:'🕸️ چرخهٔ زندگی',review:'🗓 مرور هفته',quest:'🎮 ماجراجویی ماه',player:'🎧 موسیقی و پادکست',achievements:'🏆 نشان‌ها',universe:'🪐 جهان من'}
  return <div className="app" data-layout={lay} data-inroom={zone&&!pop?'1':undefined} style={{['--lvl' as any]:lvl} as any}>
    <div className="stage" style={{touchAction:zone||edit?undefined:'none'}} onPointerDown={stageDown}><div className="room" ref={roomRef} style={room}>
      <div className="tint" style={{background:tint}}/>
      <div className="moonbeams" aria-hidden="true"/>
      <div className="room-vig" aria-hidden="true"/>
      {burstEls('room')}
      <div className="fx f-lantern" style={{left:'30%',top:'14%'}}/><div className="fx f-lantern" style={{left:'74%',top:'60%'}}/>
      <div className="fx f-crystal" style={{left:'35%',top:'12%'}}/><div className="fx f-crystal c2" style={{left:'78%',top:'10%'}}/><div className="fx f-crystal" style={{left:'93%',top:'22%'}}/>
      <div className="fx f-window" style={{left:'44%',top:'12%',width:'20%',height:'40%'}}/>
      <div className="shootstar s1" aria-hidden="true"/><div className="shootstar s2" aria-hidden="true"/>
      <div className="fx f-cat" style={{left:'57%',top:'81%'}}/>
      {Array.from({length:22},(_,i)=><span key={i} className={'dust'+(i%3===0?' warm':i%5===0?' big':'')} style={{left:(4+i*4.4)%96+'%',top:(8+i*11.7)%86+'%',animationDelay:(i*0.55)+'s',animationDuration:(6+i%6)+'s'}}/>)}
      {!zone&&ZONES.map(z=><Hot key={z.id} id={'z:'+z.id} box={s.hot['z:'+z.id]||{x:z.x,y:z.y,w:z.w,h:z.h}} label={z.label} edit={edit} cls="hot" roomRef={roomRef} fx={boom('room')} onClick={()=>{if(drg.current.moved)return;go(z.id)}}/>)}
    </div></div>
    {hintOn&&!zone&&!sec&&maxPan()>0&&<div className="panhint">‹ بکشید تا بقیهٔ اتاق را ببینید ›</div>}
    {zone&&<div className="stage2" style={zone.id==='study'?{backgroundImage:'url(scenes/study-bg.jpg)',backgroundSize:'cover',backgroundPosition:'center'}:undefined}><div className="scene" data-z={zone.id} data-wide={zone.id==='study'?'1':undefined} ref={sceneRef} key={zone.id} onPointerDown={stageDown} style={{backgroundImage:`url(scenes/${zone.id}.jpg), linear-gradient(160deg,#2a1450,#5b2d91)`,backgroundSize:'100% 100%',...(zone.id==='study'?{}:{transform:baseT(spanRef.current)})}}><div className="tint" style={{background:tint}}/><div className="room-vig soft" aria-hidden="true"/><div className="sweep"/>{burstEls('scene')}{zone.id==='beauty'&&<BeautyFx/>}{zone.id==='study'&&<StudyFx date={faDate(todayIso())} open={openT} next={nextT}/>}
      {(OBJ[zone.id]||[]).map((q,i)=>{const m=mapSpot(zone.id,q);const id='o:'+zone.id+':'+i;return <Hot key={id} id={id} box={s.hot[id]||{x:m.x,y:m.y,w:m.w,h:m.h}} label={q.label} edit={edit} cls={'hot spot'+(sub===q.sub?' on':'')} roomRef={sceneRef} fx={boom('scene')} onClick={()=>{if(drg.current.moved)return;blip(380+i*55);setSub(q.sub);setPop(true);if(zone.id==='beauty'||zone.id==='study'){const bx=s.hot[id]||m;const fid=Date.now()+Math.random();const EM:Record<string,string>={products:'🧴',ai:'✨',hair:'💇‍♀️',academy:'💉',expiry:'🧪',wish:'💎',timer:'🕯️',reorder:'🔄',add:'📦',fav:'💜',skin:'✨',pm:'🌙',am:'☀️',inspo:'🖼️',calendar:'📅',journal:'📖',tasks:'📝',stickers:'✨',notes:'🗒️'};setFly(a=>[...a,{id:fid,x:bx.x+bx.w/2,y:bx.y+bx.h/2,e:EM[q.sub]||'✨'}]);setTimeout(()=>setFly(a=>a.filter(f=>f.id!==fid)),1300)}}}/>})}{fly.map(f=><div key={f.id} className="fly" style={{left:f.x+'%',top:f.y+'%'}}>{f.e}<u/><u/><u/><u/></div>)}</div></div>}
    {zone&&!edit&&!pop&&<RoomNav zoneId={zone.id} zoneLabel={zone.label} zoneColor={ZC[zone.id]||'#c79bff'} items={ZS[zone.id]||[]} activeSub={sub} state={s} reserveBottom={rs.b} onSelectSub={sb=>{if(sb==='wardrobe'){opn('wardrobe');return}setSub(sb);setPop(true)}} onSwitchZone={z=>go(z)} onOpenSec={opn} onBack={back}/>}
    {!sec&&!zone&&!edit&&<HomeHub s={s} set={set} level={level} pts={pts} nextAt={nextAt} onGoZone={go} onOpenSec={opn} onOpenMenu={()=>setMenu(true)}/>}
    {edit&&<div className="editbar"><b>ویرایش کادرها: بکشید یا از گوشه اندازه بدهید</b>
      <button onClick={()=>{if(confirm(l('همهٔ کادرها به حالت اولیه برگردد؟','Reset all hotspots?')))set(x=>({...x,hot:{}}))}}>{l('بازنشانی','Reset')}</button><button onClick={()=>setEdit(false)}>{l('پایان','Done')}</button></div>}
    {zone&&pop&&sec&&!edit&&<div className="popbg" onClick={()=>setPop(false)}/>}
    {sec&&!edit&&(!zone||pop)&&<div data-sec={sec} className={'panel'+(zone?' pop':'')+(sec==='cinema'?' cinema':'')}><header>{zone?<><button onClick={()=>setPop(false)}>✕ {l('بستن','Close')}</button><button onClick={back}>🏠</button></>:<button onClick={back}>↩ {l('بازگشت به اتاق','Back to room')}</button>}<h2>{titles[sec]}</h2></header>
      <div className="body">{sec==='library'&&<Library sub={sub} go={go} opn={opn}/>}{sec==='workspace'&&<Workspace sub={sub} opn={opn}/>}{sec==='focusroom'&&<FocusRoom/>}{(sec==='study'||sec==='calendar'||sec==='occasions'||sec==='journal')&&<Study sub={sec==='study'?sub:sec}/>}{sec==='beauty'&&<Beauty sub={sub}/>}{sec==='wardrobe'&&<Wardrobe go={go} opn={opn}/>}{sec==='rest'&&<Rest sub={sub}/>}{sec==='companion'&&<Companion go={go} opn={opn}/>}{sec==='settings'&&<Settings/>}{sec==='finance'&&<Finance/>}{sec==='cinema'&&<Cinema/>}{sec==='widgets'&&<Widgets go={opn}/>}{sec==='habits'&&<Habits/>}{sec==='lists'&&<Lists/>}{sec==='health'&&<Health/>}{sec==='diet'&&<DietPlanner/>}{sec==='goals'&&<Goals/>}{sec==='insights'&&<Insights/>}{sec==='review'&&<Review/>}{sec==='quest'&&<Quest/>}{sec==='player'&&<Player/>}{sec==='achievements'&&<Achievements/>}{sec==='universe'&&<Universe go={go} opn={opn}/>}</div></div>}
    <div className="toasts" role="status" aria-live="polite">{toasts.map((t,i)=><div key={i} className="toast" onClick={()=>{setToasts(a=>a.filter((_,j)=>j!==i));if(t.includes('Brief')||t.includes('Review')){setZone(null);setSec('companion')}else if(t.includes('پشتیبان')){setZone(null);setSec('settings')}else if(t.includes('نشان جدید')){setZone(null);setSec('achievements')}}}>{t}</div>)}</div>
    {sec!=='player'&&!(vp.w<=640&&!sec&&!zone)&&<MiniPlayer onOpen={()=>opn('player')}/>}
    <Dock auto={Math.min(vp.w,vp.h)<600&&!!(sec||zone)} resetKey={(sec||'')+(zone?zone.id:'')} onReserve={setRs}><button className="dkico" title="خانه" aria-label="خانه" onClick={back}><Ico k="home" size={26}/></button>{pins.map(id=>ITEMS.find(x=>x.id===id)).filter(Boolean).map(it=><button className="dkico" key={it!.id} title={it!.title} aria-label={it!.title} onClick={()=>runItem(it!)}><Ico k={menuIconKey(it!.id)} size={26} fb={it!.icon}/></button>)}<button className="menubtn dkico" title="همه بخش‌ها" aria-label="all sections" onClick={()=>setMenu(true)}><Ico k="dockmenu" size={28}/></button><button className={'dkico'+(musicP.playing?' on':'')} title={musicP.playing?'توقف موسیقی':'پخش موسیقی'} aria-label="music" onClick={async()=>{await toggleMusic()}}><Ico k="music" size={25}/></button><button className="dkico" title="صدا" aria-label="sound" onClick={toggleSnd}><Ico k={snd?'soundon':'soundoff'} size={25}/></button><button className="dkico" title="حالت روز و شب" aria-label="light dark mode" onClick={()=>set(x=>({...x,settings:{...x.settings,mode:x.settings.mode==='auto'?'light':x.settings.mode==='light'?'dark':'auto'}}))}><Ico k={s.settings.mode==='auto'?'autoMode':s.settings.mode==='light'?'sun':'moon'} size={25}/></button></Dock>
    <IconDefs/>
    <FxLayer/>
    {portal&&<Portal key={portal.id} x={portal.x} y={portal.y} c={portal.c} out={portal.out}/>}
    {gain>0&&<div className="xpgain" key={gain}>+{fa(gain)} XP ✨</div>}
    {lvlUp>0&&<div className="lvlup" onClick={()=>setLvlUp(0)}><div className="lvrays"/><div className="lvbox"><div className="lvem">{titleOf(lvlUp)[2]}</div><small>ارتقا یافتی!</small><h2>سطح {fa(lvlUp)}</h2><b>{titleOf(lvlUp)[1]}</b><small className="muted">برای ادامه لمس کنید</small></div></div>}
    {tour&&<Tour onClose={closeTour} onDemo={addDemo}/>}
    {menu&&<AllMenu items={ITEMS} pins={pins} setPins={setPins} recent={recent} onClose={()=>setMenu(false)} onRun={runItem}/>}
  </div>
}
