import { useEffect, useRef, useState } from 'react'
import { useS, uid, Book } from '../store'
import { todayIso, fa } from '../jalali'
import { Stepper, QuickChips, confetti } from '../ui'
import { blip } from '../sound'
import { fx } from '../fx'
const KEY='lunar-readpomo'
type Run={bid:string;phase:'f'|'b';fm:number;bm:number;endAt:number;leftMs:number;ask:number}
const load=():Run|null=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(v&&typeof v==='object'&&typeof v.bid==='string')return{bid:v.bid,phase:v.phase==='b'?'b':'f',fm:+v.fm||25,bm:+v.bm||5,endAt:+v.endAt||0,leftMs:+v.leftMs||0,ask:+v.ask||0}}catch(e){}return null}
export const fmtMin=(m:number)=>{const h=Math.floor(m/60),r=Math.round(m%60);return h?fa(h)+' ساعت'+(r?' و '+fa(r)+' دقیقه':''):fa(r)+' دقیقه'}
export default function ReadPomo({bookId,compact}:{bookId?:string;compact?:boolean}){
  const{s,set}=useS();const today=todayIso()
  const pool=s.books.filter(b=>b.status!=='done');const first=bookId||(pool.find(b=>b.status==='reading')||pool[0]||{id:''}).id
  const init=load()
  const[bid,setBid]=useState(bookId||(init&&s.books.some(b=>b.id===init.bid)?init.bid:first))
  const[fm,setFm]=useState(init?.fm||25);const[bm,setBm]=useState(init?.bm||5);const[phase,setPhase]=useState<'f'|'b'>(init?.phase||'f')
  const[endAt,setEndAt]=useState(init?.endAt||0);const[leftMs,setLeftMs]=useState(init?.leftMs||(init?.fm||25)*60000)
  const[ask,setAsk]=useState(init?.ask||0);const[pg,setPg]=useState(10);const[now,setNow]=useState(Date.now())
  const fired=useRef(false)
  const save=(o:Partial<Run>)=>{try{localStorage.setItem(KEY,JSON.stringify({bid,phase,fm,bm,endAt,leftMs,ask,...o}))}catch(e){}}
  const book=s.books.find(b=>b.id===bid)
  const running=endAt>0;const left=running?Math.max(0,endAt-now):leftMs;const total=(phase==='f'?fm:bm)*60000
  useEffect(()=>{if(!running)return;const i=window.setInterval(()=>setNow(Date.now()),400);return()=>window.clearInterval(i)},[running])
  const record=(mins:number)=>{if(!book||mins<1)return;set(x=>({...x,sessions:[...x.sessions,{id:uid(),date:today,mins,task:'📖 '+book.title,at:Date.now()}],books:x.books.map(b=>b.id===book.id?{...b,readMin:(b.readMin||0)+mins,status:b.status==='toread'?'reading':b.status,startDate:b.startDate||today}:b)}))}
  const start=()=>{if(!book)return;fired.current=false;const e=Date.now()+left;setEndAt(e);setNow(Date.now());save({endAt:e});blip(520)}
  const pause=()=>{const l=Math.max(0,endAt-Date.now());setLeftMs(l);setEndAt(0);save({endAt:0,leftMs:l})}
  const reset=()=>{const l=(phase==='f'?fm:bm)*60000;setEndAt(0);setLeftMs(l);save({endAt:0,leftMs:l})}
  const switchTo=(p:'f'|'b',mins:number)=>{const l=mins*60000;setPhase(p);setEndAt(0);setLeftMs(l);save({phase:p,endAt:0,leftMs:l})}
  const complete=(early:boolean)=>{if(fired.current)return;fired.current=true
    if(phase==='f'){const done=early?Math.floor((total-left)/60000):fm;if(done>=1){record(done);setAsk(done);save({ask:done,endAt:0})}confetti();fx('coins');blip(880);setEndAt(0);setLeftMs(bm*60000);setPhase('b');save({phase:'b',endAt:0,leftMs:bm*60000})}
    else{blip(660);switchTo('f',fm)}}
  useEffect(()=>{if(running&&left<=0)complete(false)},[left,running])
  const setPages=()=>{if(book&&pg>0){set(x=>({...x,readLog:{...x.readLog,[today]:(x.readLog[today]||0)+pg},books:x.books.map(b=>{if(b.id!==book.id)return b;const page=Math.min(b.pages||1e9,(b.page||0)+pg);const done=!!b.pages&&page>=b.pages;return{...b,page,progress:b.pages?Math.min(100,Math.round(page/b.pages*100)):b.progress,status:done?'done':b.status,endDate:done?today:b.endDate}})}))}setAsk(0);save({ask:0})}
  const todayMins=s.sessions.filter(x=>x.date===today&&(x.task||'').startsWith('📖')).reduce((a,b)=>a+b.mins,0)
  const mm=Math.floor(left/60000),ss=Math.floor(left/1000)%60;const R=54,C=2*Math.PI*R,f=total>0?1-left/total:0
  return <div className={'card rpomo'+(compact?' compact':'')}>
    <div className="row"><h3>⏱ پومودوروی مطالعه</h3><small>امروز: {fmtMin(todayMins)}</small></div>
    {!bookId&&<div className="chips">{pool.length===0?<small className="muted">اول یک کتاب اضافه کنید (تب «افزودن»).</small>:pool.map((b:Book)=><button key={b.id} className={bid===b.id?'on':''} onClick={()=>{if(!running){setBid(b.id);save({bid:b.id})}}}>{b.status==='reading'?'📖 ':'📚 '}{b.title}</button>)}</div>}
    <div className="rpring"><svg viewBox="0 0 130 130" width="150" height="150"><circle cx="65" cy="65" r={R} fill="none" stroke="#ffffff22" strokeWidth="10"/><circle cx="65" cy="65" r={R} fill="none" stroke={phase==='f'?'#ff9ed2':'#a8f0c0'} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${C*f} ${C}`} transform="rotate(-90 65 65)"/>
      <text x="65" y="64" textAnchor="middle" fill="#fff" fontSize="26" fontWeight="700">{fa(String(mm).padStart(2,'0')+':'+String(ss).padStart(2,'0'))}</text><text x="65" y="86" textAnchor="middle" fill="#ffffffaa" fontSize="11">{phase==='f'?'مطالعه':'استراحت'}</text></svg></div>
    {book&&<small className="muted rptit">{book.title}{book.readMin?' · '+fmtMin(book.readMin)+' مطالعه':''}</small>}
    {!running&&<div className="chips"><small>مطالعه:</small>{[15,25,45,60].map(m=><button key={m} className={fm===m?'on':''} onClick={()=>{setFm(m);if(phase==='f'){setLeftMs(m*60000);save({fm:m,leftMs:m*60000})}}}>{fa(m)}</button>)}<small>استراحت:</small>{[5,10,15].map(m=><button key={m} className={bm===m?'on':''} onClick={()=>{setBm(m);if(phase==='b'){setLeftMs(m*60000);save({bm:m,leftMs:m*60000})}}}>{fa(m)}</button>)}</div>}
    <div className="row" style={{justifyContent:'center'}}>{running?<button className="pbig" onClick={pause}>⏸ توقف</button>:<button className="pbig" disabled={!book} onClick={start}>▶ {left<total?'ادامه':'شروع'}</button>}
      <button onClick={reset}>↺</button>{phase==='f'&&(running||left<total)&&<button onClick={()=>complete(true)}>✔ پایان و ثبت</button>}{phase==='b'&&<button onClick={()=>switchTo('f',fm)}>⏭ رد کردن استراحت</button>}</div>
    {ask>0&&book&&<div className="rpask"><b>🎉 {fa(ask)} دقیقه مطالعه ثبت شد!</b><small>چند صفحه خواندی؟</small><Stepper value={pg} onChange={setPg} min={0} max={500} steps={[10,1]} unit="صفحه"/><QuickChips opts={['۵','۱۰','۲۰','۳۰','۵۰']} onPick={o=>setPg(+o.replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))))}/><div className="row" style={{justifyContent:'center'}}><button className="pbig" onClick={setPages}>ثبت صفحه‌ها</button><button onClick={()=>{setAsk(0);save({ask:0})}}>بعداً</button></div></div>}
  </div>}
