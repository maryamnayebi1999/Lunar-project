import { useS, Book } from '../store'
import Gauge from '../Gauge'
import { todayIso, fa, faDate } from '../jalali'
import { Stepper, QuickChips, fileToDataURL } from '../ui'
import { BookCover } from '../art'
import ReadPomo, { fmtMin } from './ReadPomo'
const ST:Record<'toread'|'reading'|'done',string>={toread:'برای خواندن',reading:'در حال خواندن',done:'تمام‌شده'}
export const PRESET_CATS=['رمان','روانشناسی','توسعهٔ فردی','تاریخ','علمی','شعر','فانتزی','مذهبی','کودک','آشپزی','هنر']
export default function BookSheet({b,upd,del,onClose}:{b:Book;upd:(id:string,p:Partial<Book>)=>void;del:()=>void;onClose:()=>void}){
  const{s}=useS();const today=todayIso();const pages=b.pages||0;const page=b.page||0
  const cats=Array.from(new Set([...PRESET_CATS,...s.books.map(x=>x.category).filter(Boolean)]))
  const setPages=(v:number)=>upd(b.id,{pages:v,progress:v>0?Math.min(100,Math.round(page/v*100)):b.progress})
  const setPage=(v:number)=>{const p=pages?Math.min(pages,Math.max(0,v)):Math.max(0,v);const fin=pages>0&&p>=pages;upd(b.id,{page:p,progress:pages?Math.round(p/pages*100):b.progress,...(b.status==='toread'&&p>0?{status:'reading',startDate:b.startDate||today}:{}),...(fin?{status:'done',endDate:b.endDate||today,progress:100}:{})})}
  const setStatus=(k:'toread'|'reading'|'done')=>upd(b.id,{status:k,progress:k==='done'?100:b.progress,startDate:k==='toread'?b.startDate:(b.startDate||today),endDate:k==='done'?(b.endDate||today):undefined,...(k==='done'&&pages?{page:pages}:{})})
  const sess=s.sessions.filter(x=>x.task==='📖 '+b.title).slice(-5).reverse()
  const photo=(f?:File)=>{if(f)void fileToDataURL(f,900,.82).then(d=>upd(b.id,{photo:d}))}
  return <div className="bksheet" onClick={e=>e.stopPropagation()}>
    <div className="bkhead"><b>📖 صفحهٔ کتاب</b><button onClick={onClose}>✕</button></div>
    <div className="bkhero">{b.photo?<img className="bkphoto" src={b.photo} alt={b.title}/>:<div className="bkdeco">{b.cover?<img className="bcover" src={b.cover} alt=""/>:<BookCover title={b.title} author={b.author||b.category}/>}</div>}
      <label className="btn bkup">📷 {b.photo?'تعویض عکس واقعی کتاب':'آپلود عکس واقعی کتاب'}<input hidden type="file" accept="image/*" onChange={e=>photo(e.target.files?.[0])}/></label>{b.photo&&<button className="mini" onClick={()=>upd(b.id,{photo:undefined})}>حذف عکس</button>}</div>
    <input className="bkt" value={b.title} onChange={e=>upd(b.id,{title:e.target.value})} placeholder="عنوان"/>
    <input value={b.author} onChange={e=>upd(b.id,{author:e.target.value})} placeholder="نویسنده"/>
    <QuickChips label="دسته:" opts={cats} onPick={o=>upd(b.id,{category:o})}/>{b.category&&<small className="muted">دستهٔ فعلی: <b>{b.category}</b></small>}
    <div className="row">{(['toread','reading','done'] as const).map(k=><button key={k} className={b.status===k?'on':''} onClick={()=>setStatus(k)}>{ST[k]}</button>)}</div>
    <div className="bkgrid">
      <div><small className="muted">تعداد صفحهٔ کتاب</small><Stepper value={pages} onChange={setPages} steps={[50,10,1]} unit="صفحه"/><QuickChips opts={['۱۰۰','۱۵۰','۲۰۰','۲۵۰','۳۰۰','۴۰۰','۵۰۰']} onPick={o=>setPages(+o.replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))))}/></div>
      <div><small className="muted">صفحهٔ فعلی</small><Stepper value={page} onChange={setPage} steps={[10,1]} max={pages||99999} unit="صفحه"/>{pages>0&&<Gauge tone="good" sm label="پیشرفت کتاب" icon="📖" min={0} max={pages} step={Math.max(1,Math.round(pages/60))} fine={10} value={page} onChange={setPage}/>}</div></div>
    <div className="pbar"><i style={{width:b.progress+'%',background:'linear-gradient(90deg,#c79bff,#ffd1f0)'}}/></div><small>{fa(b.progress)}٪ خوانده شده{pages>0?` · ${fa(Math.max(0,pages-page))} صفحه مانده`:''}</small>
    <div className="bkinfo"><div><b>{fmtMin(b.readMin||0)}</b><small>زمان مطالعه</small></div><div><b>{b.startDate?faDate(b.startDate):'—'}</b><small>شروع</small></div><div><b>{b.endDate?faDate(b.endDate):'—'}</b><small>پایان</small></div>
      <div><b>{pages&&b.readMin?fa(Math.round(page/Math.max(1,b.readMin)*60)):'—'}</b><small>صفحه در ساعت</small></div></div>
    <div className="row"><small>امتیاز:</small>{[1,2,3,4,5].map(n=><button key={n} className={'star'+((b.rating||0)>=n?' on':'')} onClick={()=>upd(b.id,{rating:(b.rating||0)===n?0:n})}>★</button>)}</div>
    <div className="row"><button onClick={()=>upd(b.id,{startDate:today})}>شروع: امروز</button><button onClick={()=>upd(b.id,{endDate:today})}>پایان: امروز</button></div>
    <ReadPomo bookId={b.id} compact/>
    {sess.length>0&&<div className="card"><small className="muted">آخرین جلسه‌ها</small>{sess.map(x=><div className="item" key={x.id}>{faDate(x.date)} — {fa(x.mins)} دقیقه</div>)}</div>}
    <QuickChips label="افزودن سریع به یادداشت:" opts={['⭐ عالی بود','💬 نقل‌قول:','📌 مهم','😢 احساسی','🤔 فکر برانگیز','🔁 دوباره می‌خوانم']} onPick={o=>upd(b.id,{notes:(b.notes?b.notes+'\n':'')+o+' '})}/>
    <textarea placeholder="یادداشت و نقل‌قول" value={b.notes} onChange={e=>upd(b.id,{notes:e.target.value})}/>
    <div className="row"><button onClick={()=>upd(b.id,{fav:!b.fav})}>{b.fav?'💜 علاقه‌مندی':'🤍 علاقه‌مندی'}</button><button onClick={del}>🗑 حذف</button><button onClick={onClose}>✕ بستن</button></div></div>}
