import { useEffect, useRef } from 'react'
import { blip } from './sound'
import { d2j, dnOfIso, todayIso } from './jalali'
type St={id:string;e:string;l:string;x:number;col:string}
const STALLS:St[]=[{id:'skin',e:'🐾',l:'آواتار',x:.12,col:'#ff9ed2'},{id:'frame',e:'🖼️',l:'قاب',x:.31,col:'#ffe9a8'},{id:'aura',e:'💫',l:'هاله',x:.69,col:'#7fe0ff'},{id:'title',e:'🏷️',l:'لقب',x:.88,col:'#a8f0c0'}]
type P={x:number;y:number;vx:number;vy:number;l:number;m:number;c:string;r:number;g:number;e?:string}
type Props={msg:string;active:string;pulse:number;onMerchant:()=>void;onStall:(id:string)=>void}
export default function MarketScene(props:Props){
  const cv=useRef<HTMLCanvasElement>(null);const pr=useRef(props);pr.current=props
  useEffect(()=>{const c=cv.current;if(!c)return;const g=c.getContext('2d');if(!g)return
    const dpr=Math.min(2,window.devicePixelRatio||1);let W=c.clientWidth||360,H=c.clientHeight||260
    const fit=()=>{W=c.clientWidth||360;H=c.clientHeight||260;c.width=W*dpr;c.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)};fit()
    const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(fit):null;ro?.observe(c)
    const rm=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    let t=0,last=performance.now(),raf=0,jump=0,lastPulse=pr.current.pulse,press=''
    const parts:P[]=[];const lant=Array.from({length:rm?3:9},(_,i)=>({x:Math.random(),y:Math.random(),s:.02+Math.random()*.03,p:i*1.7}))
    const stars=Array.from({length:50},(_,i)=>({x:(i*89)%1000/1000,y:(i*47)%500/1000,r:.5+(i%3)*.5}))
    const gy=()=>H*.78;const winter=d2j(dnOfIso(todayIso())).jm>=10;const flakes=Array.from({length:rm?16:56},()=>({x:Math.random(),y:Math.random(),s:.6+Math.random()*1.2,p:Math.random()*6}));let nextFw=2.5
    const fw=(x:number,y:number)=>{const col=['#ffe9a8','#ff9ed2','#7fe0ff','#c79bff','#a8f0c0'][Math.floor(Math.random()*5)];for(let i=0;i<Math.round(46*(rm?.3:1));i++){const a=i/46*6.283+Math.random()*.1,v=50+Math.random()*110;parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1.2,m:1.2,c:i%6===0?'#fff':col,r:2,g:80})}}
    const burst=(x:number,y:number,n:number,col:string,sp:number,e?:string)=>{for(let i=0;i<Math.round(n*(rm?.3:1));i++){const a=-Math.PI/2+(Math.random()-.5)*2.4,v=sp*(.4+Math.random());parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:.8+Math.random()*.6,m:1.3,c:col,r:2+Math.random()*3,g:360,e})}}
    const pt=(ev:PointerEvent)=>{const r=c.getBoundingClientRect();return{x:ev.clientX-r.left,y:ev.clientY-r.top}}
    const hit=(x:number,y:number)=>{if(Math.hypot(x-W/2,y-(gy()-40))<58)return'm';for(const s of STALLS){if(Math.abs(x-s.x*W)<62&&y>gy()-120&&y<gy()+14)return s.id}return''}
    const down=(ev:PointerEvent)=>{const p=pt(ev);press=hit(p.x,p.y)}
    const up=(ev:PointerEvent)=>{const p=pt(ev);const h=hit(p.x,p.y);const was=press;press='';if(!h||h!==was){burst(p.x,p.y,8,'#fff',150);return}
      if(h==='m'){jump=1;burst(W/2,gy()-90,16,'#ffe9a8',220,'🪙');blip(760);pr.current.onMerchant()}else{blip(520);const s=STALLS.find(q=>q.id===h)!;burst(s.x*W,gy()-70,14,s.col,200);pr.current.onStall(h)}}
    c.addEventListener('pointerdown',down);c.addEventListener('pointerup',up)
    const frame=(now:number)=>{const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;const p=pr.current
      if(p.pulse!==lastPulse){lastPulse=p.pulse;jump=1;for(let i=0;i<5;i++)burst(W*(.3+Math.random()*.4),gy()-60,14,'#ffe9a8',320,'🪙');burst(W/2,gy()-80,40,'#fff',360);fw(W*.3,H*.18);fw(W*.7,H*.15);fw(W*.5,H*.08)}
      const sk=g.createLinearGradient(0,0,0,H);sk.addColorStop(0,'#0b0b3a');sk.addColorStop(.6,'#3a1d68');sk.addColorStop(1,'#6b2d6a');g.fillStyle=sk;g.fillRect(0,0,W,H)
      stars.forEach((s,i)=>{g.fillStyle=`rgba(255,255,255,${.3+.6*Math.abs(Math.sin(t*1.3+i))})`;g.beginPath();g.arc(s.x*W,s.y*H,s.r,0,7);g.fill()})
      const mg=g.createRadialGradient(W*.82,H*.16,3,W*.82,H*.16,70);mg.addColorStop(0,'rgba(255,250,210,.95)');mg.addColorStop(.3,'rgba(255,240,190,.3)');mg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=mg;g.beginPath();g.arc(W*.82,H*.16,70,0,7);g.fill();g.fillStyle='#fffbe0';g.beginPath();g.arc(W*.82,H*.16,17,0,7);g.fill()
      for(let i=0;i<14;i++){const bw=W/12,bx=i*bw-8,bh=H*(.18+((i*37)%10)/60);g.fillStyle='#1a0b3a';g.fillRect(bx,gy()-bh-30,bw-6,bh+30);g.fillStyle='#2a1450';g.beginPath();g.moveTo(bx-2,gy()-bh-30);g.lineTo(bx+bw/2-3,gy()-bh-52);g.lineTo(bx+bw-4,gy()-bh-30);g.fill()
        for(let k=0;k<2;k++)if((i*3+k*5)%3!==0){g.fillStyle=`rgba(255,210,120,${.55+.35*Math.sin(t*2+i+k)})`;g.fillRect(bx+8+k*(bw/2-4),gy()-bh-18+(i%2)*14,6,9)}}
      const gr=g.createLinearGradient(0,gy()-10,0,H);gr.addColorStop(0,'#3a2a5a');gr.addColorStop(1,'#150a2e');g.fillStyle=gr;g.fillRect(0,gy()-10,W,H);g.strokeStyle='rgba(255,255,255,.07)';g.lineWidth=1;for(let i=0;i<14;i++){g.beginPath();g.moveTo(0,gy()+i*7);g.lineTo(W,gy()+i*7);g.stroke()}
      for(const s of lant){const x=((s.x+Math.sin(t*.5+s.p)*.02)*W),y=(((s.y-t*s.s)%1)+1)%1*H;const lg=g.createRadialGradient(x,y,1,x,y,22);lg.addColorStop(0,'rgba(255,190,90,.8)');lg.addColorStop(1,'rgba(255,190,90,0)');g.fillStyle=lg;g.beginPath();g.arc(x,y,22,0,7);g.fill();g.font='16px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('🏮',x,y)}
      g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=1.2;g.beginPath();g.moveTo(0,H*.2);g.quadraticCurveTo(W/2,H*.4,W,H*.2);g.stroke()
      for(let i=1;i<14;i++){const f=i/14,x=W*f,y=H*.2+(1-Math.pow(2*f-1,2))*H*.1;const cc=['#ff9ed2','#ffe9a8','#7fe0ff','#a8f0c0'][i%4];const al=.6+.4*Math.sin(t*3+i);const bg=g.createRadialGradient(x,y+4,1,x,y+4,9);bg.addColorStop(0,cc);bg.addColorStop(1,'rgba(0,0,0,0)');g.globalAlpha=al;g.fillStyle=bg;g.beginPath();g.arc(x,y+4,9,0,7);g.fill();g.globalAlpha=1}
      for(const s of STALLS){const x=s.x*W,y=gy(),on=p.active===s.id,pz=press===s.id;const sc=pz?1.06:1
        g.save();g.translate(x,y);g.scale(sc,sc);g.translate(-x,-y)
        if(on){const hg=g.createRadialGradient(x,y-60,10,x,y-60,95);hg.addColorStop(0,s.col+'88');hg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=hg;g.beginPath();g.arc(x,y-60,95,0,7);g.fill()}
        g.fillStyle='#4a2a1a';g.fillRect(x-48,y-28,96,34);g.fillStyle='#6b3f26';g.fillRect(x-48,y-28,96,8)
        g.strokeStyle='#3a2010';g.lineWidth=4;g.beginPath();g.moveTo(x-44,y-28);g.lineTo(x-44,y-84);g.moveTo(x+44,y-28);g.lineTo(x+44,y-84);g.stroke()
        for(let k=0;k<6;k++){g.fillStyle=k%2?'#fff':s.col;g.beginPath();g.moveTo(x-52+k*17.3,y-84);g.lineTo(x-52+(k+1)*17.3,y-84);g.lineTo(x-52+(k+1)*17.3,y-64);g.arc(x-52+k*17.3+8.65,y-64,8.65,0,Math.PI);g.closePath();g.fill()}
        g.fillStyle=s.col;g.beginPath();g.moveTo(x-56,y-82);g.lineTo(x,y-102);g.lineTo(x+56,y-82);g.closePath();g.fill()
        g.font='28px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(s.e,x,y-44+Math.sin(t*2+x)*2)
        g.direction='rtl';g.font='700 12px system-ui';g.fillStyle='rgba(20,8,48,.85)';g.fillRect(x-30,y+10,60,18);g.strokeStyle=on?'#ffe9a8':'rgba(255,255,255,.4)';g.lineWidth=1;g.strokeRect(x-30,y+10,60,18);g.fillStyle=on?'#ffe9a8':'#fff';g.fillText(s.l,x,y+20);g.restore()}
      jump=Math.max(0,jump-dt*2);const mx=W/2,my=gy()-40+Math.sin(t*2)*2-Math.sin(jump*Math.PI)*30
      g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(mx,gy()+8,50,9,0,0,7);g.fill()
      g.fillStyle='#7a2a5a';g.beginPath();g.ellipse(mx,gy()+2,58,12,0,0,7);g.fill();g.strokeStyle='#ffe9a8';g.lineWidth=2;g.stroke()
      const ag=g.createRadialGradient(mx,my,5,mx,my,70);ag.addColorStop(0,'rgba(255,233,168,.35)');ag.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=ag;g.beginPath();g.arc(mx,my,70,0,7);g.fill()
      g.font='64px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('🧙‍♂️',mx,my);g.font='24px system-ui';g.fillText('🔮',mx-52,gy()-6+Math.sin(t*3)*2);g.fillText('🪔',mx+52,gy()-6)
      if(p.msg){g.font='700 13px system-ui';const lines=p.msg.length>26?[p.msg.slice(0,p.msg.lastIndexOf(' ',26)>5?p.msg.lastIndexOf(' ',26):26),p.msg.slice(p.msg.lastIndexOf(' ',26)>5?p.msg.lastIndexOf(' ',26)+1:26)]:[p.msg];const bw=Math.max(...lines.map(l=>g.measureText(l).width))+24,bh=lines.length*18+12,bx=mx-bw/2,by=my-86-bh
        g.fillStyle='rgba(255,255,255,.95)';g.beginPath();g.moveTo(bx+10,by);g.arcTo(bx+bw,by,bx+bw,by+bh,10);g.arcTo(bx+bw,by+bh,bx,by+bh,10);g.arcTo(bx,by+bh,bx,by,10);g.arcTo(bx,by,bx+bw,by,10);g.closePath();g.fill();g.beginPath();g.moveTo(mx-8,by+bh-1);g.lineTo(mx,by+bh+10);g.lineTo(mx+8,by+bh-1);g.fill()
        g.fillStyle='#2a1450';lines.forEach((l,i)=>g.fillText(l,mx,by+14+i*18))}
      if(t>=nextFw){nextFw=t+4+Math.random()*6;fw(W*(.12+.76*Math.random()),H*(.08+.2*Math.random()))}
      if(!rm&&Math.random()<.25)parts.push({x:mx-52+(Math.random()-.5)*10,y:gy()-14,vx:(Math.random()-.5)*20,vy:-40,l:1,m:1,c:'#c79bff',r:2,g:-20})
      if(winter){g.fillStyle='rgba(255,255,255,.85)';flakes.forEach(w=>{w.y+=dt*(.06+w.s*.05);if(w.y>1.02)w.y=-.02;g.beginPath();g.arc((w.x+Math.sin(t*.6+w.p)*.02)*W,w.y*H,1+w.s*1.2,0,7);g.fill()})}
      for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.l-=dt;if(q.l<=0){parts.splice(i,1);continue}q.vy+=q.g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;g.globalAlpha=Math.max(0,q.l/q.m);if(q.e){g.font='16px system-ui';g.fillText(q.e,q.x,q.y)}else{g.fillStyle=q.c;g.beginPath();g.arc(q.x,q.y,q.r,0,7);g.fill()}g.globalAlpha=1}
      const vg=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.4,W/2,H/2,Math.max(W,H)*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(10,0,30,.5)');g.fillStyle=vg;g.fillRect(0,0,W,H)
      raf=requestAnimationFrame(frame)}
    raf=requestAnimationFrame(frame)
    return()=>{cancelAnimationFrame(raf);ro?.disconnect();c.removeEventListener('pointerdown',down);c.removeEventListener('pointerup',up)}},[])
  return <canvas ref={cv} className="mktcv"/>}
