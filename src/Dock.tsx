import { useEffect, useRef, useState, ReactNode, PointerEvent as PE } from 'react'
import { Ico } from './Icons'
export type Pos='bc'|'bl'|'br'|'ml'|'mr'|'tl'|'tr'
export type Pref={min:boolean;pos:Pos}
const KEY='lunar-dock',POS:Pos[]=['bc','br','mr','tr','tl','ml','bl']
export const loadPref=():Pref=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(v&&typeof v.min==='boolean'&&POS.includes(v.pos))return v}catch{}return{min:false,pos:'bc'}}
const savePref=(p:Pref)=>{try{localStorage.setItem(KEY,JSON.stringify(p))}catch{}}
const NAMES:Record<Pos,string>={bc:'پایین وسط',br:'پایین راست',mr:'کنار راست',tr:'بالا راست',tl:'بالا چپ',ml:'کنار چپ',bl:'پایین چپ'}
function snap(x:number,y:number,w:number,h:number):Pos{const fx=x/w,fy=y/h
  if(fy>.28&&fy<.72){if(fx<.22)return'ml';if(fx>.78)return'mr'}
  if(fy<.3)return fx<.5?'tl':'tr'
  return fx<.33?'bl':fx>.67?'br':'bc'}
export default function Dock({children,auto,resetKey,onReserve}:{children:ReactNode;auto:boolean;resetKey:string;onReserve?:(r:{b:number;t:number;l:number;r:number})=>void}){
  const[pref,setPrefS]=useState<Pref>(loadPref);const[ex,setEx]=useState(false);const[dp,setDp]=useState<{x:number;y:number}|null>(null)
  const ref=useRef<HTMLDivElement>(null);const dr=useRef<{sx:number;sy:number;moved:boolean}|null>(null)
  const setPref=(p:Pref)=>{setPrefS(p);savePref(p)}
  useEffect(()=>{setEx(false)},[resetKey])
  const isMin=pref.min||(auto&&!ex)
  useEffect(()=>{const el=ref.current;const st=document.documentElement&&document.documentElement.style as CSSStyleDeclaration|undefined;if(!el||!st||!st.setProperty)return
    const m=()=>{const r=el.getBoundingClientRect();const side=pref.pos==='ml'||pref.pos==='mr';const bot=pref.pos[0]==='b';const top=pref.pos[0]==='t'
      const set=(k:string,v:number)=>st.setProperty(k,Math.round(v)+'px')
      const R={b:bot?(isMin?60:r.height+14):0,t:top?(isMin?60:r.height+14):0,l:side&&pref.pos==='ml'?(isMin?0:r.width+14):0,r:side&&pref.pos==='mr'?(isMin?0:r.width+14):0}
      set('--dock-b',R.b);set('--dock-t',R.t);set('--dock-l',R.l);set('--dock-r',R.r);onReserve?.(R)}
    m();const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(m):null;ro?.observe(el);window.addEventListener('resize',m);window.addEventListener('orientationchange',m)
    return()=>{ro?.disconnect();window.removeEventListener('resize',m);window.removeEventListener('orientationchange',m)}},[pref.pos,isMin,children===undefined])
  const cycle=()=>setPref({...pref,pos:POS[(POS.indexOf(pref.pos)+1)%POS.length]})
  const down=(e:PE)=>{dr.current={sx:e.clientX,sy:e.clientY,moved:false};(e.currentTarget as Element).setPointerCapture?.(e.pointerId)}
  const move=(e:PE)=>{const d=dr.current;if(!d)return;if(!d.moved&&Math.hypot(e.clientX-d.sx,e.clientY-d.sy)>10)d.moved=true;if(d.moved)setDp({x:e.clientX,y:e.clientY})}
  const up=(e:PE)=>{const d=dr.current;dr.current=null;if(d&&d.moved){setPref({...pref,pos:snap(e.clientX,e.clientY,window.innerWidth,window.innerHeight)});setDp(null)}else{setDp(null);if(pref.min)setPref({...pref,min:false});else setEx(true)}}
  return <div ref={ref} className={'dockw d-'+pref.pos+(isMin?' dk-min':'')+(dp?' dk-drag':'')} style={dp?{left:dp.x-24,top:dp.y-24,right:'auto',bottom:'auto',transform:'none'}:undefined}>
    {isMin?<button className="dkmini" aria-label="open menu bar" title="منوی پایین" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={()=>{dr.current=null;setDp(null)}}><Ico k="moon" size={28}/></button>
      :<nav className="dock" onClick={e=>{if(auto&&(e.target as HTMLElement).closest&&(e.target as HTMLElement).closest('button')&&!(e.target as HTMLElement).closest('.dkctl'))setEx(false)}}>{children}
        <span className="dksep" aria-hidden="true"/><button className="dkctl" aria-label="move menu bar" title={'جابه‌جایی نوار ('+NAMES[pref.pos]+')'} onClick={cycle}>⇄</button><button className="dkctl" aria-label="minimize menu bar" title="کوچک‌کردن" onClick={()=>{setEx(false);setPref({...pref,min:true})}}>⌄</button></nav>}</div>}
