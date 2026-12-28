import { useEffect, useState } from 'react'
import { useS, uid } from '../store'
import Gauge from '../Gauge'
import { num } from '../ui'
import { fa } from '../jalali'
import { fmt, words, allocate, NEEDS, WANTS, advice, monthStats, loan, fv, toGoal } from '../finlib'
import { debtToIncomeRatio, getCatsByKind, monthlyLoanCommitment } from '../financeLoans'
const CH=[50e3,100e3,200e3,500e3,1e6,2e6,5e6,10e6,50e6,100e6]
const short=(n:number)=>n>=1e6?fa(n/1e6)+' میلیون':fa(n/1e3)+' هزار'
export function AmtInput({value,onChange,label,chips=CH}:{value:number;onChange:(n:number)=>void;label:string;chips?:number[]}){
  const[t,setT]=useState(value?String(value):'')
  const set=(n:number)=>{onChange(n);setT(n?String(n):'')}
  useEffect(()=>{if(num(t)!==value)setT(value?String(value):'')},[value])
  return <div className="amt"><small className="muted">{label} (تومان)</small>
    <div className="row"><input inputMode="numeric" placeholder="مثلاً ۲۵۰۰۰۰۰" value={t} onChange={e=>{setT(e.target.value);onChange(num(e.target.value))}}/><button onClick={()=>set(0)} aria-label="clear">✕</button></div>
    {value>0&&<div className="amtw">{words(value)}</div>}
    <div className="chips">{chips.map(c=><button key={c} onClick={()=>set(value+c)}>+{short(c)}</button>)}</div></div>}
export function FinPlan({y,m,isNow,todayJd,go}:{y:number;m:number;isNow:boolean;todayJd:number;go:(t:string)=>void}){
  const{s,set}=useS();const ms=monthStats(s,y,m,isNow?todayJd:undefined)
  const saved=+(s.dayNotes['fin:inc']||0);const inc=saved||ms.inc
  const[sv,setSv]=useState(20);const[nd,setNd]=useState(50);const wn=Math.max(0,100-sv-nd)
  const loanMonth=monthlyLoanCommitment(s.loans||[])
  const subMonth=s.subs.reduce((a,b)=>a+b.amount,0)
  const fixedTotal=loanMonth+subMonth
  const disposable=Math.max(0,inc-fixedTotal)
  const dti=debtToIncomeRatio(loanMonth,inc)
  const al=allocate(inc,nd,wn,loanMonth);const adv=advice(s,y,m,todayJd,isNow)
  const PRE:[number,number,string][]=[[50,20,'۵۰ / ۳۰ / ۲۰ (استاندارد)'],[60,20,'۶۰ / ۲۰ / ۲۰ (خرج ضروری بالا)'],[50,30,'۵۰ / ۲۰ / ۳۰ (پس‌انداز بیشتر)'],[70,10,'۷۰ / ۲۰ / ۱۰ (فشار مالی)']]
  const customOut=getCatsByKind(s.finCats,'out').filter(c=>!NEEDS.some(([k])=>k===c.name)&&!WANTS.some(([k])=>k===c.name)&&c.name!=='وام و قسط')
  const projSave=disposable*sv/100
  return <div>
    <div className="card"><h3>🧭 مشاور مالی پیشرفته این ماه</h3>{adv.map((a,i)=><div key={i} className={'adv '+a.tone}><span>{a.ic}</span><p>{a.t}</p>{a.act&&<button onClick={()=>go(a.act!.id.replace('tab:',''))}>{a.act.l}</button>}</div>)}</div>
    <div className="card"><h3>📊 تعهدات ثابت و ظرفیت مالی واقعی</h3>
      <div className="bsplit">
        <div><b>{fmt(loanMonth)}</b><small>اقساط ماهانه وام</small></div>
        <div><b>{fmt(subMonth)}</b><small>اشتراک‌های ماهانه</small></div>
        <div><b>{fmt(disposable)}</b><small>درآمد آزاد قابل‌برنامه‌ریزی</small></div>
      </div>
      {inc>0&&<div style={{marginTop:8}}>
        <div className="pbar"><i style={{width:Math.min(100,dti)+'%',background:dti>35?'#ff6b81':dti>20?'#ffb347':'#a8f0c0'}}/></div>
        <small className="muted">نسبت قسط به درآمد (DTI): {fa(dti)}٪ {dti>35?'⚠️ بالاست (پیشنهاد زیر ۳۵٪)':'✅ در محدودهٔ امن'}</small>
      </div>}
      {inc>0&&projSave>0&&<div style={{marginTop:10}}>
        <small className="muted">پیش‌بینی ذخیرهٔ پس‌انداز با نرخ {fa(sv)}٪:</small>
        <div className="bsplit" style={{marginTop:4}}>
          <div><b>{fmt(projSave*3)}</b><small>۳ ماه</small></div>
          <div><b>{fmt(projSave*6)}</b><small>۶ ماه</small></div>
          <div><b>{fmt(projSave*12)}</b><small>۱ سال</small></div>
        </div>
      </div>}
    </div>
    <div className="card"><h3>🧮 بودجه‌بندی هوشمند (با کسر اقساط)</h3>
      <AmtInput label="درآمد ماهانه" value={inc} onChange={n=>set(x=>({...x,dayNotes:{...x.dayNotes,'fin:inc':String(n)}}))} chips={[1e6,5e6,10e6,20e6,50e6,100e6]}/>
      <div className="chips">{PRE.map(([n,sa,l])=><button key={l} className={nd===n&&sv===sa?'on':''} onClick={()=>{setNd(n);setSv(sa)}}>{l}</button>)}</div>
      <div className="gdash"><Gauge sm label="ضروری‌ها ٪" icon="🏠" min={30} max={80} step={5} fine={1} value={nd} onChange={setNd}/><Gauge sm label="پس‌انداز ٪" icon="🌱" min={0} max={50} step={5} fine={1} value={sv} onChange={setSv} tone="good"/></div>
      {inc>0&&<><div className="bsplit"><div><b>{fmt(disposable*nd/100)}</b><small>ضروری‌ها ({fa(nd)}٪)</small></div><div><b>{fmt(disposable*wn/100)}</b><small>خواسته‌ها ({fa(wn)}٪)</small></div><div><b>{fmt(disposable*sv/100)}</b><small>پس‌انداز ({fa(sv)}٪)</small></div></div>
        <div className="btable">
          {loanMonth>0&&<div><span>🏦 وام و قسط (رزرو ثابت)</span><b>{fmt(loanMonth)}</b></div>}
          {[...NEEDS,...WANTS].map(([k])=><div key={k}><span>{k}</span><b>{fmt(al[k])}</b></div>)}
          {customOut.map(c=><div key={c.id}><span>{c.emoji} {c.name}</span><b>{fmt(s.budgets[c.name]||0)} (دستی)</b></div>)}
        </div>
        <button onClick={()=>{if(confirm('سقف دسته‌ها با این پیشنهاد (با احتساب رزرو اقساط) جایگزین شود؟'))set(x=>({...x,budgets:{...x.budgets,...al}}))}}>✅ اعمال به سقف دسته‌ها</button></>}
      {!inc&&<small className="muted">درآمد را وارد کن تا تقسیم بودجه را بسازم.</small>}</div></div>}
