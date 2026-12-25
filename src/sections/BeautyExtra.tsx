import { useEffect, useState } from 'react'
import { useS, uid, Product } from '../store'
import { todayIso, fa, faDate, dnOfIso, isoOf } from '../jalali'
import { Empty, confetti, num, money } from '../ui'
import { blip } from '../sound'
import { StickerBoard } from '../stickers'
const Stars=({v,on}:{v:number;on:(n:number)=>void})=><span className="stars">{[1,2,3,4,5].map(n=><button key={n} className={v>=n?'on':''} onClick={()=>on(v===n?0:n)}>★</button>)}</span>
export function SkinDiary(){
  const{s,set}=useS();const d=todayIso();const get=(iso:string)=>{try{return JSON.parse(s.dayNotes['skin:'+iso]||'{}')}catch{return{}}}
  const cur=get(d) as {h?:number;a?:number;g?:number;n?:string};const up=(p:object)=>set(x=>({...x,dayNotes:{...x.dayNotes,['skin:'+d]:JSON.stringify({...cur,...p})}}))
  const days=Array.from({length:14},(_,i)=>isoOf(dnOfIso(d)-13+i))
  return <div><div className="card"><h3>🪞 حال پوست امروز</h3>
    <div className="item">💧 آبرسانی <Stars v={cur.h||0} on={v=>up({h:v})}/></div><div className="item">🌋 جوش و التهاب <Stars v={cur.a||0} on={v=>up({a:v})}/></div><div className="item">✨ درخشش <Stars v={cur.g||0} on={v=>up({g:v})}/></div>
    <textarea placeholder="یادداشت پوست (چه محصولی زدم، چه حسی داشت…)" value={cur.n||''} onChange={e=>up({n:e.target.value})}/></div>
    <div className="card"><h3>۱۴ روز اخیر</h3><svg viewBox="0 0 300 100" width="100%" style={{direction:'ltr'}}>
      {([['h','#8fd0ff'],['g','#ffe9a8'],['a','#ff9aa8']] as const).map(([k,c])=>{const pts=days.map((x,i)=>({i,v:(get(x) as any)[k] as number|undefined})).filter(p=>p.v);return <g key={k}><path d={pts.map((p,j)=>(j?'L':'M')+(p.i*22+8)+' '+(90-(p.v!-1)*20)).join(' ')} fill="none" stroke={c} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"/>{pts.map(p=><circle key={p.i} cx={p.i*22+8} cy={90-(p.v!-1)*20} r={3} fill={c}/>)}</g>})}</svg>
      <small className="muted">آبی: آبرسانی · طلایی: درخشش · صورتی: جوش</small></div></div>}
export function FavTab({open}:{open:(id:string)=>void}){
  const{s,set}=useS();const l=s.products.filter(p=>p.fav)
  return <div>{l.length===0&&<Empty icon="💜" text="هنوز محصول مورد علاقه‌ای ندارید؛ در صفحهٔ هر محصول 💜 را بزنید."/>}
    <div className="shelf2">{l.map((p:Product)=><div className="card" key={p.id}><b>🌹 {p.name}</b><small className="muted">{p.brand}</small><div className="row"><button onClick={()=>open(p.id)}>باز کردن</button><button onClick={()=>set(x=>({...x,products:x.products.map(k=>k.id===p.id?{...k,fav:false}:k)}))}>💔</button></div></div>)}</div></div>}
export const Inspo=()=><div><small className="muted">مودبورد آرایش و پوست؛ عکس مدل دلخواه را بچسبانید و استیکر بگذارید.</small><StickerBoard k="beauty:inspo" ratio="4/3"/></div>
type W={id:string;t:string;d:boolean}
export function Wish(){
  const{s,set}=useS();const[t,setT]=useState('');const list:W[]=(()=>{try{return JSON.parse(s.dayNotes['bwish']||'[]')}catch{return[]}})()
  const save=(l:W[])=>set(x=>({...x,dayNotes:{...x.dayNotes,bwish:JSON.stringify(l)}}))
  return <div className="card"><h3>🛍 لیست خرید زیبایی</h3><div className="row"><input placeholder="مثلاً سرم ویتامین C" value={t} onChange={e=>setT(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&t.trim()){save([...list,{id:Math.random().toString(36).slice(2),t,d:false}]);setT('')}}} style={{flex:1}}/>
    <button onClick={()=>{if(t.trim()){save([...list,{id:Math.random().toString(36).slice(2),t,d:false}]);setT('')}}}>＋</button></div>
    {list.length===0&&<Empty icon="🛍" text="چیزی که می‌خواهید بخرید را اینجا بنویسید."/>}
    {list.map(w=><label key={w.id} className={'wchk'+(w.d?' done':'')}><input type="checkbox" checked={w.d} onChange={()=>save(list.map(k=>k.id===w.id?{...k,d:!k.d}:k))}/><span style={{flex:1}}>{w.t}</span><button onClick={e=>{e.preventDefault();save(list.filter(k=>k.id!==w.id))}}>✕</button></label>)}</div>}
export function Expiry(){
  const{s,set}=useS();const t0=dnOfIso(todayIso())
  const row=(p:Product)=>{const v=s.dayNotes['exp:'+p.id]||'';const left=v?dnOfIso(v)-t0:null;const col=left===null?'#ffffff55':left<0?'#ff4d6d':left<30?'#ffb347':'#a8f0c0'
    return <div className="item" key={p.id}><span style={{width:10,height:10,borderRadius:'50%',background:col,display:'inline-block'}}/><span style={{flex:1}}>{p.name}</span><input type="date" value={v} onChange={e=>set(x=>({...x,dayNotes:{...x.dayNotes,['exp:'+p.id]:e.target.value}}))}/>{left!==null&&<small>{left<0?'منقضی‌شده':fa(left)+' روز'}</small>}</div>}
  return <div className="card"><h3>⏳ تاریخ انقضای محصولات</h3>{s.products.length===0&&<Empty icon="🧴" text="اول محصولی اضافه کنید."/>}{[...s.products].sort((a,b)=>(s.dayNotes['exp:'+a.id]||'9').localeCompare(s.dayNotes['exp:'+b.id]||'9')).map(row)}
    <small className="muted">قرمز: منقضی · نارنجی: کمتر از ۳۰ روز · سبز: مطمئن</small></div>}
export function MaskTimer(){
  const[end,setEnd]=useState<number|null>(null);const[tot,setTot]=useState(10*60);const[,tick]=useState(0)
  const rem=end?Math.max(0,Math.ceil((end-Date.now())/1000)):tot
  useEffect(()=>{if(!end)return;const i=setInterval(()=>{tick(v=>v+1);if(Date.now()>=end){setEnd(null);blip(660);setTimeout(()=>blip(880),200);try{navigator.vibrate?.([200,100,200])}catch{}confetti()}},300);return()=>clearInterval(i)},[end])
  const f=end?rem/tot:1
  return <div className="card" style={{textAlign:'center'}}><h3>🕯️ تایمر ماسک و درمان</h3>
    <div className="candle"><div className="flame" style={{opacity:end?1:.45}}/><div className="wax" style={{height:30+f*70}}/></div>
    <div className="big">{fa(String(Math.floor(rem/60)).padStart(2,'0'))}:{fa(String(rem%60).padStart(2,'0'))}</div>
    <div className="chips" style={{justifyContent:'center'}}>{[5,10,15,20,30].map(m=><button key={m} className={tot===m*60?'on':''} onClick={()=>{if(!end)setTot(m*60)}}>{fa(m)} دقیقه</button>)}</div>
    <button className="pbig" onClick={()=>setEnd(end?null:Date.now()+tot*1000)}>{end?'⏹ توقف':'🕯️ روشن کردن شمع'}</button></div>}

export type RB={open:string;days:number;price:number;store:string;n:number}
export const rbOf=(dn:Record<string,string>,id:string):RB=>{try{return{open:'',days:60,price:0,store:'',n:0,...JSON.parse(dn['rb:'+id]||'{}')}}catch{return{open:'',days:60,price:0,store:'',n:0}}}
export function Reorder(){
  const{s,set}=useS();const today=todayIso();const t0=dnOfIso(today);const[ed,setEd]=useState<string|null>(null)
  const save=(id:string,p:Partial<RB>)=>set(x=>({...x,dayNotes:{...x.dayNotes,['rb:'+id]:JSON.stringify({...rbOf(x.dayNotes,id),...p})}}))
  const left=(r:RB)=>r.open?r.days-(t0-dnOfIso(r.open)):null
  const rows=s.products.map(p=>({p,r:rbOf(s.dayNotes,p.id)})).sort((a,b)=>(left(a.r)??9999)-(left(b.r)??9999))
  const spent=s.products.reduce((a,p)=>{const r=rbOf(s.dayNotes,p.id);return a+r.price*r.n},0)
  const wishAdd=(name:string)=>set(x=>{let l:{id:string;t:string;d:boolean}[]=[];try{l=JSON.parse(x.dayNotes['bwish']||'[]')}catch{}if(l.some(w=>w.t===name&&!w.d))return x;return{...x,dayNotes:{...x.dayNotes,bwish:JSON.stringify([...l,{id:uid(),t:name,d:false}])}}})
  const bought=(p:Product,r:RB)=>{const v=prompt('قیمت خرید (تومان) — اختیاری',r.price?String(r.price):'');if(v===null)return;const price=num(v)||r.price
    set(x=>({...x,dayNotes:{...x.dayNotes,['rb:'+p.id]:JSON.stringify({...r,open:today,n:r.n+1,price})},txs:price>0?[...x.txs,{id:uid(),date:today,type:'out' as const,amount:price,cat:'زیبایی',note:p.name}]:x.txs}));confetti()}
  const remind=(p:Product,r:RB)=>{if(!r.open)return alert('اول تاریخ شروع استفاده را تنظیم کنید');const d=dnOfIso(r.open)+r.days-3;const iso=isoOf(Math.max(d,t0))
    set(x=>({...x,reminders:[...x.reminders,{id:uid(),title:'تمدید خرید: '+p.name,date:iso,time:'10:00',on:true,kind:'general'}]}));alert('یادآور برای '+faDate(iso)+' ساعت ۱۰:۰۰ ساخته شد')}
  return <div>
    {s.products.length===0&&<Empty icon="🔄" text="اول از تب «افزودن» محصول اضافه کنید."/>}
    {s.products.length>0&&<div className="card"><b>🔄 تمدید خرید</b><div><small className="muted">برای هر محصول مشخص کنید از کی شروع به مصرفش کرده‌اید و معمولاً چند روز دوام می‌آورد؛ اپ زمان خرید مجدد را یادآوری می‌کند. جمع هزینهٔ خریدهای ثبت‌شده: {money(spent)} تومان</small></div></div>}
    {rows.map(({p,r})=>{const l=left(r);const pct=l===null?0:Math.max(0,Math.min(100,l/r.days*100));const col=l===null?'#ffffff55':l<=0?'#ff4d6d':l<=7?'#ffb347':'#a8f0c0'
      return <div className="card" key={p.id}><div className="row" style={{flexWrap:'nowrap'}}><span className="txe">{l!==null&&l<=0?'🚨':l!==null&&l<=7?'⏰':'🧴'}</span><div style={{flex:1}}><b>{p.name}</b><div><small className="muted">{l===null?'تاریخ شروع تنظیم نشده':l<=0?'تمام شده؛ وقت خرید است':fa(l)+' روز تا اتمام'}{r.n>0?' · '+fa(r.n)+' بار خریده‌اید':''}</small></div></div></div>
        <div className="pbar"><i style={{width:pct+'%',background:col}}/></div>
        <div className="row"><button onClick={()=>bought(p,r)}>✅ خریدم</button><button onClick={()=>wishAdd(p.name)}>🛍 به لیست خرید</button><button onClick={()=>remind(p,r)}>🔔 یادآور</button><button onClick={()=>setEd(ed===p.id?null:p.id)}>⚙️</button>{r.store.startsWith('http')&&<a className="btn" href={r.store} target="_blank" rel="noopener noreferrer">🔗 فروشگاه</a>}</div>
        {ed===p.id&&<div><label>شروع استفاده<input type="date" value={r.open} onChange={e=>save(p.id,{open:e.target.value})}/></label><label>دوام (روز)<input inputMode="numeric" style={{width:90}} value={r.days} onChange={e=>save(p.id,{days:Math.max(1,num(e.target.value)||60)})}/></label>
          <label>قیمت (تومان)<input inputMode="numeric" value={r.price||''} onChange={e=>save(p.id,{price:num(e.target.value)})}/></label><input placeholder="فروشگاه یا لینک خرید (https://…)" value={r.store} onChange={e=>save(p.id,{store:e.target.value})}/></div>}</div>})}</div>}
