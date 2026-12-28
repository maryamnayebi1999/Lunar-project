import { useState } from 'react'
import { useS, uid, Tabs, Tx } from '../store'
import { todayIso, fa, faDate, d2j, dnOfIso, monthLen, MONTHS } from '../jalali'
import { Ring, Stat, Stats, Empty, num, okDate, money as moneyRaw, confetti } from '../ui'
import { FinPlan, FinCalc, FinFx, AmtInput } from './FinanceTools'
import { CatManager, LoansTab } from './FinanceLoans'
import {
  debtToIncomeRatio,
  getCatEmoji,
  getCatsByKind,
  monthlyLoanCommitment,
  totalRemainingLoanDebt,
  upcomingLoans,
} from '../financeLoans'
const money=moneyRaw
const COL=['#ff9ed2','#c79bff','#8fd0ff','#a8f0c0','#ffd29a','#ff9aa8','#9af0ff','#f6dc9a','#d0b0ff','#b0c0d0']
const ym=(iso:string)=>{const j=d2j(dnOfIso(iso));return j.jy*100+j.jm}
function Donut({data}:{data:[string,number][]}){
  const tot=data.reduce((a,b)=>a+b[1],0);const R=50,C=2*Math.PI*R;let acc=0
  return <svg viewBox="0 0 140 140" width={170} height={170}><g transform="rotate(-90 70 70)"><circle cx={70} cy={70} r={R} fill="none" stroke="#ffffff18" strokeWidth={22}/>
    {data.map(([k,v],i)=>{const len=tot?v/tot*C:0;const el=<circle key={k} cx={70} cy={70} r={R} fill="none" stroke={COL[i%COL.length]} strokeWidth={22} strokeDasharray={`${len} ${C-len}`} strokeDashoffset={-acc} style={{transition:'all .6s'}}/>;acc+=len;return el})}</g>
    <text x={70} y={66} textAnchor="middle" fill="#fff" fontSize={9}>مجموع هزینه</text><text x={70} y={82} textAnchor="middle" fill="#ffd1f0" fontSize={11} fontWeight={700}>{money(tot)}</text></svg>}
