import WeatherW from './WeatherW'
import { WaterGlass } from '../Tickables'
import React, { useEffect, useMemo, useState } from 'react'
import { useS, occurs, isDoneOn } from '../store'
import { todayIso, fa, d2j, dnOfIso, isoOf, MONTHS, WEEKDAYS, weekdayIdx } from '../jalali'
import { Ring, money, pj, confetti } from '../ui'
import { BookCover } from '../art'
import { stop as stopPlay, usePlayer, playTrack, toggle as togglePlay, next as nextTrack, prev as prevTrack } from '../music'
import { STATIONS } from './Player'
import { xpOf, streakOf, dayStats, profileOf } from '../xp'
const QUOTES=['قدم کوچک امروز، مسیر بزرگ فرداست.','آرام برو، اما نایست.','هر روز یک صفحهٔ سفید تازه است.','انرژی‌ات را به چیزهایی بده که دوستشان داری.','کار نیمه‌تمام بهتر از کار شروع‌نشده است.','امروز به خودت مهربان باش.','تمرکز یعنی گفتن «نه» به چیزهای دیگر.','استراحت هم بخشی از پیشرفت است.']
const ALL:[string,string][]=[['clock','ساعت و ماه'],['weather','آب‌وهوا'],['xp','سطح و XP'],['tasks','کارهای امروز'],['player','پخش‌کننده'],['water','آب'],['mood','حال امروز'],['focus','تمرکز'],['habit','عادت‌ها'],['week','نمودار هفته'],['read','کتاب'],['money','مالی'],['watch','تماشا'],['beauty','روتین'],['count','شمارش معکوس'],['note','یادداشت سریع'],['quote','جمله‌ی روز'],['uni','جهان من']]
const CLS:Record<string,string>={clock:'w wide clockw',weather:'w wide wxw',xp:'w wide xpw',tasks:'w wide taskw',player:'w wide playw',water:'w watw',mood:'w moodw',focus:'w focw',habit:'w wide habw',week:'w wide weekw',read:'w wide rw',money:'w wide moneyw',watch:'w wide',beauty:'w',count:'w wide cdw',note:'w wide',quote:'w wide quotew',uni:'w wide'}
const MOODC:Record<string,string>={'😄':'#ffd27a','🙂':'#a8f0c0','😐':'#c9c9ff','😔':'#8fb4ff','😡':'#ff7a8a','😴':'#c79bff'}
function ClockW({p,today}:{p:any;today:string}){
  const[now,setNow]=useState(new Date());useEffect(()=>{const i=setInterval(()=>setNow(new Date()),1000);return()=>clearInterval(i)},[])
  const tj=d2j(dnOfIso(today));const h=now.getHours();const per=h<5?'night':h<8?'dawn':h<16?'day':h<19?'dusk':'night'
  const greet=h<5?'شب بخیر 🌙':h<12?'صبح بخیر ☀️':h<16?'ظهر بخیر 🌤':h<19?'عصر بخیر 🌇':'شب بخیر 🌙'
  const jd=now.getTime()/86400000+2440587.5;const ph=(((jd-2451550.1)/29.530588853)%1+1)%1;const f=(1-Math.cos(2*Math.PI*ph))/2;const R=26;const dx=(ph<.5?-1:1)*2*R*f
  const hh=String(h).padStart(2,'0'),mm=String(now.getMinutes()).padStart(2,'0'),ss=String(now.getSeconds()).padStart(2,'0')
  return <div {...p}><div className={'sky '+per}>
      {per==='night'&&Array.from({length:16},(_,i)=><i key={i} className="skst" style={{left:(i*37+9)%96+'%',top:(i*23+5)%70+'%',animationDelay:(i%6)*.5+'s'}}/>)}
      {per==='night'&&<i className="shoot"/>}{(per==='day'||per==='dawn')&&<><b className="cloud" style={{top:'14%',animationDuration:'46s'}}>☁️</b><b className="cloud" style={{top:'46%',animationDuration:'64s',animationDelay:'-20s'}}>☁️</b></>}
      {per==='day'&&<b className="sun">☀️</b>}</div>
    <div className="clkin"><div><small className="greet">{greet}</small><div className="wtime">{fa(hh)}<em>:</em>{fa(mm)}<sub>{fa(ss)}</sub></div>
      <div>{WEEKDAYS[weekdayIdx(dnOfIso(today))]} {fa(tj.jd)} {MONTHS[tj.jm-1]} {fa(tj.jy)}</div></div>
      <div className="moonbox"><svg viewBox="0 0 60 60" className="moonsvg"><defs><clipPath id="mclip"><circle cx="30" cy="30" r={R}/></clipPath><radialGradient id="mgr"><stop offset="0" stopColor="#fffbe0"/><stop offset="1" stopColor="#ffd98a"/></radialGradient></defs>
        <circle cx="30" cy="30" r={R} fill="url(#mgr)"/><circle cx={30+dx} cy="30" r={R} fill="#150a2e" opacity=".94" clipPath="url(#mclip)"/></svg><small>{fa(Math.round(f*100))}٪ روشن</small></div></div></div>}
