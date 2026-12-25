import { useEffect, useRef, useState } from 'react'
import Gauge from '../Gauge'
import { useS, uid, Tabs, isDoneOn } from '../store'
import { todayIso, faDate, fa, dnOfIso, isoOf } from '../jalali'
import { AREAS, catOf, LUMI_URL, ROYA_PROFILE } from '../profile'
import { Ring, Stat, Stats } from '../ui'
import Pomodoro from './Pomodoro'
import PomoReport from './PomoReport'

export const CATS=[...AREAS.map(catOf),'پزشکی عمومی','پزشکی زیبایی','انگلیسی','اسپانیایی','برنامه‌نویسی و پایتون','توسعه حرفه‌ای','کارها و پروژه‌ها']

export default function Workspace({sub,opn}:{sub:string;opn?:(id:string)=>void}){
  const{s,set}=useS();const[tab,setTab]=useState(sub);useEffect(()=>setTab(sub),[sub])
  const[t,setT]=useState('');const[cat,setCat]=useState(CATS[0]);const[mins,setM]=useState(30);const[date,setD]=useState(todayIso());const[prio,setP]=useState<1|2|3>(2)
  const[sec,setSec]=useState(25*60);const[run,setRun]=useState(false);const[len]=useState(25);const done=useRef(false)
  const[notice,setNotice]=useState('')
  useEffect(()=>{if(!run)return;const i=setInterval(()=>setSec(v=>v-1),1000);return()=>clearInterval(i)},[run])
  useEffect(()=>{if(sec<=0&&run&&!done.current){done.current=true;setRun(false);set(x=>({...x,sessions:[...x.sessions,{id:uid(),date:todayIso(),mins:len}]}));setNotice('جلسه تمام شد؛ ۵ دقیقه استراحت و کمی آب 🌙')}},[sec,run])
  const add=()=>{if(!t.trim())return;set(x=>({...x,tasks:[...x.tasks,{id:uid(),title:t,cat,date,mins,prio,done:false,repeat:'none'}]}));setT('')}
  const d=todayIso();const t0=dnOfIso(d);const tomorrow=isoOf(t0+1)
  const openToday=s.tasks.filter(k=>!isDoneOn(k,d)&&k.date<=d).sort((a,b)=>a.prio-b.prio)
  const todayMin=s.sessions.filter(x=>x.date===d).reduce((a,b)=>a+b.mins,0)
  const shownCats=Array.from(new Set([...CATS,...s.tasks.map(x=>x.cat).filter(Boolean)]))
  const carryOver=()=>{
    const keep=new Set(openToday.slice(0,3).map(k=>k.id))
    set(x=>({...x,tasks:x.tasks.map(y=>(!keep.has(y.id)&&!y.done&&(!y.repeat||y.repeat==='none')&&y.date<=d)?{...y,date:tomorrow}:y)}))
    setNotice('کارهای اضافه بدون عذاب وجدان به فردا منتقل شدند؛ امروز روی حداکثر ۳ کار تمرکز کن 💜')
  }
  return <div><Stats><Ring value={todayMin} max={120} label="تمرکز امروز (هدف ۲ ساعت)"/><Stat icon="⏱" label="دقیقه امروز" value={fa(todayMin)}/><Stat icon="✅" label="کار باز" value={fa(s.tasks.filter(k=>!k.done).length)}/><Stat icon="🍅" label="جلسه" value={fa(s.sessions.filter(x=>x.date===d).length)}/></Stats><Tabs v={tab} on={setTab} items={[['tasks','کارها و درس‌ها'],['timer','تایمر تمرکز'],['report','گزارش'],['world','اتاق تمرکز و پروژه‌ها']]}/>
    {notice&&<div className="unote">{notice}</div>}
    {tab==='tasks'&&<div>
      <div className="card">
        <div className="row" style={{justifyContent:'space-between'}}>
          <b>🎯 اولویت‌های امروز ({fa(Math.min(3,openToday.length))} از حداکثر ۳)</b>
          {openToday.length>3&&<button type="button" className="mini" onClick={carryOver}>🌙 انتقال {fa(openToday.length-3)} کار اضافی به فردا</button>}
        </div>
        {openToday.length===0?<small className="muted">همهٔ کارهای امروز آرام و انجام‌شده است.</small>:openToday.slice(0,3).map(k=><small key={k.id} style={{display:'block'}}>• {k.title} ({fa(k.mins)}د)</small>)}
      </div>
      <div className="row"><input placeholder="کار / درس جدید" value={t} onChange={e=>setT(e.target.value)}/>
    <select value={cat} onChange={e=>setCat(e.target.value)}>{CATS.map(c=><option key={c}>{c}</option>)}</select>
    <input type="date" value={date} onChange={e=>setD(e.target.value)}/><Gauge sm label="دقیقه" icon="⏱" min={5} max={Math.max(240,mins)} step={5} fine={5} value={mins} onChange={setM}/>
    <select value={prio} onChange={e=>setP(+e.target.value as 1|2|3)}><option value={1}>اولویت بالا</option><option value={2}>متوسط</option><option value={3}>کم</option></select><button onClick={add}>افزودن</button></div>
    {shownCats.map(c=>{const l=s.tasks.filter(x=>x.cat===c);return l.length?<div key={c}><h3>{c}</h3>{l.map(k=><label className="item" key={k.id}>
      <input type="checkbox" checked={!!isDoneOn(k,d)} onChange={()=>set(x=>({...x,tasks:x.tasks.map(y=>y.id!==k.id?y:(y.repeat&&y.repeat!=='none')?{...y,doneDates:(y.doneDates||[]).includes(d)?(y.doneDates||[]).filter(v=>v!==d):[...(y.doneDates||[]),d]}:{...y,done:!y.done})}))}/>
      <span className={isDoneOn(k,d)?'done':''}>{k.title} — {faDate(k.date)} · {fa(k.mins)}د</span>
      <button onClick={()=>set(x=>({...x,tasks:x.tasks.filter(y=>y.id!==k.id)}))}>🗑</button></label>)}</div>:null})}</div>}
    {tab==='timer'&&<Pomodoro/>}
    {tab==='report'&&<PomoReport/>}
    {tab==='world'&&<div className="col"><button type="button" className="card link fr-launch-btn" onClick={()=>opn?.('focusroom')}><span>🌸 <b>ورود به اتاق تمرکز انیمه‌ای (داخلی)</b><small className="muted" style={{display:'block',marginTop:4}}>پنجرهٔ آفتابی/بارانی/ابری/بادی، روز و شب، قهوهٔ بخاردار، گربهٔ خفته، تایمر روی تبلت و صداهای آرامش‌بخش</small></span><span>←</span></button><a className="card link" href={LUMI_URL} target="_blank" rel="noopener noreferrer">🌌 <b>LUMI Academy (پروژهٔ مجزای رویا روی GitHub Pages) ↗</b><small className="muted" style={{display:'block',marginTop:4}}>ساخته شده با تمرکز بر ابزارهای رایگان و متن‌باز ({ROYA_PROFILE.hardwareNote})</small></a><a className="card link" href="https://www.lofi.town/" target="_blank" rel="noopener noreferrer">🎧 Moon Focus World (lofi.town) — باز شدن در تب جدید</a></div>}
  </div>}
