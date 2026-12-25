import { useState } from 'react'
import Gauge from '../Gauge'
import { useS } from '../store'
import { todayIso, fa, faDate, dnOfIso, isoOf, weekdayIdx, WEEKDAYS } from '../jalali'
import { Ring, Stat, Stats, Empty } from '../ui'
export default function PomoReport(){
  const{s,set}=useS();const[range,setRange]=useState<7|30>(7)
  const today=todayIso();const t0=dnOfIso(today);const goal=Math.max(10,+(s.dayNotes['pgoal']||120)||120)
  const byDay:Record<string,number>={};const cnt:Record<string,number>={}
  s.sessions.forEach(x=>{byDay[x.date]=(byDay[x.date]||0)+x.mins;cnt[x.date]=(cnt[x.date]||0)+1})
  const days=Array.from({length:range},(_,i)=>{const dn=t0-(range-1-i);const iso=isoOf(dn);return{dn,iso,m:byDay[iso]||0}})
  const inR=s.sessions.filter(x=>x.date>=days[0].iso&&x.date<=today)
  const tot=days.reduce((a,b)=>a+b.m,0);const act=days.filter(d=>d.m>0).length;const best=days.reduce((a,b)=>b.m>a.m?b:a,days[0])
  const mx=Math.max(goal,...days.map(d=>d.m),1)
  const keys=Object.keys(byDay).filter(k=>byDay[k]>0).sort()
  let cur=0;{let dn=byDay[today]?t0:t0-1;while(byDay[isoOf(dn)]){cur++;dn--}}
  let bestS=0;{let run=0,prev=-9;keys.forEach(k=>{const dn=dnOfIso(k);run=dn===prev+1?run+1:1;prev=dn;if(run>bestS)bestS=run})}
  const goalDays=days.filter(d=>d.m>=goal).length
  const tasks:Record<string,number>={};inR.forEach(x=>{const k=x.task||'بدون کار مشخص';tasks[k]=(tasks[k]||0)+x.mins})
  const trows=Object.entries(tasks).sort((a,b)=>b[1]-a[1]).slice(0,6);const tmax=Math.max(1,...trows.map(r=>r[1]))
  const catOf=(t:string)=>s.tasks.find(k=>k.title===t)?.cat||'سایر';const cats:Record<string,number>={};inR.forEach(x=>{const c=x.task?catOf(x.task):'بدون دسته';cats[c]=(cats[c]||0)+x.mins})
  const crows=Object.entries(cats).sort((a,b)=>b[1]-a[1]).slice(0,5)
  const wk=Array(7).fill(0);const wn=Array(7).fill(0);days.forEach(d=>{const w=weekdayIdx(d.dn);wk[w]+=d.m;wn[w]++})
  const wavg=wk.map((v,i)=>wn[i]?v/wn[i]:0);const wbest=wavg.indexOf(Math.max(...wavg))
  const hrs=Array(24).fill(0);inR.forEach(x=>{if(x.at)hrs[new Date(x.at).getHours()]+=x.mins});const hmax=Math.max(1,...hrs);const hasH=hrs.some(v=>v>0);const hbest=hrs.indexOf(Math.max(...hrs))
  const hs=today;const start=t0-weekdayIdx(t0)-11*7
  const cells=Array.from({length:84},(_,i)=>{const dn=start+Math.floor(i/7)*7+i%7;const iso=isoOf(dn);return{dn,iso,m:dn>t0?-1:byDay[iso]||0}})
  const level=(m:number)=>m<0?'#0000':m===0?'#ffffff14':m<goal*.34?'#8f66c88c':m<goal*.67?'#c79bffb3':m<goal?'#ffb3e0':'#ffe9a8'
  const csv=()=>{const rows=['date,minutes,sessions,task',...s.sessions.map(x=>[x.date,x.mins,1,'"'+(x.task||'').replace(/"/g,'""')+'"'].join(','))];const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.join('\n')],{type:'text/csv'}));a.download='lunar-focus.csv';a.click()}
  const hm=(m:number)=>m>=60?fa(Math.floor(m/60))+'س '+fa(m%60)+'د':fa(m)+'د'
  const mk=(off:number,len:number)=>Array.from({length:len},(_,i)=>{const dn=t0-off-(len-1-i);const iso=isoOf(dn);return{iso,dn,m:byDay[iso]||0,c:cnt[iso]||0}})
  const a7=mk(0,7),b7=mk(7,7),a30=mk(0,30),b30=mk(30,30);const sum=(l:{m:number}[])=>l.reduce((a,b)=>a+b.m,0);const sc=(l:{c:number}[])=>l.reduce((a,b)=>a+b.c,0);const ad=(l:{m:number}[])=>l.filter(x=>x.m>0).length
  const pct=(c:number,p:number)=>p?Math.round((c-p)/p*100):c?100:0
  const cm7=Math.max(1,...a7.map(x=>x.m),...b7.map(x=>x.m))
  const cmp=[['⏱ زمان تمرکز',sum(a7),sum(b7),hm],['🍅 جلسه‌ها',sc(a7),sc(b7),(v:number)=>fa(v)],['📅 روزهای فعال',ad(a7),ad(b7),(v:number)=>fa(v)]] as const
  const d7=pct(sum(a7),sum(b7));const A30=sum(a30),B30=sum(b30),M30=Math.max(1,A30,B30);const C1=2*Math.PI*60,C2=2*Math.PI*42
  const W=300,H=130,bw=W/range
  return <div className="prep">
    <div className="row"><button className={range===7?'on':''} onClick={()=>setRange(7)}>۷ روز</button><button className={range===30?'on':''} onClick={()=>setRange(30)}>۳۰ روز</button>
      <Gauge sm label="هدف روزانه (دقیقه)" icon="🎯" min={10} max={Math.max(480,goal)} step={10} fine={10} value={goal} onChange={v=>set(x=>({...x,dayNotes:{...x.dayNotes,pgoal:String(Math.max(10,v))}}))}/></div>
    {s.sessions.length===0?<Empty icon="🍅" text="هنوز جلسه‌ای ثبت نشده؛ یک پومودورو را تمام کنید تا گزارش ساخته شود."/>:<>
    <Stats><Ring value={byDay[today]||0} max={goal} label="امروز نسبت به هدف" color="#ffb3e0"/><Stat icon="⏱" label={'مجموع '+fa(range)+' روز'} value={hm(tot)}/><Stat icon="🍅" label="جلسه" value={fa(inR.length)}/><Stat icon="📈" label="میانگین روز فعال" value={act?hm(Math.round(tot/act)):'—'}/></Stats>
    <Stats><Stat icon="🔥" label="رشتهٔ فعلی (روز)" value={fa(cur)}/><Stat icon="🏆" label="بهترین رشته" value={fa(bestS)}/><Stat icon="🎯" label="روزهای رسیده به هدف" value={fa(goalDays)}/></Stats>
    <div className="card cmpcard"><h3>مقایسه: این هفته در برابر هفتهٔ قبل</h3>
      <div className="cmpmsg" data-up={d7>=0}>{sum(a7)===0&&sum(b7)===0?'هنوز داده‌ای برای مقایسه نیست':d7>=0?`🚀 ${fa(d7)}٪ بیشتر از هفتهٔ قبل تمرکز کرده‌اید`:`🌿 ${fa(-d7)}٪ کمتر از هفتهٔ قبل؛ با یک جلسهٔ کوتاه جبران کنید`}</div>
      <svg viewBox="0 0 300 150" width="100%" style={{direction:'ltr'}}><defs><linearGradient id="gc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd1f0"/><stop offset="1" stopColor="#8f66c8"/></linearGradient><linearGradient id="gp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff55"/><stop offset="1" stopColor="#ffffff1a"/></linearGradient></defs>
        {[0,.5,1].map(f=><line key={f} x1={0} x2={300} y1={120-f*100} y2={120-f*100} stroke="#ffffff22" strokeDasharray="3 5"/>)}
        {a7.map((d,i)=>{const hc=d.m/cm7*100,hp=b7[i].m/cm7*100;return <g key={i}><rect className="gbar" x={i*42+8} width={14} y={120-hp} height={hp} rx={5} fill="url(#gp)" style={{animationDelay:i*.06+'s'}}><title>قبل: {b7[i].m}</title></rect>
          <rect className="gbar" x={i*42+24} width={14} y={120-hc} height={hc} rx={5} fill="url(#gc)" style={{animationDelay:i*.06+.1+'s'}}><title>الان: {d.m}</title></rect>
          <text x={i*42+23} y={138} textAnchor="middle" fontSize={9}>{WEEKDAYS[weekdayIdx(d.dn)].slice(0,3)}</text></g>})}</svg>
      <div className="row cmplegend"><span><i style={{background:'#ffffff55'}}/>هفتهٔ قبل</span><span><i style={{background:'linear-gradient(#ffd1f0,#8f66c8)'}}/>این هفته</span></div>
      <div className="cmpgrid">{cmp.map(([l,c,p,f])=>{const d=pct(c,p);return <div className="cmpitem" key={l}><small>{l}</small><b>{f(c)}</b><small className="muted">قبل: {f(p)}</small><span className={'delta '+(d>=0?'up':'dn')}>{d>=0?'▲':'▼'} {fa(Math.abs(d))}٪</span></div>})}</div>
      <div className="row" style={{alignItems:'center',justifyContent:'center',gap:16}}><svg viewBox="0 0 150 150" width={150} style={{transform:'rotate(-90deg)'}}><defs><linearGradient id="gr1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffd1f0"/><stop offset="1" stopColor="#c79bff"/></linearGradient></defs>
          <circle cx={75} cy={75} r={60} fill="none" stroke="#ffffff18" strokeWidth={12}/><circle cx={75} cy={75} r={60} fill="none" stroke="url(#gr1)" strokeWidth={12} strokeLinecap="round" strokeDasharray={`${C1*A30/M30} ${C1}`} style={{transition:'all .8s'}}/>
          <circle cx={75} cy={75} r={42} fill="none" stroke="#ffffff18" strokeWidth={12}/><circle cx={75} cy={75} r={42} fill="none" stroke="#8fd0ff" strokeOpacity=".7" strokeWidth={12} strokeLinecap="round" strokeDasharray={`${C2*B30/M30} ${C2}`} style={{transition:'all .8s'}}/></svg>
        <div><b>۳۰ روز اخیر</b><div>🟣 {hm(A30)}</div><div>🔵 ۳۰ روز قبل‌تر: {hm(B30)}</div><span className={'delta '+(pct(A30,B30)>=0?'up':'dn')}>{pct(A30,B30)>=0?'▲':'▼'} {fa(Math.abs(pct(A30,B30)))}٪</span></div></div></div>
    <div className="card"><h3>دقایق تمرکز روزانه</h3><svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{direction:'ltr'}}>
      <line x1={0} x2={W} y1={H-20-goal/mx*(H-30)} y2={H-20-goal/mx*(H-30)} stroke="#ffe9a8" strokeDasharray="4 4" opacity=".7"/>
      {days.map((d,i)=>{const h=d.m/mx*(H-30);return <g key={d.iso}><rect x={i*bw+bw*.15} width={bw*.7} y={H-20-h} height={h} rx={3} fill={d.m>=goal?'#ffe9a8':'#c79bff'}><title>{faDate(d.iso)}: {d.m}</title></rect>
        {(range===7||i%5===0)&&<text x={i*bw+bw/2} y={H-6} textAnchor="middle" fontSize={range===7?9:7}>{range===7?WEEKDAYS[weekdayIdx(d.dn)].slice(0,3):fa(d.iso.slice(8))}</text>}</g>})}</svg>
      <small className="muted">خط زرد: هدف روزانه · میله‌های طلایی: روزهای رسیده به هدف</small></div>
    <div className="card"><h3>نقشهٔ ۱۲ هفتهٔ اخیر</h3><div className="pheat">{cells.map(c=><div key={c.dn} title={c.m>=0?faDate(c.iso)+' · '+c.m+'د':''} style={{background:level(c.m),outline:c.iso===hs?'2px solid #fff':'none'}}/>)}</div></div>
    {trows.length>0&&<div className="card"><h3>زمان به تفکیک کار</h3>{trows.map(([k,v])=><div className="hbar" key={k}><span>{k}</span><div className="pbar"><i style={{width:v/tmax*100+'%',background:'#c79bff'}}/></div><b>{hm(v)}</b></div>)}
      {crows.length>0&&<><h3>به تفکیک دسته</h3>{crows.map(([k,v])=><div className="hbar" key={k}><span>{k}</span><div className="pbar"><i style={{width:v/Math.max(1,crows[0][1])*100+'%',background:'#ff9ed2'}}/></div><b>{hm(v)}</b></div>)}</>}</div>}
    <div className="card"><h3>الگوی تمرکز شما</h3><div className="row" style={{direction:'ltr',alignItems:'flex-end',height:70,gap:3,flexWrap:'nowrap'}}>{wavg.map((v,i)=><div key={i} style={{flex:1,textAlign:'center'}}><div style={{height:Math.max(3,v/Math.max(1,...wavg)*50),background:i===wbest&&v>0?'#ffe9a8':'#c79bff',borderRadius:4}}/><small style={{fontSize:9}}>{WEEKDAYS[i].slice(0,2)}</small></div>)}</div>
      {wavg[wbest]>0&&<div className="item">📅 بهترین روز هفته: {WEEKDAYS[wbest]} (میانگین {hm(Math.round(wavg[wbest]))})</div>}
      {hasH?<><div className="row" style={{direction:'ltr',alignItems:'flex-end',height:56,gap:2,flexWrap:'nowrap'}}>{hrs.map((v,i)=><div key={i} title={i+':00'} style={{flex:1,height:Math.max(2,v/hmax*50),background:i===hbest?'#ffe9a8':'#8f66c8',borderRadius:2}}/>)}</div><div className="item">🕘 پربازده‌ترین ساعت: {fa(hbest)}:۰۰ تا {fa((hbest+1)%24)}:۰۰</div></>:<small className="muted">ساعت جلسه‌ها از این پس ثبت می‌شود و بعد از چند جلسه نمودار ساعت‌های طلایی شما نمایش داده می‌شود.</small>}
      {best.m>0&&<div className="item">🌟 بهترین روز بازه: {faDate(best.iso)} با {hm(best.m)}</div>}</div>
    {s.sessions.some(x=>x.note||x.ink)&&<div className="card"><h3>📝 یادداشت جلسه‌ها</h3>{[...s.sessions].filter(x=>x.note||x.ink).reverse().slice(0,8).map(x=><div className="snote" key={x.id}><small>{faDate(x.date)} · {fa(x.mins)}د{x.task?' · '+x.task:''}</small>{x.note&&<p>{x.note}</p>}{x.ink&&<img src={x.ink} alt="" />}</div>)}</div>}
    <div className="row"><button onClick={csv}>⬇ خروجی CSV</button></div></>}
  </div>}
