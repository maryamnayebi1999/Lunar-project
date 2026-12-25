import { useState } from 'react'
import { useS, uid, Habit } from '../store'
import { todayIso, fa, dnOfIso, isoOf, weekdayIdx, WEEKDAYS } from '../jalali'
import { Ring, Stat, Stats, Empty, confetti } from '../ui'
const PRE:[string,string][]=[['💧','آب کافی'],['🏃','ورزش'],['📖','مطالعه'],['💊','ویتامین'],['🧘','مدیتیشن'],['😴','خواب زود'],['🥗','غذای سالم'],['✍️','ژورنال'],['🪥','مراقبت پوست']]
export default function Habits(){
  const{s,set}=useS();const today=todayIso();const t0=dnOfIso(today);const[n,setN]=useState('');const[em,setEm]=useState('✨');const[tg,setTg]=useState(7);const[open,setOpen]=useState<string|null>(null)
  const add=(name:string,emoji:string)=>{if(!name.trim())return;set(x=>({...x,habits:[...x.habits,{id:uid(),name,emoji,target:tg,days:[]}]}));setN('')}
  const toggle=(h:Habit,iso:string)=>{const on=h.days.includes(iso);set(x=>({...x,habits:x.habits.map(k=>k.id===h.id?{...k,days:on?k.days.filter(d=>d!==iso):[...k.days,iso]}:k)}))
    if(!on&&iso===today){const rest=s.habits.filter(k=>k.id!==h.id&&!k.days.includes(today));if(rest.length===0&&s.habits.length>0)confetti()}}
  const streak=(h:Habit)=>{let dn=h.days.includes(today)?t0:t0-1,c=0;while(h.days.includes(isoOf(dn))){c++;dn--}return c}
  const week=Array.from({length:7},(_,i)=>t0-6+i)
  const done=s.habits.filter(h=>h.days.includes(today)).length;const best=Math.max(0,...s.habits.map(streak))
  const wkTot=s.habits.reduce((a,h)=>a+week.filter(d=>h.days.includes(isoOf(d))).length,0)
  return <div className="hab">
    <Stats><Ring value={done} max={s.habits.length} label="عادت‌های امروز" color="#a8f0c0"/><Stat icon="🔥" label="بهترین رشته" value={fa(best)}/><Stat icon="✅" label="تیک این هفته" value={fa(wkTot)}/></Stats>
    <div className="card"><div className="row"><input placeholder="عادت جدید…" value={n} onChange={e=>setN(e.target.value)} style={{flex:1}}/><input value={em} onChange={e=>setEm(e.target.value)} style={{width:56,textAlign:'center'}}/>
      <select value={tg} onChange={e=>setTg(+e.target.value)}>{[1,2,3,4,5,6,7].map(v=><option key={v} value={v}>{fa(v)} روز در هفته</option>)}</select><button onClick={()=>add(n,em)}>افزودن</button></div>
      <div className="chips">{PRE.filter(p=>!s.habits.some(h=>h.name===p[1])).map(([e,l])=><button key={l} onClick={()=>add(l,e)}>{e} {l}</button>)}</div></div>
    {s.habits.length===0&&<Empty icon="🌱" text="با یک عادت کوچک شروع کنید؛ از چیپ‌های بالا هم می‌توانید انتخاب کنید."/>}
    {s.habits.map(h=>{const st=streak(h);const wk=week.filter(d=>h.days.includes(isoOf(d))).length;const isOn=h.days.includes(today)
      return <div className={'card habit'+(isOn?' ok':'')} key={h.id}>
        <div className="row" style={{flexWrap:'nowrap'}}><button className={'hcheck'+(isOn?' on':'')} onClick={()=>toggle(h,today)} aria-label="done today">{isOn?'✓':h.emoji}</button>
          <div style={{flex:1}}><b>{h.emoji} {h.name}</b><div><small className="muted">{fa(wk)} از {fa(h.target)} این هفته</small></div><div className="pbar"><i style={{width:Math.min(100,wk/h.target*100)+'%',background:wk>=h.target?'#ffe9a8':'#a8f0c0'}}/></div></div>
          <div className="hstreak">🔥<b>{fa(st)}</b></div></div>
        <div className="hweek">{week.map(d=>{const iso=isoOf(d);const on=h.days.includes(iso);return <button key={iso} className={'hd'+(on?' on':'')+(iso===today?' now':'')} onClick={()=>toggle(h,iso)}><small>{WEEKDAYS[weekdayIdx(d)].slice(0,2)}</small>{on?'●':'○'}</button>})}</div>
        <div className="row"><button onClick={()=>setOpen(open===h.id?null:h.id)}>{open===h.id?'▲ کمتر':'▼ ۱۲ هفتهٔ اخیر'}</button><button onClick={()=>{const v=prompt('نام عادت',h.name);if(v)set(x=>({...x,habits:x.habits.map(k=>k.id===h.id?{...k,name:v}:k)}))}}>✏️</button><button onClick={()=>{if(confirm('حذف شود؟'))set(x=>({...x,habits:x.habits.filter(k=>k.id!==h.id)}))}}>🗑</button></div>
        {open===h.id&&<div className="pheat">{Array.from({length:84},(_,i)=>{const dn=t0-weekdayIdx(t0)-11*7+Math.floor(i/7)*7+i%7;const iso=isoOf(dn);return <div key={i} style={{background:dn>t0?'#0000':h.days.includes(iso)?'#a8f0c0':'#ffffff14'}}/>})}</div>}</div>})}
  </div>}
