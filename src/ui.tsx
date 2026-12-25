import { ReactNode } from 'react'
import { fa } from './jalali'
export function pj<T>(s:string|undefined,d:T):T{try{const v=JSON.parse(s??'');return v===null||typeof v!==typeof d||Array.isArray(v)!==Array.isArray(d)?d:v}catch{return d}}
export const okDate=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)
export const num=(s:string)=>Number(s.replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[,٬،\s]/g,''))||0
export const money=(n:number)=>fa(Math.round(n).toLocaleString('en-US'))
export function Ring({value,max,size=84,label,color='#ff9ed2'}:{value:number;max:number;size?:number;label?:string;color?:string}){
  const r=size/2-8,c=2*Math.PI*r,f=max>0?Math.min(1,Math.max(0,value/max)):0,m=size/2
  return <div className="ringbox"><svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
    <circle cx={m} cy={m} r={r} fill="none" stroke="#ffffff22" strokeWidth={9}/>
    <circle cx={m} cy={m} r={r} fill="none" stroke={color} strokeWidth={9} strokeLinecap="round" strokeDasharray={`${c*f} ${c}`} transform={`rotate(-90 ${m} ${m})`} style={{transition:'stroke-dasharray .6s'}}/>
    <text x={m} y={m+5} textAnchor="middle" fill="#fff" fontSize={size/5}>{fa(Math.round(f*100))}٪</text></svg>{label&&<small>{label}</small>}</div>}
export const Stat=({icon,label,value}:{icon:string;label:string;value:string})=><div className="stat"><span>{icon}</span><b>{value}</b><small>{label}</small></div>
export const Stats=({children}:{children:ReactNode})=><div className="stats">{children}</div>
export const Empty=({icon,text}:{icon:string;text:string})=><div className="empty"><div>{icon}</div><p>{text}</p></div>
export function Spark({data,max}:{data:number[];max:number}){
  return <div className="spark">{data.length?data.map((v,i)=><i key={i} style={{height:Math.max(6,Math.min(100,v/max*100))+'%'}} title={String(v)}/>):<small className="muted">—</small>}</div>}

export function confetti(){
  if(typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const cols=['#ff9ed2','#c79bff','#ffd29a','#a8f0c0','#8fd0ff','#fff']
  for(let i=0;i<48;i++){const e=document.createElement('i');e.className='confetti'
    e.style.cssText=`left:${Math.random()*100}vw;background:${cols[i%cols.length]};animation-delay:${Math.random()*.4}s;--dx:${Math.round(Math.random()*160-80)}px;--r:${Math.round(Math.random()*720)}deg`
    document.body.appendChild(e);setTimeout(()=>e.remove(),2600)}}

export function QuickChips({label,opts,onPick}:{label?:string;opts:string[];onPick:(o:string)=>void}){
  return <div className="qchips">{label&&<small className="muted">{label}</small>}{opts.map(o=><button type="button" key={o} onClick={()=>onPick(o)}>{o}</button>)}</div>}
export function Stepper({value,onChange,min=0,max=99999,steps=[10,1],unit}:{value:number;onChange:(v:number)=>void;min?:number;max?:number;steps?:number[];unit?:string}){
  const go=(d:number)=>onChange(Math.max(min,Math.min(max,value+d)))
  return <div className="stepper">{[...steps].sort((a,b)=>b-a).map(x=><button type="button" key={'m'+x} onClick={()=>go(-x)}>−{fa(x)}</button>)}<b>{fa(value)}{unit?' '+unit:''}</b>{[...steps].sort((a,b)=>a-b).map(x=><button type="button" key={'p'+x} onClick={()=>go(x)}>+{fa(x)}</button>)}</div>}
export function fileToDataURL(file:File,max=900,q=.82,type='image/jpeg'):Promise<string>{
  return new Promise((res,rej)=>{const r=new FileReader();r.onerror=()=>rej(new Error('read'));r.onload=()=>{const src=String(r.result);const im=new Image();im.onerror=()=>res(src);im.onload=()=>{try{const k=Math.min(1,max/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));const g=c.getContext('2d');if(!g){res(src);return}g.drawImage(im,0,0,c.width,c.height);res(c.toDataURL(type,q))}catch(e){res(src)}};im.src=src};r.readAsDataURL(file)})}
