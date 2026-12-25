import { useEffect, useRef, useState, CSSProperties } from 'react'
import { blip } from './sound'
import { confetti } from './ui'
import { fa } from './jalali'
function useBump(){const[n,setN]=useState(0);const[on,setOn]=useState(false);const t=useRef(0)
  useEffect(()=>()=>window.clearTimeout(t.current),[])
  return{n,on,fire:()=>{setN(x=>x+1);setOn(true);window.clearTimeout(t.current);t.current=window.setTimeout(()=>setOn(false),1200)}}}
const Spark=({k,c}:{k:number;c:string})=><g className="tsp" key={k}>{Array.from({length:8},(_,i)=><circle key={i} r="1.8" fill={c} style={{'--a':i*45+'deg'} as CSSProperties}/>)}</g>
export function WaterGlass({count,goal=8,onSet,size=110}:{count:number;goal?:number;onSet:(n:number)=>void;size?:number}){
  const b=useBump();const id=useRef('wg'+Math.random().toString(36).slice(2,7)).current
  const lvl=Math.max(0,Math.min(1,count/goal));const sy=22+(1-lvl)*112
  const add=()=>{b.fire();blip(480+count*45);onSet(Math.min(12,count+1));if(count+1===goal){window.setTimeout(()=>{blip(1040);confetti()},500)}}
  return <div className={'wg'+(b.on?' pour':'')+(count>=goal?' full':'')} style={{width:size}}>
    <button className="wgb" onClick={add} aria-label="add glass"><svg viewBox="0 0 120 150" style={{'--sy':sy+'px'} as CSSProperties}>
      <defs><clipPath id={id}><path d="M22 14 H98 L90 132 Q89 140 80 140 H40 Q31 140 30 132 Z"/></clipPath>
        <linearGradient id={id+'g'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fe3ff"/><stop offset="1" stopColor="#3a7bff"/></linearGradient></defs>
      <path d="M22 14 H98 L90 132 Q89 140 80 140 H40 Q31 140 30 132 Z" fill="#ffffff14"/>
      <g clipPath={`url(#${id})`}><g className="wgliq" style={{transform:`translateY(${(1-lvl)*112}px)`}}>
        <rect x="0" y="26" width="120" height="130" fill={`url(#${id}g)`} opacity=".92"/>
        <path className="wgw1" d="M-120 24 q15 -8 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 V40 H-120Z" fill="#b9ecff" opacity=".75"/>
        <path className="wgw2" d="M-120 26 q15 7 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 V40 H-120Z" fill="#5fb6ff" opacity=".6"/>
        {[0,1,2,3].map(i=><circle key={i} className="wgbub" cx={42+i*13} cy="130" r={2+i%2} style={{animationDelay:i*.7+'s'}}/>)}</g></g>
      <path d="M22 14 H98 L90 132 Q89 140 80 140 H40 Q31 140 30 132 Z" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="3"/>
      <path d="M32 24 L37 120" stroke="#fff" strokeOpacity=".5" strokeWidth="4" strokeLinecap="round"/>
      {b.on&&<g key={b.n}><circle className="wgdrop" cx="60" cy="0" r="6" fill="#bfeeff"/><ellipse className="wgrip" cx="60" cy={sy} rx="10" ry="3" fill="none" stroke="#fff" strokeWidth="2"/></g>}
      {count>=goal&&<Spark k={b.n} c="#ffe9a8"/>}</svg>
      <b className="wgn">{fa(count)}</b></button>
    <div className="wgdots">{Array.from({length:goal},(_,i)=><button key={i} className={i<count?'on':''} aria-label={'glass '+(i+1)} onClick={()=>{blip(500+i*35);b.fire();onSet(count===i+1?i:i+1)}}/>)}</div>
    <div className="row" style={{justifyContent:'center'}}><button onClick={()=>onSet(Math.max(0,count-1))}>−</button><small>از {fa(goal)} لیوان{count>=goal?' 🎉':''}</small><button onClick={add}>＋</button></div></div>}
export function PillTick({on,onToggle,size=58}:{on:boolean;onToggle:()=>void;size?:number}){
  const b=useBump()
  return <button className={'pill'+(on?' on':'')+(b.on?' pop':'')} style={{width:size,height:size}} aria-pressed={on} aria-label="pill" onClick={()=>{b.fire();blip(on?420:680);if(!on)window.setTimeout(()=>blip(980),380);onToggle()}}>
    <svg viewBox="0 0 64 64"><g className="pbob"><g transform="rotate(-40 32 32)">
      <g className="ph a"><path d="M22 20 H32 V44 H22 A12 12 0 0 1 22 20Z" fill={on?'#5fd3a0':'#ff8fb8'}/><path d="M14 27 Q16 22 22 22" stroke="#fff" strokeOpacity=".6" strokeWidth="2" fill="none" strokeLinecap="round"/></g>
      <g className="ph b"><path d="M32 20 H42 A12 12 0 0 1 42 44 H32Z" fill={on?'#d5f7e6':'#fff'}/><path d="M36 25 H42" stroke="#fff" strokeOpacity=".9" strokeWidth="2" strokeLinecap="round"/></g></g></g>
      {on&&<path className="pchk" d="M22 34 l8 8 15 -17" fill="none" stroke="#1d8a5c" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>}
      {b.on&&<g transform="translate(32 32)"><Spark k={b.n} c={on?'#7be0b0':'#ff8fb8'}/></g>}</svg></button>}
export function SerumTick({on,onToggle,size=64,auto}:{on:boolean;onToggle:()=>void;size?:number;auto?:boolean}){
  const b=useBump();const[tick,setTick]=useState(0)
  useEffect(()=>{if(!auto)return;const i=window.setInterval(()=>{b.fire();setTick(x=>x+1)},1500);b.fire();return()=>window.clearInterval(i)},[auto])
  const pop=b.on||!!auto&&tick>=0&&b.on
  return <button className={'srm'+(on?' on':'')+(pop?' pop':'')} style={{width:size,height:size*1.25}} aria-pressed={on} aria-label="serum" onClick={()=>{b.fire();blip(on?420:560);if(!on){window.setTimeout(()=>blip(760),520);window.setTimeout(()=>blip(1040),700)}onToggle()}}>
    <svg viewBox="0 0 64 80"><defs><linearGradient id="srg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ffd9a8"/><stop offset="1" stopColor="#ff9a4d"/></linearGradient>
      <linearGradient id="srb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff9ec4"/><stop offset="1" stopColor="#e0558f"/></linearGradient></defs>
      <g className="srbulb"><path d="M24 22 Q22 4 32 4 Q42 4 40 22Z" fill="url(#srb)"/><path d="M27 8 Q29 6 31 7" stroke="#fff" strokeOpacity=".7" strokeWidth="2" fill="none" strokeLinecap="round"/></g>
      <rect x="22" y="22" width="20" height="7" rx="2" fill="#e8c26a"/><rect x="22" y="22" width="20" height="2.4" rx="1" fill="#fff" opacity=".5"/>
      <path d="M26 29 H38 V50 Q38 58 32 62 Q26 58 26 50Z" fill="#ffffff22" stroke="#fff" strokeOpacity=".8" strokeWidth="1.6"/>
      <path d="M28 40 H36 V50 Q36 56 32 59 Q28 56 28 50Z" fill="url(#srg)" opacity=".95"/>
      <ellipse className="srpud" cx="32" cy="74" rx="15" ry="4" fill={on?'url(#srg)':'none'} stroke="#ffcf99" strokeWidth="1.4" strokeDasharray={on?'0':'3 3'}/>
      {pop&&<g key={b.n}><circle className="srdrop" cx="32" cy="62" r="3.6" fill="#ffb86b"/><ellipse className="srrip" cx="32" cy="74" rx="6" ry="2" fill="none" stroke="#ffd9a8" strokeWidth="1.6"/></g>}
      {on&&<path className="pchk" d="M24 74 l6 5 11 -12" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" transform="translate(0 -6) scale(1)"/>}
      {pop&&on&&<g transform="translate(32 72)"><Spark k={b.n} c="#ffd9a8"/></g>}</svg></button>}
export function TickBox({on,onToggle,size=30}:{on:boolean;onToggle:()=>void;size?:number}){
  const b=useBump()
  return <button className={'tbx'+(on?' on':'')+(b.on?' pop':'')} style={{width:size,height:size}} role="checkbox" aria-checked={on} onClick={()=>{b.fire();blip(on?420:760);onToggle()}}>
    <svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" className="tbc"/>{on&&<path className="pchk" d="M9 17 l5 5 9 -11" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"/>}
      {b.on&&on&&<g transform="translate(16 16)"><Spark k={b.n} c="#ffe9a8"/></g>}</svg></button>}
