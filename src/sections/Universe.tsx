import { useState, CSSProperties } from 'react'
import { useS, uid, Tabs, occurs, isDoneOn, Task, LifeGoal, Pipe, Refl } from '../store'
import { Ring } from '../ui'
import { TickBox } from '../Tickables'
import { blip } from '../sound'
import { AREAS, catOf, STATUS, STATUS_ORDER, HZ, STAGES, DOCS, LEARN, LSTATE, LNAME, SEED_ROUTINES, LUMI_URL, ROYA_PROFILE } from '../profile'
import { applyMasterProfile } from '../profileApply'
import { todayIso, dnOfIso, isoOf, fa, faDate } from '../jalali'
type Props={go:(s:string,sub?:string)=>void;opn:(s:string)=>void}
const EMPTY_R:Refl={w:['','',''],o:'',t:''}
const blipOk=()=>{blip(760)}
export default function Universe({go,opn}:Props){
  const{s,set}=useS();const L=s.life;const today=todayIso();const t0=dnOfIso(today)
  const[tab,setTab]=useState('dash');const[fs,setFs]=useState('all')
  const[ga,setGa]=useState(AREAS[0].id);const[gh,setGh]=useState('quarter');const[gt,setGt]=useState('')
  const[pk,setPk]=useState('PhD');const[pt,setPt]=useState('');const[pp,setPp]=useState('');const[pd,setPd]=useState('');const[pf,setPf]=useState(true)
  const[ppT,setPpT]=useState('');const[ppN,setPpN]=useState('');const[et,setEt]=useState(LEARN[0].topics[0]);const[ex,setEx]=useState('');const[rv,setRv]=useState('')
  const days14=Array.from({length:14},(_,i)=>isoOf(t0-i))
  const onDay=(iso:string)=>s.tasks.filter(k=>occurs(k,iso,dnOfIso))
  const todays=onDay(today).filter(k=>!isDoneOn(k,today)).sort((a,b)=>a.prio-b.prio||(a.start||'99').localeCompare(b.start||'99'))
  const doneToday=onDay(today).filter(k=>isDoneOn(k,today)).length
  const overdue=s.tasks.filter(k=>(!k.repeat||k.repeat==='none')&&!k.done&&k.date<today)
  const toggle=(k:Task)=>set(x=>({...x,tasks:x.tasks.map(y=>{if(y.id!==k.id)return y;if(y.repeat&&y.repeat!=='none'){const dd=y.doneDates||[];return{...y,doneDates:dd.includes(today)?dd.filter(i=>i!==today):[...dd,today]}}return{...y,done:!y.done}})}))
  const move=(k:Task,iso:string)=>set(x=>({...x,tasks:x.tasks.map(y=>y.id===k.id?{...y,date:iso}:y)}))
  const activity=(id:string)=>{const a=AREAS.find(q=>q.id===id)!;let n=s.tasks.reduce((c,k)=>c+days14.filter(d=>k.cat===catOf(a)&&occurs(k,d,dnOfIso)&&isDoneOn(k,d)).length,0)
    if(id==='health')n+=s.workouts.filter(w=>w.date>=days14[13]).length+s.weights.filter(w=>w.date>=days14[13]).length
    if(id==='beauty')n+=days14.filter(d=>(s.routineLog[d]||[]).length>0).length
    if(id==='finance')n+=s.txs.filter(t=>t.date>=days14[13]).length
    if(id==='library')n+=days14.filter(d=>(s.readLog[d]||0)>0).length
    if(id==='journal')n+=s.journal.filter(j=>j.date>=days14[13]).length
    if(id==='phd')n+=L.pipe.filter(p=>p.stage!==STAGES[0]).length
    if(id==='research')n+=L.papers.filter(p=>p.status!=='toread').length
    return n}
  const act=AREAS.map(a=>({a,n:activity(a.id),g:L.goals.filter(g=>g.area===a.id&&g.status==='current').length}))
  const quiet=act.filter(x=>x.n===0&&x.g>0).sort((p,q)=>q.g-p.g)
  const addStep=(areaId:string,title:string)=>{const a=AREAS.find(q=>q.id===areaId)!;set(x=>({...x,tasks:[...x.tasks,{id:uid(),title:'قدم کوچک: '+title,cat:catOf(a),date:today,mins:25,prio:2,done:false,repeat:'none'}]}))}
  const openArea=(to:string)=>{const[k,a,b]=to.split(':');if(k==='tab')setTab(a);else if(k==='go')go(a,b);else opn(a)}
  const[applyMsg,setApplyMsg]=useState('')
  const apply=()=>{
    set(x=>{const{next,summary}=applyMasterProfile(x,uid);setApplyMsg(`✓ پروفایل اعمال شد (+${fa(summary.addedGoals)} هدف، +${fa(summary.addedHabits)} عادت، +${fa(summary.addedProducts)} محصول، +${fa(summary.addedLists)} فهرست)`);return next})
    blipOk()
  }
  const upG=(id:string,p:Partial<LifeGoal>)=>set(x=>({...x,life:{...x.life,goals:x.life.goals.map(g=>g.id===id?{...g,...p}:g)}}))
  const cyc=(st:string)=>STATUS_ORDER[(STATUS_ORDER.indexOf(st)+1)%STATUS_ORDER.length] as LifeGoal['status']
  const R=L.refl[today]||EMPTY_R
  const upR=(p:Partial<Refl>)=>set(x=>({...x,life:{...x.life,refl:{...x.life.refl,[today]:{...(x.life.refl[today]||EMPTY_R),...p}}}}))
  const hpct=s.habits.length?Math.round(s.habits.filter(h=>h.days.includes(today)).length/s.habits.length*100):0
  const sug=todays[0]?'ادامه با «'+todays[0].title+'»':quiet[0]?'یک قدم کوچک برای «'+(L.goals.find(g=>g.area===quiet[0].a.id&&g.status==='current')?.title||quiet[0].a.n)+'»':'یک استراحت خوب و ساده 🌙'
  const addPipe=()=>{if(!pt.trim())return;set(x=>({...x,life:{...x.life,pipe:[...x.life.pipe,{id:uid(),kind:pk,title:pt.trim(),place:pp,deadline:pd,funded:pf,stage:STAGES[0],docs:DOCS.map(k=>({k,done:false}))}]}}));setPt('');setPp('');setPd('')}
  const upP=(id:string,f:(p:Pipe)=>Pipe)=>set(x=>({...x,life:{...x.life,pipe:x.life.pipe.map(p=>p.id===id?f(p):p)}}))
  const left=(d:string)=>d?Math.round(dnOfIso(d)-t0):null
  const name=L.name||'عزیزم'
  const shownGoals=L.goals.filter(g=>fs==='all'||g.status===fs)
  return <div className="uni">
    <div className="art-hero uni-hero">
      <img src="art/universe.jpg" alt="جهان شخصی و رصدخانهٔ ماهتابی لونار" referrerPolicy="no-referrer"/>
      <div className="art-hero-scrim"/>
      <div className="uni-hero-row">
        <div className="art-hero-body">
          <small className="art-hero-eyebrow">✦ LUNAR UNIVERSE</small>
          <h2>سلام {name} 💜</h2>
          <p>{faDate(today)} · {sug}</p>
        </div>
        <div className="uni-hero-ring">
          <Ring value={doneToday} max={Math.max(1,doneToday+todays.length)} label="امروز" color="#ffe396"/>
        </div>
      </div>
    </div>
    <Tabs v={tab} on={setTab} items={[['dash','🪐 جهان من'],['goals','🎯 اهداف'],['pipe','🎓 PhD و مهاجرت'],['research','🔬 پژوهش'],['learn','📚 یادگیری'],['refl','🌙 پروژه ۱۸۰'],['profile','👤 پروفایل']]}/>
    {tab==='dash'&&<div>
      {!L.applied&&<div className="ucard glow"><b>پروفایل شخصی {ROYA_PROFILE.preferredName} آماده است</b><p className="muted">اهداف پزشکی، PhD ۲۰۲۸، عادت‌ها، برنامهٔ ۳ وعده‌ای و ۱۱ محصول پوستی‌ات را بدون حذف یا بازنویسی داده‌ها اضافه می‌کنم.</p><button onClick={apply}>🪐 اعمال پروفایل من</button></div>}
      {applyMsg&&<div className="unote">{applyMsg}</div>}
      {L.goals.some(g=>g.status==='unconfirmed')&&<div className="ucard"><h3>❓ موارد نیازمند تأیید (تاریخی / متغیر)</h3><small className="muted">این موارد از برنامه‌ریزی قبلی بوده‌اند و بدون تأیید تو قطعی فرض نمی‌شوند:</small>
        {L.goals.filter(g=>g.status==='unconfirmed').map(g=><div className="ugoal" key={g.id}><div className="ugrow"><span className="ugt">{g.title}</span><button onClick={()=>upG(g.id,{status:'current'})}>✅ تأیید</button><button onClick={()=>upG(g.id,{status:'paused'})}>⏸ بایگانی</button></div>{g.note&&<small className="unc">{g.note}</small>}</div>)}</div>}
      <div className="ucard"><h3>✨ قدم بعدی</h3><p>{sug}</p>{!todays[0]&&quiet[0]&&<button onClick={()=>{const g=L.goals.find(q=>q.area===quiet[0].a.id&&q.status==='current');addStep(quiet[0].a.id,g?g.title:quiet[0].a.n)}}>➕ ۲۵ دقیقه امروز برنامه‌ریزی کن</button>}</div>
      <div className="ucard"><h3>🎯 اولویت‌های امروز <small className="muted">(حداکثر ۳)</small></h3>
        {todays.length===0&&<p className="muted">همه چیز انجام شد یا امروز کاری ثبت نشده 🌿</p>}
        {todays.slice(0,3).map(k=><div className="urow" key={k.id}><TickBox on={false} onToggle={()=>toggle(k)}/><span>{k.start?fa(k.start)+' ':''}{k.title}</span></div>)}
        {todays.length>3&&<div className="unote">امروز {fa(todays.length)} کار داری؛ بیشتر از ظرفیت آرام یک روز است.<button onClick={()=>todays.slice(3).forEach(k=>(!k.repeat||k.repeat==='none')&&move(k,isoOf(t0+1)))}>بقیه را به فردا ببر</button></div>}</div>
      <div className="uareas">{act.map(({a,n,g})=>{const lvl=n===0&&g>0?'quiet':n>=4?'hot':'ok';return <button key={a.id} className={'uarea '+lvl} style={{'--c':a.c,'--p':Math.min(100,n*20)+'%'} as CSSProperties} onClick={()=>openArea(a.to)}>
        <span className="uring"><i>{a.ic}</i></span><b>{a.n}</b><small>{lvl==='quiet'?'منتظر توجه تو 🌱':n?fa(n)+' فعالیت در ۱۴ روز':'آرام'}</small></button>})}</div>
      {overdue.length>0&&<div className="ucard"><h3>🍃 کارهای مانده (بدون عذاب وجدان)</h3>{overdue.slice(0,6).map(k=><div className="urow" key={k.id}><span style={{flex:1}}>{k.title}<small className="muted"> · {faDate(k.date)}</small></span><button onClick={()=>move(k,today)}>امروز</button><button onClick={()=>move(k,isoOf(t0+1))}>فردا</button></div>)}{overdue.length>6&&<small className="muted">و {fa(overdue.length-6)} مورد دیگر</small>}</div>}
    </div>}
    {tab==='goals'&&<div>
      <div className="chips"><button className={fs==='all'?'on':''} onClick={()=>setFs('all')}>همه ({fa(L.goals.length)})</button>{STATUS_ORDER.map(k=><button key={k} className={fs===k?'on':''} onClick={()=>setFs(k)}>{STATUS[k].n} ({fa(L.goals.filter(g=>g.status===k).length)})</button>)}</div>
      {L.goals.length===0&&<div className="ucard"><p className="muted">هنوز هدفی نیست. از «پروفایل» اعمالش کن یا خودت اضافه کن.</p></div>}
      {AREAS.map(a=>{const gs=shownGoals.filter(g=>g.area===a.id);if(!gs.length)return null;return <div className="ucard" key={a.id} style={{borderColor:a.c+'88'}}><h3>{a.ic} {a.n}</h3>
        {gs.map(g=><div className="ugoal" key={g.id}><div className="ugrow"><button className="upill" style={{background:STATUS[g.status].c+'33',color:STATUS[g.status].c,borderColor:STATUS[g.status].c}} onClick={()=>upG(g.id,{status:cyc(g.status)})}>{STATUS[g.status].n}</button>
          <span className="ugt">{g.title}</span><select value={g.hz} onChange={e=>upG(g.id,{hz:e.target.value})}>{HZ.map(([k,n])=><option key={k} value={k}>{n}</option>)}</select><button onClick={()=>{if(confirm('این هدف حذف شود؟'))set(x=>({...x,life:{...x.life,goals:x.life.goals.filter(q=>q.id!==g.id)}}))}}>🗑</button></div>
          {g.note&&<small className={g.status==='unconfirmed'?'unc':'muted'}>{g.status==='unconfirmed'?'❓ ':''}{g.note}</small>}</div>)}</div>})}
      <div className="ucard"><h3>➕ هدف تازه</h3><div className="row"><select value={ga} onChange={e=>setGa(e.target.value)}>{AREAS.map(a=><option key={a.id} value={a.id}>{a.ic} {a.n}</option>)}</select><select value={gh} onChange={e=>setGh(e.target.value)}>{HZ.map(([k,n])=><option key={k} value={k}>{n}</option>)}</select></div>
        <input placeholder="عنوان هدف" value={gt} onChange={e=>setGt(e.target.value)}/><button onClick={()=>{if(!gt.trim())return;set(x=>({...x,life:{...x.life,goals:[...x.life.goals,{id:uid(),area:ga,title:gt.trim(),status:'current',hz:gh,note:''}]}}));setGt('')}}>افزودن</button></div>
    </div>}
    {tab==='pipe'&&<div>
      <div className="ucard"><h3>➕ فرصت یا مهلت تازه</h3><div className="chips">{['PhD','استاد راهنما','بورسیه','دانشگاه','آزمون زبان'].map(k=><button key={k} className={pk===k?'on':''} onClick={()=>setPk(k)}>{k}</button>)}</div>
        <input placeholder="عنوان (مثلاً نام پروژه یا بورسیه)" value={pt} onChange={e=>setPt(e.target.value)}/><div className="row"><input placeholder="دانشگاه / کشور" value={pp} onChange={e=>setPp(e.target.value)}/><input type="date" value={pd} onChange={e=>setPd(e.target.value)}/><button className={pf?'on':''} onClick={()=>setPf(!pf)}>{pf?'💰 تأمین مالی کامل':'بدون تأمین مالی'}</button></div><button onClick={addPipe}>افزودن</button></div>
      {L.pipe.length===0&&<div className="ucard"><p className="muted">هنوز فرصتی ثبت نشده؛ ددلاین‌ها را فقط خودت وارد کن تا چیزی حدسی نباشد.</p></div>}
      {[...L.pipe].sort((a,b)=>(a.deadline||'9').localeCompare(b.deadline||'9')).map(p=>{const dl=left(p.deadline);return <div className="ucard" key={p.id}>
        <div className="ugrow"><b style={{flex:1}}>🎓 {p.title}</b><button onClick={()=>{if(confirm('حذف شود؟'))set(x=>({...x,life:{...x.life,pipe:x.life.pipe.filter(q=>q.id!==p.id)}}))}}>🗑</button></div>
        <small className="muted">{p.kind}{p.place?' · '+p.place:''}{p.funded?' · 💰 فاند کامل':''}{dl!==null?' · '+(dl<0?'مهلت گذشته':fa(dl)+' روز مانده'):''}</small>
        <div className="chips">{STAGES.map(k=><button key={k} className={p.stage===k?'on':''} onClick={()=>upP(p.id,q=>({...q,stage:k}))}>{k}</button>)}</div>
        {p.docs.map((d,i)=><div className="urow" key={d.k}><TickBox on={d.done} onToggle={()=>upP(p.id,q=>({...q,docs:q.docs.map((z,j)=>j===i?{...z,done:!z.done}:z)}))} size={26}/><span className={d.done?'done':''}>{d.k}</span></div>)}
        <small className="muted">{fa(p.docs.filter(d=>d.done).length)}/{fa(p.docs.length)} مدرک آماده</small></div>})}
    </div>}
    {tab==='research'&&<div>
      <div className="ucard"><h3>📄 مقاله‌ها و منابع</h3><div className="row"><input placeholder="عنوان مقاله" value={ppT} onChange={e=>setPpT(e.target.value)}/><input placeholder="یادداشت کوتاه" value={ppN} onChange={e=>setPpN(e.target.value)}/><button onClick={()=>{if(!ppT.trim())return;set(x=>({...x,life:{...x.life,papers:[...x.life.papers,{id:uid(),title:ppT.trim(),status:'toread',note:ppN}]}}));setPpT('');setPpN('')}}>افزودن</button></div>
        {L.papers.length===0&&<p className="muted">هنوز مقاله‌ای نیست.</p>}
        {L.papers.map(p=><div className="urow" key={p.id}><button className="upill" onClick={()=>set(x=>({...x,life:{...x.life,papers:x.life.papers.map(q=>q.id===p.id?{...q,status:q.status==='toread'?'reading':q.status==='reading'?'read':'toread'}:q)}}))}>{p.status==='toread'?'📚 برای خواندن':p.status==='reading'?'📖 در حال خواندن':'✅ خوانده‌شده'}</button><span style={{flex:1}}>{p.title}{p.note&&<small className="muted"> · {p.note}</small>}</span><button onClick={()=>set(x=>({...x,life:{...x.life,papers:x.life.papers.filter(q=>q.id!==p.id)}}))}>🗑</button></div>)}</div>
      <div className="ucard"><h3>❓ سؤال پژوهشی من</h3><textarea rows={4} placeholder="سؤال یا ایدهٔ پژوهشی…" value={s.dayNotes['life:rq']||''} onChange={e=>set(x=>({...x,dayNotes:{...x.dayNotes,'life:rq':e.target.value}}))}/></div>
      <div className="ucard"><h3>🎯 اهداف پژوهشی</h3>{L.goals.filter(g=>g.area==='research').map(g=><div key={g.id} className="urow"><span className="upill" style={{borderColor:STATUS[g.status].c,color:STATUS[g.status].c}}>{STATUS[g.status].n}</span><span>{g.title}</span></div>)}{!L.goals.some(g=>g.area==='research')&&<p className="muted">از «پروفایل» اهداف را اعمال کن.</p>}</div>
    </div>}
    {tab==='learn'&&<div>
      {LEARN.map(g=>{const A=AREAS.find(a=>a.id===g.area)!;const st=(i:number)=>L.learn[g.id+':'+i]||'todo';const dn=g.topics.filter((_,i)=>st(i)==='done').length
        return <div className="ucard" key={g.id} style={{borderColor:A.c+'88'}}><div className="ugrow"><h3 style={{flex:1}}>{g.ic} {g.n}</h3><small className="muted">{fa(dn)}/{fa(g.topics.length)}</small></div><div className="pbar"><i style={{width:dn/g.topics.length*100+'%',background:A.c}}/></div>
          {g.topics.map((t,i)=>{const v=st(i);return <div className="urow" key={t}><button className="upill" style={{color:LNAME[v].c,borderColor:LNAME[v].c,background:LNAME[v].c+'22'}} onClick={()=>set(x=>({...x,life:{...x.life,learn:{...x.life.learn,[g.id+':'+i]:LSTATE[(LSTATE.indexOf(v as typeof LSTATE[number])+1)%LSTATE.length]}}}))}>{LNAME[v].n}</button><span style={{flex:1}} className={v==='done'?'done':''}>{t}</span><button aria-label="plan" onClick={()=>{set(x=>({...x,tasks:[...x.tasks,{id:uid(),title:g.n+': '+t,cat:catOf(A),date:today,mins:25,prio:2,done:false,repeat:'none'}]}));blipOk()}}>⏱</button></div>})}</div>})}
      <div className="ucard"><h3>📕 دفترچهٔ خطاها</h3><div className="row"><select value={et} onChange={e=>setEt(e.target.value)}>{LEARN.flatMap(g=>g.topics.map(t=>g.n+' · '+t)).map(t=><option key={t}>{t}</option>)}</select></div>
        <textarea rows={2} placeholder="چه اشتباهی کردم و درست‌اش چیست؟" value={ex} onChange={e=>setEx(e.target.value)}/><button onClick={()=>{if(!ex.trim())return;set(x=>({...x,life:{...x.life,errors:[{id:uid(),topic:et,text:ex.trim(),date:today},...x.life.errors]}}));setEx('')}}>افزودن</button>
        {L.errors.length>0&&<button onClick={()=>{const e=L.errors[Math.floor(Math.random()*L.errors.length)];setRv(e.topic+'\n'+e.text)}}>🔁 یک خطا را مرور کن</button>}{rv&&<div className="unote">{rv.split('\n').map((l,i)=><div key={i}>{l}</div>)}</div>}
        {L.errors.slice(0,8).map(e=><div className="urow" key={e.id}><span style={{flex:1}}><small className="muted">{e.topic} · {faDate(e.date)}</small><br/>{e.text}</span><button onClick={()=>set(x=>({...x,life:{...x.life,errors:x.life.errors.filter(q=>q.id!==e.id)}}))}>🗑</button></div>)}</div>
    </div>}
    {tab==='refl'&&<div className="ucard"><h3>🌙 پروژه ۱۸۰ · بازتاب امروز</h3>
      <h4>سه موفقیت</h4>{[0,1,2].map(i=><input key={i} placeholder={'موفقیت '+fa(i+1)} value={R.w[i]||''} onChange={e=>{const w=[...R.w];while(w.length<3)w.push('');w[i]=e.target.value;upR({w})}}/>)}
      <h4>یک مانع</h4><input placeholder="چه چیزی سخت بود؟" value={R.o} onChange={e=>upR({o:e.target.value})}/>
      <h4>پایبندی به عادت‌ها</h4><div className="row" style={{justifyContent:'center'}}><Ring value={hpct} max={100} label={fa(hpct)+'٪ امروز'} color="#8fd6b4"/></div>
      <h4>توصیهٔ فردا</h4><input placeholder={sug} value={R.t} onChange={e=>upR({t:e.target.value})}/><button onClick={()=>upR({t:sug})}>✨ پیشنهاد خودکار</button>
      <h4>روزهای اخیر</h4>{Object.entries(L.refl).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,7).map(([d,r])=><div className="urow" key={d}><small className="muted">{faDate(d)}</small><span>{r.w.filter(Boolean).join('، ')||'—'}</span></div>)}</div>}
    {tab==='profile'&&<div className="ucard"><h3>👤 پروفایل جامع {ROYA_PROFILE.preferredName}</h3><label>نام<input value={L.name} onChange={e=>set(x=>({...x,life:{...x.life,name:e.target.value}}))}/></label>
      <div className="unote">
        <div><b>🩺 پیشینه:</b> {ROYA_PROFILE.education}</div>
        <div><b>🎓 هدف کلیدی ۲۰۲۸:</b> {ROYA_PROFILE.phdTarget}</div>
        <div><b>💉 پروژه زیبایی:</b> {ROYA_PROFILE.aestheticProjectTitle}</div>
        <div><b>💻 سخت‌افزار و ابزارها:</b> {ROYA_PROFILE.hardwareNote}</div>
        <div><b>🍽 ریتم تغذیه:</b> {ROYA_PROFILE.mealSummary}</div>
      </div>
      <p className="muted">پروفایل اهداف، عادت‌ها و محصولات پوستی‌ات را بدون حذف یا بازنویسی داده‌های قبلی اضافه می‌کند. هرچه قدیمی یا نامطمئن بود «نیاز به تأیید» می‌ماند و فعال فرض نمی‌شود.</p>
      <button onClick={apply}>{L.applied?'🔁 افزودن موارد جاافتاده':'🪐 اعمال پروفایل'}</button>
      {applyMsg&&<div className="unote">{applyMsg}</div>}
      <h4>روتین‌های پیشنهادی (فقط با لمس خودت اضافه می‌شوند)</h4>
      {SEED_ROUTINES.map(r=>{const A=AREAS.find(a=>a.id===r.area)!;const has=s.tasks.some(k=>k.title===r.title&&k.repeat===r.repeat);return <div className="urow" key={r.title}><span style={{flex:1}}>{A.ic} {r.title} <small className="muted">· {fa(r.start)} · {fa(r.mins)} دقیقه · {r.repeat==='daily'?'روزانه':'هفتگی'}</small></span><button disabled={has} onClick={()=>set(x=>({...x,tasks:[...x.tasks,{id:uid(),title:r.title,cat:catOf(A),date:today,mins:r.mins,prio:2,done:false,start:r.start,end:String(Math.floor((+r.start.slice(0,2)*60+ +r.start.slice(3)+r.mins)/60)).padStart(2,'0')+':'+String((+r.start.slice(3)+r.mins)%60).padStart(2,'0'),repeat:r.repeat}]}))}>{has?'✓ اضافه شده':'➕ افزودن'}</button></div>})}
      <h4>پروژه‌های نرم‌افزاری (مجزا روی گیت‌هاب)</h4><a className="ulink" href={LUMI_URL} target="_blank" rel="noopener noreferrer">🌌 LUMI Academy ↗</a>
      <small className="muted">{fa(L.goals.length)} هدف · {fa(s.habits.length)} عادت · {fa(s.products.length)} محصول · {fa(s.lists.length)} فهرست</small></div>}
  </div>}
