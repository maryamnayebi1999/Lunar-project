import { useEffect, useState } from 'react'
import { useS } from '../store'
import { fa, d2j, dnOfIso, WEEKDAYS, weekdayIdx } from '../jalali'
import { CITIES, Wx, getWx, cachedWx, wxInfo, wxTip } from '../weather'
export default function WeatherW({p}:{p:any}){
  const{s,set}=useS();const city=s.dayNotes['wx:city']||'تهران';const[w,setW]=useState<Wx|null>(()=>cachedWx(city));const[err,setErr]=useState(false);const[busy,setBusy]=useState(false)
  const load=(force=false)=>{setBusy(true);setErr(false);getWx(city,force).then(setW).catch(()=>setErr(true)).finally(()=>setBusy(false))}
  useEffect(()=>{load()},[city])
  const[ic,nm]=w?wxInfo(w.cur.code):['☁️','']
  return <div {...p}><div className="row"><h5>{ic} آب‌وهوا</h5><select value={city} onChange={e=>set(x=>({...x,dayNotes:{...x.dayNotes,'wx:city':e.target.value}}))}>{CITIES.map(c=><option key={c[0]}>{c[0]}</option>)}</select><button onClick={()=>load(true)} aria-label="refresh">{busy?'…':'↻'}</button></div>
    {w?<><div className="wxnow"><b>{fa(w.cur.temp)}°</b><span>{nm} · حس‌شده {fa(w.cur.feel)}° · رطوبت {fa(w.cur.hum)}٪ · باد {fa(w.cur.wind)} km/h</span></div>
      <div className="wxdays">{w.days.slice(0,4).map((d,i)=>{const wd=WEEKDAYS[weekdayIdx(dnOfIso(d.date))]||'';return <div key={d.date}><small>{i===0?'امروز':i===1?'فردا':wd}</small><span>{wxInfo(d.code)[0]}</span><b>{fa(d.max)}°</b><small>{fa(d.min)}°</small>{d.rain>=30&&<small>💧{fa(d.rain)}٪</small>}</div>})}</div>
      <small className="wxtip">{wxTip(w)}</small><small className="muted">Open-Meteo.com</small></>
      :<small className="muted">{err?'اتصال برقرار نشد؛ با ↻ دوباره امتحان کن.':'در حال دریافت…'}</small>}
    {err&&w&&<small className="muted">آفلاین؛ آخرین داده نمایش داده شد.</small>}</div>}
void d2j
