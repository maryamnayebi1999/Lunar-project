import { useEffect, useState, DragEvent as DE } from 'react'
import { AREAS, catOf } from '../profile'
import { useS, uid, Tabs, occurs, isDoneOn, Task } from '../store'
import { StickerBoard } from '../stickers'
import Ink from '../Ink'
import Sketch from '../Sketch'
import PlannerCal, { CalView } from '../PlannerCal'
import JournalSpread from '../JournalSpread'
import Occasions, { type OccasionsPrefill } from './Occasions'
import { GIFT_DIR_META, occasionsOnIso, yearsLabel } from '../occasions'
import { fmt } from '../finlib'
import { Ring, Stat, Stats } from '../ui'
import { d2j,j2d,monthLen,WEEKDAYS,fa,isoOf,dnOfIso,todayIso,weekdayIdx,faDate } from '../jalali'
const MOODS=['😊','🥰','😌','😐','😔','😢','😡','🤩']
export default function Study({sub}:{sub:string}){
  const{s,set}=useS();const tj=d2j(dnOfIso(todayIso()))
  const[tab,setTab]=useState(sub);useEffect(()=>setTab(sub),[sub])
  const[y,setY]=useState(tj.jy);const[m,setM]=useState(tj.jm);const[sel,setSel]=useState(todayIso());const[view,setView]=useState<CalView>('month')
  const[cat,setCat]=useState('');const[t,setT]=useState('');const[st,setSt]=useState('');const[en,setEn]=useState('');const[pr,setPr]=useState<1|2|3>(2);const[rep,setRep]=useState<'none'|'daily'|'weekly'>('none');const[q,setQ]=useState('');const[openIso,setOpenIso]=useState<string|null>(null)
  const[occPrefill,setOccPrefill]=useState<OccasionsPrefill|null>(null)
  const jumpToDate=(iso:string)=>{const j=d2j(dnOfIso(iso));setY(j.jy);setM(j.jm);setSel(iso);setTab('calendar')}
  const nav=(d:number)=>{let mm=m+d,yy=y;if(mm>12){mm=1;yy++}if(mm<1){mm=12;yy--}setM(mm);setY(yy)}
  const first=j2d(y,m,1),off=weekdayIdx(first),len=monthLen(y,m)
  const cells:(number|null)[]=[...Array(off).fill(null),...Array.from({length:len},(_,i)=>first+i)]
  const selJ=dnOfIso(sel);const wk=selJ-weekdayIdx(selJ)
  const shown:(number|null)[]=view==='month'?cells:view==='week'?Array.from({length:7},(_,i)=>wk+i):[selJ]
  const on=(iso:string)=>s.tasks.filter(k=>occurs(k,iso,dnOfIso)).sort((a,b)=>(a.start||'99').localeCompare(b.start||'99')||a.prio-b.prio)
  const inPeriod=(iso:string)=>s.cycles.some(c=>iso>=c.start&&iso<=(c.end||c.start))
  const add=()=>{if(!t.trim())return;const id=uid();set(x=>({...x,tasks:[...x.tasks,{id,title:t,cat:cat||'کارها و پروژه‌ها',date:sel,mins:30,prio:pr,done:false,start:st||undefined,end:en||undefined,repeat:rep}]}));setT('')}
  const tog=(k:Task,iso:string)=>set(x=>({...x,tasks:x.tasks.map(y=>{if(y.id!==k.id)return y;if(y.repeat&&y.repeat!=='none'){const dd=y.doneDates||[];return{...y,doneDates:dd.includes(iso)?dd.filter(i=>i!==iso):[...dd,iso]}}return{...y,done:!y.done}})}))
  const drop=(e:DE,iso:string)=>{e.preventDefault();const id=e.dataTransfer.getData('text/plain');set(x=>({...x,tasks:x.tasks.map(k=>k.id===id&&(!k.repeat||k.repeat==='none')?{...k,date:iso}:k)}))}
  const remind=(k:Task)=>{if(!k.start)return alert('ابتدا ساعت شروع را برای کار تعیین کنید');set(x=>({...x,reminders:[...x.reminders,{id:uid(),title:k.title,date:sel,time:k.start!,on:true,kind:'event'}]}));alert('یادآور ساخته شد')}
  const taskRow=(k:Task)=><div className="item" key={k.id} draggable onDragStart={e=>e.dataTransfer.setData('text/plain',k.id)}>
    <input type="checkbox" checked={!!isDoneOn(k,sel)} onChange={()=>tog(k,sel)}/><span className={isDoneOn(k,sel)?'done':''}>{k.start&&fa(k.start)+(k.end?'–'+fa(k.end):'')+' '}{k.prio===1?'🔴 ':''}{k.title}{k.repeat&&k.repeat!=='none'?' 🔁':''}</span>
    <button onClick={()=>remind(k)}>🔔</button><button onClick={()=>set(x=>({...x,tasks:x.tasks.filter(y=>y.id!==k.id)}))}>🗑</button></div>
  const je=s.journal.find(j=>j.date===sel)
  const base={id:'',date:sel,mood:'',energy:3,gratitude:'',wins:['','',''],hard:'',text:'',memory:''}
  const cur=je||base
  const upJ=(p:object)=>set(x=>{const e=x.journal.find(j=>j.date===sel);return e?{...x,journal:x.journal.map(j=>j.date===sel?{...j,...p}:j)}:{...x,journal:[...x.journal,{...base,id:uid(),...p}]}})
  const hist=[...s.journal].sort((a,b)=>b.date.localeCompare(a.date)).filter(j=>!q||(j.text+j.gratitude+j.hard+j.memory+j.wins.join(' ')).includes(q))
  const todays=on(todayIso());const doneToday=todays.filter(k=>isDoneOn(k,todayIso())).length
  let streak=0;{const base=dnOfIso(todayIso());while(s.journal.some(j=>j.date===isoOf(base-streak)&&(j.text||j.gratitude||j.wins.some(Boolean))))streak++}
  const dayBar=<div className="row"><button onClick={()=>setSel(isoOf(selJ-1))}>▶</button><b>{faDate(sel)}</b><button onClick={()=>setSel(isoOf(selJ+1))}>◀</button><input type="date" value={sel} onChange={e=>e.target.value&&setSel(e.target.value)}/></div>
  return <div>
    <Stats><Ring value={doneToday} max={todays.length} label="کارهای امروز"/><Stat icon="🔥" label="روزهای پیاپی ژورنال" value={fa(streak)}/><Stat icon="📝" label="ژورنال‌ها" value={fa(s.journal.length)}/></Stats>
    <Tabs v={tab} on={setTab} items={[['calendar','تقویم'],['occasions','🎁 مناسبت‌ها و کادوها'],['tasks','برنامهٔ روز'],['journal','ژورنال'],['stickers','استیکر'],['notes','یادداشت روز']]}/>
    {tab==='calendar'&&<PlannerCal y={y} m={m} setYM={(yy,mm)=>{setY(yy);setM(mm)}} view={view} setView={setView} sel={sel} setSel={setSel} onOpen={iso=>setOpenIso(iso)} tasksOn={on} inPeriod={inPeriod}/>}
    {tab==='occasions'&&<Occasions prefill={occPrefill} onClearPrefill={()=>setOccPrefill(null)} onJumpToDate={jumpToDate}/>}
    {tab==='tasks'&&<div>{dayBar}<h3>برنامهٔ روزانه</h3>{on(sel).length?on(sel).map(taskRow):<p className="muted">کاری برای این روز نیست.</p>}
      <h3>برنامهٔ هفته</h3>{Array.from({length:7},(_,i)=>wk+i).map(d=>{const iso=isoOf(d);const l=on(iso);return <div key={d} className="card" onDragOver={e=>e.preventDefault()} onDrop={e=>drop(e,iso)}><b>{WEEKDAYS[weekdayIdx(d)]} {faDate(iso)}</b>{l.length?l.map(k=><span key={k.id}>{k.start?fa(k.start)+' ':''}{k.title}</span>):<small className="muted">خالی (کار را اینجا رها کنید)</small>}</div>})}</div>}
    {tab==='journal'&&<div>{dayBar}<JournalSpread sel={sel} cur={cur} upJ={upJ} q={q} setQ={setQ} setSel={setSel} hist={hist} del={id=>{if(confirm('حذف شود؟'))set(x=>({...x,journal:x.journal.filter(k=>k.id!==id)}))}}/></div>}
    {tab==='stickers'&&<div><h3>استودیوی استیکر</h3><p className="muted">روی بوم آزاد بچینید؛ استیکرهای تقویم و ژورنال هم در همان بخش‌ها ذخیره می‌شوند.</p><StickerBoard k="board" height={320}/></div>}
    {tab==='notes'&&<div>{dayBar}<textarea rows={10} placeholder="یادداشت این روز" value={s.dayNotes[sel]||''} onChange={e=>set(x=>({...x,dayNotes:{...x.dayNotes,[sel]:e.target.value}}))}/><Ink k={'day:'+sel}/></div>}
    {openIso&&<div className="modal" onClick={e=>{if(e.target===e.currentTarget)setOpenIso(null)}}><div className="mbox">
      <div className="row" style={{justifyContent:'space-between',alignItems:'center'}}><b>{faDate(openIso)}</b><button onClick={()=>setOpenIso(null)}>✕ بستن</button></div>
      <div className="occ-modal-box">
        <div className="occ-modal-head">
          <span>🎉 مناسبت‌ها و کادوهای این روز</span>
          <div className="row" style={{gap:6}}>
            <button type="button" className="mini" onClick={()=>{const iso=openIso;setOpenIso(null);setOccPrefill({sub:'occasions',iso,seq:Date.now()});setTab('occasions')}}>＋ مناسبت</button>
            <button type="button" className="mini" onClick={()=>{const iso=openIso;setOpenIso(null);setOccPrefill({sub:'gifts',iso,dir:'given',seq:Date.now()});setTab('occasions')}}>＋ کادو</button>
          </div>
        </div>
        {occasionsOnIso(openIso,s.occasions,true).map(o=><div key={o.id} className={'occ-modal-row'+(o.holiday?' hol':o.builtin?' bi':' per')}><span>{o.emoji||'🎉'} <b>{o.title}</b>{!o.builtin&&yearsLabel(o,openIso)?` · ${yearsLabel(o,openIso)}`:''}{o.holiday?' · تعطیل رسمی':''}</span>{o.person&&<small>{o.person}</small>}</div>)}
        {s.gifts.filter(g=>g.date===openIso).map(g=><div key={g.id} className="occ-modal-row gift"><span>{GIFT_DIR_META[g.dir].emoji} <b>{g.title}</b> ({GIFT_DIR_META[g.dir].label}){g.person?` · ${g.person}`:''}</span>{g.price?<small>{fmt(g.price)} تومان</small>:null}</div>)}
        {occasionsOnIso(openIso,s.occasions,true).length===0&&s.gifts.filter(g=>g.date===openIso).length===0&&<small className="muted">مناسبت یا کادویی برای این روز ثبت نشده است.</small>}
      </div>
      <div className="row"><input placeholder="کار یا رویداد" value={t} onChange={e=>setT(e.target.value)}/><input type="time" value={st} onChange={e=>setSt(e.target.value)}/><input type="time" value={en} onChange={e=>setEn(e.target.value)}/>
        <select value={pr} onChange={e=>setPr(+e.target.value as 1|2|3)}><option value={1}>مهم</option><option value={2}>متوسط</option><option value={3}>کم</option></select>
        <select value={rep} onChange={e=>setRep(e.target.value as 'none'|'daily'|'weekly')}><option value="none">بدون تکرار</option><option value="daily">روزانه</option><option value="weekly">هفتگی</option></select><select value={cat} onChange={e=>setCat(e.target.value)}><option value="">دستهٔ کار</option>{AREAS.map(a=><option key={a.id} value={catOf(a)}>{catOf(a)}</option>)}</select><button onClick={add}>افزودن</button></div>
      {on(openIso).map(taskRow)}<Sketch k={'cal:'+openIso}/></div></div>}
  </div>}
