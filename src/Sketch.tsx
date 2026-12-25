import { useEffect, useRef, useState } from 'react'
import { inkDown, inkMove, inkUp, newSt } from './pen'
import { useS } from './store'
import { StickerBoard } from './stickers'
import Gauge from './Gauge'
import ScrapDeco from './ScrapDeco'
const COLS=['#2b2118','#6b3fa0','#c2185b','#1565c0','#2e7d32','#b8860b','#ffffff']
const PAPERS:[string,string][]=[['vintage','کاغذ قدیمی'],['lilac','یاسی و گل'],['night','شب ستاره‌دار'],['kraft','کرافت'],['cream','کرم'],['lined','دفتر خط‌دار'],['dots','نقطه‌ای']]
function InkLayer({k,active,col,size}:{k:string;active:boolean;col:string;size:number}){
  const{s,set}=useS();const ref=useRef<HTMLCanvasElement>(null);const st=useRef(newSt())
  useEffect(()=>{const c=ref.current;if(!c)return;const x=c.getContext('2d');if(!x)return;x.clearRect(0,0,c.width,c.height)
    const src=s.ink[k];if(src){const im=new Image();im.onload=()=>x.drawImage(im,0,0,c.width,c.height);im.src=src}},[k,s.ink[k]===undefined])
  const o=()=>({color:col,width:size*2.6,erase:col==='erase'});const end=(d:string)=>set(x=>({...x,ink:{...x.ink,[k]:d}}))
  return <canvas ref={ref} width={900} height={1200} className="inklayer" style={{pointerEvents:active?'auto':'none'}} onPointerDown={e=>inkDown(e,ref.current!,st.current,o())} onPointerMove={e=>inkMove(e,ref.current!,st.current,o())} onPointerUp={()=>inkUp(ref.current!,st.current,end)} onPointerCancel={()=>inkUp(ref.current!,st.current,end)}/>}
export default function Sketch({k}:{k:string}){
  const{s,set}=useS();const[mode,setMode]=useState<'draw'|'move'>('move');const[col,setCol]=useState(COLS[0]);const[size,setSize]=useState(3);const[open,setOpen]=useState(false)
  const paper=s.dayNotes['paper:'+k]||'vintage'
  const setPaper=(v:string)=>set(x=>({...x,dayNotes:{...x.dayNotes,['paper:'+k]:v}}))
  return <div className={'sketch scrap paper-'+paper}>
    {open&&<div className="sk-drawer"><div className="sk-row"><button className={mode==='draw'?'on':''} onClick={()=>setMode('draw')}>✍️ نوشتن و نقاشی</button><button className={mode==='move'?'on':''} onClick={()=>setMode('move')}>✋ جابه‌جایی استیکر و عکس</button></div>
      <div className="sk-papers">{PAPERS.map(([id,n])=><button key={id} className={'sk-pp pp-'+id+(paper===id?' on':'')} onClick={()=>setPaper(id)} title={n}><i/><small>{n}</small></button>)}</div>
      {mode==='draw'&&<div className="sk-row sk-pen">{COLS.map(c=><button key={c} className={'sk-col'+(col===c?' on':'')} style={{background:c}} onClick={()=>setCol(c)} aria-label={c}/>)}<button className={'sk-er'+(col==='erase'?' on':'')} onClick={()=>setCol('erase')}>🧽</button>
        <Gauge sm label="ضخامت قلم" icon="🖊" min={1} max={10} value={size} onChange={setSize}/>
        <button onClick={()=>{if(confirm('نوشته‌ها و نقاشی این صفحه پاک شود؟'))set(x=>{const n={...x.ink};delete n['sk:'+k];return{...x,ink:n}})}}>🗑 پاک‌کردن نقاشی</button></div>}
      <small className="sk-hint">استیکر، عکس و متن را از نوار پایین صفحه اضافه کن.</small></div>}
    <StickerBoard k={k} ratio="3/4" locked={mode==='draw'} tools={open} collage wrap={b=><div className="sk-stage"><ScrapDeco paper={paper}/>{b}<button className={'sk-fab'+(open?' on':'')} onClick={()=>setOpen(!open)} aria-label="tools" aria-expanded={open}>{open?'✕':'🎨'}</button>{mode==='draw'&&!open&&<button className="sk-fab sk-draw" onClick={()=>setMode('move')} aria-label="stop drawing">✋</button>}</div>} under={<InkLayer k={'sk:'+k} active={mode==='draw'} col={col} size={size}/>}/>
</div>}