function XpW({p,go}:{p:any;go:(s:string)=>void}){
  const{s}=useS();const X=useMemo(()=>xpOf(s),[s]);const pr=profileOf(s,X.level);const tt=pr.title;const em=pr.emoji;const st=streakOf(X.day,X.frozen)
  return <div {...p} onClick={()=>go('quest')}><div className="xprow"><div className={'xpav '+pr.frame+(pr.rainbow?' rainbow':'')} style={{boxShadow:`0 0 22px ${pr.aura}`}}><span>{em}</span></div><div style={{flex:1}}><b>{tt}</b><small className="muted"> · سطح {fa(X.level)}</small>
    <div className="xpbar"><i style={{width:X.pct+'%'}}/></div><small>{fa(X.into)} / {fa(X.span)} XP تا سطح بعد</small></div>
    <div className="xpside"><b>🔥 {fa(st)}</b><small>امروز +{fa(X.day[todayIso()]||0)}</small></div></div></div>}
function PlayW({p,go}:{p:any;go:(s:string)=>void}){
  const P=usePlayer()
  return <div {...p}>{P.cur?<div className="pw"><div className={'pwv'+(P.playing?' on':'')}>{P.cur.art?<img src={P.cur.art} alt=""/>:<span>{P.cur.emoji||'🎵'}</span>}</div>
      <div style={{flex:1,minWidth:0}}><b className="ell">{P.cur.title}</b><small className="muted">{P.live?'● زنده':P.cur.sub||''}</small><div className="eq sm">{Array.from({length:12},(_,i)=><i key={i} style={{animationDelay:i*.1+'s',animationPlayState:P.playing?'running':'paused'}}/>)}</div></div>
      <button onClick={()=>prevTrack()}>⏮</button><button className="pbig" onClick={()=>{void togglePlay()}}>{P.playing?'⏸':'▶'}</button><button onClick={()=>nextTrack()}>⏭</button><button aria-label="stop" title="توقف و بستن" onClick={()=>stopPlay()}>✕</button></div>
    :<div><h5>🎧 موسیقی و پادکست</h5><div className="chips">{STATIONS.slice(0,3).map(t=><button key={t.src} onClick={()=>{void playTrack(t,STATIONS)}}>{t.emoji} {t.title}</button>)}<button onClick={()=>go('player')}>همهٔ ایستگاه‌ها و پادکست‌ها ›</button></div></div>}</div>}
