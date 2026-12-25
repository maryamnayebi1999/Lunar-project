import { todayIso, fa, dnOfIso, isoOf, d2j } from '../jalali'
import { useS } from '../store'
import { Empty } from '../ui'
const MS:Record<string,number>={'😄':5,'🥰':5,'🙂':4,'😊':4,'😐':3,'😴':3,'😔':2,'😢':2,'😡':1,'😰':2}
const clamp=(v:number)=>Math.round(Math.max(0,Math.min(100,v)))
export default function Insights(){
  const{s}=useS();const today=todayIso();const t0=dnOfIso(today);const wk=Array.from({length:7},(_,i)=>isoOf(t0-6+i));const d30=Array.from({length:30},(_,i)=>isoOf(t0-29+i))
  const focus=(d:string)=>s.sessions.filter(x=>x.date===d).reduce((a,b)=>a+b.mins,0)
  const f7=wk.reduce((a,d)=>a+focus(d),0);const pg=wk.reduce((a,d)=>a+(s.readLog[d]||0),0)
  const tj=d2j(t0);const mt=s.txs.filter(t=>{const j=d2j(dnOfIso(t.date));return j.jy===tj.jy&&j.jm===tj.jm});const inc=mt.filter(t=>t.type==='in').reduce((a,b)=>a+b.amount,0);const exp=mt.filter(t=>t.type==='out').reduce((a,b)=>a+b.amount,0)
  const hab=s.habits.length?s.habits.reduce((a,h)=>a+wk.filter(d=>h.days.includes(d)).length,0)/(s.habits.length*7)*100:0
  const sl=s.rest.filter(r=>r.date>=wk[0]);const sleepAvg=sl.length?sl.reduce((a,b)=>a+b.sleep,0)/sl.length:0
  const wo=s.workouts.filter(w=>w.date>=wk[0]).reduce((a,b)=>a+b.mins,0)
  const lg=s.goals.filter(g=>g.area.startsWith('life:')&&g.steps.length);const goalP=lg.length?lg.reduce((a,g)=>a+g.steps.filter(x=>x.done).length/g.steps.length,0)/lg.length*100:0
  const axes:[string,number][]=[['تمرکز',clamp(f7/(120*7)*100)],['مطالعه',clamp(pg/(20*7)*100)],['مالی',inc?clamp((inc-exp)/inc*200):0],['عادت‌ها',clamp(hab)],['خواب',clamp(sleepAvg/8*100)],['ورزش',clamp(wo/150*100)],['اهداف',clamp(goalP)]]
  const N=axes.length,R=100,cx=140,cy=130;const ang=(i:number)=>-Math.PI/2+i*2*Math.PI/N
  const P=(i:number,v:number)=>[cx+Math.cos(ang(i))*R*v/100,cy+Math.sin(ang(i))*R*v/100]
  const poly=axes.map(([,v],i)=>P(i,v).join(',')).join(' ');const avg=Math.round(axes.reduce((a,b)=>a+b[1],0)/N)
  const moodOf=(d:string)=>{const j=s.journal.find(x=>x.date===d)?.mood||s.dayNotes['mood:'+d];return j?MS[j]:undefined}
  const mood=d30.map(d=>({d,v:moodOf(d)}));const mp=mood.filter(m=>m.v!==undefined)
  const en=d30.map(d=>({d,v:s.journal.find(x=>x.date===d)?.energy})).filter(x=>x.v)
  const hi=s.rest.filter(r=>r.sleep>=7).map(r=>focus(r.date)),lo=s.rest.filter(r=>r.sleep<7).map(r=>focus(r.date));const av=(a:number[])=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):0
  const best=[...axes].sort((a,b)=>b[1]-a[1])[0],weak=[...axes].sort((a,b)=>a[1]-b[1])[0]
  const hasData=axes.some(a=>a[1]>0)
  return <div className="ins">
    <div className="card wheel"><h3>چرخهٔ زندگی (۷ روز اخیر)</h3>{!hasData?<Empty icon="🕸️" text="با ثبت تمرکز، مطالعه، خواب و عادت‌ها این چرخه ساخته می‌شود."/>:<>
      <svg viewBox="0 0 280 270" width="100%" style={{maxWidth:420,display:'block',margin:'auto'}}><defs><radialGradient id="rg"><stop offset="0" stopColor="#ffd1f0" stopOpacity=".8"/><stop offset="1" stopColor="#8f66c8" stopOpacity=".45"/></radialGradient></defs>
        {[25,50,75,100].map(l=><polygon key={l} points={axes.map((_,i)=>P(i,l).join(',')).join(' ')} fill="none" stroke="#ffffff2a"/>)}
        {axes.map((a,i)=>{const[x,y]=P(i,100);const[lx,ly]=P(i,122);return <g key={a[0]}><line x1={cx} y1={cy} x2={x} y2={y} stroke="#ffffff22"/><text x={lx} y={ly+3} textAnchor="middle" fontSize={10}>{a[0]}</text></g>})}
        <polygon className="radar" points={poly} fill="url(#rg)" stroke="#ffd1f0" strokeWidth={2.5} strokeLinejoin="round"/>
        {axes.map(([,v],i)=>{const[x,y]=P(i,v);return <circle key={i} cx={x} cy={y} r={4} fill="#fff"/>})}
        <text x={cx} y={cy+4} textAnchor="middle" fontSize={18} fontWeight={800}>{fa(avg)}</text></svg>
      <div className="item">🌟 قوی‌ترین بخش: <b>{best[0]}</b> ({fa(best[1])}٪)</div><div className="item">🌱 فرصت رشد: <b>{weak[0]}</b> ({fa(weak[1])}٪)</div></>}</div>
    <div className="card"><h3>حال ۳۰ روز اخیر</h3>{mp.length<2?<small className="muted">با ثبت حال در ژورنال یا ویجت «حال امروز»، نمودار اینجا ساخته می‌شود.</small>:
      <svg viewBox="0 0 300 100" width="100%" style={{direction:'ltr'}}><defs><linearGradient id="mg" x1="0" x2="1"><stop offset="0" stopColor="#8fd0ff"/><stop offset=".5" stopColor="#c79bff"/><stop offset="1" stopColor="#ff9ed2"/></linearGradient></defs>
        <path d={mood.map((m,i)=>m.v===undefined?'':(mood.slice(0,i).some(q=>q.v!==undefined)?'L':'M')+(i*10+5)+' '+(90-(m.v-1)*20)).join(' ')} fill="none" stroke="url(#mg)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" className="draw"/>
        {mood.map((m,i)=>m.v!==undefined&&<circle key={i} cx={i*10+5} cy={90-(m.v-1)*20} r={3.5} fill="#fff"/>)}</svg>}
      {en.length>1&&<div className="item">⚡ میانگین انرژی ژورنال: {fa(Math.round(en.reduce((a,b)=>a+(b.v||0),0)/en.length*10)/10)} از ۵</div>}</div>
    <div className="card"><h3>خواب و تمرکز</h3>{hi.length>=2&&lo.length>=2?<><div className="cmpgrid"><div className="cmpitem"><small>شب‌های خواب ≥ ۷ ساعت</small><b>{fa(av(hi))} د</b><small className="muted">تمرکز همان روز</small></div><div className="cmpitem"><small>خواب کمتر از ۷</small><b>{fa(av(lo))} د</b><small className="muted">تمرکز همان روز</small></div></div>
      <div className="item">{av(hi)>av(lo)?'😴 در داده‌های شما، خواب کافی با تمرکز بیشتر همراه بوده است.':'🤔 فعلاً رابطهٔ روشنی بین خواب و تمرکز در داده‌های شما دیده نمی‌شود.'}</div></>:<small className="muted">برای مقایسه، دست‌کم دو شب با خواب ≥ ۷ و دو شب کمتر ثبت کنید.</small>}
      <small className="muted">این‌ها فقط الگوهای ساده از داده‌های خودتان‌اند، نه نتیجهٔ علمی.</small></div>
  </div>}
