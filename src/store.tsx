import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, ReactNode } from 'react'
import { idbReadState, idbWriteState, requestPersistentStorage, shouldMirrorLocal } from './idbStore'
import { DEFAULT_FIN_CATS, type FinCat, type Loan } from './financeLoans'
import { normalizeAcademyLesson, type AestheticLesson } from './academyUtils'
import { normalizeGift, normalizeOccasion, type Gift, type Occasion } from './occasions'
export type { FinCat, Loan, AestheticLesson, Occasion, Gift }
export type Book={id:string;title:string;author:string;category:string;status:'toread'|'reading'|'done';progress:number;fav:boolean;notes:string;cover?:string;photo?:string;pages?:number;page?:number;readMin?:number;startDate?:string;endDate?:string;rating?:number}
export type Task={id:string;title:string;cat:string;date:string;mins:number;prio:1|2|3;done:boolean;start?:string;end?:string;repeat?:'none'|'daily'|'weekly';doneDates?:string[]}
export type Product={id:string;name:string;brand:string;cat:string;skin:string;actives:string;howto:string;fav:boolean;notes:string;img?:string;deskPos?:{x:number;z:number}}
export type Routine={id:string;name:string;when:'am'|'pm';items:string[]}
export type Journal={id:string;date:string;mood:string;energy:number;gratitude:string;wins:string[];hard:string;text:string;memory:string}
export type Rest={date:string;sleep:number;quality:number;mood:number;energy:number;note:string}
export type Cycle={id:string;start:string;end:string}
export type CycleLog={flow:number;pain:number;mood:string;symptoms:string[];energy:number;sleep:number;appetite:string;note:string}
export type Session={id:string;date:string;mins:number;task?:string;at?:number;note?:string;ink?:string}
export type Reminder={id:string;title:string;date:string;time:string;on:boolean;kind:string}
export type Step={id:string;title:string;done:boolean}
export type Goal={id:string;title:string;area:string;target:number;progress:number;due:string;steps:Step[]}
export type Placed={id:string;src:string;kind:'emoji'|'img'|'text';frame?:boolean;x:number;y:number;size:number;rot:number;z:number}
export type Custom={id:string;src:string;name:string}
export type Box={x:number;y:number;w:number;h:number}
export type Tx={id:string;date:string;type:'in'|'out';amount:number;cat:string;note:string}
export type Saving={id:string;title:string;emoji:string;target:number;saved:number}
export type Sub={id:string;name:string;amount:number;day:number;cat:string}
export type Debt={id:string;who:string;amount:number;paid:number;dir:'owe'|'owed';note:string}
export type Media={id:string;title:string;kind:'movie'|'series';year:string;genre:string;status:'want'|'watching'|'done';rating:number;ep:number;total:number;notes:string;blurb:string;fav:boolean;poster?:string}
export type Habit={id:string;name:string;emoji:string;target:number;days:string[]}
export type ListT={id:string;title:string;emoji:string;items:{id:string;text:string;done:boolean}[]}
export type LifeGoal={id:string;area:string;title:string;status:'current'|'done'|'paused'|'future'|'unconfirmed';hz:string;note:string}
export type Pipe={id:string;kind:string;title:string;place:string;deadline:string;funded:boolean;stage:string;docs:{k:string;done:boolean}[]}
export type Paper={id:string;title:string;status:'toread'|'reading'|'read';note:string}
export type Refl={w:string[];o:string;t:string}
export type Err={id:string;topic:string;text:string;date:string}
export type Body={id:string;date:string;waist:number;hip:number;arm:number;thigh:number}
export type Life={name:string;applied:boolean;goals:LifeGoal[];pipe:Pipe[];papers:Paper[];refl:Record<string,Refl>;learn:Record<string,string>;errors:Err[];body:Body[]}
export type Weight={id:string;date:string;kg:number}
export type Workout={id:string;date:string;type:string;mins:number}
export type Med={id:string;name:string;dose:string;taken:string[]}
export type WardrobeCat='top'|'bottom'|'dress'|'outer'|'shoes'|'bag'|'acc'
export type WardrobeSeason='all'|'spring'|'summer'|'autumn'|'winter'
export type WardrobeItem={id:string;name:string;cat:WardrobeCat;color:string;season:WardrobeSeason;occasion:string;brand:string;notes:string;img?:string;fav:boolean;wears:number;lastWorn?:string}
export type Outfit={id:string;name:string;itemIds:string[];occasion:string;season:WardrobeSeason;notes:string;fav:boolean;wears:number;lastWorn?:string;createdAt:string}
export interface Settings{morning:string;evening:string;lang:'fa'|'en';theme:'purple'|'rose'|'midnight';mode:'auto'|'light'|'dark';quietFrom:string;quietTo:string;notify:boolean;scheduled:boolean}
export interface State{books:Book[];tasks:Task[];occasions:Occasion[];gifts:Gift[];products:Product[];routines:Routine[];routineLog:Record<string,string[]>;academyLessons:AestheticLesson[];journal:Journal[];rest:Rest[];cycles:Cycle[];cycleLogs:Record<string,CycleLog>;sessions:Session[];reminders:Reminder[];placed:Record<string,Placed[]>;favStickers:string[];customStickers:Custom[];goals:Goal[];readLog:Record<string,number>;dayNotes:Record<string,string>;notified:Record<string,boolean>;hot:Record<string,Box>;ink:Record<string,string>;txs:Tx[];budgets:Record<string,number>;savings:Saving[];subs:Sub[];debts:Debt[];loans:Loan[];finCats:FinCat[];media:Media[];habits:Habit[];lists:ListT[];weights:Weight[];workouts:Workout[];meds:Med[];wardrobe:WardrobeItem[];outfits:Outfit[];life:Life;settings:Settings}
export const empty:State={books:[],tasks:[],occasions:[],gifts:[],products:[],routines:[{id:'am',name:'روتین صبح',when:'am',items:[]},{id:'pm',name:'روتین شب',when:'pm',items:[]}],routineLog:{},academyLessons:[],journal:[],rest:[],cycles:[],cycleLogs:{},sessions:[],reminders:[],placed:{},favStickers:[],customStickers:[],goals:[],readLog:{},dayNotes:{},notified:{},hot:{},ink:{},txs:[],budgets:{},savings:[],subs:[],debts:[],loans:[],finCats:DEFAULT_FIN_CATS,media:[],habits:[],lists:[],weights:[],workouts:[],meds:[],wardrobe:[],outfits:[],life:{name:'',applied:false,goals:[],pipe:[],papers:[],refl:{},learn:{},errors:[],body:[]},settings:{morning:'08:00',evening:'21:00',lang:'fa',theme:'purple',mode:'auto',quietFrom:'22:30',quietTo:'07:00',notify:false,scheduled:true}}
const KEY='lunar-v1'
function norm(o:any):State{
  const base:any=o&&typeof o==='object'&&!Array.isArray(o)?o:{}
  const s:any={...empty,...base}
  for(const k of Object.keys(empty)){
    const d:any=(empty as any)[k];const v=s[k]
    if(Array.isArray(d))s[k]=Array.isArray(v)?v.filter((x:any)=>x&&typeof x==='object'):[]
    else if(d&&typeof d==='object'&&(!v||typeof v!=='object'||Array.isArray(v)))s[k]=JSON.parse(JSON.stringify(d))
  }
  s.settings={...empty.settings,...(base.settings&&typeof base.settings==='object'?base.settings:{})}
  if(!['auto','light','dark'].includes(s.settings.mode))s.settings.mode='auto'
  if(!['purple','rose','midnight'].includes(s.settings.theme))s.settings.theme='purple'
  if(s.settings.lang!=='fa'&&s.settings.lang!=='en')s.settings.lang='fa'
  s.routines=s.routines.map((r:any)=>({...r,items:Array.isArray(r.items)?r.items.filter((i:any)=>typeof i==='string'):[]}))
  for(const [id,name] of [['am','روتین صبح'],['pm','روتین شب']])if(!s.routines.some((r:any)=>r.id===id))s.routines.push({id,name,when:id,items:[]})
  s.journal=s.journal.map((j:any)=>({id:j.id,date:j.date,mood:j.mood||'',energy:j.energy||3,gratitude:j.gratitude||'',wins:Array.isArray(j.wins)?j.wins:['','',''],hard:j.hard||'',text:j.text||'',memory:j.memory||''}))
  s.reminders=s.reminders.map((r:any)=>({...r,kind:r.kind||'general'}))
  s.goals=s.goals.map((g:any)=>({...g,steps:Array.isArray(g.steps)?g.steps.filter((x:any)=>x&&typeof x==='object'):[]}))
  s.lists=s.lists.map((l:any)=>({...l,items:Array.isArray(l.items)?l.items.filter((x:any)=>x&&typeof x==='object'):[]}))
  s.habits=s.habits.map((h:any)=>({...h,days:Array.isArray(h.days)?h.days:[],target:Math.min(7,Math.max(1,+h.target||7))}))
  s.meds=s.meds.map((m:any)=>({...m,taken:Array.isArray(m.taken)?m.taken:[]}))
  s.wardrobe=s.wardrobe.map((w:any)=>({
    id:String(w.id||uid()),
    name:String(w.name||'لباس'),
    cat:['top','bottom','dress','outer','shoes','bag','acc'].includes(w.cat)?w.cat:'top',
    color:String(w.color||'مشکی'),
    season:['all','spring','summer','autumn','winter'].includes(w.season)?w.season:'all',
    occasion:String(w.occasion||'روزمره و کژوال'),
    brand:String(w.brand||''),
    notes:String(w.notes||''),
    img:typeof w.img==='string'&&w.img?w.img:undefined,
    fav:!!w.fav,
    wears:Math.max(0,+w.wears||0),
    lastWorn:typeof w.lastWorn==='string'?w.lastWorn:undefined,
  }))
  s.outfits=s.outfits.map((f:any)=>({
    id:String(f.id||uid()),
    name:String(f.name||'ست بدون نام'),
    itemIds:Array.isArray(f.itemIds)?f.itemIds.filter((x:any)=>typeof x==='string'):[],
    occasion:String(f.occasion||'روزمره و کژوال'),
    season:['all','spring','summer','autumn','winter'].includes(f.season)?f.season:'all',
    notes:String(f.notes||''),
    fav:!!f.fav,
    wears:Math.max(0,+f.wears||0),
    lastWorn:typeof f.lastWorn==='string'?f.lastWorn:undefined,
    createdAt:String(f.createdAt||''),
  }))
  {const lf:any=s.life&&typeof s.life==='object'?s.life:{};s.life={name:typeof lf.name==='string'?lf.name:'',applied:!!lf.applied,goals:Array.isArray(lf.goals)?lf.goals.filter((x:any)=>x&&typeof x==='object'):[],pipe:(Array.isArray(lf.pipe)?lf.pipe.filter((x:any)=>x&&typeof x==='object'):[]).map((p:any)=>({...p,docs:Array.isArray(p.docs)?p.docs.filter((d:any)=>d&&typeof d==='object'):[]})),papers:Array.isArray(lf.papers)?lf.papers.filter((x:any)=>x&&typeof x==='object'):[],refl:lf.refl&&typeof lf.refl==='object'&&!Array.isArray(lf.refl)?lf.refl:{},learn:lf.learn&&typeof lf.learn==='object'&&!Array.isArray(lf.learn)?lf.learn:{},errors:Array.isArray(lf.errors)?lf.errors.filter((x:any)=>x&&typeof x==='object'):[],body:Array.isArray(lf.body)?lf.body.filter((x:any)=>x&&typeof x==='object'&&isFinite(+x.waist)):[]}}
  s.txs=s.txs.filter((x:any)=>typeof x.amount==='number'&&isFinite(x.amount))
  s.weights=s.weights.filter((x:any)=>typeof x.kg==='number'&&isFinite(x.kg))
  s.savings=s.savings.filter((x:any)=>+x.target>0)
  s.debts=s.debts.filter((x:any)=>+x.amount>0)
  s.loans=(Array.isArray(base.loans)?base.loans:[]).filter((x:any)=>x&&typeof x==='object'&&typeof x.title==='string'&&x.title.trim()).map((l:any)=>({
    id:String(l.id||uid()),
    title:String(l.title).trim(),
    lender:String(l.lender||'').trim(),
    totalAmount:Math.max(0,+l.totalAmount||0),
    installmentAmount:Math.max(0,+l.installmentAmount||0),
    totalInstallments:Math.max(1,Math.round(+l.totalInstallments||1)),
    paidInstallments:Math.max(0,Math.min(Math.max(1,Math.round(+l.totalInstallments||1)),Math.round(+l.paidInstallments||0))),
    dueDay:Math.min(30,Math.max(1,Math.round(+l.dueDay||1))),
    nextDueDate:typeof l.nextDueDate==='string'?l.nextDueDate:'',
    startDate:typeof l.startDate==='string'?l.startDate:'',
    note:String(l.note||''),
  }))
  s.finCats=Array.isArray(base.finCats)
    ? base.finCats.filter((c:any)=>c&&typeof c==='object'&&typeof c.name==='string'&&c.name.trim()&&(c.kind==='in'||c.kind==='out')).map((c:any)=>({
        id:String(c.id||uid()),
        name:String(c.name).trim(),
        emoji:String(c.emoji||'✨'),
        kind:c.kind as 'in'|'out',
      }))
    : [...DEFAULT_FIN_CATS]
  s.academyLessons=(Array.isArray(base.academyLessons)?base.academyLessons:[]).map((ls:unknown)=>normalizeAcademyLesson(ls)).filter((ls:AestheticLesson|null):ls is AestheticLesson=>Boolean(ls))
  s.products=s.products.map((p:any)=>{
    const dp=p.deskPos&&typeof p.deskPos==='object'&&isFinite(+p.deskPos.x)&&isFinite(+p.deskPos.z)?{x:+p.deskPos.x,z:+p.deskPos.z}:undefined
    return {...p,deskPos:dp}
  })
  s.tasks=s.tasks.map((k:any)=>({...k,doneDates:Array.isArray(k.doneDates)?k.doneDates:undefined}))
  s.occasions=(Array.isArray(base.occasions)?base.occasions:[]).map((o:unknown)=>normalizeOccasion(o,uid)).filter((o:Occasion|null):o is Occasion=>Boolean(o))
  s.gifts=(Array.isArray(base.gifts)?base.gifts:[]).map((g:unknown)=>normalizeGift(g,uid)).filter((g:Gift|null):g is Gift=>Boolean(g))
  return s as State}
