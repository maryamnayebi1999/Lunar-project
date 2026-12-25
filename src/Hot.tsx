import { PointerEvent as PE, RefObject, useRef } from 'react'
import { useS, Box } from './store'
export default function Hot({id,box,label,edit,cls,onClick,roomRef,fx}:{id:string;box:Box;label:string;edit:boolean;cls:string;onClick:()=>void;roomRef:RefObject<HTMLDivElement>;fx?:(x:number,y:number)=>void}){
  const{set}=useS();const drag=useRef<{m:'move'|'size';px:number;py:number;b:Box}|null>(null)
  const b=box
  const down=(e:PE,m:'move'|'size')=>{if(!edit)return;e.stopPropagation();(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);drag.current={m,px:e.clientX,py:e.clientY,b}}
  const move=(e:PE)=>{const d=drag.current;if(!d||!roomRef.current)return;const r=roomRef.current.getBoundingClientRect()
    const dx=(e.clientX-d.px)/r.width*100,dy=(e.clientY-d.py)/r.height*100
    const nb:Box=d.m==='move'?{...d.b,x:d.b.x+dx,y:d.b.y+dy}:{...d.b,w:Math.max(2,d.b.w+dx),h:Math.max(2,d.b.h+dy)}
    set(x=>({...x,hot:{...x.hot,[id]:nb}}))}
  const up=()=>{drag.current=null}
  return <button className={cls+(edit?' edit':'')} aria-label={label} style={{left:b.x+'%',top:b.y+'%',width:b.w+'%',height:b.h+'%'}}
    onClick={e=>{if(edit)return;const r=roomRef.current;if(fx&&r){const bb=r.getBoundingClientRect();fx((e.clientX-bb.left)/bb.width*100,(e.clientY-bb.top)/bb.height*100)}onClick()}} onPointerDown={e=>down(e,'move')} onPointerMove={move} onPointerUp={up}>
    <span>{label}</span>{edit&&<i className="hnd" onPointerDown={e=>down(e,'size')} onPointerMove={move} onPointerUp={up}/>}</button>}