export default function Finance(){
  const{s,set}=useS();const[hide,setHide]=useState(false);const money=(n:number)=>hide?'••••':moneyRaw(n);const[tab,setTab]=useState('dash');const tj=d2j(dnOfIso(todayIso()))
  const outCats=getCatsByKind(s.finCats,'out')
  const incCats=getCatsByKind(s.finCats,'in')
  const emo=(c:string,k?:'in'|'out')=>getCatEmoji(s.finCats,c,k)
  const[y,setY]=useState(tj.jy);const[m,setM]=useState(tj.jm)
  const[type,setType]=useState<'in'|'out'>('out');const[amt,setAmt]=useState('');const[cat,setCat]=useState(()=>outCats[0]?.name||'خوراک');const[date,setDate]=useState(todayIso());const[note,setNote]=useState('');const[q,setQ]=useState('')
  const[sv,setSv]=useState({t:'',e:'🎯',a:''});const[sb,setSb]=useState({n:'',a:'',d:'1'});const[db,setDb]=useState({w:'',a:'',dir:'owed' as 'owe'|'owed'});const[dep,setDep]=useState<Record<string,string>>({})
  const nav=(d:number)=>{let nm=m+d,ny=y;if(nm>12){nm=1;ny++}if(nm<1){nm=12;ny--}setM(nm);setY(ny)}
  const key=y*100+m;const mtx=s.txs.filter(t=>ym(t.date)===key)
  const inc=mtx.filter(t=>t.type==='in').reduce((a,b)=>a+b.amount,0);const exp=mtx.filter(t=>t.type==='out').reduce((a,b)=>a+b.amount,0)
  const byCat:Record<string,number>={};mtx.filter(t=>t.type==='out').forEach(t=>{byCat[t.cat]=(byCat[t.cat]||0)+t.amount})
  const cats=Object.entries(byCat).sort((a,b)=>b[1]-a[1]);const isNow=y===tj.jy&&m===tj.jm
  const days=isNow?tj.jd:monthLen(y,m);const avg=days?exp/days:0
  const months=Array.from({length:6},(_,i)=>{let mm=m-5+i,yy=y;if(mm<1){mm+=12;yy--}const k=yy*100+mm;const l=s.txs.filter(t=>ym(t.date)===k);return{mm,i:l.filter(t=>t.type==='in').reduce((a,b)=>a+b.amount,0),o:l.filter(t=>t.type==='out').reduce((a,b)=>a+b.amount,0)}})
  const mx=Math.max(1,...months.flatMap(x=>[x.i,x.o]))
  const activeCat=(type==='out'?outCats:incCats).some(c=>c.name===cat)?cat:((type==='out'?outCats:incCats)[0]?.name||'')
  const addTx=()=>{const a=num(amt);if(a<=0||!okDate(date))return;set(x=>({...x,txs:[...x.txs,{id:uid(),date,type,amount:a,cat:activeCat||'سایر',note}]}));setAmt('');setNote('')}
  const csv=()=>{const rows=['date,type,category,amount,note',...s.txs.map(t=>[t.date,t.type,t.cat,t.amount,'"'+t.note.replace(/"/g,'""')+'"'].join(','))];const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.join('\n')],{type:'text/csv'}));a.download='lunar-finance.csv';a.click()}
  const subTotal=s.subs.reduce((a,b)=>a+b.amount,0);const daysTo=(d:number)=>d>=tj.jd?d-tj.jd:monthLen(tj.jy,tj.jm)-tj.jd+d
  const loanMonth=monthlyLoanCommitment(s.loans||[])
  const loanDebt=totalRemainingLoanDebt(s.loans||[])
  const soonLoans=upcomingLoans(s.loans||[],todayIso(),7)
  const dti=debtToIncomeRatio(loanMonth,inc||+(s.dayNotes['fin:inc']||0))
  const owedTot=s.debts.filter(d=>d.dir==='owed').reduce((a,b)=>a+b.amount-b.paid,0);const oweTot=s.debts.filter(d=>d.dir==='owe').reduce((a,b)=>a+b.amount-b.paid,0)
  const list=[...mtx].filter(t=>(t.cat+t.note).includes(q)).sort((a,b)=>b.date.localeCompare(a.date))
  const dayExp=Array.from({length:monthLen(y,m)},(_,i)=>mtx.filter(t=>t.type==='out'&&d2j(dnOfIso(t.date)).jd===i+1).reduce((a,b)=>a+b.amount,0));const dmax=Math.max(1,...dayExp)
  const over=outCats.filter(c=>s.budgets[c.name]&&(byCat[c.name]||0)>s.budgets[c.name]).length;const hasB=Object.values(s.budgets).some(v=>v>0)
  const score=Math.round(Math.max(0,Math.min(100,45+(inc?(inc-exp)/inc*40:0)-over*12+(hasB?10:0)+(s.savings.length?5:0)-(dti>35?10:0))))
  const noSpend=dayExp.slice(0,days).filter(v=>v===0).length
  const header=<div className="fhead"><button onClick={()=>setHide(!hide)}>{hide?'🙈':'👁'}</button><button onClick={()=>nav(-1)}>▶</button><div className="ftitle">💰 {MONTHS[m-1]} {fa(y)}</div><button onClick={()=>nav(1)}>◀</button></div>
  return <div className="fin">
    <Tabs v={tab} on={setTab} items={[['dash','داشبورد'],['tx','تراکنش‌ها'],['budget','بودجه'],['loans','🏦 وام و قسط'+(soonLoans.length?' ('+fa(soonLoans.length)+')':'')],['save','پس‌انداز'],['subs','اشتراک‌ها'],['debt','بدهی و طلب'],['plan','🧭 مشاور و بودجه‌بندی'],['calc','🧮 ماشین‌حساب'],['fx','🌍 ارز و اپلای']]}/>
    {tab==='plan'&&<div>{header}<FinPlan y={y} m={m} isNow={isNow} todayJd={tj.jd} go={setTab}/></div>}{tab==='calc'&&<FinCalc/>}{tab==='fx'&&<FinFx/>}
    {tab==='loans'&&<div>{header}<LoansTab hide={hide}/></div>}
    {tab==='dash'&&<div>{header}
      {soonLoans.length>0&&<div className="adv warn" style={{marginBottom:10}}><span>🏦</span><p>سررسید نزدیک {fa(soonLoans.length)} قسط: «{soonLoans[0].title}» ({money(soonLoans[0].installmentAmount)} تومان) — {soonLoans[0].daysLeft<0?fa(Math.abs(soonLoans[0].daysLeft))+' روز معوق':soonLoans[0].daysLeft===0?'امروز':fa(soonLoans[0].daysLeft)+' روز دیگر'}</p><button onClick={()=>setTab('loans')}>مشاهده و پرداخت</button></div>}
      <div className="fincard"><small>تراز ماه</small><div className={'bal '+(inc-exp>=0?'pos':'neg')}>{money(inc-exp)} <small>تومان</small></div>
        <div className="row"><span className="chip in">▲ درآمد {money(inc)}</span><span className="chip out">▼ هزینه {money(exp)}</span></div>
        {(loanMonth>0||subTotal>0)&&<small className="muted" style={{display:'block',marginTop:6}}>تعهدات ثابت ماهانه: اقساط {money(loanMonth)} + اشتراک {money(subTotal)} = {money(loanMonth+subTotal)} تومان</small>}</div>
      <Stats><Ring value={exp} max={inc} label="هزینه از درآمد" color={exp>inc?'#ff6b81':'#a8f0c0'}/><Stat icon="📅" label="میانگین هزینهٔ روزانه" value={money(avg)}/><Ring value={score} max={100} label="سلامت مالی" color="#c79bff"/><Stat icon="🔮" label="پیش‌بینی هزینهٔ ماه" value={money(isNow?avg*monthLen(y,m):exp)}/></Stats>
      <div className="card"><h3>هزینه به تفکیک دسته</h3>{cats.length===0?<Empty icon="🪙" text="هنوز هزینه‌ای در این ماه ثبت نشده."/>:<div className="row" style={{alignItems:'center'}}><Donut data={cats}/><div>{cats.map(([k,v],i)=><div key={k} className="leg"><i style={{background:COL[i%COL.length]}}/>{emo(k,'out')} {k} · {money(v)} <small>({fa(Math.round(v/exp*100))}٪)</small></div>)}</div></div>}</div>
      <div className="card"><h3>نقشهٔ حرارتی هزینهٔ روزانه</h3><div className="heat">{dayExp.map((v,i)=><div key={i} title={money(v)} style={{background:v?`rgba(255,158,210,${.2+v/dmax*.8})`:'#ffffff12'}}>{fa(i+1)}</div>)}</div><small className="muted">روزهای بدون خرج: {fa(noSpend)} 🌿</small></div>
      <div className="card"><h3>۶ ماه اخیر</h3><svg viewBox="0 0 330 150" width="100%">{months.map((x,i)=><g key={i} transform={`translate(${i*54+10} 0)`}><rect x={4} width={18} y={120-x.i/mx*110} height={x.i/mx*110} rx={4} fill="#a8f0c0"/><rect x={26} width={18} y={120-x.o/mx*110} height={x.o/mx*110} rx={4} fill="#ff9ed2"/><text x={24} y={138} textAnchor="middle" fontSize={9} fill="#fff">{MONTHS[x.mm-1]}</text></g>)}</svg><small className="muted">سبز: درآمد · صورتی: هزینه</small></div>
      <div className="card"><h3>بینش‌ها</h3>
        {cats[0]&&<div className="item">🏆 بیشترین هزینه: {emo(cats[0][0],'out')} {cats[0][0]} ({money(cats[0][1])})</div>}
        {inc>0&&<div className="item">💡 نرخ پس‌انداز: {fa(Math.round((inc-exp)/inc*100))}٪ از درآمد</div>}
        {loanMonth>0&&<div className="item">🏦 اقساط ماهانه وام: {money(loanMonth)} تومان · ماندهٔ کل: {money(loanDebt)}{dti>0?` · DTI ${fa(dti)}٪`:''}</div>}
        <div className="item">🔁 اشتراک‌های ماهانه: {money(subTotal)} تومان</div>
        {owedTot>0&&<div className="item">🤝 طلب‌های باقی‌مانده: {money(owedTot)}</div>}{oweTot>0&&<div className="item">⚠️ بدهی باقی‌مانده: {money(oweTot)}</div>}</div></div>}
    {tab==='tx'&&<div>{header}
      <div className="card"><div className="row"><button className={type==='out'?'on':''} onClick={()=>{setType('out');setCat(outCats[0]?.name||'خوراک')}}>▼ هزینه</button><button className={type==='in'?'on':''} onClick={()=>{setType('in');setCat(incCats[0]?.name||'حقوق')}}>▲ درآمد</button></div>
        <AmtInput label="مبلغ" value={num(amt)} onChange={n=>setAmt(n?String(n):'')}/>
        <div className="row" style={{flexWrap:'wrap'}}>{(type==='out'?outCats:incCats).map(c=><button key={c.id} className={activeCat===c.name?'on':''} onClick={()=>setCat(c.name)}>{c.emoji} {c.name}</button>)}</div>
        <CatManager kind={type} onSelect={setCat}/>
        <input type="date" value={date} onChange={e=>setDate(e.target.value)}/><input placeholder="توضیح" value={note} onChange={e=>setNote(e.target.value)}/><div className="row"><button onClick={addTx}>ثبت</button><button onClick={csv}>⬇ خروجی CSV</button></div></div>
      <input placeholder="جست‌وجو" value={q} onChange={e=>setQ(e.target.value)}/>
      {list.length===0&&<Empty icon="🧾" text="تراکنشی در این ماه نیست."/>}
      {list.map((t:Tx)=><div className="item txrow" key={t.id}><span className="txe">{emo(t.cat,t.type)}</span><div style={{flex:1}}><b>{t.cat}</b> <small>{faDate(t.date)} {t.note}</small></div><b className={t.type==='in'?'pos':'neg'}>{t.type==='in'?'+':'−'}{money(t.amount)}</b><button onClick={()=>set(x=>({...x,txs:x.txs.filter(k=>k.id!==t.id)}))}>🗑</button></div>)}</div>}
    {tab==='budget'&&<div>{header}<p className="muted">سقف ماهانهٔ هر دسته را بنویسید؛ می‌توانی دسته‌ها را هم اضافه، ویرایش یا حذف کنی.</p>
      <div className="card"><CatManager kind="out" title="افزودن یا حذف دسته‌های بودجه"/></div>
      {outCats.map(c=>{const k=c.name;const b=s.budgets[k]||0;const sp=byCat[k]||0;const r=b?sp/b:0
        return <div className="card" key={c.id}><div className="row"><b>{c.emoji} {k}</b><div style={{flex:1,minWidth:0}}><AmtInput label="سقف ماهانه" value={b} onChange={n=>set(x=>({...x,budgets:{...x.budgets,[k]:n}}))} chips={[500e3,1e6,2e6,5e6,10e6]}/></div></div>
          <div className="pbar"><i style={{width:Math.min(100,r*100)+'%',background:r>1?'#ff4d6d':r>.8?'#ffb347':'#a8f0c0'}}/></div><small>{money(sp)} از {b?money(b):'—'} {r>1&&'⚠️ از سقف گذشته'}</small></div>})}</div>}
    {tab==='save'&&<div><div className="card"><div className="row"><input style={{width:60}} value={sv.e} onChange={e=>setSv({...sv,e:e.target.value})}/><input placeholder="هدف (مثلاً سفر)" value={sv.t} onChange={e=>setSv({...sv,t:e.target.value})}/><AmtInput label="مبلغ هدف" value={num(sv.a)} onChange={n=>setSv({...sv,a:n?String(n):''})} chips={[5e6,10e6,50e6,100e6,500e6]}/>
        <button onClick={()=>{if(sv.t.trim()&&num(sv.a)>0){set(x=>({...x,savings:[...x.savings,{id:uid(),title:sv.t,emoji:sv.e||'🎯',target:num(sv.a),saved:0}]}));setSv({t:'',e:'🎯',a:''})}}}>افزودن</button></div></div>
      {s.savings.length===0&&<Empty icon="🏺" text="اولین هدف پس‌انداز را بسازید."/>}
      <div className="jars">{s.savings.map(g=>{const p=Math.min(100,g.saved/g.target*100);return <div className="card jarcard" key={g.id}><div className="jar"><div className="jfill" style={{height:p+'%'}}/><span>{g.emoji}</span></div><b>{g.title}</b><small>{money(g.saved)} / {money(g.target)} ({fa(Math.round(p))}٪)</small>
        <div className="row"><AmtInput label="واریز" value={num(dep[g.id]||'')} onChange={n=>setDep({...dep,[g.id]:n?String(n):''})} chips={[500e3,1e6,5e6,10e6]}/><button onClick={()=>{const a=num(dep[g.id]||'');if(a){if(g.saved+a>=g.target&&g.saved<g.target)confetti();set(x=>({...x,savings:x.savings.map(k=>k.id===g.id?{...k,saved:Math.max(0,k.saved+a)}:k)}));setDep({...dep,[g.id]:''})}}}>＋</button><button onClick={()=>set(x=>({...x,savings:x.savings.filter(k=>k.id!==g.id)}))}>🗑</button></div></div>})}</div></div>}
    {tab==='subs'&&<div><div className="card"><h3>اشتراک‌ها و هزینه‌های تکرارشونده</h3><div className="row"><input placeholder="نام (مثلاً اینترنت)" value={sb.n} onChange={e=>setSb({...sb,n:e.target.value})}/><AmtInput label="مبلغ ماهانه" value={num(sb.a)} onChange={n=>setSb({...sb,a:n?String(n):''})} chips={[100e3,500e3,1e6,2e6,5e6]}/><input style={{width:80}} inputMode="numeric" placeholder="روز ماه" value={sb.d} onChange={e=>setSb({...sb,d:e.target.value})}/>
        <button onClick={()=>{if(sb.n.trim()&&num(sb.a)>0){set(x=>({...x,subs:[...x.subs,{id:uid(),name:sb.n,amount:num(sb.a),day:Math.min(30,Math.max(1,num(sb.d)||1)),cat:'قبوض'}]}));setSb({n:'',a:'',d:'1'})}}}>افزودن</button></div><b>جمع ماهانه: {money(subTotal)} تومان</b></div>
      {[...s.subs].sort((a,b)=>daysTo(a.day)-daysTo(b.day)).map(b=><div className="item txrow" key={b.id}><span className="txe">🔁</span><div style={{flex:1}}><b>{b.name}</b><br/><small>{daysTo(b.day)===0?'امروز':fa(daysTo(b.day))+' روز دیگر'} · روز {fa(b.day)}</small></div><b>{money(b.amount)}</b>
        <button onClick={()=>set(x=>({...x,txs:[...x.txs,{id:uid(),date:todayIso(),type:'out',amount:b.amount,cat:b.cat,note:b.name}]}))}>✓ پرداخت</button><button onClick={()=>set(x=>({...x,subs:x.subs.filter(k=>k.id!==b.id)}))}>🗑</button></div>)}</div>}
    {tab==='debt'&&<div><div className="card"><div className="row"><button className={db.dir==='owed'?'on':''} onClick={()=>setDb({...db,dir:'owed'})}>🤝 طلب من</button><button className={db.dir==='owe'?'on':''} onClick={()=>setDb({...db,dir:'owe'})}>⚠️ بدهی من</button></div>
      <div className="row"><input placeholder="نام فرد" value={db.w} onChange={e=>setDb({...db,w:e.target.value})}/><AmtInput label="مبلغ" value={num(db.a)} onChange={n=>setDb({...db,a:n?String(n):''})} chips={[500e3,1e6,5e6,10e6,50e6]}/><button onClick={()=>{if(db.w.trim()&&num(db.a)>0){set(x=>({...x,debts:[...x.debts,{id:uid(),who:db.w,amount:num(db.a),paid:0,dir:db.dir,note:''}]}));setDb({...db,w:'',a:''})}}}>افزودن</button></div></div>
      <Stats><Stat icon="🤝" label="طلب باقی‌مانده" value={money(owedTot)}/><Stat icon="⚠️" label="بدهی باقی‌مانده" value={money(oweTot)}/></Stats>
      {s.debts.map(d=><div className="card" key={d.id}><div className="row"><b>{d.dir==='owed'?'🤝':'⚠️'} {d.who}</b><span>{money(d.paid)} / {money(d.amount)}</span></div><div className="pbar"><i style={{width:Math.min(100,d.paid/d.amount*100)+'%',background:d.dir==='owed'?'#a8f0c0':'#ffb347'}}/></div>
        <div className="row"><AmtInput label="پرداخت جزئی" value={num(dep[d.id]||'')} onChange={n=>setDep({...dep,[d.id]:n?String(n):''})} chips={[500e3,1e6,5e6]}/><button onClick={()=>{const a=num(dep[d.id]||'');if(a){set(x=>({...x,debts:x.debts.map(k=>k.id===d.id?{...k,paid:Math.min(k.amount,k.paid+a)}:k)}));setDep({...dep,[d.id]:''})}}}>ثبت</button><button onClick={()=>set(x=>({...x,debts:x.debts.filter(k=>k.id!==d.id)}))}>🗑</button></div></div>)}</div>}
  </div>}