function load():State{try{const r=localStorage.getItem(KEY);if(r)return norm(JSON.parse(r))}catch(e){console.error(e)}return empty}
export const uid=()=>Math.random().toString(36).slice(2,10)
const Ctx=createContext<{s:State;set:(f:(s:State)=>State)=>void;applyRemote:(f:(s:State)=>State)=>void;hydrated:boolean;editSeq:number}>(null as any)
let quotaWarned=false
export function Provider({children}:{children:ReactNode}){
  const[s,setS]=useState<State>(load)
  const[hydrated,setHydrated]=useState(false)
  const[editSeq,setEditSeq]=useState(0)
  const set=useCallback((f:(s:State)=>State)=>{touchedRef.current=true;setEditSeq(n=>n+1);setS(f)},[])
  const applyRemote=useCallback((f:(s:State)=>State)=>{setS(f)},[])
  const latest=useRef(s);latest.current=s
  const timer=useRef(0)
  const hydratedRef=useRef(false)
  const touchedRef=useRef(false)
  const persistRequestedRef=useRef(false)

  const flush=useCallback(()=>{
    if(!hydratedRef.current)return
    let raw=''
    try{raw=JSON.stringify(latest.current)}catch{return}
    if(shouldMirrorLocal(raw)){
      try{localStorage.setItem(KEY,raw)}catch{}
    }
    if(!persistRequestedRef.current){
      persistRequestedRef.current=true
      void requestPersistentStorage()
    }
    void idbWriteState(raw).then(ok=>{
      if(ok){quotaWarned=false;return}
      try{localStorage.setItem(KEY,raw);quotaWarned=false}catch{
        if(!quotaWarned){
          quotaWarned=true
          alert('حافظهٔ مرورگر پر است و آخرین تغییرات ذخیره نشد. از تنظیمات پشتیبان بگیرید و عکس‌های سنگین را حذف کنید.')
        }
      }
    })
  },[])

  // Hydrate authoritative expanded state from IndexedDB and migrate legacy localStorage data seamlessly
  useEffect(()=>{
    let active=true
    void idbReadState().then(idbRaw=>{
      if(!active)return
      if(idbRaw){
        const localRaw=(()=>{try{return localStorage.getItem(KEY)||''}catch{return ''}})()
        // Prefer IndexedDB whenever user hasn't modified state yet and either IDB has more data or localStorage was empty/capped
        if(!touchedRef.current && (!localRaw || idbRaw.length >= localRaw.length)){
          try{
            const parsed=norm(JSON.parse(idbRaw))
            setS(parsed)
          }catch(e){console.error(e)}
        }
      }else{
        try{
          const legacy=localStorage.getItem(KEY)
          if(legacy)void idbWriteState(legacy)
        }catch{}
      }
      hydratedRef.current=true
      setHydrated(true)
      if(touchedRef.current)flush()
    })
    return()=>{active=false}
  },[flush])

  useEffect(()=>{
    if(!hydratedRef.current)return
    window.clearTimeout(timer.current)
    timer.current=window.setTimeout(flush,420)
  },[s,flush])
  useEffect(()=>{const hide=()=>{if(document.visibilityState==='hidden')flush()};window.addEventListener('pagehide',flush);document.addEventListener('visibilitychange',hide);return()=>{window.removeEventListener('pagehide',flush);document.removeEventListener('visibilitychange',hide)}},[flush])
  const value=useMemo(()=>({s,set,applyRemote,hydrated,editSeq}),[s,set,applyRemote,hydrated,editSeq])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
export const useS=()=>useContext(Ctx)
export const useL=()=>{const{s}=useS();return (fa:string,en:string)=>s.settings.lang==='fa'?fa:en}
export function exportJson(s:State){try{localStorage.setItem('lunar-lastbackup',String(Date.now()))}catch{}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}));a.download='lunar-backup.json';a.click()}
export function validate(o:any):State|null{if(!o||typeof o!=='object'||!Array.isArray(o.tasks)||!Array.isArray(o.books))return null;return norm(o)}
export function occurs(t:Task,iso:string,dn:(s:string)=>number):boolean{
  if(t.date===iso)return true
  if(!t.repeat||t.repeat==='none'||iso<t.date)return false
  if(t.repeat==='daily')return true
  return (dn(iso)-dn(t.date))%7===0}
export const isDoneOn=(t:Task,iso:string)=>t.repeat&&t.repeat!=='none'?(t.doneDates||[]).includes(iso):t.done
export function Tabs({items,v,on}:{items:[string,string][];v:string;on:(s:string)=>void}){
  return <div className="tabs">{items.map(([k,l])=><button key={k} className={v===k?'on':''} onClick={()=>on(k)}>{l}</button>)}</div>}
