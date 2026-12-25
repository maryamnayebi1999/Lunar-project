import { useEffect, useRef, useState } from 'react'
import Gauge from '../Gauge'
import { useS, uid, Tabs, isDoneOn } from '../store'
import { todayIso, faDate, fa } from '../jalali'
import { Ring, Stat, Stats } from '../ui'
import Pomodoro from './Pomodoro'
import PomoReport from './PomoReport'
export const CATS=['پزشکی عمومی','پزشکی زیبایی','انگلیسی','اسپانیایی','برنامه‌نویسی و پایتون','توسعه حرفه‌ای','کارها و پروژه‌ها']
export default function Workspace({sub,opn}:{sub:string;opn?:(id:string)=>void}){
  const{s,set}=useS();const[tab,setTab]=useState(sub);useEffect(()=>setTab(sub),[sub])
  const[t,setT]=useState('');const[cat,setCat]=useState(CATS[0]);const[mins,setM]=useState(30);const[date,setD]=useState(todayIso());const[prio,setP]=useState<1|2|3>(2)
  const[sec,setSec]=useState(25*60);const[run,setRun]=useState(false);const[len,setLen]=useState(25);const done=useRef(false)
  useEffect(()=>{if(!run)return;const i=setInterval(()=>setSec(v=>v-1),1000);return()=>clearInterval(i)},[run])
  useEffect(()=>{if(sec<=0&&run&&!done.current){done.current=true;setRun(false);set(x=>({...x,sessions:[...x.sessions,{id:uid(),date:todayIso(),mins:len}]}));alert('جلسه تمام شد؛ ۵ دقیقه استراحت و کمی آب 🌙')}},[sec,run])
  const reset=(m=len)=>{setRun(false);done.current=false;setSec(m*60)}
  const add=()=>{if(!t.trim())return;set(x=>({...x,tasks:[...x.tasks,{id:uid(),title:t,cat,date,mins,prio,done:false,repeat:'none'}]}));setT('')}
  const total=s.sessions.reduce((a,b)=>a+b.mins,0);const d=todayIso()
  const days=Array.from({length:7},(_,i)=>new Date(Date.now()-i*864e5).toISOString().slice(0,10))
  const todayMin=s.sessions.filter(x=>x.date===d).reduce((a,b)=>a+b.mins,0)
  return <div><Stats><Ring value={todayMin} max={120} label="تمرکز امروز (هدف ۲ ساعت)"/><Stat icon="⏱" label="دقیقه امروز" value={fa(todayMin)}/><Stat icon="✅" label="کار باز" value={fa(s.tasks.filter(k=>!k.done).length)}/><Stat icon="🍅" label="جلسه" value={fa(s.sessions.filter(x=>x.date===d).length)}/></Stats><Tabs v={tab} on={setTab} items={[['tasks','کارها و درس‌ها'],['timer','تایمر تمرکز'],['report','گزارش'],['world','Moon Focus World']]}/>
    {tab==='tasks'&&<div><div className="row"><input placeholder="کار / درس جدید" value={t} onChange={e=>setT(e.target.value)}/>
    <select value={cat} onChange={e=>setCat(e.target.value)}>{CATS.map(c=><option key={c}>{c}</option>)}</select>
    <input type="date" value={date} onChange={e=>setD(e.target.value)}/><Gauge sm label="دقیقه" icon="⏱" min={5} max={Math.max(240,mins)} step={5} fine={5} value={mins} onChange={setM}/>
    <select value={prio} onChange={e=>setP(+e.target.value as 1|2|3)}><option value={1}>اولویت بالا</option><option value={2}>متوسط</option><option value={3}>کم</option></select><button onClick={add}>افزودن</button></div>
    {CATS.map(c=>{const l=s.tasks.filter(x=>x.cat===c);return l.length?<div key={c}><h3>{c}</h3>{l.map(k=><label className="item" key={k.id}>
      <input type="checkbox" checked={!!isDoneOn(k,d)} onChange={()=>set(x=>({...x,tasks:x.tasks.map(y=>y.id!==k.id?y:(y.repeat&&y.repeat!=='none')?{...y,doneDates:(y.doneDates||[]).includes(d)?(y.doneDates||[]).filter(v=>v!==d):[...(y.doneDates||[]),d]}:{...y,done:!y.done})}))}/>
      <span className={isDoneOn(k,d)?'done':''}>{k.title} — {faDate(k.date)} · {fa(k.mins)}د</span>
      <button onClick={()=>set(x=>({...x,tasks:x.tasks.filter(y=>y.id!==k.id)}))}>🗑</button></label>)}</div>:null})}</div>}
    {tab==='timer'&&<Pomodoro/>}
    {tab==='report'&&<PomoReport/>}
    {tab==='world'&&<div className="col"><button type="button" className="card link fr-launch-btn" onClick={()=>opn?.('focusroom')}><span>🌸 <b>ورود به اتاق تمرکز انیمه‌ای (داخلی)</b><small className="muted" style={{display:'block',marginTop:4}}>پنجرهٔ آفتابی/بارانی/ابری/بادی، روز و شب، قهوهٔ بخاردار، گربهٔ خفته، تایمر روی تبلت و صداهای آرامش‌بخش</small></span><span>←</span></button><a className="card link" href="https://www.lofi.town/" target="_blank" rel="noopener noreferrer">🎧 Moon Focus World (lofi.town) — باز شدن در تب جدید. این سایت خارجی است و با LUNAR همگام نمی‌شود؛ برای بازگشت همین تب را باز کنید.</a></div>}
  </div>}
