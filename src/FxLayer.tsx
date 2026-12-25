import { useEffect, useRef } from 'react'
import { onFx, fxMode } from './fx'
type P={x:number;y:number;vx:number;vy:number;l:number;m:number;c:string;r:number;g:number;k:'d'|'c'|'s'|'o'|'f';rot:number;vr:number}
type R={x:number;y:number;t:number;col:string;mx:number;d:number}
type Rk={x:number;y:number;vy:number;ty:number;d:number;col:string}
const PAL=['#ffe9a8','#ff9ed2','#7fe0ff','#c79bff','#a8f0c0','#ffffff','#ffb347']
export default function FxLayer(){
  const cv=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{const c=cv.current;if(!c)return;const ctx=c.getContext('2d');if(!ctx)return;const g:CanvasRenderingContext2D=ctx
    let W=window.innerWidth,H=window.innerHeight;const fit=()=>{W=window.innerWidth;H=window.innerHeight;c.width=W;c.height=H};fit();window.addEventListener('resize',fit)
    const ps:P[]=[],rings:R[]=[],rk:Rk[]=[],beams:{x:number;t:number}[]=[];let flash=0,fcol='#ffffff',raf=0,running=false,last=0,tgx=0,tgy=70
    const mul=()=>{const rm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;return fxMode()==='low'||rm?.4:1}
    const P_=(o:Partial<P>&{x:number;y:number}):P=>({vx:0,vy:0,l:1,m:1,c:'#fff',r:2,g:0,k:'d',rot:0,vr:0,...o})
    const sparks=(x:number,y:number,n:number,sp:number,gr:number,l:number)=>{for(let i=0;i<Math.round(n*mul());i++){const a=Math.random()*6.283,v=sp*(.3+Math.random()*.7);const col=PAL[Math.floor(Math.random()*PAL.length)];ps.push(P_({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:l*(.7+Math.random()*.5),m:l,c:col,r:1.5+Math.random()*2,g:gr}))}}
    const explode=(x:number,y:number,col:string)=>{const n=Math.round(64*mul());for(let i=0;i<n;i++){const a=i/n*6.283+Math.random()*.1,v=110+Math.random()*150;ps.push(P_({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1.3,m:1.3,c:i%5===0?'#fff':col,r:2+Math.random()*1.5,g:130}))}
      sparks(x,y,18,90,60,1.6);rings.push({x,y,t:0,col,mx:80,d:0})}
    const fire=(n:number)=>{for(let i=0;i<Math.max(1,Math.round(n*mul()));i++){const x=W*(.12+.76*Math.random()),ty=H*(.12+.3*Math.random());rk.push({x,y:H,vy:-(H-ty)/.8,ty,d:i*.32,col:PAL[Math.floor(Math.random()*6)]})}}
    const run=(cmd:{t:string;x:number;y:number}):void=>{const{t,x,y}=cmd
      if(t==='coins'){for(let i=0;i<Math.round(16*mul());i++)ps.push(P_({x,y,vx:(Math.random()-.5)*340,vy:-(260+Math.random()*340),l:1.5,m:1.5,r:8+Math.random()*3,g:950,k:'c',rot:Math.random()*6,vr:6+Math.random()*10}))}
      else if(t==='stars'){for(let i=0;i<Math.round(22*mul());i++){const a=i/22*6.283,v=120+Math.random()*140;ps.push(P_({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:.9,m:.9,c:PAL[i%PAL.length],r:5+Math.random()*4,g:60,k:'s',rot:Math.random()*3,vr:4}))}}
      else if(t==='orbs'){tgx=W/2;tgy=70;for(let i=0;i<Math.round(10*mul());i++){const a=Math.random()*6.283,v=100+Math.random()*180;ps.push(P_({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:2.2,m:2.2,c:i%2?'#ffe9a8':'#c79bff',r:4+Math.random()*3,k:'o'}))}}
      else if(t==='ring'){rings.push({x,y,t:0,col:'#ffe9a8',mx:120,d:0},{x,y,t:0,col:'#ff9ed2',mx:180,d:.12});sparks(x,y,20,220,200,.9)}
      else if(t==='fireworks')fire(5)
      else if(t==='flash'){flash=.8;fcol='#ffffff'}
      else if(t==='shake'){const a=document.querySelector('.app');if(a){a.classList.remove('fx-shake');void (a as HTMLElement).offsetWidth;a.classList.add('fx-shake');window.setTimeout(()=>a.classList.remove('fx-shake'),500)}}
      else if(t==='victory'){flash=.7;fcol='#ffe9a8';fire(6);for(let i=0;i<Math.round(80*mul());i++)ps.push(P_({x:Math.random()*W,y:-20-Math.random()*H*.4,vx:(Math.random()-.5)*60,vy:80+Math.random()*120,l:4,m:4,c:PAL[i%PAL.length],r:5+Math.random()*4,k:'f',rot:Math.random()*6,vr:(Math.random()-.5)*10,g:20}))}
      else if(t==='levelup'){flash=1;fcol='#ffe9a8';run({t:'shake',x,y});for(let i=0;i<3;i++)rings.push({x:W/2,y:H*.45,t:0,col:i%2?'#ff9ed2':'#ffe9a8',mx:Math.max(W,H)*.6,d:i*.18});fire(6);for(let i=0;i<Math.round(7*mul());i++)beams.push({x:W*(.08+.84*i/7),t:-i*.08});sparks(W/2,H*.45,60,380,200,1.4)}
      if(!running){running=true;last=performance.now();raf=requestAnimationFrame(frame)}}
    const off=onFx(run)
    const star=(x:number,y:number,r:number,rot:number)=>{g.beginPath();for(let i=0;i<8;i++){const a=rot+i*Math.PI/4,rr=i%2?r*.4:r*1.5;const px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr;i?g.lineTo(px,py):g.moveTo(px,py)}g.closePath();g.fill()}
    function frame(now:number){const dt=Math.min(.05,(now-last)/1000);last=now;g.clearRect(0,0,W,H)
      for(let i=rk.length-1;i>=0;i--){const r=rk[i];if(r.d>0){r.d-=dt;continue}r.y+=r.vy*dt;g.globalCompositeOperation='lighter';g.fillStyle=r.col;g.beginPath();g.arc(r.x,r.y,3,0,7);g.fill();ps.push(P_({x:r.x,y:r.y,vx:(Math.random()-.5)*20,vy:30,l:.4,m:.4,c:'#ffe9a8',r:1.6}));if(r.y<=r.ty){explode(r.x,r.y,r.col);rk.splice(i,1)}}
      for(let i=beams.length-1;i>=0;i--){const b=beams[i];b.t+=dt;if(b.t<0)continue;if(b.t>1.3){beams.splice(i,1);continue}const a=Math.sin(Math.min(1,b.t/1.3)*Math.PI);const gr=g.createLinearGradient(0,H,0,0);gr.addColorStop(0,`rgba(255,233,168,${.5*a})`);gr.addColorStop(1,'rgba(255,233,168,0)');g.globalCompositeOperation='lighter';g.fillStyle=gr;g.fillRect(b.x-14*a,0,28*a,H)}
      for(let i=rings.length-1;i>=0;i--){const r=rings[i];if(r.d>0){r.d-=dt;continue}r.t+=dt;const f=r.t/.8;if(f>=1){rings.splice(i,1);continue}g.globalCompositeOperation='lighter';g.globalAlpha=1-f;g.strokeStyle=r.col;g.lineWidth=6*(1-f)+1;g.beginPath();g.arc(r.x,r.y,r.mx*(1-Math.pow(1-f,3)),0,7);g.stroke();g.globalAlpha=1}
      for(let i=ps.length-1;i>=0;i--){const p=ps[i];p.l-=dt;if(p.l<=0){ps.splice(i,1);continue}
        if(p.k==='o'){const dx=tgx-p.x,dy=tgy-p.y,d=Math.hypot(dx,dy);p.vx+=dx*dt*9;p.vy+=dy*dt*9;p.vx*=.94;p.vy*=.94;if(d<22){sparks(p.x,p.y,4,90,0,.4);ps.splice(i,1);continue}}
        p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;const a=Math.max(0,Math.min(1,p.l/p.m*1.6))
        if(p.k==='c'){g.globalCompositeOperation='source-over';g.globalAlpha=a;const w=Math.abs(Math.cos(p.rot))*p.r+1.5;g.fillStyle='#ffcf4a';g.strokeStyle='#b8860b';g.lineWidth=1.5;g.beginPath();g.ellipse(p.x,p.y,w,p.r,0,0,7);g.fill();g.stroke();g.fillStyle='rgba(255,255,255,.6)';g.beginPath();g.ellipse(p.x-w*.3,p.y-p.r*.3,w*.3,p.r*.3,0,0,7);g.fill()}
        else if(p.k==='f'){g.globalCompositeOperation='source-over';g.globalAlpha=Math.min(1,p.l);g.fillStyle=p.c;g.save();g.translate(p.x,p.y);g.rotate(p.rot);g.fillRect(-p.r,-p.r*.4,p.r*2,p.r*.8);g.restore()}
        else if(p.k==='s'){g.globalCompositeOperation='lighter';g.globalAlpha=a;g.fillStyle=p.c;star(p.x,p.y,p.r,p.rot)}
        else{g.globalCompositeOperation='lighter';g.globalAlpha=a;g.fillStyle=p.c;g.shadowColor=p.c;g.shadowBlur=p.k==='o'?14:6;g.beginPath();g.arc(p.x,p.y,p.r*(p.k==='o'?1:a*.7+.3),0,7);g.fill();g.shadowBlur=0}
        g.globalAlpha=1}
      g.globalCompositeOperation='source-over';g.globalAlpha=1
      if(flash>0){g.fillStyle=fcol;g.globalAlpha=Math.min(1,flash)*.7;g.fillRect(0,0,W,H);g.globalAlpha=1;flash=Math.max(0,flash-dt*2.2)}
      if(ps.length||rings.length||rk.length||beams.length||flash>0)raf=requestAnimationFrame(frame);else{running=false;g.clearRect(0,0,W,H)}}
    return()=>{cancelAnimationFrame(raf);off();window.removeEventListener('resize',fit)}},[])
  return <canvas ref={cv} className="fxcv"/>}