export function FinCalc(){
  const[P,setP]=useState(0);const[rate,setRate]=useState(23);const[n,setN]=useState(24)
  const[T,setT]=useState(0);const[S0,setS0]=useState(0);const[mm,setMm]=useState(12)
  const[D,setD]=useState(0);const[dr,setDr]=useState(23);const[dn,setDn]=useState(12);const[inf,setInf]=useState(35)
  const L=loan(P,rate,n);const fut=fv(D,dr,dn);const real=fut/Math.pow(1+inf/100,dn/12)
  return <div>
    <div className="card"><h3>💳 قسط وام</h3><AmtInput label="مبلغ وام" value={P} onChange={setP} chips={[10e6,50e6,100e6,200e6,500e6,1e9]}/>
      <div className="chips">{[18,23,25,30,36].map(r=><button key={r} className={rate===r?'on':''} onClick={()=>setRate(r)}>{fa(r)}٪ سالانه</button>)}</div>
      <Gauge sm label="تعداد قسط (ماه)" icon="📆" min={6} max={120} step={6} fine={1} value={n} onChange={setN}/>
      {P>0&&<div className="bsplit"><div><b>{fmt(L.pay)}</b><small>قسط ماهانه</small></div><div><b>{fmt(L.total)}</b><small>جمع بازپرداخت</small></div><div><b>{fmt(L.interest)}</b><small>جمع سود</small></div></div>}
      <small className="muted">محاسبهٔ تقریبی با اقساط مساوی؛ کارمزد و جریمه حساب نشده است.</small></div>
    <div className="card"><h3>🎯 هدف پس‌انداز</h3><AmtInput label="مبلغ هدف" value={T} onChange={setT}/><AmtInput label="تاکنون پس‌انداز شده" value={S0} onChange={setS0} chips={[1e6,5e6,10e6,50e6]}/>
      <Gauge sm label="تا چند ماه دیگر" icon="🗓" min={1} max={60} step={3} fine={1} value={mm} onChange={setMm} tone="good"/>
      {T>0&&<div className="bsplit"><div><b>{fmt(toGoal(T,S0,mm))}</b><small>پس‌انداز ماهانه لازم</small></div><div><b>{fmt(toGoal(T,S0,mm)/30)}</b><small>روزانه</small></div><div><b>{fmt(Math.max(0,T-S0))}</b><small>باقی‌مانده</small></div></div>}</div>
    <div className="card"><h3>📈 سود سپرده و ارزش واقعی</h3><AmtInput label="سرمایه" value={D} onChange={setD} chips={[10e6,50e6,100e6,500e6,1e9]}/>
      <div className="chips">{[18,23,25,30].map(r=><button key={r} className={dr===r?'on':''} onClick={()=>setDr(r)}>سود {fa(r)}٪</button>)}</div><div className="chips">{[25,35,45,55].map(r=><button key={r} className={inf===r?'on':''} onClick={()=>setInf(r)}>تورم {fa(r)}٪</button>)}</div>
      <Gauge sm label="مدت (ماه)" icon="⏳" min={1} max={60} step={3} fine={1} value={dn} onChange={setDn}/>
      {D>0&&<div className="bsplit"><div><b>{fmt(fut)}</b><small>ارزش اسمی بعد از {fa(dn)} ماه</small></div><div><b>{fmt(fut-D)}</b><small>سود اسمی</small></div><div><b>{fmt(real)}</b><small>ارزش واقعی با تورم</small></div></div>}
      <small className="muted">نرخ‌ها را خودت انتخاب می‌کنی؛ این ابزار نرخ روز را نمی‌داند و توصیهٔ سرمایه‌گذاری نیست.</small></div></div>}
