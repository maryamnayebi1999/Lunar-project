import { useEffect, useRef } from 'react'
import { fa } from './jalali'
import { blip } from './sound'
import type { Ev } from './boss'
type P={x:number;y:number;vx:number;vy:number;l:number;m:number;c:string;r:number;g:number}
type N={x:number;y:number;t:number;txt:string;c:string;s:number}
type Sl={x1:number;y1:number;x2:number;y2:number;l:number;m:number;c:string;w:number}
type Rg={x:number;y:number;r:number;mx:number;l:number;c:string}
type Props={e:string;col:string;hero:string;aura:string;events:Ev[];dead:boolean;phase:number}
const BG=[['#0b0b3a','#5b2d91'],['#0b1a3a','#3a4a8a'],['#2a0b1a','#8a2a4a'],['#14102a','#2a2440']]
const ease=(x:number)=>x<0?0:x>1?1:1-Math.pow(1-x,3)
export default function BossArena(props:Props){
  const cv=useRef<HTMLCanvasElement>(null);const pr=useRef(props);pr.current=props
  useEffect(()=>{const c=cv.current;if(!c)return;const g=c.getContext('2d');if(!g)return
    const dpr=Math.min(2,window.devicePixelRatio||1);const W=c.clientWidth||340,H=250;c.width=W*dpr;c.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)
    const rm=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);const K=rm?.2:1
    const heroImg=new Image();heroImg.src='art/hero-emblem.jpg';let heroOk=false;heroImg.onload=()=>{heroOk=true}
    let t=0,last=performance.now(),raf=0,shake=0,flash=0,hitstop=0,dim=0,idx=0,nextAt=.7,exploded=false,beam=0,boltL=0,nextBolt=2,boltA=0,boltX=0
    const B={x:W*.72,y:H*.5,tint:0,heal:0,kx:0,alpha:1};const Hh={x:W*.2,y:H*.68,dx:0,charge:0,hurt:0}
    const parts:P[]=[],nums:N[]=[],sls:Sl[]=[],rings:Rg[]=[];let proj:{t:number}|null=null
    let seq:{ev:Ev;t:number;done:number}|null=null
    const burst=(x:number,y:number,n:number,col:string,sp:number)=>{n=Math.round(n*K);for(let i=0;i<n;i++){const a=Math.random()*6.283,v=sp*(.3+Math.random());parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-sp*.2,l:.5+Math.random()*.6,m:1.1,c:col,r:1.5+Math.random()*3,g:380})}}
    const num=(x:number,y:number,txt:string,col:string,s:number)=>{nums.push({x,y,t:0,txt,c:col,s})}
    const ring=(x:number,y:number,col:string,mx:number)=>{rings.push({x,y,r:6,mx,l:0,c:col})}
    const slashFx=(big:boolean)=>{const L=big?.45:.28;sls.push({x1:B.x-70,y1:B.y-70,x2:B.x+70,y2:B.y+60,l:L,m:L,c:'#fff',w:big?9:5},{x1:B.x+70,y1:B.y-50,x2:B.x-70,y2:B.y+70,l:L,m:L,c:pr.current.col,w:big?7:4});if(big)sls.push({x1:B.x-W,y1:B.y,x2:B.x+W,y2:B.y,l:L,m:L,c:'#ffe9a8',w:6})}
    const explode=()=>{shake=20*K;flash=1;hitstop=.15;for(let i=0;i<4;i++)ring(B.x,B.y,i%2?'#ffe9a8':pr.current.col,90+i*45);burst(B.x,B.y,140,pr.current.col,560);burst(B.x,B.y,80,'#ffe9a8',480);burst(B.x,B.y,40,'#fff',620);blip(90);blip(180)}
    const stepSeq=(dt:number)=>{if(!seq)return;const e=seq.ev;seq.t+=dt;const s=seq.t;const ex=B.x-Hh.x-92
      if(e.t==='hit'){Hh.dx=s<.22?ex*ease(s/.22):s<.62?ex:ex*(1-ease((s-.62)/.4))
        if(s>=.22&&!(seq.done&1)){seq.done|=1;slashFx(false);B.tint=1;B.kx=16;shake=7*K;flash=.3*K;hitstop=.07;burst(B.x,B.y,22,pr.current.col,320);burst(B.x,B.y,10,'#fff',260);ring(B.x,B.y,pr.current.col,70);num(B.x,B.y-70,'-'+fa(e.v),'#ffe9a8',1);blip(300+Math.random()*60)}
        if(s>=1.05){Hh.dx=0;seq=null;nextAt=t+.5}}
      else if(e.t==='task'){Hh.dx=Math.sin(Math.min(1,s/.25)*3.14)*10
        if(s>=.15&&!(seq.done&1)){seq.done|=1;boltL=.32;blip(520)}
        if(s>=.3&&!(seq.done&2)){seq.done|=2;B.tint=.6;B.kx=6;shake=3*K;burst(B.x,B.y,14,'#ffe9a8',240);ring(B.x,B.y,'#ffe9a8',50);num(B.x,B.y-70,'-'+fa(e.v),'#ffd27a',.75)}
        if(s>=.95){Hh.dx=0;seq=null;nextAt=t+.45}}
      else if(e.t==='habit'){if(s>=.1&&!(seq.done&1)){seq.done|=1;proj={t:0};blip(700)}
        if(s>=.62&&!(seq.done&2)){seq.done|=2;B.tint=.5;B.kx=5;burst(B.x,B.y,12,'#ff9ed2',220);ring(B.x,B.y,'#ff9ed2',44);num(B.x,B.y-70,'-'+fa(e.v),'#ff9ed2',.7)}
        if(s>=.95){seq=null;nextAt=t+.45}}
      else if(e.t==='ult'){if(s<.7){Hh.charge=ease(s/.7);dim=.5*Hh.charge;shake=Math.max(shake,Hh.charge*2.5*K)}
        if(s>=.7&&!(seq.done&1)){seq.done|=1;beam=.38;Hh.charge=0;blip(110);blip(660)}
        if(s>=.82&&!(seq.done&2)){seq.done|=2;B.tint=1;B.kx=30;shake=16*K;flash=1*K;hitstop=.13;for(let i=0;i<3;i++)ring(B.x,B.y,i?'#ffe9a8':'#fff',80+i*50);burst(B.x,B.y,70,pr.current.col,520);burst(B.x,B.y,60,'#ffe9a8',460);slashFx(true);num(B.x,B.y-95,'CRITICAL!','#ff9a5a',1.1);num(B.x+8,B.y-52,'-'+fa(e.v),'#ffe9a8',1.6)}
        if(s>1.2)dim=Math.max(0,dim-dt*1.4)
        if(s>=1.9){dim=0;seq=null;nextAt=t+.7}}
      else{B.heal=Math.min(1,s/.4)
        if(s<.8&&Math.random()<.6*K+.1){const a=Math.random()*6.283;parts.push({x:B.x+Math.cos(a)*95,y:B.y+Math.sin(a)*75,vx:-Math.cos(a)*120,vy:-Math.sin(a)*95-30,l:.7,m:.7,c:'#5dff9a',r:3,g:0})}
        if(s>=.8&&!(seq.done&1)){seq.done|=1;num(B.x,B.y-70,'+'+fa(e.v),'#5dff9a',1.1);Hh.hurt=1;ring(B.x,B.y,'#5dff9a',95);blip(220)}
        Hh.dx=s>=.8?-14*Math.max(0,1-(s-.8)*2):0
        if(s>=1.2){B.heal=0;Hh.dx=0;seq=null;nextAt=t+.5}}}
    const onTap=(ev:PointerEvent)=>{const r=c.getBoundingClientRect();burst(ev.clientX-r.left,ev.clientY-r.top,8,'#fff',160);if(!seq)nextAt=0}
    c.addEventListener('pointerdown',onTap)
    const frame=(now:number)=>{const rdt=Math.min(.05,(now-last)/1000);last=now;t+=rdt;const dt=hitstop>0?0:rdt;hitstop=Math.max(0,hitstop-rdt);const p=pr.current
      if(p.dead&&!exploded){exploded=true;seq=null;Hh.dx=0;explode()}else if(!p.dead&&exploded){exploded=false;B.alpha=1}
      if(!seq&&!p.dead&&t>=nextAt&&p.events.length){seq={ev:p.events[idx%p.events.length],t:0,done:0};idx++}
      stepSeq(dt)
      B.tint=Math.max(0,B.tint-rdt*4);B.kx*=.88;Hh.hurt=Math.max(0,Hh.hurt-rdt*2.5);if(!seq)B.heal=Math.max(0,B.heal-rdt*2);if(p.dead)B.alpha=Math.max(0,B.alpha-rdt*2)
      shake=Math.max(0,shake-rdt*30);flash=Math.max(0,flash-rdt*3);if(!seq||seq.ev.t!=='ult')dim=Math.max(0,dim-rdt*1.5)
      const ph=Math.min(3,p.dead?3:p.phase)
      g.clearRect(0,0,W,H)
      const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,BG[ph][0]+'66');bg.addColorStop(1,BG[ph][1]+'44');g.fillStyle=bg;g.fillRect(0,0,W,H)
      for(let i=0;i<34;i++){const sx=((i*67+t*(4+i%3*3))%(W+20))-10,sy=(i*41)%(H*.7);g.fillStyle=`rgba(255,255,255,${.25+.5*Math.abs(Math.sin(t*1.5+i))})`;g.fillRect(sx,sy,1.6+(i%3)*.6,1.6+(i%3)*.6)}
      const gr=g.createLinearGradient(0,H*.78,0,H);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.45)');g.fillStyle=gr;g.fillRect(0,H*.78,W,H*.22)
      if(ph===2&&!p.dead&&t>=nextBolt){nextBolt=t+2.5+Math.random()*3;boltA=.3;boltX=W*(.1+Math.random()*.8);flash=Math.max(flash,.3*K);shake=Math.max(shake,3*K);blip(70)}
      if(boltA>0){boltA-=rdt;g.strokeStyle='rgba(255,255,255,'+Math.min(1,boltA*4)+')';g.lineWidth=3;g.shadowColor='#bfe9ff';g.shadowBlur=18;g.beginPath();let bx0=boltX,by0=0;g.moveTo(bx0,by0);while(by0<H*.72){by0+=14+Math.random()*16;bx0+=(Math.random()-.5)*34;g.lineTo(bx0,by0)}g.stroke();g.shadowBlur=0}
      if(ph>=1&&!p.dead&&Math.random()<(ph===2?.5:.2)*K)parts.push({x:Math.random()*W,y:H+4,vx:(Math.random()-.5)*20,vy:-40-Math.random()*60,l:1.6,m:1.6,c:ph===2?'#ff7a4a':'#7fd0ff',r:1.5+Math.random()*1.5,g:-10})
      if(p.dead&&Math.random()<.3*K)parts.push({x:Math.random()*W,y:-4,vx:(Math.random()-.5)*15,vy:30+Math.random()*30,l:3,m:3,c:'#aaaaaa',r:1.5,g:0})
      g.save();if(shake>0)g.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake)
      const bx=B.x+B.kx,by=B.y+Math.sin(t*2)*6,hx=Hh.x+Hh.dx,hy=Hh.y+Math.sin(t*2.6)*3
      g.textAlign='center';g.textBaseline='middle'
      g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(bx,H*.86,60,10,0,0,7);g.fill();g.beginPath();g.ellipse(Hh.x+Hh.dx,H*.88,34,7,0,0,7);g.fill()
      if(B.alpha>0){g.globalAlpha=B.alpha
        const au=g.createRadialGradient(bx,by,10,bx,by,115+Math.sin(t*3)*6);au.addColorStop(0,(B.heal>0?'#5dff9a':p.col)+'77');au.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=au;g.beginPath();g.arc(bx,by,125,0,7);g.fill()
        if(ph===1){g.strokeStyle='rgba(127,208,255,.7)';g.lineWidth=3;g.beginPath();for(let i=0;i<=6;i++){const a=t*.6+i*Math.PI/3;const x=bx+Math.cos(a)*92,y=by+Math.sin(a)*92;i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();g.strokeStyle='rgba(127,208,255,.25)';g.lineWidth=9;g.stroke()}
        if(ph===2){for(let i=0;i<8;i++){const fx=bx+(i-3.5)*16+Math.sin(t*7+i)*4,fy=by+52-Math.abs(Math.sin(t*9+i*1.7))*34;const fg=g.createRadialGradient(fx,fy,1,fx,fy,18);fg.addColorStop(0,'rgba(255,200,80,.9)');fg.addColorStop(1,'rgba(255,40,40,0)');g.fillStyle=fg;g.beginPath();g.arc(fx,fy,18,0,7);g.fill()}}
        g.font='94px system-ui';g.fillText(p.e,bx,by);if(B.tint>0){g.globalCompositeOperation='lighter';g.fillStyle=`rgba(255,255,255,${B.tint*.6})`;g.beginPath();g.arc(bx,by,56,0,7);g.fill();g.globalCompositeOperation='source-over'}
        g.globalAlpha=1}
      if(Hh.charge>0){const ag=g.createRadialGradient(hx,hy,5,hx,hy,40+Hh.charge*60);ag.addColorStop(0,p.aura+'cc');ag.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=ag;g.beginPath();g.arc(hx,hy,100,0,7);g.fill();g.strokeStyle=p.aura;g.lineWidth=2;for(let i=0;i<12;i++){const a=t*3+i*Math.PI/6;g.globalAlpha=Hh.charge*.8;g.beginPath();g.moveTo(hx+Math.cos(a)*30,hy+Math.sin(a)*30);g.lineTo(hx+Math.cos(a)*(40+Hh.charge*55),hy+Math.sin(a)*(40+Hh.charge*55));g.stroke()}g.globalAlpha=1}
      else{const ag=g.createRadialGradient(hx,hy,5,hx,hy,52);ag.addColorStop(0,p.aura+'77');ag.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=ag;g.beginPath();g.arc(hx,hy,54,0,7);g.fill()}
      const jx=hx+(Hh.charge>0?(Math.random()-.5)*4:0)
      if(heroOk){g.save();g.beginPath();g.arc(jx,hy,31,0,7);g.clip();g.drawImage(heroImg,jx-31,hy-31,62,62);g.restore();g.strokeStyle='#ffe9a8';g.lineWidth=2.6;g.beginPath();g.arc(jx,hy,31,0,7);g.stroke()}
      else{g.font='58px system-ui';g.fillText(p.hero,jx,hy)}
      if(Hh.hurt>0){g.globalCompositeOperation='lighter';g.fillStyle=`rgba(255,40,70,${Hh.hurt*.55})`;g.beginPath();g.arc(hx,hy,34,0,7);g.fill();g.globalCompositeOperation='source-over'}
      if(boltL>0){boltL-=rdt;const x0=Hh.x+Hh.dx+30,y0=hy-18;const pts:[number,number][]=[];for(let i=0;i<=8;i++){const f=i/8;pts.push([x0+(bx-x0)*f+(i&&i<8?(Math.random()-.5)*26:0),y0+(by-y0)*f+(i&&i<8?(Math.random()-.5)*26:0)])}
        g.lineJoin='round';for(const[w,col]of[[8,'rgba(255,233,168,.4)'],[3,'#fff']] as [number,string][]){g.strokeStyle=col;g.lineWidth=w;g.beginPath();pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.stroke()}}
      if(beam>0){beam-=rdt;const a=Math.max(0,beam/.38);const x0=hx+30,y0=hy;const bg2=g.createLinearGradient(x0,y0,bx,by);bg2.addColorStop(0,'rgba(255,255,255,'+a+')');bg2.addColorStop(1,p.col);g.globalCompositeOperation='lighter';g.strokeStyle=bg2;g.lineCap='round';g.lineWidth=10+28*a;g.beginPath();g.moveTo(x0,y0);g.lineTo(bx,by);g.stroke();g.lineWidth=4+8*a;g.strokeStyle='#fff';g.stroke();g.globalCompositeOperation='source-over'}
      if(proj){proj.t+=dt/.5;const f=Math.min(1,proj.t);const x0=Hh.x+Hh.dx+34,y0=hy-20;const px=x0+(bx-x0)*f,py=y0+(by-y0)*f-Math.sin(f*Math.PI)*55;parts.push({x:px,y:py,vx:(Math.random()-.5)*40,vy:(Math.random()-.5)*40,l:.35,m:.35,c:'#ff9ed2',r:2.5,g:0});g.font='28px system-ui';g.shadowColor='#ff9ed2';g.shadowBlur=14;g.fillStyle='#fff';g.fillText('✦',px,py);g.shadowBlur=0;if(f>=1)proj=null}
      for(let i=sls.length-1;i>=0;i--){const s=sls[i];s.l-=rdt;if(s.l<=0){sls.splice(i,1);continue}const a=s.l/s.m;const f=1-a;g.lineCap='round';g.globalAlpha=a;const ex=s.x1+(s.x2-s.x1)*Math.min(1,f*3.5),ey=s.y1+(s.y2-s.y1)*Math.min(1,f*3.5);g.strokeStyle=s.c;g.lineWidth=s.w*a+1;g.shadowColor=s.c;g.shadowBlur=12;g.beginPath();g.moveTo(s.x1+(ex-s.x1)*.25,s.y1+(ey-s.y1)*.25);g.lineTo(ex,ey);g.stroke();g.shadowBlur=0;g.globalAlpha=1}
      for(let i=rings.length-1;i>=0;i--){const r=rings[i];r.l+=rdt;if(r.l>=.5){rings.splice(i,1);continue}const f=r.l/.5;g.globalAlpha=1-f;g.strokeStyle=r.c;g.lineWidth=4*(1-f)+1;g.beginPath();g.arc(r.x,r.y,6+(r.mx-6)*ease(f),0,7);g.stroke();g.globalAlpha=1}
      for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.l-=dt||rdt*.15;if(q.l<=0){parts.splice(i,1);continue}q.vy+=q.g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;g.globalAlpha=Math.max(0,q.l/q.m);g.fillStyle=q.c;g.beginPath();g.arc(q.x,q.y,q.r,0,7);g.fill();g.globalAlpha=1}
      for(let i=nums.length-1;i>=0;i--){const n=nums[i];n.t+=rdt;if(n.t>1.3){nums.splice(i,1);continue}const al=n.t>.9?1-(n.t-.9)/.4:1;const sc=n.s*(1+Math.max(0,.3-n.t)*2.2);g.globalAlpha=Math.max(0,al);g.font=`800 ${Math.round(26*sc)}px system-ui`;g.lineWidth=5;g.strokeStyle='rgba(0,0,0,.75)';g.lineJoin='round';const ny=n.y-n.t*38;g.strokeText(n.txt,n.x,ny);g.fillStyle=n.c;g.fillText(n.txt,n.x,ny);g.globalAlpha=1}
      g.restore()
      if(dim>0){g.fillStyle=`rgba(0,0,0,${dim})`;g.fillRect(0,0,W,H)}
      if(flash>0){g.fillStyle=`rgba(255,255,255,${Math.min(1,flash)*.75})`;g.fillRect(0,0,W,H)}
      if(!p.events.length&&!p.dead){g.font='600 13px system-ui';g.fillStyle='rgba(255,255,255,.75)';g.fillText('اولین ضربه را با یک جلسهٔ تمرکز بزن!',W/2,H-16)}
      raf=requestAnimationFrame(frame)}
    raf=requestAnimationFrame(frame)
    return()=>{cancelAnimationFrame(raf);c.removeEventListener('pointerdown',onTap)}},[])
  return <canvas ref={cv} className="arcv"/>}
