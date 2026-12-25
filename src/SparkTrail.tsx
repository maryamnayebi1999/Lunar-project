import { useEffect, useRef } from 'react'
type P={x:number;y:number;vx:number;vy:number;l:number;c:string;r:number}
export default function SparkTrail(){
  const cv=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{const c=cv.current;if(!c)return;const g=c.getContext('2d');if(!g)return
    if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
    const fit=()=>{c.width=window.innerWidth;c.height=window.innerHeight};fit();window.addEventListener('resize',fit)
    const ps:P[]=[];let raf=0,last=performance.now(),dn=false;const COL=['#ffe9a8','#ff9ed2','#7fe0ff','#c79bff','#fff']
    const add=(x:number,y:number,n:number,sp:number)=>{for(let i=0;i<n&&ps.length<160;i++){const a=Math.random()*6.283,v=sp*Math.random();ps.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-12,l:.7+Math.random()*.4,c:COL[Math.floor(Math.random()*COL.length)],r:2+Math.random()*3})}}
    const d=(e:PointerEvent)=>{dn=true;add(e.clientX,e.clientY,10,120)};const m=(e:PointerEvent)=>{if(dn||e.pointerType==='pen')add(e.clientX,e.clientY,2,40)};const u=()=>{dn=false}
    window.addEventListener('pointerdown',d,true);window.addEventListener('pointermove',m,true);window.addEventListener('pointerup',u,true);window.addEventListener('pointercancel',u,true)
    const fr=(now:number)=>{const dt=Math.min(.05,(now-last)/1000);last=now;g.clearRect(0,0,c.width,c.height)
      for(let i=ps.length-1;i>=0;i--){const p=ps[i];p.l-=dt;if(p.l<=0){ps.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=60*dt;const a=Math.min(1,p.l*1.6);g.globalAlpha=a;g.fillStyle=p.c;g.shadowColor=p.c;g.shadowBlur=8;g.beginPath();const r=p.r*a;g.moveTo(p.x,p.y-r*1.6);g.lineTo(p.x+r*.4,p.y-r*.4);g.lineTo(p.x+r*1.6,p.y);g.lineTo(p.x+r*.4,p.y+r*.4);g.lineTo(p.x,p.y+r*1.6);g.lineTo(p.x-r*.4,p.y+r*.4);g.lineTo(p.x-r*1.6,p.y);g.lineTo(p.x-r*.4,p.y-r*.4);g.closePath();g.fill()}
      g.globalAlpha=1;g.shadowBlur=0;raf=requestAnimationFrame(fr)}
    raf=requestAnimationFrame(fr)
    return()=>{cancelAnimationFrame(raf);window.removeEventListener('resize',fit);window.removeEventListener('pointerdown',d,true);window.removeEventListener('pointermove',m,true);window.removeEventListener('pointerup',u,true);window.removeEventListener('pointercancel',u,true)}},[])
  return <canvas ref={cv} className="sparkcv"/>}
