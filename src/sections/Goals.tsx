import { useState } from 'react'
import { useS, uid } from '../store'
import { todayIso, fa, faDate, dnOfIso } from '../jalali'
import { Ring, Stat, Stats, Empty, confetti } from '../ui'
const AREAS:[string,string,string][]=[['life:health','💪','سلامت'],['life:career','💼','شغل'],['life:learn','🎓','یادگیری'],['life:money','💰','مالی'],['life:personal','🌸','شخصی'],['life:travel','✈️','سفر']]
export default function Goals(){
  const{s,set}=useS();const today=todayIso();const[t,setT]=useState('');const[area,setArea]=useState(AREAS[0][0]);const[due,setDue]=useState(today);const[steps,setSteps]=useState('');const[f,setF]=useState('');const[ns,setNs]=useState<Record<string,string>>({})
  const gs=s.goals.filter(g=>g.area.startsWith('life:')&&(!f||g.area===f)).sort((a,b)=>a.due.localeCompare(b.due))
  const pr=(g:{steps:{done:boolean}[]})=>g.steps.length?g.steps.filter(x=>x.done).length/g.steps.length:0
  const all=s.goals.filter(g=>g.area.startsWith('life:'));const doneN=all.filter(g=>g.steps.length&&pr(g)===1).length
  const add=()=>{if(!t.trim())return;set(x=>({...x,goals:[...x.goals,{id:uid(),title:t,area,target:100,progress:0,due,steps:steps.split('\n').map(v=>v.trim()).filter(Boolean).map(v=>({id:uid(),title:v,done:false}))}]}));setT('');setSteps('')}
  const tog=(gid:string,sid:string)=>{const g=s.goals.find(k=>k.id===gid);const st=g?.steps.find(k=>k.id===sid);if(g&&st&&!st.done&&g.steps.filter(k=>!k.done).length===1)confetti()
    set(x=>({...x,goals:x.goals.map(k=>k.id===gid?{...k,steps:k.steps.map(v=>v.id===sid?{...v,done:!v.done}:v)}:k)}))}
  const meta=(a:string)=>AREAS.find(x=>x[0]===a)||AREAS[0]
  return <div>
    <Stats><Ring value={doneN} max={all.length} label="هدف‌های کامل‌شده" color="#ffe9a8"/><Stat icon="🎯" label="هدف فعال" value={fa(all.length-doneN)}/><Stat icon="🪜" label="گام انجام‌شده" value={fa(all.reduce((a,g)=>a+g.steps.filter(x=>x.done).length,0))}/></Stats>
    <div className="card"><input placeholder="هدف بزرگ (مثلاً IELTS ۷ بگیرم)" value={t} onChange={e=>setT(e.target.value)}/><div className="chips">{AREAS.map(([k,e,l])=><button key={k} className={area===k?'on':''} onClick={()=>setArea(k)}>{e} {l}</button>)}</div>
      <div className="row"><label>مهلت<input type="date" value={due} onChange={e=>setDue(e.target.value)}/></label></div><textarea placeholder={'گام‌ها (هر خط یک گام)\nمثلاً: ثبت‌نام آزمون'} value={steps} onChange={e=>setSteps(e.target.value)}/><button onClick={add}>افزودن هدف</button></div>
    <div className="chips"><button className={!f?'on':''} onClick={()=>setF('')}>همه</button>{AREAS.map(([k,e,l])=><button key={k} className={f===k?'on':''} onClick={()=>setF(k)}>{e} {l}</button>)}</div>
    {gs.length===0&&<Empty icon="🎯" text="هدف‌های بلندمدت‌تان را اینجا بسازید و به گام‌های کوچک بشکنید."/>}
    <div className="lgrid">{gs.map(g=>{const left=dnOfIso(g.due)-dnOfIso(today);const [, em,lb]=meta(g.area)
      return <div className="card goalc" key={g.id}><div className="row" style={{flexWrap:'nowrap'}}><Ring size={74} value={pr(g)*100} max={100} color="#ffe9a8"/><div style={{flex:1}}><b>{em} {g.title}</b><div><small className="muted">{lb} · {faDate(g.due)} · {left>=0?fa(left)+' روز مانده':'مهلت گذشته'}</small></div></div></div>
        {g.steps.map(v=><label key={v.id} className={'wchk'+(v.done?' done':'')}><input type="checkbox" checked={v.done} onChange={()=>tog(g.id,v.id)}/><span style={{flex:1}}>{v.title}</span></label>)}
        <div className="row"><input placeholder="گام جدید…" value={ns[g.id]||''} onChange={e=>setNs({...ns,[g.id]:e.target.value})} style={{flex:1}}/><button onClick={()=>{const v=(ns[g.id]||'').trim();if(v){set(x=>({...x,goals:x.goals.map(k=>k.id===g.id?{...k,steps:[...k.steps,{id:uid(),title:v,done:false}]}:k)}));setNs({...ns,[g.id]:''})}}}>＋</button>
          <button onClick={()=>{if(confirm('هدف حذف شود؟'))set(x=>({...x,goals:x.goals.filter(k=>k.id!==g.id)}))}}>🗑</button></div></div>})}</div>
  </div>}