export default function Widgets({go}:{go?:(s:string)=>void}){
  const{s,set}=useS();const today=todayIso();const[edit,setEdit]=useState(false);const[drag,setDrag]=useState<string|null>(null);const[qi,setQi]=useState(0)
  const nav=go||(()=>{})
  const dn=(k:string,d=''):string=>s.dayNotes[k]??d;const sdn=(k:string,v:string)=>set(x=>({...x,dayNotes:{...x.dayNotes,[k]:v}}))
  const hidden:string[]=pj<string[]>(dn('wg','[]'),[]);const show=(k:string)=>!hidden.includes(k)
  const saved:string[]=pj<string[]>(dn('wo','[]'),[]);const order=[...saved.filter(k=>ALL.some(a=>a[0]===k)),...ALL.map(a=>a[0]).filter(k=>!saved.includes(k))]
  const ws:Record<string,string>=pj<Record<string,string>>(dn('ws','{}'),{});const setOrder=(a:string[])=>sdn('wo',JSON.stringify(a))
  const isWide=(k:string)=>ws[k]?ws[k]==='wide':CLS[k].includes('wide')
  const mv=(k:string,d:number)=>{const i=order.indexOf(k),j=i+d;if(j<0||j>=order.length)return;const a=[...order];[a[i],a[j]]=[a[j],a[i]];setOrder(a)}
  const dg=(k:string)=>({'data-wk':k,className:CLS[k].split(' ').filter(c=>c!=='wide').join(' ')+(isWide(k)?' wide':'')+(edit?' wedit':'')+(drag===k?' dragging':''),style:{order:order.indexOf(k)},
    onPointerDown:(e:React.PointerEvent<HTMLDivElement>)=>{if(!edit)return;if(['INPUT','TEXTAREA','BUTTON','LABEL'].includes((e.target as HTMLElement).tagName))return;e.currentTarget.setPointerCapture(e.pointerId);setDrag(k)},
    onPointerMove:(e:React.PointerEvent<HTMLDivElement>)=>{if(drag!==k)return;const hit=document.elementsFromPoint(e.clientX,e.clientY).map(x=>x.closest('[data-wk]')).find(x=>x&&x.getAttribute('data-wk')!==k);if(!hit)return;const tk=hit.getAttribute('data-wk')!;const a=order.filter(x=>x!==k);a.splice(order.indexOf(tk),0,k);if(a.join()!==order.join())setOrder(a)},
    onPointerUp:()=>setDrag(null),onPointerCancel:()=>setDrag(null)})
  const tj=d2j(dnOfIso(today))
  const tasks=s.tasks.filter(t=>occurs(t,today,dnOfIso)||(!t.done&&(!t.repeat||t.repeat==='none')&&t.date<today))
  const doneN=tasks.filter(t=>isDoneOn(t,today)).length
  const toggle=(id:string)=>{const t0=s.tasks.find(t=>t.id===id);if(t0&&!isDoneOn(t0,today)&&doneN+1===tasks.length)confetti()
    set(x=>({...x,tasks:x.tasks.map(t=>{if(t.id!==id)return t;if(t.repeat&&t.repeat!=='none'){const dd=t.doneDates||[];return{...t,doneDates:dd.includes(today)?dd.filter(v=>v!==today):[...dd,today]}}return{...t,done:!t.done}})}))}
  const water=+dn('water:'+today,'0');const mood=dn('mood:'+today,'')
  const st=dayStats(s,today);const tm=st.focus
  const week=Array.from({length:7},(_,i)=>{const d=isoOf(dnOfIso(today)-6+i);return{d,m:s.sessions.filter(x=>x.date===d).reduce((a,b)=>a+b.mins,0)}});const wmax=Math.max(60,...week.map(w=>w.m))
  const moods7=Array.from({length:7},(_,i)=>dn('mood:'+isoOf(dnOfIso(today)-6+i),''))
  const XP=useMemo(()=>xpOf(s),[s]);const streak=streakOf(XP.day,XP.frozen)
  const reading=s.books.find(b=>b.status==='reading');const pages=s.readLog[today]||0
  const ym=tj.jy*100+tj.jm;const mt=s.txs.filter(t=>{const j=d2j(dnOfIso(t.date));return j.jy*100+j.jm===ym})
  const inc=mt.filter(t=>t.type==='in').reduce((a,b)=>a+b.amount,0);const exp=mt.filter(t=>t.type==='out').reduce((a,b)=>a+b.amount,0)
  const wm=s.media.find(m=>m.status==='watching')
  const rtot=s.routines.reduce((a,r)=>a+r.items.length,0);const rdone=(s.routineLog[today]||[]).length
  const cd:{t:string;d:string}=pj<{t:string;d:string}>(dn('cd'),{t:'',d:''});const left=cd.d?dnOfIso(cd.d)-dnOfIso(today):0
  const q=QUOTES[(dnOfIso(today)+qi)%QUOTES.length]
  const tgl=(hid:string)=>set(x=>({...x,habits:x.habits.map(h=>h.id!==hid?h:{...h,days:h.days.includes(today)?h.days.filter(d=>d!==today):[...h.days,today]})}))
  return <div className="wg">
    <div className="row"><b>🧩 ویجت‌های پلنر</b><button onClick={()=>setEdit(!edit)}>{edit?'✓ تمام':'✏️ شخصی‌سازی'}</button></div>
    {edit&&<div className="card wedlist"><small className="muted">ویجت‌ها را با انگشت بکشید و جابه‌جا کنید، یا از دکمه‌ها استفاده کنید.</small>
      {order.map(k=><div className="item" key={k}><span style={{flex:1}}>{ALL.find(a=>a[0]===k)?.[1]}</span><button onClick={()=>mv(k,-1)}>▲</button><button onClick={()=>mv(k,1)}>▼</button>
        <button onClick={()=>sdn('ws',JSON.stringify({...ws,[k]:isWide(k)?'narrow':'wide'}))}>↔</button>
        <button className={show(k)?'on':''} onClick={()=>sdn('wg',JSON.stringify(show(k)?[...hidden,k]:hidden.filter(h=>h!==k)))}>{show(k)?'👁':'🙈'}</button></div>)}
      <button onClick={()=>{sdn('wo','[]');sdn('ws','{}')}}>بازنشانی چیدمان</button></div>}
    <div className="wgrid">
    {show('clock')&&<ClockW p={dg('clock')} today={today}/>}
    {show('weather')&&<WeatherW p={dg('weather')}/>}
    {show('xp')&&<XpW p={dg('xp')} go={nav}/>}
    {show('tasks')&&<div {...dg('tasks')}><div className="row"><h5>✅ کارهای امروز</h5><small>{fa(doneN)}/{fa(tasks.length)}</small></div><div className="pbar"><i style={{width:tasks.length?doneN/tasks.length*100+'%':'0%',background:'linear-gradient(90deg,#c79bff,#a8f0c0)'}}/></div>
      {tasks.length===0&&<small className="muted">کاری نیست 🌿</small>}{tasks.length>0&&doneN===tasks.length&&<small className="allok">🎉 همهٔ کارهای امروز انجام شد!</small>}
      {tasks.slice(0,5).map(t=><label key={t.id} className={'wchk'+(isDoneOn(t,today)?' done':'')}><input type="checkbox" checked={!!isDoneOn(t,today)} onChange={()=>toggle(t.id)}/><i className={'pdot p'+t.prio}/>{t.title}<small>{fa(t.mins)}د</small></label>)}{tasks.length>5&&<small>+{fa(tasks.length-5)} مورد دیگر</small>}</div>}
    {show('player')&&<PlayW p={dg('player')} go={nav}/>}
    {show('water')&&<div {...dg('water')}><h5>💧 آب</h5><WaterGlass count={water} onSet={n=>sdn('water:'+today,String(n))} size={104}/></div>}
    {show('uni')&&<div {...dg('uni')} onClick={()=>nav('universe')}><h5>🪐 جهان من{s.life.name?' · '+s.life.name:''}</h5>{(()=>{const t=s.tasks.filter(k=>occurs(k,today,dnOfIso)&&!isDoneOn(k,today)).sort((a,b)=>a.prio-b.prio).slice(0,2);const dl=s.life.pipe.filter(p=>p.deadline>=today).sort((a,b)=>a.deadline.localeCompare(b.deadline))[0]
      return <div>{t.length?t.map(k=><small key={k.id} style={{display:'block'}}>• {k.title}</small>):<small className="muted">امروز اولویت بازی نیست 🌿</small>}{dl&&<small style={{display:'block',marginTop:4}}>🎓 {dl.title} — {fa(Math.round(dnOfIso(dl.deadline)-dnOfIso(today)))} روز مانده</small>}</div>})()}</div>}
    {show('mood')&&<div {...dg('mood')}><h5>💜 حال امروز</h5><div className="wmoods">{['😄','🙂','😐','😔','😡','😴'].map(e=><button key={e} className={mood===e?'on':''} style={mood===e?{boxShadow:'0 0 18px '+MOODC[e]}:undefined} onClick={()=>sdn('mood:'+today,mood===e?'':e)}>{e}</button>)}</div>
      <div className="mstrip">{moods7.map((m,i)=><span key={i} style={{background:m?MOODC[m]+'55':'#ffffff14'}}>{m||'·'}</span>)}</div></div>}
    {show('focus')&&<div {...dg('focus')}><h5>⏱ تمرکز</h5><Ring value={tm} max={120} label={fa(tm)+' دقیقه'} color="#c79bff"/><small>🍅 {fa(st.sessions)} جلسه · 🔥 {fa(streak)} روز</small></div>}
    {show('habit')&&<div {...dg('habit')}><h5>🔁 عادت‌های امروز</h5>{s.habits.length===0?<small className="muted">هنوز عادتی نساخته‌اید.</small>:<div className="hchips">{s.habits.slice(0,8).map(h=>{const on=h.days.includes(today);return <button key={h.id} className={on?'on':''} onClick={()=>tgl(h.id)}><span>{h.emoji}</span><small>{h.name}</small></button>})}</div>}</div>}
    {show('week')&&<div {...dg('week')}><h5>📊 تمرکز ۷ روز اخیر</h5><div className="wbars">{week.map((w,i)=><div key={w.d}><i style={{height:Math.max(4,w.m/wmax*100)+'%',animationDelay:i*.08+'s'}} className={w.d===today?'now':''}/><small>{WEEKDAYS[weekdayIdx(dnOfIso(w.d))].slice(0,1)}</small></div>)}</div></div>}
    {show('read')&&<div {...dg('read')}><div>{reading&&<div style={{width:64}}>{reading.cover?<img className="bcover" src={reading.cover} alt=""/>:<BookCover title={reading.title} author={reading.author||reading.category}/>}</div>}</div><div><h5>📖 کتاب</h5>{reading?<><b>{reading.title}</b><div className="pbar"><i style={{width:reading.progress+'%',background:'#c79bff'}}/></div><small>{fa(reading.progress)}٪ · امروز {fa(pages)} صفحه</small></>:<small className="muted">کتابی در حال خواندن نیست.</small>}</div></div>}
    {show('money')&&<div {...dg('money')}><h5>💰 {MONTHS[tj.jm-1]}</h5><b className={inc-exp>=0?'pos':'neg'}>{money(inc-exp)} تومان</b><div className="pbar"><i style={{width:inc?Math.min(100,exp/inc*100)+'%':'0%',background:exp>inc?'#ff4d6d':'#a8f0c0'}}/></div><small>هزینه {money(exp)} · درآمد {money(inc)}</small></div>}
    {show('watch')&&<div {...dg('watch')}><h5>🎬 ادامهٔ تماشا</h5>{wm?<><b>{wm.title}</b><div className="row"><small>{wm.kind==='series'?`قسمت ${fa(wm.ep)}${wm.total?' از '+fa(wm.total):''}`:'در حال تماشا'}</small>{wm.kind==='series'&&<button onClick={()=>set(x=>({...x,media:x.media.map(m=>m.id===wm.id?{...m,ep:m.ep+1,status:m.total&&m.ep+1>=m.total?'done':'watching'}:m)}))}>＋ قسمت</button>}</div></>:<small className="muted">چیزی در حال تماشا نیست.</small>}</div>}
    {show('beauty')&&<div {...dg('beauty')}><h5>🪞 روتین</h5><Ring value={rdone} max={rtot} color="#ffd1f0"/></div>}
    {show('count')&&<div {...dg('count')}><h5>⏳ شمارش معکوس</h5>{cd.d?<><b>{cd.t||'رویداد'}</b><div className="wtime">{left>=0?fa(left):'—'}<small> روز {left===0?'(امروز!)':left<0?'گذشته':'مانده'}</small></div></>:null}
      <div className="row"><input placeholder="عنوان" value={cd.t} onChange={e=>sdn('cd',JSON.stringify({...cd,t:e.target.value}))}/><input type="date" value={cd.d} onChange={e=>sdn('cd',JSON.stringify({...cd,d:e.target.value}))}/></div></div>}
    {show('note')&&<div {...dg('note')}><h5>📝 یادداشت سریع</h5><textarea placeholder="هر چیزی که یادت نرود…" value={dn('qnote')} onChange={e=>sdn('qnote',e.target.value)}/></div>}
    {show('quote')&&<div {...dg('quote')} onClick={()=>{if(!edit)setQi(qi+1)}}><span key={qi} className="qtxt">✨ {q}</span></div>}
    </div></div>}