const CUR=['دلار','یورو','پوند','درهم','دلار استرالیا','دلار کانادا','فرانک','لیر']
export function FinFx(){
  const{s,set}=useS();type Fx={rates:Record<string,number>;items:{id:string;n:string;a:number;c:string}[]}
  let fx:Fx={rates:{},items:[]};try{const j=JSON.parse(s.dayNotes['fin:fx']||'null');if(j&&typeof j==='object')fx={rates:j.rates||{},items:Array.isArray(j.items)?j.items:[]}}catch{}
  const save=(f:Fx)=>set(x=>({...x,dayNotes:{...x.dayNotes,'fin:fx':JSON.stringify(f)}}))
  const[nm,setNm]=useState('');const[am,setAm]=useState('');const[cu,setCu]=useState('دلار')
  const total=fx.items.reduce((a,b)=>a+b.a*(b.c==='تومان'?1:(fx.rates[b.c]||0)),0);const missing=fx.items.some(i=>i.c!=='تومان'&&!fx.rates[i.c])
  return <div>
    <div className="card"><h3>🌍 نرخ ارز (دستی)</h3><p className="muted">نرخ روز را خودت وارد کن (برنامه به اینترنت وصل نیست و نرخ حدس نمی‌زند).</p>
      <div className="fxg">{CUR.map(c=><label key={c}>{c}<input inputMode="numeric" placeholder="تومان" value={fx.rates[c]?String(fx.rates[c]):''} onChange={e=>save({...fx,rates:{...fx.rates,[c]:num(e.target.value)}})}/></label>)}</div></div>
    <div className="card"><h3>🎓 هزینه‌های اپلای، آزمون و مهاجرت</h3>
      <div className="chips">{['IELTS','OET','هزینهٔ اپلای دانشگاه','ترجمهٔ رسمی مدارک','ارسال مدارک','ویزا','بلیت هواپیما','بیمه'].map(x=><button key={x} onClick={()=>setNm(x)}>{x}</button>)}</div>
      <div className="row"><input placeholder="عنوان" value={nm} onChange={e=>setNm(e.target.value)}/><input inputMode="decimal" placeholder="مبلغ" value={am} onChange={e=>setAm(e.target.value)}/></div>
      <div className="chips">{[...CUR,'تومان'].map(c=><button key={c} className={cu===c?'on':''} onClick={()=>setCu(c)}>{c}</button>)}</div>
      <button onClick={()=>{const a=num(am);if(!nm.trim()||a<=0)return;save({...fx,items:[...fx.items,{id:uid(),n:nm.trim(),a,c:cu}]});setNm('');setAm('')}}>➕ افزودن</button>
      {fx.items.map(i=>{const t=i.a*(i.c==='تومان'?1:(fx.rates[i.c]||0));return <div className="item" key={i.id}><span style={{flex:1}}>{i.n} <small className="muted">· {fa(i.a)} {i.c}</small></span><b>{i.c==='تومان'||fx.rates[i.c]?fmt(t)+' ت':'نرخ نیاز است'}</b><button onClick={()=>save({...fx,items:fx.items.filter(q=>q.id!==i.id)})}>🗑</button></div>})}
      {fx.items.length>0&&<div className="bsplit"><div><b>{fmt(total)}</b><small>جمع کل به تومان{missing?' (بدون موارد بی‌نرخ)':''}</small></div><div><b>{words(total)||'—'}</b><small>به حروف</small></div></div>}</div></div>}
