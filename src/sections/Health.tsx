import { useState } from 'react'
import { WaterGlass, PillTick } from '../Tickables'
import Gauge from '../Gauge'
import { useS, uid, Tabs, Med } from '../store'
import { todayIso, fa, faDate, dnOfIso, isoOf, weekdayIdx, WEEKDAYS } from '../jalali'
import { Ring, Stat, Stats, Empty, num, okDate, confetti } from '../ui'
import { ROYA_PROFILE } from '../profile'
const WT:[string,string][]=[['🧘','یوگا'],['🏋️','تمرین قدرتی در خانه'],['🚶','پیاده‌روی'],['🤸‍♀️','کشش و ریکاوری'],['🏃','دویدن'],['🚴','دوچرخه'],['💃','رقص'],['⚽','ورزش دیگر']]
export default function Health(){
  const{s,set}=useS();const today=todayIso();const t0=dnOfIso(today);const[tab,setTab]=useState('weight')
  const[bd,setBd]=useState({waist:80,hip:100,arm:30,thigh:55});const[kg,setKg]=useState('');const[wd,setWd]=useState(today);const[wt,setWt]=useState(WT[0][0]+' '+WT[0][1]);const[wm,setWm]=useState('30');const[mn,setMn]=useState('');const[md,setMd]=useState('')
  const ws=[...s.weights].sort((a,b)=>a.date.localeCompare(b.date));const last=ws[ws.length-1];const goalKg=+(s.dayNotes['wgoal']||0)
  const wk=Array.from({length:7},(_,i)=>isoOf(t0-6+i));const wkMin=s.workouts.filter(w=>w.date>=wk[0]&&w.date<=today).reduce((a,b)=>a+b.mins,0)
  const streak=(m:Med)=>{let dn=m.taken.includes(today)?t0:t0-1,c=0;while(m.taken.includes(isoOf(dn))){c++;dn--}return c}
  const tm=s.meds.filter(m=>m.taken.includes(today)).length
  const pts=ws.slice(-30);const lo=Math.min(...pts.map(p=>p.kg),goalKg||1e9)-1,hi=Math.max(...pts.map(p=>p.kg),goalKg||0)+1
  const X=(i:number)=>pts.length>1?10+i/(pts.length-1)*280:150;const Y=(v:number)=>120-(v-lo)/(hi-lo||1)*100
  const line=pts.map((p,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(p.kg).toFixed(1)).join(' ')
  const tmed=(m:Med,iso:string)=>{const on=m.taken.includes(iso);set(x=>({...x,meds:x.meds.map(k=>k.id===m.id?{...k,taken:on?k.taken.filter(d=>d!==iso):[...k.taken,iso]}:k)}))}
  const dayMin=wk.map(d=>s.workouts.filter(w=>w.date===d).reduce((a,b)=>a+b.mins,0));const mx=Math.max(30,...dayMin)
  return <div>
    <Stats><Ring value={wkMin} max={150} label="ورزش هفته (هدف ۱۵۰ دقیقه)" color="#ff9ed2"/><Stat icon="⚖️" label="آخرین وزن" value={last?fa(last.kg)+' kg':'—'}/><Stat icon="💊" label="داروی امروز" value={s.meds.length?fa(tm)+'/'+fa(s.meds.length):'—'}/></Stats>
    <Tabs v={tab} on={setTab} items={[['weight','⚖️ وزن'],['workout','🏃 ورزش'],['meds','💊 دارو و مکمل'],['water','💧 آب'],['body','📏 اندازه‌ها']]}/>
    {tab==='weight'&&<div><div className="card"><div className="row"><input inputMode="decimal" placeholder="وزن (کیلوگرم)" value={kg} onChange={e=>setKg(e.target.value)}/><input type="date" value={wd} onChange={e=>setWd(e.target.value)}/><button onClick={()=>{const v=num(kg);if(v>20&&v<400&&okDate(wd)){set(x=>({...x,weights:[...x.weights,{id:uid(),date:wd,kg:v}]}));setKg('')}}}>ثبت</button></div>
        <label>وزن هدف (اختیاری)<input inputMode="decimal" style={{width:100}} value={goalKg||''} onChange={e=>set(x=>({...x,dayNotes:{...x.dayNotes,wgoal:String(num(e.target.value))}}))}/></label></div>
      {pts.length<2?<Empty icon="⚖️" text="دست‌کم دو وزن ثبت کنید تا نمودار ساخته شود."/>:<div className="card"><h3>روند وزن</h3><svg viewBox="0 0 300 140" width="100%" style={{direction:'ltr'}}><defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff9ed2" stopOpacity=".5"/><stop offset="1" stopColor="#ff9ed2" stopOpacity="0"/></linearGradient></defs>
        {goalKg>0&&<><line x1={0} x2={300} y1={Y(goalKg)} y2={Y(goalKg)} stroke="#ffe9a8" strokeDasharray="4 4"/><text x={4} y={Y(goalKg)-3} fontSize={9} fill="#ffe9a8">هدف {goalKg}</text></>}
        <path d={line+` L${X(pts.length-1)} 125 L${X(0)} 125 Z`} fill="url(#wg)"/><path d={line} fill="none" stroke="#ffd1f0" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" className="draw"/>
        {pts.map((p,i)=><circle key={p.id} cx={X(i)} cy={Y(p.kg)} r={3.5} fill="#fff"><title>{faDate(p.date)}: {p.kg}</title></circle>)}</svg>
        <div className="row"><span className="chip in">تغییر: {fa(Math.round((pts[pts.length-1].kg-pts[0].kg)*10)/10)} kg</span></div></div>}
      {[...ws].reverse().slice(0,8).map(w=><div className="item" key={w.id}><span style={{flex:1}}>{faDate(w.date)}</span><b>{fa(w.kg)} kg</b><button onClick={()=>set(x=>({...x,weights:x.weights.filter(k=>k.id!==w.id)}))}>🗑</button></div>)}</div>}
    {tab==='workout'&&<div><div className="card"><div className="chips">{WT.map(([e,l])=><button key={l} className={wt===e+' '+l?'on':''} onClick={()=>setWt(e+' '+l)}>{e} {l}</button>)}</div>
        <div className="row"><input inputMode="numeric" style={{width:90}} value={wm} onChange={e=>setWm(e.target.value)}/><span>دقیقه</span><input type="date" value={wd} onChange={e=>setWd(e.target.value)}/><button onClick={()=>{const m=num(wm);if(m>0&&okDate(wd)){set(x=>({...x,workouts:[...x.workouts,{id:uid(),date:wd,type:wt,mins:m}]}));if(wkMin<150&&wkMin+m>=150)confetti()}}}>ثبت</button></div></div>
      <div className="card"><h3>۷ روز اخیر</h3><div className="row" style={{direction:'ltr',alignItems:'flex-end',height:90,flexWrap:'nowrap',gap:6}}>{wk.map((d,i)=><div key={d} style={{flex:1,textAlign:'center'}}><div className="gbar" style={{height:Math.max(4,dayMin[i]/mx*70),background:'linear-gradient(#ffd1f0,#8f66c8)',borderRadius:6}}/><small style={{fontSize:10}}>{WEEKDAYS[weekdayIdx(t0-6+i)].slice(0,2)}</small></div>)}</div></div>
      {s.workouts.length===0&&<Empty icon="🏃" text="اولین تمرین را ثبت کنید."/>}
      {[...s.workouts].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,10).map(w=><div className="item" key={w.id}><span style={{flex:1}}>{w.type} · {faDate(w.date)}</span><b>{fa(w.mins)}د</b><button onClick={()=>set(x=>({...x,workouts:x.workouts.filter(k=>k.id!==w.id)}))}>🗑</button></div>)}</div>}
    {tab==='body'&&<div>
        <div className="card"><h3>📏 اندازه‌های بدن (سانتی‌متر)</h3><div className="gdash"><Gauge sm label="دور کمر" min={50} max={160} step={5} fine={1} value={bd.waist} onChange={v=>setBd({...bd,waist:v})}/><Gauge sm label="دور باسن" min={60} max={170} step={5} fine={1} value={bd.hip} onChange={v=>setBd({...bd,hip:v})}/><Gauge sm label="دور بازو" min={18} max={60} step={2} fine={1} value={bd.arm} onChange={v=>setBd({...bd,arm:v})}/><Gauge sm label="دور ران" min={35} max={100} step={5} fine={1} value={bd.thigh} onChange={v=>setBd({...bd,thigh:v})}/></div>
          <button onClick={()=>set(x=>({...x,life:{...x.life,body:[...x.life.body.filter(b=>b.date!==today),{id:uid(),date:today,...bd}]}}))}>ثبت اندازه‌های امروز</button></div>
        <div className="card"><h3>🎯 هدف وزن (قد {fa(ROYA_PROFILE.heightCm)} سانتی‌متر)</h3><p className="muted">{ROYA_PROFILE.weightHistoryNote}</p>
          <p>{goalKg?'هدف فعلی: '+fa(goalKg)+' کیلوگرم':'هدفی ثبت نشده.'}{last?' · آخرین وزن: '+fa(last.kg):''}</p>{!goalKg&&<button onClick={()=>set(x=>({...x,dayNotes:{...x.dayNotes,wgoal:'66'}}))}>✅ هدف ۶۶ کیلوگرم هنوز درست است</button>}</div>
        {s.life.body.length>0&&<div className="card"><h3>تاریخچه</h3>{[...s.life.body].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8).map((b,i,a)=>{const pv=a[i+1];const dl=(k:'waist'|'hip'|'arm'|'thigh')=>pv?(b[k]-pv[k]>0?'+':'')+fa(b[k]-pv[k]):'';return <div className="item" key={b.id}>{faDate(b.date)} — کمر {fa(b.waist)} {dl('waist')} · باسن {fa(b.hip)} {dl('hip')} · بازو {fa(b.arm)} · ران {fa(b.thigh)}</div>})}</div>}
      </div>}
      {tab==='water'&&<div className="card" style={{alignItems:'center'}}><h3>💧 آب امروز</h3><WaterGlass count={+(s.dayNotes['water:'+today]||0)} onSet={n=>set(x=>({...x,dayNotes:{...x.dayNotes,['water:'+today]:String(n)}}))} size={160}/>
        <div className="wbars" style={{width:'100%',marginTop:10}}>{wk.map(d=>{const c=+(s.dayNotes['water:'+d]||0);return <div key={d}><i style={{height:Math.max(4,Math.min(100,c/8*100))+'%',background:'linear-gradient(#8fe3ff,#3a7bff)'}} className={d===today?'now':''}/><small>{fa(c)}</small></div>})}</div></div>}
      {tab==='meds'&&<div><div className="card"><div className="row"><input placeholder="نام دارو یا مکمل" value={mn} onChange={e=>setMn(e.target.value)}/><input placeholder="مقدار / ساعت" value={md} onChange={e=>setMd(e.target.value)}/><button onClick={()=>{if(mn.trim()){set(x=>({...x,meds:[...x.meds,{id:uid(),name:mn,dose:md,taken:[]}]}));setMn('');setMd('')}}}>افزودن</button></div><small className="muted">این بخش فقط یادآور شخصی شماست و جایگزین دستور پزشک نیست.</small></div>
      {s.meds.length===0&&<Empty icon="💊" text="دارو یا مکملی ثبت نشده."/>}
      {s.meds.map(m=>{const on=m.taken.includes(today);return <div className={'card habit'+(on?' ok':'')} key={m.id}><div className="row" style={{flexWrap:'nowrap'}}><PillTick on={on} onToggle={()=>tmed(m,today)}/><div style={{flex:1}}><b>{m.name}</b><div><small className="muted">{m.dose}</small></div></div><div className="hstreak">🔥<b>{fa(streak(m))}</b></div></div>
        <div className="hweek">{wk.map((d,i)=>{const o=m.taken.includes(d);return <button key={d} className={'hd'+(o?' on':'')+(d===today?' now':'')} onClick={()=>tmed(m,d)}><small>{WEEKDAYS[weekdayIdx(t0-6+i)].slice(0,2)}</small>{o?'●':'○'}</button>})}</div>
        <button onClick={()=>{if(confirm('حذف شود؟'))set(x=>({...x,meds:x.meds.filter(k=>k.id!==m.id)}))}}>🗑</button></div>})}</div>}
  </div>}
