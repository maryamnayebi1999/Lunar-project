import { useEffect, useRef, useState } from 'react'
import Gauge from './Gauge'
import { useS } from './store'
import { inkDown, inkMove, inkUp, newSt } from './pen'
export default function Ink({k}:{k:string}){
  const{s,set}=useS();const ref=useRef<HTMLCanvasElement>(null);const st=useRef(newSt());const[col,setCol]=useState('#3b2a1a');const[w,setW]=useState(3)
  useEffect(()=>{const c=ref.current;if(!c)return;const x=c.getContext('2d');if(!x)return;x.clearRect(0,0,c.width,c.height)
    const src=s.ink[k];if(src){const im=new Image();im.onload=()=>x.drawImage(im,0,0,c.width,c.height);im.src=src}},[k])
  const o=()=>({color:col,width:w,erase:col==='erase'})
  const end=(d:string)=>set(x=>({...x,ink:{...x.ink,[k]:d}}))
  return <div><div className="row">✍️ {['#3b2a1a','#6b3fa0','#c2185b','#1565c0','#2e7d32'].map(c=><button key={c} className={col===c?'on':''} style={{background:c,width:38,minHeight:34}} onClick={()=>setCol(c)}/>)}
    <button className={col==='erase'?'on':''} onClick={()=>setCol('erase')}>🧽 پاک‌کن</button><Gauge sm label="ضخامت قلم" icon="🖊" min={1} max={8} value={w} onChange={setW}/>
    <button onClick={()=>{const c=ref.current!;c.getContext('2d')!.clearRect(0,0,c.width,c.height);set(x=>{const n={...x.ink};delete n[k];return{...x,ink:n}})}}>پاک‌کردن همه</button></div>
    <canvas ref={ref} width={1400} height={640} className="ink" onPointerDown={e=>inkDown(e,ref.current!,st.current,o())} onPointerMove={e=>inkMove(e,ref.current!,st.current,o())} onPointerUp={()=>inkUp(ref.current!,st.current,end)} onPointerCancel={()=>inkUp(ref.current!,st.current,end)}/></div>}
