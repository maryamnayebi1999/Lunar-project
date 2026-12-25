import { useEffect, useRef } from 'react'
import { fa, d2j, dnOfIso, todayIso } from './jalali'
import { blip } from './sound'
type Nd={id:string;e:string;l:string;x:number;y:number;s:number}
const NODES:Nd[]=[
 {id:'s',e:'🔮',l:'تالار مهارت',x:.11,y:.27,s:54},{id:'b',e:'🐉',l:'غار باس',x:.84,y:.30,s:66},{id:'q',e:'🏰',l:'قلعهٔ ماموریت‌ها',x:.5,y:.38,s:82},
 {id:'g',e:'🎪',l:'سالن بازی',x:.2,y:.56,s:62},{id:'a',e:'🏛️',l:'تالار دستاوردها',x:.9,y:.62,s:56},{id:'c',e:'🗼',l:'برج چالش',x:.68,y:.66,s:62},
 {id:'p',e:'🥚',l:'لانهٔ همراه',x:.34,y:.76,s:56},{id:'m',e:'🏪',l:'بازار',x:.54,y:.84,s:56}]
type P={x:number;y:number;vx:number;vy:number;l:number;m:number;c:string;r:number;g:number}
type Props={hero:string;aura:string;level:number;world:string;badges:Record<string,number>;subs:Record<string,string>;onOpen:(id:string)=>void;onCrystal:()=>void;crystalsLeft:number}
const TIPS=['امروز هم می‌درخشی ✨','بیا باس را بزنیم! ⚔️','یک جلسهٔ تمرکز؟ 🍅','کریستال‌ها را جمع کن 💎','گردونه را فراموش نکن 🎡']
const SKY=[['#070726','#2a1450','#5b2d91'],['#3a2a6a','#ff9a8a','#ffd9a0'],['#4a8fe0','#8cc8ff','#d8f0ff'],['#3a1d68','#c2477a','#ff9a5a']]
const ease=(x:number)=>x<0?0:x>1?1:1-Math.pow(1-x,3)
export default function WorldHub(props:Props){
  const cv=useRef<HTMLCanvasElement>(null);const pr=useRef(props);pr.current=props
  useEffect(()=>{const c=cv.current;if(!c)return;const g=c.getContext('2d');if(!g)return
    const dpr=Math.min(2,window.devicePixelRatio||1);let W=c.clientWidth||360,H=c.clientHeight||420
    const fit=()=>{W=c.clientWidth||360;H=c.clientHeight||420;c.width=W*dpr;c.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)};fit()
    const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(fit):null;ro?.observe(c)
    const rm=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    let t=0,last=performance.now(),raf=0,pan=0,panT=0,press='',nextCr=3,msg='',msgT=0,walk:{id:string;t0:number;fx:number;fy:number;tx:number;ty:number;done:boolean}|null=null
    let down:{x:number;y:number;moved:boolean}|null=null;let cr:{n:number;l:number;dx:number}|null=null
    const hero={x:0,y:0,jump:0,init:false};const season=(()=>{const m=d2j(dnOfIso(todayIso())).jm;return m<=3?0:m<=6?1:m<=9?2:3})();const wx=Array.from({length:rm?20:64},()=>({x:Math.random(),y:Math.random(),s:.6+Math.random()*1.2,p:Math.random()*6}));let nextSS=4;let ss:{x:number;y:number;l:number}|null=null;const parts:P[]=[];const stars=Array.from({length:70},(_,i)=>({x:(i*97)%1000/1000,y:(i*53)%600/1000,r:.6+(i%3)*.5}));const amb=Array.from({length:rm?8:26},(_,i)=>({x:Math.random(),y:Math.random(),s:Math.random()*6}))
    const pos=(n:Nd)=>({x:n.x*W+pan,y:n.y*H})
    const burst=(x:number,y:number,n:number,col:string,sp:number)=>{for(let i=0;i<Math.round(n*(rm?.3:1));i++){const a=Math.random()*6.283,v=sp*(.3+Math.random());parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-sp*.3,l:.5+Math.random()*.6,m:1.1,c:col,r:1.5+Math.random()*2.5,g:320})}}
    const home=()=>{const q=pos(NODES[2]);return{x:q.x-4,y:q.y+NODES[2].s*.95}}
    const mount=(off:number,amp:number,fq:number,par:number,col:string)=>{g.fillStyle=col;g.beginPath();g.moveTo(0,H);for(let x=0;x<=W+6;x+=6){const u=x*fq+par;const y=H*off-(Math.sin(u)*.5+Math.sin(u*2.3+1.7)*.3+Math.sin(u*.6)*.4+.6)*amp;g.lineTo(x,y)}g.lineTo(W,H);g.closePath();g.fill()}
    const hit=(px:number,py:number)=>{if(cr&&Math.hypot(px-(cr.n*W+pan+cr.dx),py-(H*.3+((cr.n*7)%1)*H*.4))<36)return'cr';let best='',bd=1e9;for(const n of NODES){const p=pos(n);const d=Math.hypot(px-p.x,py-p.y);if(d<n.s*.75+14&&d<bd){bd=d;best=n.id}}if(best)return best;const hx=hero.x,hy=hero.y;if(Math.hypot(px-hx,py-hy)<40)return'hero';return''}
    const pt=(e:PointerEvent)=>{const r=c.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
    const onDown=(e:PointerEvent)=>{const p=pt(e);down={x:p.x,y:p.y,moved:false};const h=hit(p.x,p.y);press=h&&h!=='hero'&&h!=='cr'?h:'';c.setPointerCapture(e.pointerId)}
    const onMove=(e:PointerEvent)=>{if(!down)return;const p=pt(e);if(Math.hypot(p.x-down.x,p.y-down.y)>8)down.moved=true;if(down.moved){panT=Math.max(-W*.07,Math.min(W*.07,(p.x-down.x)*.35));press=''}
      if(down.moved&&Math.random()<.7)parts.push({x:p.x,y:p.y,vx:(Math.random()-.5)*40,vy:(Math.random()-.5)*40-10,l:.6,m:.6,c:['#ffe9a8','#ff9ed2','#7fe0ff','#fff'][Math.floor(Math.random()*4)],r:2.2,g:0})}
    const onUp=(e:PointerEvent)=>{const d=down;down=null;press='';panT=0;if(!d||d.moved)return;const p=pt(e);const h=hit(p.x,p.y)
      if(h==='cr'&&cr){burst(p.x,p.y,26,'#7fe0ff',260);burst(p.x,p.y,12,'#fff',200);blip(900);blip(1200);cr=null;nextCr=t+10+Math.random()*10;pr.current.onCrystal()}
      else if(h==='hero'){hero.jump=1;msg=TIPS[Math.floor(Math.random()*TIPS.length)];msgT=2.2;burst(hero.x,hero.y-30,14,'#ff9ed2',200);blip(760)}
      else if(h){const n=NODES.find(q=>q.id===h)!;const q=pos(n);blip(520);burst(q.x,q.y,18,'#ffe9a8',240);walk={id:h,t0:t,fx:hero.x,fy:hero.y,tx:q.x-n.s*.55,ty:q.y+n.s*.5+8,done:false}}
      else{burst(p.x,p.y,10,'#fff',180)}}
    c.addEventListener('pointerdown',onDown);c.addEventListener('pointermove',onMove);c.addEventListener('pointerup',onUp);c.addEventListener('pointercancel',()=>{down=null;press='';panT=0})
    const frame=(now:number)=>{const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;const p=pr.current;pan+=(panT-pan)*Math.min(1,dt*6)
      const hr=new Date().getHours()+new Date().getMinutes()/60;const per=hr<5||hr>=19?0:hr<8?1:hr<16?2:3;const night=per===0
      if(!hero.init){const h=home();hero.x=h.x;hero.y=h.y;hero.init=true}
      const sk=g.createLinearGradient(0,0,0,H);SKY[per].forEach((cc,i)=>sk.addColorStop(i/2,cc));g.fillStyle=sk;g.fillRect(0,0,W,H)
      if(night){stars.forEach((s,i)=>{g.fillStyle=`rgba(255,255,255,${.3+.6*Math.abs(Math.sin(t*1.4+i))})`;g.beginPath();g.arc(s.x*W+pan*.1,s.y*H,s.r,0,7);g.fill()})
        g.globalCompositeOperation='lighter';for(let k=0;k<3;k++){const gr=g.createLinearGradient(0,H*.05,0,H*.4);gr.addColorStop(0,'rgba(120,255,200,0)');gr.addColorStop(.5,k===1?'rgba(200,120,255,.22)':'rgba(120,255,200,.2)');gr.addColorStop(1,'rgba(120,255,200,0)');g.fillStyle=gr;g.beginPath();g.moveTo(0,H*.4);for(let x=0;x<=W+8;x+=8)g.lineTo(x,H*.18+k*H*.07+Math.sin(x*.012+t*.5+k*2)*H*.05);g.lineTo(W,H*.4);g.closePath();g.fill()}g.globalCompositeOperation='source-over'}
      const sx=night?W*(.15+.7*(((hr+5)%12)/12)):W*(.1+.8*((hr-5)/14)),sy=H*(.22-.12*Math.sin(Math.PI*(night?((hr+5)%12)/12:(hr-5)/14)))+H*.06
      const sg=g.createRadialGradient(sx,sy,4,sx,sy,night?90:120);sg.addColorStop(0,night?'rgba(255,250,220,.95)':'rgba(255,240,170,.95)');sg.addColorStop(.25,night?'rgba(255,240,190,.35)':'rgba(255,200,100,.35)');sg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=sg;g.beginPath();g.arc(sx,sy,130,0,7);g.fill()
      g.fillStyle=night?'#fffbe0':'#fff4b0';g.beginPath();g.arc(sx,sy,night?22:26,0,7);g.fill()
      for(let i=0;i<6;i++){const cx=((i*W/5+t*(5+i*2))%(W+260))-130+pan*.35,cy=H*(.12+.07*(i%3));g.fillStyle=night?'rgba(150,140,220,.2)':'rgba(255,255,255,.65)';for(const[dx,dy,r]of[[0,0,26],[24,-8,22],[-24,-4,20],[46,4,16]] as [number,number,number][]){g.beginPath();g.arc(cx+dx,cy+dy,r,0,7);g.fill()}}
      mount(.55,H*.22,.006,pan*.004,night?'#2a1d5a':per===3?'#7a3a6a':'#6a7fc0');mount(.68,H*.18,.009,pan*.008+2,night?'#1f1548':per===3?'#5a2a55':'#4a6aa8')
      g.fillStyle=night?'rgba(10,10,40,.5)':'rgba(255,255,255,.12)';for(let i=0;i<4;i++){g.fillRect(0,H*(.7+i*.05),W,H*.03)}
      amb.forEach((a,i)=>{a.s+=dt;const x=((a.x*W+Math.sin(a.s*.8+i)*30+pan*.6)%W+W)%W,y=((a.y*H+(night?Math.sin(a.s*.6)*20:a.s*14*(1+i%3*.3)))%H+H)%H
        if(night){const al=.4+.5*Math.abs(Math.sin(a.s*1.5));const fg=g.createRadialGradient(x,y,0,x,y,9);fg.addColorStop(0,`rgba(255,240,140,${al})`);fg.addColorStop(1,'rgba(255,240,140,0)');g.fillStyle=fg;g.beginPath();g.arc(x,y,9,0,7);g.fill()}
        else{g.fillStyle='rgba(255,190,220,.8)';g.beginPath();g.ellipse(x,y,4,2,a.s,0,7);g.fill()}})
      {const q0=pos(NODES[2]);const bg2=g.createLinearGradient(0,q0.y,0,0);bg2.addColorStop(0,`rgba(200,160,255,${night?.4:.16})`);bg2.addColorStop(1,'rgba(200,160,255,0)');g.globalCompositeOperation='lighter';g.fillStyle=bg2;g.fillRect(q0.x-9-Math.sin(t*2)*2,0,18+Math.sin(t*2)*4,q0.y);g.globalCompositeOperation='source-over'}
      if(!night&&season<=1){g.globalCompositeOperation='lighter';for(let k=0;k<5;k++){g.fillStyle=`rgba(255,240,170,${.05+.03*Math.sin(t+k)})`;g.beginPath();g.moveTo(sx,sy);g.lineTo(sx-W*.6+k*W*.28,H);g.lineTo(sx-W*.6+k*W*.28+90,H);g.closePath();g.fill()}g.globalCompositeOperation='source-over'}
      if(night){if(!ss&&t>=nextSS){ss={x:Math.random()*W*.7,y:Math.random()*H*.25,l:1};nextSS=t+6+Math.random()*6}if(ss){ss.l-=dt*1.6;const px=ss.x+(1-ss.l)*220,py=ss.y+(1-ss.l)*110;const sg2=g.createLinearGradient(px,py,px-90,py-45);sg2.addColorStop(0,'rgba(255,255,255,'+Math.max(0,ss.l)+')');sg2.addColorStop(1,'rgba(255,255,255,0)');g.strokeStyle=sg2;g.lineWidth=2;g.beginPath();g.moveTo(px,py);g.lineTo(px-90,py-45);g.stroke();if(ss.l<=0)ss=null}}
      const order=[...NODES].sort((a,b)=>a.y-b.y)
      for(const n of order){const i=NODES.indexOf(n);const bob=Math.sin(t*1.4+i*1.3)*5;const q=pos(n);const x=q.x,y=q.y+bob;const iw=n.s*.95,top=y+n.s*.42;const pressed=press===n.id;const sc=pressed?1.12:1;const bd=p.badges[n.id]||0
        g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(x,top+n.s*1.25,iw*.8,10,0,0,7);g.fill()
        const rg=g.createLinearGradient(0,top,0,top+n.s*.95);rg.addColorStop(0,night?'#4a3a7a':'#8a6aa8');rg.addColorStop(1,night?'#150a2e':'#3a2a5a');g.fillStyle=rg;g.beginPath();g.moveTo(x-iw,top);g.quadraticCurveTo(x-iw*.5,top+n.s*.55,x,top+n.s*.95);g.quadraticCurveTo(x+iw*.5,top+n.s*.55,x+iw,top);g.closePath();g.fill()
        const gg=g.createLinearGradient(0,top-12,0,top+12);gg.addColorStop(0,night?'#3a8a6a':'#8af0a8');gg.addColorStop(1,night?'#1f5a45':'#3a9a6a');g.fillStyle=gg;g.beginPath();g.ellipse(x,top,iw,n.s*.2,0,0,7);g.fill()
        if(Math.random()<.12&&!rm)parts.push({x:x+(Math.random()-.5)*iw,y:top+n.s*.4,vx:0,vy:40,l:.9,m:.9,c:'rgba(160,220,255,.8)',r:1.5,g:200})
        if(bd>0){const hg=g.createRadialGradient(x,y,6,x,y,n.s*1.1);hg.addColorStop(0,`rgba(255,233,168,${.45+.25*Math.sin(t*4)})`);hg.addColorStop(1,'rgba(255,233,168,0)');g.fillStyle=hg;g.beginPath();g.arc(x,y,n.s*1.1,0,7);g.fill()}
        g.textAlign='center';g.textBaseline='middle';g.font=`${Math.round(n.s*sc)}px system-ui`;g.fillText(n.e,x,y);
        g.direction='rtl';g.font='700 13px system-ui';const lw=g.measureText(n.l).width+18;const ly=top+n.s*.95+16;g.fillStyle='rgba(20,8,48,.78)';g.beginPath();const rx=x-lw/2;g.moveTo(rx+10,ly-11);g.arcTo(rx+lw,ly-11,rx+lw,ly+11,10);g.arcTo(rx+lw,ly+11,rx,ly+11,10);g.arcTo(rx,ly+11,rx,ly-11,10);g.arcTo(rx,ly-11,rx+lw,ly-11,10);g.closePath();g.fill();g.strokeStyle='rgba(255,233,168,.6)';g.lineWidth=1;g.stroke();g.fillStyle='#fff';g.fillText(n.l,x,ly)
        const sb=p.subs[n.id];if(sb){g.font='600 11px system-ui';g.fillStyle='#ffe9a8';g.fillText(sb,x,ly+18)}
        if(bd>0){const br=12+Math.sin(t*5)*1.2;g.fillStyle='#ff4d6d';g.beginPath();g.arc(x+n.s*.55,y-n.s*.5,br,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();g.fillStyle='#fff';g.font='800 12px system-ui';g.fillText(fa(Math.min(99,bd)),x+n.s*.55,y-n.s*.5+1)}}
      if(cr){cr.l-=dt;if(cr.l<=0){cr=null;nextCr=t+8}else{const cx=cr.n*W+pan+cr.dx,cy=H*.3+((cr.n*7)%1)*H*.4+Math.sin(t*3)*6;const cg=g.createRadialGradient(cx,cy,2,cx,cy,34);cg.addColorStop(0,'rgba(160,240,255,.9)');cg.addColorStop(1,'rgba(160,240,255,0)');g.fillStyle=cg;g.beginPath();g.arc(cx,cy,34,0,7);g.fill();g.font='30px system-ui';g.fillText('💎',cx,cy);g.globalAlpha=Math.min(1,cr.l);g.font='11px system-ui';g.fillStyle='#fff';g.fillText('بگیرم!',cx,cy+26);g.globalAlpha=1}}
      else if(t>=nextCr&&p.crystalsLeft>0){cr={n:.15+Math.random()*.7,l:12,dx:0};nextCr=1e9}
      if(walk){const w=walk;const f=(t-w.t0)/.7;hero.x=w.fx+(w.tx-w.fx)*ease(f);hero.y=w.fy+(w.ty-w.fy)*ease(f)-Math.abs(Math.sin(Math.min(1,f)*Math.PI*3))*12;if(Math.random()<.6)parts.push({x:hero.x,y:hero.y+20,vx:(Math.random()-.5)*30,vy:-20,l:.5,m:.5,c:'#ffe9a8',r:2,g:0});if(f>=1&&!w.done){w.done=true;walk=null;p.onOpen(w.id)}}
      else{const h=home();hero.x+=(h.x-hero.x)*Math.min(1,dt*.0)}
      hero.jump=Math.max(0,hero.jump-dt*2.2);const hy=hero.y+Math.sin(t*2.6)*3-Math.sin(hero.jump*Math.PI)*34
      const ag=g.createRadialGradient(hero.x,hy,4,hero.x,hy,52);ag.addColorStop(0,p.aura+'aa');ag.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=ag;g.beginPath();g.arc(hero.x,hy,56,0,7);g.fill()
      g.font='46px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(p.hero,hero.x,hy)
      g.font='800 11px system-ui';g.fillStyle='#2a1450';g.beginPath();g.arc(hero.x+24,hy-24,11,0,7);g.fillStyle='#ffe9a8';g.fill();g.fillStyle='#2a1450';g.fillText(fa(p.level),hero.x+24,hy-23)
      if(msgT>0){msgT-=dt;g.font='700 13px system-ui';const mw=g.measureText(msg).width+20;g.fillStyle='rgba(255,255,255,.92)';g.fillRect(hero.x-mw/2,hy-78,mw,24);g.fillStyle='#2a1450';g.fillText(msg,hero.x,hy-66)}
      if(season===3){g.fillStyle='rgba(255,255,255,.85)';wx.forEach(w=>{w.y+=dt*(.05+w.s*.05);if(w.y>1.02)w.y=-.02;const x=(w.x+Math.sin(t*.6+w.p)*.02)*W+pan*.5,y=w.y*H;g.beginPath();g.arc(x,y,1+w.s*1.3,0,7);g.fill()})}
      else if(season===2){wx.slice(0,22).forEach(w=>{w.y+=dt*(.07+w.s*.04);if(w.y>1.02)w.y=-.02;g.save();g.translate((w.x+Math.sin(t*.8+w.p)*.04)*W,w.y*H);g.rotate(t*.8+w.p);g.font='16px system-ui';g.fillText('🍂',0,0);g.restore()})}
      for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.l-=dt;if(q.l<=0){parts.splice(i,1);continue}q.vy+=q.g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;g.globalAlpha=Math.max(0,q.l/q.m);g.fillStyle=q.c;g.beginPath();g.arc(q.x,q.y,q.r,0,7);g.fill();g.globalAlpha=1}
      if(night){g.fillStyle='rgba(10,10,60,.18)';g.fillRect(0,0,W,H)}
      const vg=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(10,0,30,.55)');g.fillStyle=vg;g.fillRect(0,0,W,H)
      g.direction='rtl';g.textAlign='right';g.font='800 15px system-ui';g.fillStyle='#fff';g.shadowColor='#000';g.shadowBlur=6;g.fillText(p.world,W-14,22);g.shadowBlur=0
      raf=requestAnimationFrame(frame)}
    raf=requestAnimationFrame(frame)
    return()=>{cancelAnimationFrame(raf);ro?.disconnect();c.removeEventListener('pointerdown',onDown);c.removeEventListener('pointermove',onMove);c.removeEventListener('pointerup',onUp)}},[])
  return <canvas ref={cv} className="hubcv"/>}
