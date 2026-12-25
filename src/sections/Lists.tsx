import { useState } from 'react'
import { useS, uid, Tabs } from '../store'
import { todayIso, fa, dnOfIso, isoOf, weekdayIdx, WEEKDAYS, faDate } from '../jalali'
import { Empty, confetti } from '../ui'
import { ROYA_PROFILE } from '../profile'
const TPL:[string,string][]=[['🛒','خرید'],['🧳','سفر'],['🎁','هدیه'],['🏠','کارهای خانه'],['🎓','دانشگاه']]
const SLOTS:[string,string][]=[['b','صبحانه 🍳'],['l','ناهار (~۹ صبح) 🍛'],['d','شام 🥗']]
const SAMPLE_MEALS=[
  {b:'تخم‌مرغ، نان سنگک و سبزی',l:'زرشک‌پلو با مرغ (دو نفره)',d:'سوپ جو سبک'},
  {b:'نان، پنیر، گردو و گوجه',l:'قورمه‌سبزی با برنج',d:'املت سبزیجات'},
  {b:'اوتمیل یا حلیم خانگی',l:'کباب تابه با گوجه و برنج',d:'سالاد مرغ و کاهو'},
  {b:'عدسی گرم با لیمو',l:'فسنجان یا خورشت کرفس',d:'کوکو سبزی'},
  {b:'پنیر، عسل و چای دارچین',l:'لوبیاپلو با ماست و خیار',d:'سوپ عدس قرمز'},
  {b:'نان تست، آووکادو/کره بادام و تخم‌مرغ',l:'مرغ گریل + سبزیجات و کته',d:'ماست و خیار با نان سبوس'},
  {b:'نیمرو با اسفناج',l:'قیمه سیب‌زمینی',d:'ساندویچ سینه مرغ خانگی'},
]
export default function Lists(){
  const{s,set}=useS();const[tab,setTab]=useState('lists');const[t,setT]=useState('');const[inp,setInp]=useState<Record<string,string>>({});const[wo,setWo]=useState(0);const[mealMsg,setMealMsg]=useState('')
  const addList=(title:string,emoji:string)=>{if(!title.trim())return;set(x=>({...x,lists:[...x.lists,{id:uid(),title,emoji,items:[]}]}));setT('')}
  const addItem=(id:string)=>{const v=(inp[id]||'').trim();if(!v)return;set(x=>({...x,lists:x.lists.map(l=>l.id===id?{...l,items:[...l.items,{id:uid(),text:v,done:false}]}:l)}));setInp({...inp,[id]:''})}
  const tog=(lid:string,iid:string)=>{const l=s.lists.find(k=>k.id===lid);const it=l?.items.find(i=>i.id===iid);if(l&&it&&!it.done&&l.items.filter(i=>!i.done).length===1)confetti()
    set(x=>({...x,lists:x.lists.map(k=>k.id===lid?{...k,items:k.items.map(i=>i.id===iid?{...i,done:!i.done}:i)}:k)}))}
  const t0=dnOfIso(todayIso());const start=t0-weekdayIdx(t0)+wo*7;const days=Array.from({length:7},(_,i)=>start+i)
  const meal=(iso:string,k:string)=>s.dayNotes['meal:'+iso+':'+k]||'';const setMeal=(iso:string,k:string,v:string)=>set(x=>({...x,dayNotes:{...x.dayNotes,['meal:'+iso+':'+k]:v}}))
  const shop=()=>{const items=days.flatMap(d=>SLOTS.map(([k])=>meal(isoOf(d),k))).filter(Boolean);if(!items.length){setMealMsg('ابتدا چند وعدهٔ غذایی برای این هفته بنویس یا چیدمان نمونه را بزن.');return}set(x=>({...x,lists:[...x.lists,{id:uid(),title:'خرید برای برنامهٔ غذایی',emoji:'🛒',items:Array.from(new Set(items)).map(v=>({id:uid(),text:v,done:false}))}]}));setMealMsg('');setTab('lists')}
  const fillSampleMeals=()=>{
    let filled=0
    set(x=>{
      const dn={...x.dayNotes}
      days.forEach((d,idx)=>{
        const iso=isoOf(d);const tpl=SAMPLE_MEALS[idx%SAMPLE_MEALS.length]
        ;(['b','l','d'] as const).forEach(k=>{
          const key='meal:'+iso+':'+k
          if(!dn[key]){dn[key]=tpl[k];filled++}
        })
      })
      return{...x,dayNotes:dn}
    })
    setMealMsg('✓ چیدمان نمونهٔ ۳ وعدهٔ ایرانی (کم‌ماهی، فقط برای خانه‌های خالی) اعمال شد.')
  }
  return <div>
    <Tabs v={tab} on={setTab} items={[['lists','لیست‌ها'],['meals','برنامهٔ غذایی هفته']]}/>
    {tab==='lists'&&<div><div className="card"><div className="row"><input placeholder="لیست جدید…" value={t} onChange={e=>setT(e.target.value)} style={{flex:1}}/><button onClick={()=>addList(t,'📝')}>افزودن</button></div>
      <div className="chips">{TPL.map(([e,l])=><button key={l} onClick={()=>addList(l,e)}>{e} {l}</button>)}</div></div>
      {s.lists.length===0&&<Empty icon="📝" text="هنوز لیستی نساخته‌اید."/>}
      <div className="lgrid">{s.lists.map(l=>{const d=l.items.filter(i=>i.done).length;return <div className="card" key={l.id}>
        <div className="row"><b>{l.emoji} {l.title}</b><small className="muted">{fa(d)}/{fa(l.items.length)}</small></div>
        <div className="pbar"><i style={{width:l.items.length?d/l.items.length*100+'%':'0%',background:'#a8f0c0'}}/></div>
        {l.items.map(i=><label key={i.id} className={'wchk'+(i.done?' done':'')}><input type="checkbox" checked={i.done} onChange={()=>tog(l.id,i.id)}/><span style={{flex:1}}>{i.text}</span><button onClick={e=>{e.preventDefault();set(x=>({...x,lists:x.lists.map(k=>k.id===l.id?{...k,items:k.items.filter(v=>v.id!==i.id)}:k)}))}}>✕</button></label>)}
        <div className="row"><input placeholder="مورد جدید…" value={inp[l.id]||''} onChange={e=>setInp({...inp,[l.id]:e.target.value})} onKeyDown={e=>{if(e.key==='Enter')addItem(l.id)}} style={{flex:1}}/><button onClick={()=>addItem(l.id)}>＋</button></div>
        <div className="row">{d>0&&<button onClick={()=>set(x=>({...x,lists:x.lists.map(k=>k.id===l.id?{...k,items:k.items.filter(i=>!i.done)}:k)}))}>پاک‌کردن انجام‌شده‌ها</button>}<button onClick={()=>{if(confirm('لیست حذف شود؟'))set(x=>({...x,lists:x.lists.filter(k=>k.id!==l.id)}))}}>🗑</button></div></div>})}</div></div>}
    {tab==='meals'&&<div>
      <div className="card">
        <b>🍽 ریتم تغذیهٔ {ROYA_PROFILE.preferredName}</b>
        <p className="muted" style={{margin:'4px 0 8px'}}>{ROYA_PROFILE.mealSummary}</p>
        <div className="row">
          <button onClick={fillSampleMeals}>✨ چیدمان نمونهٔ ۳ وعده (فقط خانه‌های خالی)</button>
          <button onClick={shop}>🛒 ساخت لیست خرید هفته</button>
        </div>
        {mealMsg&&<small style={{display:'block',marginTop:6,color:'#b8ffe0'}}>{mealMsg}</small>}
      </div>
      <div className="row"><button onClick={()=>setWo(wo-1)}>▶ قبل</button><button onClick={()=>setWo(0)}>این هفته</button><button onClick={()=>setWo(wo+1)}>بعد ◀</button></div>
      <div className="mgrid">{days.map(d=>{const iso=isoOf(d);return <div className={'card mday'+(iso===todayIso()?' now':'')} key={d}><b>{WEEKDAYS[weekdayIdx(d)]}</b><small className="muted">{faDate(iso)}</small>
        {SLOTS.map(([k,l])=><label key={k}><small>{l}</small><input value={meal(iso,k)} onChange={e=>setMeal(iso,k,e.target.value)} placeholder="—"/></label>)}</div>})}</div></div>}
  </div>}
