import { useEffect, useRef, useState } from 'react'
import Gauge from '../Gauge'
import { useS, uid } from '../store'
import { todayIso, fa } from '../jalali'
import { Ring, confetti, pj } from '../ui'
import { blip } from '../sound'
import { play, pause, isPlaying } from '../music'
import Ink from '../Ink'
import React from 'react'
type Phase='f'|'s'|'l'
type P={phase:Phase;endAt:number|null;left:number;n:number;day:string;task:string}
type Cfg={f:number;s:number;l:number;every:number;auto:boolean}
const DEF:Cfg={f:25,s:5,l:15,every:4,auto:false}
const KEY='lunar-pomo'
const SC:[string,string,string,string][]=[['شب','🌌','#3a1d68','#07030f'],['شفق','🌈','#0f6a66','#12072a'],['غروب','🌇','#a03a7a','#150a2a'],['اقیانوس','🌊','#14489a','#030818']]
const FQ=['یک کار، یک نفس، یک قدم.','آرام و پیوسته؛ ماه هم کم‌کم کامل می‌شود.','حواست همین‌جاست، همین لحظه کافی است.','کار بزرگ از جلسه‌های کوچک ساخته می‌شود.']
const NAME:Record<Phase,string>={f:'تمرکز',s:'استراحت کوتاه',l:'استراحت بلند'}
export default function Pomodoro(){
  const{s,set}=useS();const cfg:Cfg={...DEF,...pj<Partial<Cfg>>(s.dayNotes['pomo'],{})}
  const dur=(p:Phase)=>(p==='f'?cfg.f:p==='s'?cfg.s:cfg.l)*60
  const[p,setP]=useState<P>(()=>{try{const r=JSON.parse(localStorage.getItem(KEY)||'');if(r&&r.phase)return r.day===todayIso()?r:{...r,n:0,day:todayIso()}}catch{}return{phase:'f',endAt:null,left:DEF.f*60,n:0,day:todayIso(),task:''}})
  const[,tick]=useState(0);const[pk,setPk]=useState(0);const[padOpen,setPadOpen]=useState(typeof window!=='undefined'&&window.innerWidth>=900);const si=+(s.dayNotes['fscene']||'0')%SC.length;const sc=SC[si];const[full,setFull]=useState(false);const[music,setMusic]=useState(isPlaying());const lock=useRef<any>(null)
  useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(p))}catch{}},[p])
  const remaining=p.endAt?Math.max(0,Math.ceil((p.endAt-Date.now())/1000)):p.left
  const running=p.endAt!==null
  const open=s.tasks.filter(t=>!t.done);const cur=s.tasks.find(t=>t.id===p.task)
  const next=(from:P,startNow:boolean):P=>{
    const n=from.phase==='f'?from.n+1:from.n;const phase:Phase=from.phase==='f'?(n%cfg.every===0?'l':'s'):'f'
    return{...from,phase,n,left:dur(phase),endAt:startNow?Date.now()+dur(phase)*1000:null}}
  const finish=()=>{
    if(p.phase==='f'){set(x=>{const note=(x.dayNotes['ppad']||'').trim();const ink=x.ink['pp'];const ni={...x.ink};delete ni['pp'];return{...x,sessions:[...x.sessions,{id:uid(),date:todayIso(),mins:cfg.f,task:cur?.title,at:Date.now(),note:note||undefined,ink:ink||undefined}],dayNotes:{...x.dayNotes,ppad:''},ink:ni}});setPk(v=>v+1)}
    blip(660);setTimeout(()=>blip(880),180);setTimeout(()=>blip(1100),360);try{navigator.vibrate?.([200,100,200])}catch{}
    if(typeof Notification!=='undefined'&&Notification.permission==='granted'){try{new Notification('LUNAR',{body:p.phase==='f'?'زمان استراحت 🌙':'برگردیم سر تمرکز ✨'})}catch{}}
    if(p.phase==='f'&&(p.n+1)%cfg.every===0)confetti()
    setP(next(p,cfg.auto))}
  useEffect(()=>{if(!running)return;const i=setInterval(()=>{tick(v=>v+1);if(p.endAt&&Date.now()>=p.endAt)finish()},500);return()=>clearInterval(i)})
  useEffect(()=>{const t=document.title;if(running)document.title=`${fa(String(Math.floor(remaining/60)).padStart(2,'0'))}:${fa(String(remaining%60).padStart(2,'0'))} · ${NAME[p.phase]}`;return()=>{document.title=t}},[remaining,running,p.phase])
  useEffect(()=>{const wl=(navigator as any).wakeLock;const get=()=>{if(running&&wl&&document.visibilityState==='visible')wl.request('screen').then((l:any)=>{lock.current=l}).catch(()=>{})};get();document.addEventListener('visibilitychange',get);return()=>{document.removeEventListener('visibilitychange',get);lock.current?.release?.();lock.current=null}},[running])
  const toggle=()=>setP(running?{...p,endAt:null,left:remaining}:{...p,endAt:Date.now()+remaining*1000})
  const reset=()=>setP({...p,endAt:null,left:dur(p.phase)})
  const skip=()=>setP(next(p,running))
  const setCfg=(c:Partial<Cfg>)=>{const v={...cfg,...c};set(x=>({...x,dayNotes:{...x.dayNotes,pomo:JSON.stringify(v)}}));if(!running&&!p.endAt)setP({...p,left:(p.phase==='f'?v.f:p.phase==='s'?v.s:v.l)*60})}
  const mm=fa(String(Math.floor(remaining/60)).padStart(2,'0'))+':'+fa(String(remaining%60).padStart(2,'0'))
  const total=dur(p.phase);const inCycle=p.n%cfg.every
  const enter=async()=>{setFull(true);try{await document.documentElement.requestFullscreen?.()}catch{}}
  const exit=()=>{setFull(false);try{if(document.fullscreenElement)document.exitFullscreen()}catch{}}
  const mus=async()=>{if(isPlaying()){pause();setMusic(false)}else setMusic(await play())}
  const dots=<div className="pdots">{Array.from({length:cfg.every},(_,i)=><i key={i} className={i<inCycle?'on':''}/>)}</div>
  const controls=<div className="row pctl"><button className="pbig" onClick={toggle}>{running?'⏸ توقف':'▶ شروع'}</button><button onClick={skip}>⏭ رد کردن</button><button onClick={reset}>↺</button></div>
  const pad=<div className="card padbox"><h3>📝 یادداشت جلسه</h3><textarea placeholder="هرچه در این جلسه یاد می‌گیری یا یادت می‌آید…" value={s.dayNotes['ppad']||''} onChange={e=>set(x=>({...x,dayNotes:{...x.dayNotes,ppad:e.target.value}}))}/>
    <div className="padpaper"><Ink key={pk} k="pp"/></div><small className="muted">با انگشت یا Apple Pencil بنویسید. با پایان جلسهٔ تمرکز، یادداشت و دست‌نوشته به گزارش اضافه می‌شود.</small></div>
  const C=2*Math.PI*130;const frac=total?(total-remaining)/total:0
  return <div className="pgrid"><div>
    <div className={'card pomo ph-'+p.phase}><h3>🍅 پومودورو · {NAME[p.phase]}</h3>
      <div className="pring"><Ring size={200} value={total-remaining} max={total} color={p.phase==='f'?'#c79bff':'#a8f0c0'}/><div className="ptime">{mm}</div></div>
      {dots}<small className="muted">{fa(p.n)} جلسهٔ تمرکز امروز</small>
      <select value={p.task} onChange={e=>setP({...p,task:e.target.value})}><option value="">بدون کار مشخص</option>{open.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select>
      {controls}<button className="pfocus" onClick={enter}>🌌 ورود به حالت تمرکز</button></div>
    <div className="card"><h3>تنظیمات</h3><div className="row">
      {([['f','تمرکز'],['s','استراحت کوتاه'],['l','استراحت بلند']] as const).map(([k,l])=><Gauge key={k} sm label={l+' (دقیقه)'} min={1} max={120} step={5} fine={1} value={cfg[k]} onChange={v=>setCfg(k==='f'?{f:v}:k==='s'?{s:v}:{l:v})}/>)}
      <Gauge sm label="بلند بعد از (جلسه)" min={2} max={8} value={cfg.every} onChange={v=>setCfg({every:v})}/></div>
      <label className="item"><input type="checkbox" checked={cfg.auto} onChange={e=>setCfg({auto:e.target.checked})}/>شروع خودکار مرحلهٔ بعد</label>
      <small className="muted">زمان‌سنج بر اساس ساعت واقعی کار می‌کند؛ اگر برنامه پشت‌زمینه برود یا صفحه را ببندید، با بازگشت زمان درست نشان داده می‌شود. هشدار پایان فقط وقتی برنامه باز است پخش می‌شود.</small></div>
    </div>{pad}
    {full&&<div className={'focusmode ph-'+p.phase+(padOpen?' withpad':'')} style={{'--f1':sc[2],'--f2':sc[3]} as React.CSSProperties}>
      <div className="aur a1"/><div className="aur a2"/><div className="aur a3"/>
      {Array.from({length:46},(_,i)=><span key={i} className={'fstar l'+(i%3)} style={{left:(i*37)%100+'%',top:(i*53)%100+'%',animationDelay:(i%7)*.5+'s'}}/>)}<span className="shoot"/>
      <div className="fmoon">{p.phase==='f'?'🌙':'🍃'}</div>
      <button className="fx-exit" onClick={exit}>✕</button>
      <div className="fscenes">{SC.map((x,i)=><button key={i} className={i===si?'on':''} onClick={()=>set(y=>({...y,dayNotes:{...y.dayNotes,fscene:String(i)}}))}>{x[1]}</button>)}<button className={padOpen?'on':''} onClick={()=>setPadOpen(!padOpen)}>📝</button></div>
      <div className="fm-in"><div className="fchip">{NAME[p.phase]}{cur?` · ${cur.title}`:''}</div>
        <div className={'fring'+(running?' go':'')+(running&&remaining<=60?' last':'')}>
          <svg viewBox="0 0 300 300"><defs><linearGradient id="fg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffd1f0"/><stop offset=".5" stopColor="#c79bff"/><stop offset="1" stopColor="#8fd0ff"/></linearGradient></defs>
            {Array.from({length:60},(_,i)=>{const a=i*Math.PI/30,r1=i%5===0?140:144,r2=150;return <line key={i} x1={150+Math.cos(a)*r1} y1={150+Math.sin(a)*r1} x2={150+Math.cos(a)*r2} y2={150+Math.sin(a)*r2} stroke="#fff" strokeOpacity={i%5===0?.7:.25} strokeWidth={i%5===0?2:1}/>})}
            <circle cx={150} cy={150} r={130} fill="none" stroke="#ffffff1c" strokeWidth={10}/>
            <circle cx={150} cy={150} r={130} fill="none" stroke="url(#fg)" strokeWidth={10} strokeLinecap="round" strokeDasharray={`${C*frac} ${C}`} transform="rotate(-90 150 150)" style={{transition:'stroke-dasharray .4s linear'}}/></svg>
          <div className="fcore"><div className="fm-time">{mm}</div><small>{p.phase==='f'?'در تمرکز':'در استراحت'}</small></div></div>
        <div className="fmoons">{Array.from({length:cfg.every},(_,i)=><span key={i} className={i<inCycle?'on':''}>{i<inCycle?'🌕':i===inCycle&&p.phase==='f'?'🌗':'🌑'}</span>)}</div>
        <div className="row pctl"><button className="fbtn" onClick={skip}>⏭</button><button className="fbtn main" onClick={toggle}>{running?'⏸':'▶'}</button><button className="fbtn" onClick={mus}>{music?'🔇':'🎵'}</button></div>
        <small className="fq">{p.phase==='f'?FQ[p.n%FQ.length]:'بلند شو، آب بخور، چشم‌ها را استراحت بده 💧'}</small></div>
      {padOpen&&<div className="fpad">{pad}</div>}</div>}
  </div>}
