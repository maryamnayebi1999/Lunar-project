import { QuickChips } from '../ui'
import { useRef, useState } from 'react'
import Gauge from '../Gauge'
import { useS, uid, CycleLog } from '../store'
import { d2j,j2d,monthLen,MONTHS,WEEKDAYS,fa,isoOf,dnOfIso,todayIso,weekdayIdx,faDate } from '../jalali'
import { phaseOn, timeline, segments, addPeriod, removeAt, PHN } from '../cyclelib'
const FLOW=['هیچ','کم','متوسط','زیاد'],PAIN=['هیچ','خفیف','متوسط','شدید']
const SYM=['نفخ','سردرد','جوش','خستگی','گرفتگی عضلانی','حساسیت سینه']
const blank:CycleLog={flow:0,pain:0,mood:'',symptoms:[],energy:3,sleep:7,appetite:'',note:''}
export default function CycleTab(){
  const{s,set}=useS();const today=todayIso();const tj=d2j(dnOfIso(today))
  const[y,setY]=useState(tj.jy);const[m,setM]=useState(tj.jm);const[sel,setSel]=useState(today);const[cs,setCs]=useState('')
  const cy=[...s.cycles].sort((a,b)=>a.start.localeCompare(b.start))
  const lens=cy.slice(1).map((c,i)=>dnOfIso(c.start)-dnOfIso(cy[i].start)).filter(n=>n>=15&&n<=60)
  const avg=lens.length?Math.round(lens.reduce((a,b)=>a+b,0)/lens.length):0
  const durs=cy.filter(c=>c.end).map(c=>dnOfIso(c.end)-dnOfIso(c.start)+1)
  const pavg=durs.length?Math.round(durs.reduce((a,b)=>a+b,0)/durs.length):5
  const last=cy[cy.length-1];const day=last?dnOfIso(today)-dnOfIso(last.start)+1:0
  const L=avg||28;const left=last?L-day+1:null
  const phase=!last?'—':day<=pavg?'قاعدگی':day<=L*0.45?'پیش از میانهٔ چرخه (تخمینی)':day<=L*0.55?'میانهٔ چرخه (تخمینی)':'نیمهٔ دوم چرخه (تخمینی)'
  const predStart=last?isoOf(dnOfIso(last.start)+L):''
  const inPeriod=(iso:string)=>cy.some(c=>iso>=c.start&&iso<=(c.end||c.start))
  const log=s.cycleLogs[sel]||blank
  const up=(p:Partial<CycleLog>)=>set(x=>({...x,cycleLogs:{...x.cycleLogs,[sel]:{...(x.cycleLogs[sel]||blank),...p}}}))
  const first=j2d(y,m,1),off=weekdayIdx(first),len=monthLen(y,m)
  const cells:(number|null)[]=[...Array(off).fill(null),...Array.from({length:len},(_,i)=>first+i)]
  const nav=(d:number)=>{let mm=m+d,yy=y;if(mm>12){mm=1;yy++}if(mm<1){mm=12;yy--}setM(mm);setY(yy)}
  const R=70,C=2*Math.PI*R,frac=last?Math.min(1,day/L):0
  const startToday=()=>{if(last&&!last.end&&today>=last.start&&dnOfIso(today)-dnOfIso(last.start)<15)return alert('یک پریود باز وجود دارد');set(x=>({...x,cycles:[...x.cycles,{id:uid(),start:today,end:''}]}))}
  const endToday=()=>{const o=[...cy].reverse().find(c=>!c.end);if(!o)return alert('پریود بازی نیست');if(today<o.start)return;set(x=>({...x,cycles:x.cycles.map(c=>c.id===o.id?{...c,end:today}:c)}))}
  const[pv,setPv]=useState('');const logRef=useRef<HTMLDivElement>(null)
  const ov=Math.max(pavg+3,L-14),fS=Math.max(pavg+1,ov-5)
  const cp=phaseOn(today,s.cycles);const pk=!last?'none':cp.p==='period'?'period':cp.p==='ovulation'?'ovul':cp.fertile?'fertile':cp.p==='none'?'luteal':cp.p
  const[plen,setPlen]=useState(0);const PL=plen||pavg;const TLN=timeline(s.cycles,2);const sd=(iso:string)=>{const j=d2j(dnOfIso(iso));return fa(j.jd)+' '+MONTHS[j.jm-1]}
  const goDate=(v:string)=>{if(!v)return;setSel(v);const j=d2j(dnOfIso(v));setY(j.jy);setM(j.jm)}
  const addP=(start:string)=>set(x=>({...x,cycles:addPeriod(x.cycles,start,PL,uid())}))
  const rel=(n:number)=>isoOf(dnOfIso(today)-n)
  const PH:Record<string,{ic:string;n:string;c:string;t:string}>={
    period:{ic:'🔴',n:'پریود',c:'#f2708f',t:'قاعدگی فعال است. استراحت، گرما و نوشیدنی‌های گرم می‌تواند کمک کند و انرژی معمولاً کمتر است.'},
    follicular:{ic:'🌱',n:'فولیکولار',c:'#8fb8a6',t:'بدن در حال آماده‌شدن است؛ انرژی و خلق معمولاً رو به بهبود می‌رود.'},
    fertile:{ic:'🌿',n:'بارور',c:'#5cc4a0',t:'پنجرهٔ بارور باز است. استروژن به اوج می‌رسد و انرژی معمولاً بالاست.'},
    ovul:{ic:'⭐',n:'تخمک‌گذاری',c:'#f2b33d',t:'نزدیک روز تخمک‌گذاری تخمینی هستی؛ انرژی و حال خوب معمولاً در اوج است.'},
    luteal:{ic:'🌙',n:'لوتئال',c:'#9a86d4',t:'پروژسترون بالا می‌رود؛ ممکن است انرژی کمتر یا خلق حساس‌تر شود. به خودت مهربان باش.'}}
  const info=PH[pv||(pk==='none'?'fertile':pk)]
  const CX=130,RR=108,CC=2*Math.PI*RR,fr=(x:number)=>Math.max(0,Math.min(1,x/L))
  const segs:[number,number,string][]=[[0,pavg,PH.period.c],[pavg,fS-1,PH.follicular.c],[fS-1,ov+1,PH.fertile.c],[ov+1,L,PH.luteal.c]]
  const arc=(a:number,b:number,col:string,op:number,key:string)=>b>a?<circle key={key} cx={CX} cy={CX} r={RR} fill="none" stroke={col} strokeOpacity={op} strokeWidth="18" strokeDasharray={`${CC*(b-a)} ${CC}`} strokeDashoffset={-CC*a} transform={`rotate(-90 ${CX} ${CX})`}/>:null
  const ang=fr(day)*2*Math.PI-Math.PI/2
  const toLog=()=>{setSel(today);window.setTimeout(()=>{const el=logRef.current;if(el&&el.scrollIntoView)el.scrollIntoView({behavior:'smooth',block:'start'})},60)}
  return <div className="cyc">
    <div className="chero">
      <div className="cring"><svg viewBox="0 0 260 260" width="100%" height="100%"><circle cx={CX} cy={CX} r={RR} fill="none" stroke="#fbdce6" strokeWidth="18"/>
        {last&&segs.map(([a,b,c],i)=>arc(fr(a),fr(b),c,.3,'f'+i))}{last&&segs.map(([a,b,c],i)=>arc(fr(a),Math.min(fr(b),fr(day)),c,1,'e'+i))}
        {last&&<circle cx={CX+RR*Math.cos(ang)} cy={CX+RR*Math.sin(ang)} r="8" fill="#fff" stroke={(PH[pk]||PH.fertile).c} strokeWidth="4"/>}</svg>
        <div className="cmid"><b className="cnum">{last?fa(day):'—'}</b><small className="clbl">روز چرخه</small>{last?<span className="cpill" style={{color:(PH[pk]||PH.fertile).c,background:(PH[pk]||PH.fertile).c+'22'}}>{(PH[pk]||PH.fertile).ic} {(PH[pk]||PH.fertile).n}</span>:<span className="cpill" style={{color:'#9a7a86',background:'#f3e1e8'}}>پریود ثبت کنید</span>}</div></div>
      {last&&<div className="cof">روز {fa(day)} از {fa(L)}</div>}
      <div className="cchips">{['period','fertile','ovul','luteal'].map(k=><button key={k} className={(pv||pk)===k?'on':''} style={(pv||pk)===k?{borderColor:PH[k].c}:undefined} onClick={()=>setPv(pv===k?'':k)}><span>{PH[k].ic}</span><small>{PH[k].n}</small></button>)}</div>
      <div className="ccards"><div><span className="ci">📅</span><b>{last&&left!==null?fa(Math.max(0,left)):'—'}</b><small>روز تا پریود بعدی</small></div><div><span className="ci">🔄</span><b>{avg?fa(avg):'—'}</b><small>میانگین طول چرخه</small></div><div><span className="ci">🩸</span><b>{durs.length?fa(pavg):'—'}</b><small>میانگین طول پریود</small></div></div>
      <button className="clog" onClick={toLog}><span><b>ثبت امروز</b><small>جریان · علائم · خلق</small></span><i>✏️</i></button>
      <div className="cinfo"><span className="cico" style={{background:info.c+'33'}}>{info.ic}</span><div><b style={{color:info.c}}>فاز {info.n}</b><p>{info.t}</p></div></div>
      <p className="cnext">{last&&avg?`تخمین پریود بعدی: ${faDate(predStart)}`:'برای تخمین دقیق‌تر، حداقل دو پریود ثبت کنید.'}</p>
      <div className="row cact"><button onClick={startToday}>🔴 شروع پریود امروز</button><button onClick={endToday}>⚪ پایان پریود امروز</button></div>
      <small className="cnote">همهٔ پیش‌بینی‌ها تخمین بر پایهٔ سابقهٔ ثبت‌شدهٔ شماست؛ دقیق نیستند و ابزار تشخیصی یا پیشگیری از بارداری نیستند. داده‌ها فقط روی همین دستگاه می‌مانند.</small></div>
    <div className="row"><button onClick={()=>nav(-1)}>▶</button><b>{MONTHS[m-1]} {fa(y)}</b><button onClick={()=>nav(1)}>◀</button></div>
    <div className="grid7">{WEEKDAYS.map(d=><div key={d} className="wd">{d}</div>)}{cells.map((c,i)=>{if(c===null)return <div key={'e'+i}/>;const iso=isoOf(c);const cph=phaseOn(iso,s.cycles);const pc=inPeriod(iso)?PHN.period:PHN[cph.p];return <button key={c} className={'day'+(inPeriod(iso)?' per':'')+(iso===sel?' sel':'')+(iso===predStart?' pred':'')+(cph.predicted?' prd':'')} style={cph.p!=='none'||inPeriod(iso)?{background:pc.bg,borderColor:cph.fertile?'#5cc4a0':undefined,borderStyle:cph.predicted&&!inPeriod(iso)?'dashed':undefined}:undefined} onClick={()=>setSel(iso)}>{fa(d2j(c).jd)}<small>{s.cycleLogs[iso]?'•':''}{cph.isOv?'⭐':cph.fertile?'🌿':''}{iso===predStart?'؟':''}</small></button>})}</div>
    <div className="clegend">{(['period','follicular','ovulation','luteal'] as const).map(k=><span key={k}><i style={{background:PHN[k].bg,borderColor:PHN[k].c}}/>{PHN[k].ic} {PHN[k].n}</span>)}<span><i style={{background:'#c9f0e0',borderColor:'#5cc4a0'}}/>🌿 پنجرهٔ بارور (تخمینی)</span><span>⭐ روز تخمک‌گذاری</span><span>خط‌چین = پیش‌بینی</span></div>
    <div className="card"><h3>🗓 ثبت و ویرایش پریود (گذشته و حال)</h3>
      <div className="row"><input type="date" value={sel} onChange={e=>goDate(e.target.value)}/><b>{faDate(sel)}</b><small className="muted">{inPeriod(sel)?'🔴 در پریود ثبت‌شده':PHN[phaseOn(sel,s.cycles).p].n!=='—'?PHN[phaseOn(sel,s.cycles).p].ic+' '+PHN[phaseOn(sel,s.cycles).p].n+(phaseOn(sel,s.cycles).predicted?' (پیش‌بینی)':''):''}</small></div>
      <div className="row"><Gauge sm label="طول پریود (روز)" icon="🔴" min={1} max={10} value={PL} onChange={setPlen} tone="warn"/></div>
      <div className="row"><button onClick={()=>addP(sel)}>🔴 شروع پریود از {faDate(sel)}</button></div>
      <div className="row"><small className="muted">میان‌بُر:</small>{[[0,'امروز'],[1,'دیروز'],[2,'۲ روز پیش'],[3,'۳ روز پیش'],[7,'هفتهٔ پیش'],[14,'۲ هفتهٔ پیش'],[30,'۱ ماه پیش'],[60,'۲ ماه پیش'],[90,'۳ ماه پیش']].map(([n,l])=><button key={n as number} onClick={()=>{const d0=rel(n as number);addP(d0);goDate(d0)}}>{l}</button>)}</div>
      <div className="row">{inPeriod(sel)&&<button onClick={()=>{if(confirm('پریودِ شامل این روز حذف شود؟'))set(x=>({...x,cycles:removeAt(x.cycles,sel)}))}}>🗑 حذف پریودِ این روز</button>}{cy.some(c=>!c.end||c.end>=sel)&&cy.some(c=>sel>=c.start&&sel>=c.start&&(!c.end||sel<=c.end))&&<button onClick={()=>set(x=>({...x,cycles:x.cycles.map(c=>sel>=c.start&&sel<=(c.end||sel)?{...c,end:sel}:c)}))}>✂️ پایان پریود در این روز</button>}</div>
      <small className="muted">اگر روزی را اشتباهی ثبت کردی، همان روز را انتخاب کن و «حذف» را بزن؛ یا از فهرست پایین هر پریود را پاک کن. شروع‌های نزدیک به هم (تا ۳ روز) یکی حساب می‌شوند.</small></div>
    <div className="card"><h3>🔮 برآورد فازها</h3>
      {!last?<p className="muted">برای برآورد فازها حداقل یک روز شروع پریود ثبت کن؛ هرچه چرخهٔ بیشتری ثبت کنی دقیق‌تر می‌شود.</p>:<>
        <p>الان: <b style={{color:(PH[pk]||PH.fertile).c}}>{(PH[pk]||PH.fertile).ic} {cp.p==='ovulation'?'تخمک‌گذاری':cp.p==='follicular'?'فولیکولار':cp.p==='luteal'?'لوتئال':cp.p==='period'?'پریود':'—'}</b>{cp.fertile?' · 🌿 در پنجرهٔ بارور (تخمینی)':''} · روز {fa(cp.day||day)} از {fa(cp.len||L)}</p>
        {(()=>{const c0=TLN.list.filter(q=>q.predicted||q.start<=today).slice(-3);const cur=TLN.list.filter(q=>q.start<=today).slice(-1)[0]||TLN.list[0];const tl=[cur,...TLN.list.filter(q=>q.start>cur.start)].slice(0,3);void c0
          return tl.map((q,i)=><div key={q.start} className="cfc"><b>{i===0?'چرخهٔ جاری':i===1?'چرخهٔ بعدی (پیش‌بینی)':'چرخهٔ بعد از آن (پیش‌بینی)'} · از {sd(q.start)}</b>
            {segments(q).map(sg=><div key={sg.p} className="cfr" style={{borderInlineStartColor:PHN[sg.p].c}}><span>{PHN[sg.p].ic} {PHN[sg.p].n}</span><span>{sd(sg.from)} تا {sd(sg.to)}</span><small className="muted">{today>=sg.from&&today<=sg.to?'همین الان':today<sg.from?fa(Math.round(dnOfIso(sg.from)-dnOfIso(today)))+' روز دیگر':''}</small></div>)}</div>)})()}
        <small className="muted">میانگین طول چرخه {fa(TLN.st.avg)} روز · میانگین پریود {fa(TLN.st.pavg)} روز · بر پایهٔ {fa(TLN.st.n)} فاصله‌ٔ ثبت‌شده{TLN.st.n<3?' (برای دقت بیشتر حداقل ۳ چرخه ثبت کن)':''}{TLN.st.irregular?' · ⚠️ چرخه‌ها نامنظم‌اند و تخمین کم‌دقت است':''}.</small></>}
      <small className="muted">روش تقویمی: تخمک‌گذاری ≈ ۱۴ روز مانده به پریود بعدی. این‌ها فقط تخمین‌اند، برای پیشگیری از بارداری یا تشخیص پزشکی کافی نیستند.</small></div>
    <div className="card" ref={logRef}><h3>ثبت روز {faDate(sel)}</h3>
      <div className="gdash"><Gauge tone="warn" label="جریان" icon="🩸" min={0} max={FLOW.length-1} value={log.flow} words={FLOW} onChange={v=>up({flow:v})}/>
        <Gauge tone="warn" label="درد" icon="⚡" min={0} max={PAIN.length-1} value={log.pain} words={PAIN} onChange={v=>up({pain:v})}/>
        <Gauge tone="good" label="انرژی" icon="🔋" min={1} max={5} value={log.energy} onChange={v=>up({energy:v})}/>
        <Gauge label="خواب (ساعت)" icon="🌙" min={0} max={12} value={log.sleep} onChange={v=>up({sleep:v})}/></div>
      <div className="row">خلق: {['😊','😌','😐','😔','😡','🥺'].map(e=><button key={e} className={log.mood===e?'on':''} onClick={()=>up({mood:e})}>{e}</button>)}</div>
      <div className="row">{[...SYM,...Array.from(new Set(Object.values(s.cycleLogs).flatMap(l=>l.symptoms))).filter(k=>!SYM.includes(k))].map(k=><button key={k} className={log.symptoms.includes(k)?'on':''} onClick={()=>up({symptoms:log.symptoms.includes(k)?log.symptoms.filter(i=>i!==k):[...log.symptoms,k]})}>{k}</button>)}
        <input placeholder="علامت دلخواه" value={cs} onChange={e=>setCs(e.target.value)} style={{width:120}}/><button onClick={()=>{if(cs.trim()){up({symptoms:[...log.symptoms,cs.trim()]});setCs('')}}}>＋</button></div>
      <select value={log.appetite} onChange={e=>up({appetite:e.target.value})}><option value="">اشتها</option><option>کم</option><option>معمولی</option><option>زیاد</option></select>
      <QuickChips opts={['درد کمر','هوس شیرینی','کم‌انرژی','خوش‌خلق','نفخ','سردرد','حساس‌تر از همیشه']} onPick={o=>up({note:(log.note?log.note+'، ':'')+o})}/><textarea placeholder="یادداشت" value={log.note} onChange={e=>up({note:e.target.value})}/>
      <button onClick={()=>{if(confirm('ثبت این روز حذف شود؟'))set(x=>{const c={...x.cycleLogs};delete c[sel];return{...x,cycleLogs:c}})}}>حذف ثبت این روز</button></div>
    <div className="card"><h3>آمار</h3><p>تعداد پریود ثبت‌شده: {fa(cy.length)} · میانگین طول چرخه: {avg?fa(avg)+' روز':'—'} · میانگین طول پریود: {durs.length?fa(pavg)+' روز':'—'}</p>
      {[...cy].reverse().map(c=><div className="item" key={c.id}><input type="date" value={c.start} onChange={e=>{const v=e.target.value;if(v&&(!c.end||v<=c.end))set(x=>({...x,cycles:x.cycles.map(k=>k.id===c.id?{...k,start:v}:k)}))}}/> تا {c.end?faDate(c.end):'(باز)'}<input type="date" value={c.end} onChange={e=>set(x=>({...x,cycles:x.cycles.map(k=>k.id===c.id?{...k,end:e.target.value&&e.target.value>=k.start?e.target.value:k.end}:k)}))}/>
        <button onClick={()=>{if(confirm('حذف شود؟'))set(x=>({...x,cycles:x.cycles.filter(k=>k.id!==c.id)}))}}>🗑</button></div>)}</div>
  </div>}
