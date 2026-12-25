import { useEffect, useRef, useState, PointerEvent as PE, CSSProperties } from 'react'
import { fa } from './jalali'
const START=150,SWEEP=240,CX=100,CY=100,R=78
export type Tone='good'|'warn'|'calm'
const TONES:Record<Tone,[string,string]>={good:['#f08aa8','#4cc59a'],warn:['#6fd3a8','#e0456f'],calm:['#8f66c8','#ff9ed2']}
const hex=(c:string)=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16))
const mix=(a:string,b:string,t:number)=>{const x=hex(a),y=hex(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('')}
const pt=(deg:number,r:number)=>[CX+r*Math.cos(deg*Math.PI/180),CY+r*Math.sin(deg*Math.PI/180)]
type P={value:number;min?:number;max:number;step?:number;fine?:number;onChange:(n:number)=>void;label:string;icon?:string;words?:string[];tone?:Tone;sm?:boolean}
export default function Gauge({value:v0,min=0,max,step=1,fine,onChange,label,icon,words,tone='calm',sm}:P){
  const ref=useRef<SVGSVGElement>(null);const[boot,setBoot]=useState<0|1|2>(0);const[bump,setBump]=useState(0);const[drag,setDrag]=useState(false);const first=useRef(true)
  const[c1,c2]=TONES[tone]
  useEffect(()=>{const a=window.setTimeout(()=>setBoot(1),60),b=window.setTimeout(()=>setBoot(2),900);return()=>{window.clearTimeout(a);window.clearTimeout(b)}},[])
  const value=Math.max(min,Math.min(max,v0))
  useEffect(()=>{if(first.current){first.current=false;return}setBump(n=>n+1)},[value])
  const span=max-min||1;const fb=fine||step;const shown=boot===0?min:boot===1?max:value
  const t=(shown-min)/span;const tv=(value-min)/span;const ang=START+t*SWEEP;const col=mix(c1,c2,tv);const C=2*Math.PI*R,L=C*SWEEP/360
  const set=(n:number)=>{const v=Math.max(min,Math.min(max,n));if(v!==value)onChange(v)}
  const fromPtr=(e:PE)=>{const r=ref.current?.getBoundingClientRect();if(!r)return;const dx=e.clientX-(r.left+r.width*CX/200),dy=e.clientY-(r.top+r.height*CY/200)
    let rel=((Math.atan2(dy,dx)*180/Math.PI)-START+720)%360;if(rel>SWEEP)rel=rel>SWEEP+(360-SWEEP)/2?0:SWEEP
    set(min+Math.round((rel/SWEEP*span)/step)*step)}
  const n=Math.max(1,Math.min(12,Math.round(span/step)));const ticks=Array.from({length:n+1},(_,i)=>Math.round(min+i*span/n))
  const arcP={cx:CX,cy:CY,r:R,fill:'none',transform:`rotate(${START} ${CX} ${CY})`}
  return <div className={'gauge'+(sm?' sm':'')+(drag?' drag':'')} style={{'--gc':col} as CSSProperties}>
    <div className="glabel">{icon&&<span>{icon}</span>}{label}</div>
    <svg ref={ref} viewBox="0 0 200 160" className="gsvg" role="slider" aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value}
      onPointerDown={e=>{setDrag(true);(e.currentTarget as Element).setPointerCapture?.(e.pointerId);fromPtr(e)}} onPointerMove={e=>{if(drag)fromPtr(e)}} onPointerUp={()=>setDrag(false)} onPointerCancel={()=>setDrag(false)}>
      <circle {...arcP} className="gglow" stroke={col} strokeWidth="22" strokeDasharray={`${L*t} ${C}`}/>
      <circle {...arcP} className="gtrack" strokeWidth="12" strokeLinecap="round" strokeDasharray={`${L} ${C}`}/>
      <circle {...arcP} className="garc" stroke={col} strokeWidth="12" strokeLinecap="round" strokeDasharray={`${Math.max(.01,L*t)} ${C}`}/>
      {ticks.map((v,i)=>{const a=START+(i/n)*SWEEP;const[x1,y1]=pt(a,R-11),[x2,y2]=pt(a,R-17),[tx,ty]=pt(a,R-29);const on=v<=shown;const cur=Math.abs(v-value)<=span/n/2
        return <g key={i}><line className={on?'gtick on':'gtick'} x1={x1} y1={y1} x2={x2} y2={y2} stroke={on?mix(c1,c2,i/n):undefined} strokeLinecap="round"/>
          <text className={cur?'gtx cur':'gtx'} x={tx} y={ty+3} textAnchor="middle" fontSize="9" fill={cur?col:undefined}>{fa(v)}</text></g>})}
      <g className="gneedle" style={{transform:`rotate(${ang}deg)`,transformOrigin:`${CX}px ${CY}px`}}><g key={bump} className="gwob" style={{transformOrigin:`${CX}px ${CY}px`}}>
        <polygon points={`${CX-10},${CY-3} ${CX+R-20},${CY-1} ${CX+R-20},${CY+1} ${CX-10},${CY+3}`} fill={col}/><circle cx={CX+R-20} cy={CY} r="2.6" fill={col}/></g></g>
      <circle className="ghub" cx={CX} cy={CY} r="9" stroke={col} strokeWidth="3.5"/><circle cx={CX} cy={CY} r="3" fill={col}/>
      <text key={'n'+bump} className="gnum" x={CX} y={CY+42} textAnchor="middle" fontSize={String(value).length>2?22:26}>{fa(value)}</text>
      {words&&<text x={CX} y={CY+58} textAnchor="middle" fontSize="11" fill={col} fontWeight="700">{words[value-min]??''}</text>}
    </svg>
    <div className="gbtn"><button onClick={()=>set(value-fb)} aria-label="-">−</button><button onClick={()=>set(value+fb)} aria-label="+">＋</button></div></div>}
export function VolumeGauge({init,onChange}:{init:number;onChange:(v:number)=>void}){
  const[v,setV]=useState(Math.round(init*100))
  return <Gauge sm label="بلندی صدا" icon="🔊" min={0} max={100} step={5} value={v} onChange={n=>{setV(n);onChange(n/100)}}/>}
