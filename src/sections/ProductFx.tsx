import { useEffect, useRef, useState, CSSProperties } from 'react'
import { SerumTick } from '../Tickables'
import { Product } from '../store'
import { blip } from '../sound'
import { confetti } from '../ui'
import ProductArt from '../ProductArt'
type Kind='serum'|'cream'|'spray'|'foam'|'mask'|'lip'|'sun'|'other'
export const kindOf=(p:Product):Kind=>{const t=(p.name+' '+p.cat).toLowerCase()
  if(/سرم|serum|ampoule|آمپول|دراپر/.test(t))return'serum';if(/عطر|اسپری|spray|perfume|میست|mist|تونر|toner/.test(t))return'spray'
  if(/ضدآفتاب|ضد آفتاب|sun|spf/.test(t))return'sun';if(/کرم|cream|مرطوب|moistur|لوسیون|lotion|بالم|balm/.test(t))return'cream'
  if(/شوینده|فوم|foam|clean|ژل|gel|صابون|شامپو/.test(t))return'foam';if(/ماسک|mask/.test(t))return'mask';if(/رژ|lip|لب/.test(t))return'lip';return'other'}
const ICON:Record<Kind,string>={serum:'🧪',cream:'🫙',spray:'🧴',foam:'🧼',mask:'🧖‍♀️',lip:'💄',sun:'🧴',other:'🧴'}
const MSG:Record<Kind,string>={serum:'چند قطره روی پوست…',cream:'نرم و آرام ماساژ بده…',spray:'یک پوف سبک…',foam:'کف‌کن و آبکشی…',mask:'ده دقیقه آرامش…',lip:'یک لایهٔ رنگ…',sun:'کافی بزن، همه‌جا!',other:'استفاده…'}
export default function ProductFx({p,onUse,onClose}:{p:Product;onUse:()=>void;onClose:()=>void}){
  const kind=kindOf(p);const[phase,setPhase]=useState<'lift'|'use'|'done'>('lift');const[run,setRun]=useState(0);const used=useRef(false)
  useEffect(()=>{setPhase('lift');blip(520);const a=setTimeout(()=>{setPhase('use');blip(660)},950),b=setTimeout(()=>{setPhase('done');blip(880);setTimeout(()=>blip(1100),140);if(!used.current){used.current=true;onUse();confetti()}},3500);return()=>{clearTimeout(a);clearTimeout(b)}},[run])
  return <div className="pfx" onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
    <div className={'pstage ph-'+phase+' k-'+kind}><div className="pglow"/>
      <div className="pitem">{p.img?<img src={p.img} alt=""/>:<ProductArt kind={kind} size={190}/>}</div>
      {phase!=='lift'&&<div className="pfxp">{Array.from({length:14},(_,i)=><i key={i} style={{'--i':i,'--r':((i*37)%100)/100} as CSSProperties}/>)}</div>}
      {phase!=='lift'&&kind==='serum'&&<span className="phand">🤚</span>}
      {phase==='use'&&kind==='serum'&&<div className="pfxdrops"><SerumTick on={false} onToggle={()=>{}} size={96} auto/></div>}
      <div className="pname">{p.name}</div><small>{phase==='use'?MSG[kind]:phase==='lift'?'برمی‌داری…':''}</small>
      {phase==='done'&&<div className="pdone">✨ ثبت شد؛ پوستت می‌درخشد</div>}
      <div className="row" style={{justifyContent:'center'}}><button onClick={onClose}>{phase==='done'?'تمام':'✕ رد کردن'}</button>{phase==='done'&&<button onClick={()=>setRun(r=>r+1)}>↺ دوباره</button>}</div></div></div>}
