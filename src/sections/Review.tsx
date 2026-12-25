import { useEffect, useRef, useState } from 'react'
import { useS } from '../store'
import { todayIso, fa, faDate, dnOfIso, isoOf, d2j, MONTHS } from '../jalali'
import { Stat, Stats, Empty, money } from '../ui'
const MS:Record<string,number>={'😄':5,'🥰':5,'🙂':4,'😊':4,'😐':3,'😴':3,'😔':2,'😢':2,'😡':1,'😰':2}
export default function Review(){
  const{s}=useS();const t0=dnOfIso(todayIso());const[off,setOff]=useState(0);const cv=useRef<HTMLCanvasElement>(null)
  const range=(o:number)=>Array.from({length:7},(_,i)=>isoOf(t0-o*7-6+i))
  const calc=(days:string[])=>{
    const has=(d:string)=>days.includes(d)
    const ses=s.sessions.filter(x=>has(x.date));const focus=ses.reduce((a,b)=>a+b.mins,0)
    const tasks=s.tasks.reduce((a,t)=>a+((t.repeat&&t.repeat!=='none')?(t.doneDates||[]).filter(has).length:(t.done&&has(t.date)?1:0)),0)
    const habit=s.habits.reduce((a,h)=>a+h.days.filter(has).length,0)
    const pages=days.reduce((a,d)=>a+(s.readLog[d]||0),0)
    const work=s.workouts.filter(w=>has(w.date)).reduce((a,b)=>a+b.mins,0)
    const out=s.txs.filter(t=>t.type==='out'&&has(t.date));const inc=s.txs.filter(t=>t.type==='in'&&has(t.date)).reduce((a,b)=>a+b.amount,0);const spend=out.reduce((a,b)=>a+b.amount,0)
    const byCat:Record<string,number>={};out.forEach(t=>{byCat[t.cat]=(byCat[t.cat]||0)+t.amount});const top=Object.entries(byCat).sort((a,b)=>b[1]-a[1])[0]
    const moods=days.map(d=>{const m=s.journal.find(x=>x.date===d)?.mood||s.dayNotes['mood:'+d];return m?MS[m]:undefined}).filter((v):v is number=>v!==undefined)
    const sl=s.rest.filter(r=>has(r.date));const best=days.map(d=>({d,m:s.sessions.filter(x=>x.date===d).reduce((a,b)=>a+b.mins,0)})).sort((a,b)=>b.m-a.m)[0]
    return{focus,sessions:ses.length,tasks,habit,pages,work,spend,inc,top,mood:moods.length?moods.reduce((a,b)=>a+b,0)/moods.length:0,sleep:sl.length?sl.reduce((a,b)=>a+b.sleep,0)/sl.length:0,best}}
  const days=range(off);const cur=calc(days);const prev=calc(range(off+1))
  const dl=(c:number,p:number)=>p?Math.round((c-p)/p*100):c?100:0
  const j0=d2j(dnOfIso(days[0])),j1=d2j(dnOfIso(days[6]));const title=`${fa(j0.jd)} ${MONTHS[j0.jm-1]} تا ${fa(j1.jd)} ${MONTHS[j1.jm-1]}`
  const hm=(m:number)=>m>=60?fa(Math.floor(m/60))+'س '+fa(Math.round(m%60))+'د':fa(Math.round(m))+'د'
  const tiles:[string,string,string][]=[['🍅','تمرکز',hm(cur.focus)],['✅','کار انجام‌شده',fa(cur.tasks)],['🔁','تیک عادت‌ها',fa(cur.habit)],['📖','صفحهٔ کتاب',fa(cur.pages)],['💪','ورزش',hm(cur.work)],['💰','هزینه',money(cur.spend)]]
  const line=cur.focus+cur.tasks+cur.habit===0?'این هفته آرام بود؛ یک قدم کوچک امروز کافی است 🌙':dl(cur.focus,prev.focus)>=0?`تمرکزت ${fa(Math.abs(dl(cur.focus,prev.focus)))}٪ بیشتر از هفتهٔ قبل بود 🚀`:`تمرکزت ${fa(Math.abs(dl(cur.focus,prev.focus)))}٪ کمتر از هفتهٔ قبل بود؛ هفتهٔ بعد جبران می‌کنی 🌿`
  const rr=(g:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
  useEffect(()=>{const c=cv.current;if(!c)return;const W=1080,H=1350;c.width=W;c.height=H;const g=c.getContext('2d');if(!g)return
    const bg=g.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#2a1450');bg.addColorStop(.55,'#5b2d91');bg.addColorStop(1,'#1a0b33');g.fillStyle=bg;g.fillRect(0,0,W,H)
    let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
    for(let i=0;i<90;i++){g.fillStyle=`rgba(255,255,255,${.25+rnd()*.6})`;g.beginPath();g.arc(rnd()*W,rnd()*H*.55,rnd()*2.2+.4,0,7);g.fill()}
    g.fillStyle='#ffe9a8';g.shadowColor='#ffe9a8';g.shadowBlur=40;g.beginPath();g.arc(W/2,150,58,0,7);g.fill();g.shadowBlur=0;g.fillStyle='#3b1f70';g.beginPath();g.arc(W/2+24,138,52,0,7);g.fill()
    g.direction='rtl';g.textAlign='center';g.fillStyle='#ffe9a8';g.font='700 70px system-ui,Tahoma,sans-serif';g.fillText('هفتهٔ من',W/2,320)
    g.fillStyle='#ffffffcc';g.font='400 38px system-ui,Tahoma,sans-serif';g.fillText(title,W/2,380)
    tiles.forEach(([ic,lb,v],i)=>{const col=i%2,row=Math.floor(i/2);const w=440,h=230,x=W/2-w-15+col*(w+30),y=450+row*(h+26)
      rr(g,x,y,w,h,36);g.fillStyle='rgba(255,255,255,.12)';g.fill();g.strokeStyle='rgba(255,255,255,.28)';g.lineWidth=2;g.stroke()
      g.fillStyle='#fff';g.font='54px system-ui';g.fillText(ic,x+w/2,y+68);g.font='700 56px system-ui,Tahoma,sans-serif';g.fillText(v,x+w/2,y+142);g.fillStyle='#ffffffaa';g.font='400 30px system-ui,Tahoma,sans-serif';g.fillText(lb,x+w/2,y+192)})
    g.fillStyle='#ffd1f0';g.font='600 38px system-ui,Tahoma,sans-serif';g.fillText(line.replace(/[🚀🌿🌙]/gu,'').trim(),W/2,1240)
    g.fillStyle='#ffffff88';g.font='400 30px system-ui,Tahoma,sans-serif';g.fillText('LUNAR · Purple Moon 🌙',W/2,1300)})
  const save=()=>{const c=cv.current;if(!c)return;c.toBlob(b=>{if(!b)return;const f=new File([b],'lunar-week.png',{type:'image/png'});const nav=navigator as Navigator&{canShare?:(d:object)=>boolean};
    if(nav.canShare&&nav.canShare({files:[f]})){navigator.share({files:[f],title:'LUNAR'}).catch(()=>{})}else{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='lunar-week.png';a.click()}})}
  const dlt=(c:number,p:number)=>{const d=dl(c,p);return <span className={'delta '+(d>=0?'up':'dn')}>{d>=0?'▲':'▼'} {fa(Math.abs(d))}٪</span>}
  const empty=cur.focus+cur.tasks+cur.habit+cur.pages+cur.work+cur.spend===0
  return <div>
    <div className="row"><button onClick={()=>setOff(off+1)}>▶ هفتهٔ قبل</button><b>{title}</b><button disabled={off===0} onClick={()=>setOff(Math.max(0,off-1))}>هفتهٔ بعد ◀</button></div>
    <div className="cmpmsg" data-up={dl(cur.focus,prev.focus)>=0}>{line}</div>
    {empty?<Empty icon="🗓" text="در این هفته داده‌ای ثبت نشده است."/>:<>
    <Stats><Stat icon="🍅" label="تمرکز" value={hm(cur.focus)}/><Stat icon="✅" label="کار انجام‌شده" value={fa(cur.tasks)}/><Stat icon="🔁" label="تیک عادت‌ها" value={fa(cur.habit)}/></Stats>
    <div className="card"><h3>نسبت به هفتهٔ قبل</h3>
      <div className="item"><span style={{flex:1}}>🍅 تمرکز</span>{dlt(cur.focus,prev.focus)}</div><div className="item"><span style={{flex:1}}>✅ کارها</span>{dlt(cur.tasks,prev.tasks)}</div>
      <div className="item"><span style={{flex:1}}>🔁 عادت‌ها</span>{dlt(cur.habit,prev.habit)}</div><div className="item"><span style={{flex:1}}>📖 صفحه‌ها</span>{dlt(cur.pages,prev.pages)}</div>
      <div className="item"><span style={{flex:1}}>💪 ورزش</span>{dlt(cur.work,prev.work)}</div><div className="item"><span style={{flex:1}}>💰 هزینه</span>{dlt(cur.spend,prev.spend)}</div></div>
    <div className="card"><h3>نکته‌ها</h3>
      {cur.best&&cur.best.m>0&&<div className="item">🌟 بهترین روز تمرکز: {faDate(cur.best.d)} ({hm(cur.best.m)})</div>}
      {cur.top&&<div className="item">🛍 بیشترین هزینه: {cur.top[0]} ({money(cur.top[1])} تومان)</div>}
      {cur.mood>0&&<div className="item">💜 میانگین حال: {fa(Math.round(cur.mood*10)/10)} از ۵</div>}{cur.sleep>0&&<div className="item">😴 میانگین خواب: {fa(Math.round(cur.sleep*10)/10)} ساعت</div>}
      {cur.inc>0&&<div className="item">📈 درآمد این هفته: {money(cur.inc)} تومان</div>}</div></>}
    <div className="card"><h3>🖼 کارت هفته برای اشتراک‌گذاری</h3><canvas ref={cv} className="sharecv" style={{touchAction:'auto'}}/><div className="row"><button className="pbig" onClick={save}>⬇ ذخیره یا اشتراک‌گذاری</button></div></div>
  </div>}
