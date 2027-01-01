import { useState } from 'react'
import MoonChat, { ImportTab } from './MoonChat'
import { useS, uid, Task, Tabs, occurs, isDoneOn } from '../store'
import { Stat, Stats } from '../ui'
import { todayIso, faDate, fa, dnOfIso, isoOf } from '../jalali'
import { apiFetchJson } from '../api'
type Slot={time:string;label:string;id?:string;mins?:number}
const hm=(m:number)=>`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`
const toM=(s:string)=>{const[h,m]=s.split(':').map(Number);return h*60+m}
const daysAgo=(n:number)=>isoOf(dnOfIso(todayIso())-n)
export default function Companion({go,opn}:{go?:(s:string,sub?:string)=>void;opn?:(s:string)=>void}){
  const{s,set}=useS();const d=todayIso();const[tab,setTab]=useState('chat');const[plan,setPlan]=useState<Slot[]|null>(null)
  const[rt,setRt]=useState('');const[rd,setRd]=useState(d);const[rh,setRh]=useState('09:00');const[rk,setRk]=useState('general')
  const[gid,setGid]=useState('');const[steps,setSteps]=useState<{title:string;date:string}[]|null>(null)
  const[gt,setGt]=useState('');const[gdue,setGdue]=useState(d)
  const[aiBrief,setAiBrief]=useState<{kind:'morning'|'evening';text:string}|null>(null);const[briefBusy,setBriefBusy]=useState(false);const[briefErr,setBriefErr]=useState('')
  const pend=s.tasks.filter(t=>!t.done&&(!t.repeat||t.repeat==='none'))
  const overdue=pend.filter(t=>t.date<d),today=s.tasks.filter(t=>occurs(t,d,dnOfIso)&&!isDoneOn(t,d))
  const busy=s.tasks.filter(t=>occurs(t,d,dnOfIso)&&t.start&&t.end).map(t=>[toM(t.start!),toM(t.end!)])
  const askBrief=async(kind:'morning'|'evening')=>{
    setBriefBusy(true);setBriefErr('')
    try{
      const context={userName:s.life.name||'',todayIso:d,jalaliDate:faDate(d),openTasksToday:today.slice(0,10).map(k=>({title:k.title,prio:k.prio,mins:k.mins,start:k.start||null})),overdueCount:overdue.length,focusMinsToday:s.sessions.filter(x=>x.date===d).reduce((a,b)=>a+b.mins,0),waterGlassesToday:+(s.dayNotes['water:'+d]||0),winsToday:s.tasks.filter(t=>t.done&&t.date===d).slice(0,5).map(t=>t.title)}
      const res=await apiFetchJson<{text?:string;error?:string}>('/api/moon/brief',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,context})},28000)
      if(!res.ok){
        if(res.unavailable){
          const focusToday=s.sessions.filter(x=>x.date===d).reduce((a,b)=>a+b.mins,0)
          const waterToday=+(s.dayNotes['water:'+d]||0)
          const topTasks=[...overdue,...today].slice(0,3).map(t=>t.title).join('، ')
          const text=kind==='morning'
            ?`خلاصهٔ محلی صبح (${faDate(d)}): امروز ${fa(today.length)} کار باز${overdue.length?` و ${fa(overdue.length)} کار عقب‌افتاده`:''} داری.${topTasks?` اولویت‌های پیشنهادی: ${topTasks}.`:' روز خلوتی داری — می‌توانی یک قدم کوچک برای هدف اصلی‌ات برداری.'}\n(سرور هوش مصنوعی روی GitHub Pages متصل نیست؛ این جمع‌بندی روی دستگاه ساخته شد.)`
            :`مرور محلی شب (${faDate(d)}): امروز ${fa(wins.length)} کار تکمیل کردی، ${fa(focusToday)} دقیقه تمرکز داشتی و ${fa(waterToday)} لیوان آب ثبت شده.${today.length?` ${fa(today.length)} کار باز را می‌توانی با خیال راحت به فردا منتقل کنی.`:' همه کارهای امروز بسته شده؛ خسته نباشی!'}\n(سرور هوش مصنوعی روی GitHub Pages متصل نیست؛ این جمع‌بندی روی دستگاه ساخته شد.)`
          setAiBrief({kind,text})
          return
        }
        throw new Error(res.error||'دریافت خلاصه هوشمند انجام نشد.')
      }
      setAiBrief({kind,text:res.data?.text||''})
    }catch(e:any){setBriefErr(e?.message||'خطا در ارتباط با هوش مصنوعی.')}
    finally{setBriefBusy(false)}
  }
  const build=()=>{
    const q=[...overdue,...today.filter(t=>!overdue.includes(t))].filter(t=>!t.start).sort((a,b)=>a.prio-b.prio||a.date.localeCompare(b.date))
    let t=toM(s.settings.morning)+30,run=0;const out:Slot[]=[]
    const now=new Date();const nowM=now.getHours()*60+now.getMinutes();if(t<nowM)t=Math.ceil(nowM/15)*15
    for(const k of q){
      for(const[a,b] of busy){if(t<b&&t+k.mins>a)t=b}
      if(t+k.mins>20*60)break
      out.push({time:hm(t),label:k.title,id:k.id,mins:k.mins});t+=k.mins;run+=k.mins
      if(run>=90){out.push({time:hm(t),label:'استراحت ۱۵ دقیقه‌ای'});t+=15;run=0}}
    setPlan(out)}
  const apply=()=>{if(!plan)return;set(x=>({...x,tasks:x.tasks.map(k=>{const p=plan.find(z=>z.id===k.id);return p?{...k,date:d,start:p.time,end:hm(toM(p.time)+(p.mins||k.mins))}:k})}));setPlan(null);alert('برنامه اعمال شد')}
  const load=(iso:string)=>s.tasks.filter(t=>occurs(t,iso,dnOfIso)&&!isDoneOn(t,iso)).reduce((a,b)=>a+b.mins,0)
  const week=Array.from({length:7},(_,i)=>isoOf(dnOfIso(d)+i))
  const heavy=week.filter(x=>load(x)>360)
  const clash:Task[]=s.tasks.filter(a=>a.start&&occurs(a,d,dnOfIso)&&s.tasks.some(b=>b.id!==a.id&&b.start===a.start&&occurs(b,d,dnOfIso)))
  const lighten=(iso:string)=>{const move=s.tasks.filter(t=>t.date===iso&&t.prio===3&&(!t.repeat||t.repeat==='none'));if(!move.length)return alert('کار کم‌اولویتی برای انتقال نیست');
    if(confirm(`${move.length} کار کم‌اولویت به روز بعد منتقل شود؟`))set(x=>({...x,tasks:x.tasks.map(t=>move.some(m=>m.id===t.id)?{...t,date:isoOf(dnOfIso(iso)+1)}:t)}))}
  const w0=daysAgo(6);const wk=s.tasks.filter(t=>t.date>=w0&&t.date<=d),wd=wk.filter(t=>t.done).length
  const wm=s.sessions.filter(x=>x.date>=w0).reduce((a,b)=>a+b.mins,0)
  const todayFocus=s.sessions.filter(x=>x.date===d).reduce((a,b)=>a+b.mins,0)
  const wins=s.tasks.filter(t=>t.done&&t.date===d)
  const skinDays=Array.from({length:7},(_,i)=>daysAgo(i)).filter(x=>(s.routineLog[x]||[]).length>0).length
  const readDays=Array.from({length:7},(_,i)=>daysAgo(i)).filter(x=>(s.readLog[x]||0)>0).length
  const sleeps=s.rest.filter(r=>r.date>=w0);const avgSleep=sleeps.length?sleeps.reduce((a,b)=>a+b.sleep,0)/sleeps.length:0
  const studyDays=new Set(s.sessions.filter(x=>x.date>=w0).map(x=>x.date)).size
  const habits:string[]=[]
  if(s.sessions.length||s.rest.length||Object.keys(s.readLog).length||Object.keys(s.routineLog).length){
    habits.push(`تمرکز در ${fa(studyDays)} روز از ۷ روز اخیر ثبت شده${studyDays<4?'؛ یک جلسهٔ کوتاه روزانه می‌تواند ثبات بیاورد.':'.'}`)
    habits.push(`مطالعه در ${fa(readDays)} روز ثبت شده.`);habits.push(`روتین پوست در ${fa(skinDays)} روز تیک خورده.`)
    if(sleeps.length)habits.push(`میانگین خواب ثبت‌شده: ${fa(Math.round(avgSleep*10)/10)} ساعت${avgSleep<7?' (کمتر از ۷ ساعت)':''}.`)}
  const goal=s.goals.find(g=>g.id===gid)
  const split=()=>{if(!goal)return;const a=dnOfIso(d),b=Math.max(a+4,dnOfIso(goal.due));const n=4;setSteps(Array.from({length:n},(_,i)=>({title:`${goal.title} — مرحلهٔ ${fa(i+1)} از ${fa(n)}`,date:isoOf(a+Math.round((b-a)*(i+1)/n))})))}
  const saveSteps=()=>{if(!goal||!steps)return;set(x=>({...x,goals:x.goals.map(g=>g.id===goal.id?{...g,steps:steps.map(st=>({id:uid(),title:st.title,done:false}))}:g),tasks:[...x.tasks,...steps.map(st=>({id:uid(),title:st.title,cat:'کارها و پروژه‌ها',date:st.date,mins:45,prio:2 as const,done:false,repeat:'none' as const}))]}));setSteps(null);alert('ذخیره شد')}
  const overload=wm>0&&todayFocus>=90
  return <div><Stats><Stat icon="⏰" label="عقب‌افتاده" value={fa(overdue.length)}/><Stat icon="📋" label="باز امروز" value={fa(today.length)}/><Stat icon="🔔" label="یادآور فعال" value={fa(s.reminders.filter(r=>r.on).length)}/></Stats><Tabs v={tab} on={setTab} items={[['chat','💬 دستیار'],['plan','برنامهٔ روز'],['adjust','تنظیم برنامه'],['report','گزارش'],['goal','هدف'],['habit','عادت‌ها و استراحت'],['remind','یادآورها'],['import','📋 ChatGPT']]}/>
    {tab==='chat'&&<MoonChat go={go} opn={opn} tab={setTab}/>}{tab==='import'&&<ImportTab/>}
    {tab==='plan'&&<div className="card"><h3>🌅 خلاصه صبح — {fa(s.settings.morning)}</h3><p>کارهای باز امروز: {fa(today.length)} · عقب‌افتاده: {fa(overdue.length)}</p>
      <div className="row"><button onClick={build}>برنامه‌ریزی روز من</button><button disabled={briefBusy} onClick={()=>askBrief('morning')}>{briefBusy?'در حال نوشتن…':'خلاصه هوشمند صبح'}</button><button disabled={briefBusy} onClick={()=>askBrief('evening')}>{briefBusy?'در حال نوشتن…':'مرور هوشمند شب'}</button></div>
      {briefErr&&<p className="muted" style={{color:'#ffb0c4'}}>{briefErr}</p>}
      {aiBrief&&<div className="mn-brief"><b>{aiBrief.kind==='morning'?'🌅 خلاصه هوشمند صبح':'🌙 مرور هوشمند شب'}</b><p>{aiBrief.text}</p></div>}
      {plan&&<div><h4>پیشنهاد (اعمال نشده)</h4>{plan.length?plan.map((p,i)=><div className="item" key={i}>{fa(p.time)} — {p.label}</div>):<p>کار بدون ساعت برای برنامه‌ریزی نیست.</p>}
        <div className="row"><button onClick={apply}>تأیید و اعمال</button><button onClick={build}>ساخت دوباره</button><button onClick={()=>setPlan(null)}>رد</button></div></div>}
      <h3>🌙 مرور شب — {fa(s.settings.evening)}</h3><p>انجام‌شده: {wins.length?wins.slice(0,3).map(w=>w.title).join('، '):'ثبت نشده'} · ناتمام: {fa(today.length)} · پیشرفت: {today.length+wins.length?fa(Math.round(wins.length/(today.length+wins.length)*100))+'٪':'داده‌ای ثبت نشده'}</p>
      <p>مانع اصلی: {overdue.length?`${fa(overdue.length)} کار عقب‌افتاده`:'ثبت نشده'}</p>
      <button onClick={()=>{const w=wins.slice(0,3).map(x=>x.title);set(x=>{const e=x.journal.find(j=>j.date===d);const wn=[w[0]||'',w[1]||'',w[2]||''];return e?{...x,journal:x.journal.map(j=>j.date===d?{...j,wins:wn}:j)}:{...x,journal:[...x.journal,{id:uid(),date:d,mood:'',energy:3,gratitude:'',wins:wn,hard:'',text:'',memory:''}]}});alert('در ژورنال امروز ذخیره شد')}}>ذخیره در ژورنال</button></div>}
    {tab==='adjust'&&<div className="card"><h3>بررسی برنامه</h3>
      <p>کارهای عقب‌افتاده: {overdue.length?'':'موردی نیست.'}</p>{overdue.map(t=><div className="item" key={t.id}>{t.title} — {faDate(t.date)}<button onClick={()=>set(x=>({...x,tasks:x.tasks.map(k=>k.id===t.id?{...k,date:d}:k)}))}>انتقال به امروز</button></div>)}
      <p>روزهای پرکار (بیش از ۶ ساعت): {heavy.length?'':'موردی نیست.'}</p>{heavy.map(x=><div className="item" key={x}>{faDate(x)} — {fa(Math.round(load(x)/60*10)/10)} ساعت<button onClick={()=>lighten(x)}>سبک‌کردن</button></div>)}
      <p>تداخل ساعت امروز: {clash.length?clash.map(c=>c.title).join('، '):'موردی نیست.'}</p>
      <p>تغییرات فقط با تأیید شما انجام می‌شود.</p></div>}
    {tab==='report'&&<div className="card"><h3>گزارش هفتگی</h3><p>کل کارها: {fa(wk.length)} · انجام‌شده: {fa(wd)} · باقی‌مانده: {fa(wk.length-wd)} · {wk.length?fa(Math.round(wd/wk.length*100))+'٪':'—'}</p>
      <p>زمان تمرکز: {fa(wm)} دقیقه · جلسات: {fa(s.sessions.filter(x=>x.date>=w0).length)} · کتاب‌های در حال خواندن: {fa(s.books.filter(b=>b.status==='reading').length)}</p>
      <p>صفحات خوانده‌شده: {fa(Array.from({length:7},(_,i)=>s.readLog[daysAgo(i)]||0).reduce((a,b)=>a+b,0))} · روزهای روتین پوست: {fa(skinDays)}</p>
      <p>نکات: {wk.length-wd>0?`${fa(wk.length-wd)} کار باز دارید؛ از «تنظیم برنامه» استفاده کنید.`:'کار بازی نمانده.'}</p></div>}
    {tab==='goal'&&<div className="card"><h3>هدف جدید</h3><div className="row"><input placeholder="عنوان هدف" value={gt} onChange={e=>setGt(e.target.value)}/><input type="date" value={gdue} onChange={e=>setGdue(e.target.value)}/>
      <button onClick={()=>{if(gt.trim()){set(x=>({...x,goals:[...x.goals,{id:uid(),title:gt,area:'general',target:100,progress:0,due:gdue,steps:[]}]}));setGt('')}}}>افزودن</button></div>
      <select value={gid} onChange={e=>{setGid(e.target.value);setSteps(null)}}><option value="">انتخاب هدف</option>{s.goals.map(g=><option key={g.id} value={g.id}>{g.title}</option>)}</select>
      {goal&&<><button onClick={split}>تقسیم به مراحل</button>{goal.steps.map(st=><label className="item" key={st.id}><input type="checkbox" checked={st.done} onChange={()=>set(x=>({...x,goals:x.goals.map(g=>g.id===goal.id?{...g,steps:g.steps.map(k=>k.id===st.id?{...k,done:!k.done}:k)}:g)}))}/>{st.title}</label>)}
        <small>پیشرفت: {fa(goal.steps.filter(k=>k.done).length)}/{fa(goal.steps.length)}</small></>}
      {steps&&<div><h4>پیشنهاد (ذخیره نشده)</h4>{steps.map((st,i)=><div className="item" key={i}>{faDate(st.date)} — {st.title}</div>)}<div className="row"><button onClick={saveSteps}>تأیید و ذخیره</button><button onClick={()=>setSteps(null)}>رد</button></div></div>}</div>}
    {tab==='habit'&&<div className="card"><h3>مرور عادت‌ها</h3>{habits.length?habits.map((h,i)=><p key={i}>{h}</p>):<p className="muted">هنوز دادهٔ کافی ثبت نشده.</p>}
      <h3>پیشنهاد استراحت</h3><p>{overload?`امروز ${fa(todayFocus)} دقیقه تمرکز ثبت شده؛ یک استراحت ۱۰ تا ۱۵ دقیقه‌ای، کمی آب و کشش پیشنهاد می‌شود.`:'فعلاً تمرکز طولانی ثبت نشده؛ استراحت اجباری لازم نیست.'}</p></div>}
    {tab==='remind'&&<div className="card"><div className="row"><input placeholder="عنوان" value={rt} onChange={e=>setRt(e.target.value)}/><input type="date" value={rd} onChange={e=>setRd(e.target.value)}/><input type="time" value={rh} onChange={e=>setRh(e.target.value)}/>
      <select value={rk} onChange={e=>setRk(e.target.value)}>{[['general','عمومی'],['study','مطالعه'],['skin','پوست'],['read','کتاب'],['sleep','خواب'],['goal','هدف']].map(([k,l])=><option key={k} value={k}>{l}</option>)}</select>
      <button onClick={()=>{if(rt.trim()){set(x=>({...x,reminders:[...x.reminders,{id:uid(),title:rt,date:rd,time:rh,on:true,kind:rk}]}));setRt('')}}}>افزودن</button></div>
      {[...s.reminders].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).map(r=><div className="item" key={r.id}><input type="checkbox" checked={r.on} onChange={()=>set(x=>({...x,reminders:x.reminders.map(k=>k.id===r.id?{...k,on:!k.on}:k)}))}/>
        <input value={r.title} onChange={e=>set(x=>({...x,reminders:x.reminders.map(k=>k.id===r.id?{...k,title:e.target.value}:k)}))}/>{faDate(r.date)} {fa(r.time)}
        <button onClick={()=>set(x=>({...x,reminders:x.reminders.filter(k=>k.id!==r.id)}))}>🗑</button></div>)}
      <small className="muted">یادآورها فقط وقتی برنامه باز است بررسی می‌شوند؛ اعلان وقتی برنامه بسته است به سرور Push نیاز دارد.</small></div>}
  </div>}
