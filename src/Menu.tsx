import { useState, CSSProperties } from 'react'
import { useS } from './store'
export type MenuItem={id:string;icon:string;title:string;group:string;color:string;kw?:string;run:()=>void}
export default function AllMenu({items,pins,setPins,recent,onClose,onRun}:{items:MenuItem[];pins:string[];setPins:(p:string[])=>void;recent:string[];onClose:()=>void;onRun:(i:MenuItem)=>void}){
  const{s}=useS();const[q,setQ]=useState('');const ql=q.trim().toLowerCase()
  const has=(...v:(string|undefined)[])=>v.some(x=>!!x&&x.toLowerCase().includes(ql))
  type R={k:string;icon:string;title:string;type:string;to:string}
  const found:R[]=ql.length<2?[]:[
    ...s.tasks.filter(t=>has(t.title,t.cat)).slice(0,5).map(t=>({k:'t'+t.id,icon:'📝',title:t.title,type:'کار',to:'calendar'})),
    ...s.journal.filter(j=>has(j.text,j.gratitude,j.memory,j.hard,...j.wins)).slice(0,4).map(j=>({k:'j'+j.id,icon:'📖',title:(j.text||j.gratitude||j.memory||j.hard||j.wins.find(Boolean)||'ژورنال').slice(0,48),type:'ژورنال '+j.date,to:'journal'})),
    ...s.books.filter(b=>has(b.title,b.author,b.notes,b.category)).slice(0,4).map(b=>({k:'b'+b.id,icon:'📚',title:b.title,type:'کتاب',to:'library'})),
    ...s.products.filter(p=>has(p.name,p.brand,p.notes,p.actives)).slice(0,4).map(p=>({k:'p'+p.id,icon:'🧴',title:p.name,type:'محصول',to:'beauty'})),
    ...s.media.filter(m=>has(m.title,m.genre,m.notes)).slice(0,4).map(m=>({k:'m'+m.id,icon:'🎬',title:m.title,type:m.kind==='series'?'سریال':'فیلم',to:'cinema'})),
    ...s.txs.filter(t=>has(t.note,t.cat)).slice(0,4).map(t=>({k:'x'+t.id,icon:'💰',title:t.cat+(t.note?' · '+t.note:''),type:'تراکنش '+t.date,to:'finance'})),
    ...s.goals.filter(g=>has(g.title)).slice(0,3).map(g=>({k:'g'+g.id,icon:'🎯',title:g.title,type:'هدف',to:'goals'})),
    ...s.habits.filter(h=>has(h.name)).slice(0,3).map(h=>({k:'h'+h.id,icon:h.emoji,title:h.name,type:'عادت',to:'habits'})),
    ...s.lists.filter(l=>has(l.title,...l.items.map(i=>i.text))).slice(0,3).map(l=>({k:'l'+l.id,icon:l.emoji,title:l.title,type:'لیست',to:'lists'}))]
  const list=items.filter(i=>(i.title+' '+(i.kw||'')).toLowerCase().includes(ql));const groups=Array.from(new Set(list.map(i=>i.group)))
  const pin=(id:string)=>{if(pins.includes(id))setPins(pins.filter(p=>p!==id));else if(pins.length>=5)alert('حداکثر ۵ میان‌بر در نوار پایین');else setPins([...pins,id])}
  let n=0
  const tile=(i:MenuItem)=><div key={i.id} className="mtile" style={{'--c':i.color,animationDelay:(n++)*16+'ms'} as CSSProperties}>
    <button className="mbtn" onClick={()=>onRun(i)}><span className="micon">{i.icon}</span><b>{i.title}</b></button>
    <button className={'mpin'+(pins.includes(i.id)?' on':'')} onClick={()=>pin(i.id)} aria-label="pin">{pins.includes(i.id)?'★':'☆'}</button></div>
  const rec=recent.map(id=>items.find(i=>i.id===id)).filter(Boolean) as MenuItem[]
  return <div className="allmenu" onClick={e=>{if(e.target===e.currentTarget)onClose()}}><div className="mpanel">
    <div className="mhead"><input autoFocus placeholder="🔍 جست‌وجوی بخش‌ها…" value={q} onChange={e=>setQ(e.target.value)}/><button onClick={onClose} aria-label="close">✕</button></div>
    {!q&&rec.length>0&&<section><h4>🕘 اخیراً</h4><div className="mgrid2">{rec.map(tile)}</div></section>}
    {groups.map(g=><section key={g}><h4>{g}</h4><div className="mgrid2">{list.filter(i=>i.group===g).map(tile)}</div></section>)}
    {found.length>0&&<section><h4>📌 نتایج در داده‌های شما</h4>{found.map(r=><button key={r.k} className="mres" onClick={()=>{const it=items.find(i=>i.id===r.to);if(it)onRun(it)}}><span>{r.icon}</span><b>{r.title}</b><small>{r.type}</small></button>)}</section>}
    {list.length===0&&found.length===0&&<p className="muted" style={{textAlign:'center'}}>چیزی پیدا نشد.</p>}
    <small className="muted">با ☆ هر بخش را به نوار پایین اضافه کنید (حداکثر ۵ مورد).</small></div></div>}
