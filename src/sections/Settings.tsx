import { useEffect, useState } from 'react'
import { VolumeGauge } from '../Gauge'
import { IconStudio } from '../Icons'
import { addUrl, removeUrl, getList, loadList, play, pause, next, isPlaying, setVol, getVol, current } from '../music'
import { penMode, setPenMode } from '../pen'
import { fa } from '../jalali'
import { useS, exportJson, validate, empty, useL } from '../store'
export default function Settings(){
  const{s,set}=useS();const l=useL()
  const imp=(f?:File)=>{if(!f)return;f.text().then(t=>{try{const o=validate(JSON.parse(t));if(!o)return alert(l('فایل نامعتبر','Invalid file'));if(confirm(l('داده‌های فعلی جایگزین شود؟','Replace current data?')))set(()=>o)}catch{alert(l('فایل نامعتبر','Invalid file'))}})}
  const st=(p:object)=>set(x=>({...x,settings:{...x.settings,...p}}))
  const[pm,setPm]=useState(penMode());const[tr,setTr]=useState(getList());const[url,setUrl]=useState('');const[pl,setPl]=useState(isPlaying())
  useEffect(()=>{void loadList().then(x=>setTr([...x]))},[])
  const perm=typeof Notification!=='undefined'?Notification.permission:'unsupported'
  const ask=async()=>{if(typeof Notification==='undefined')return alert(l('این مرورگر اعلان را پشتیبانی نمی‌کند (در iOS ابتدا برنامه را به صفحهٔ اصلی اضافه کنید).','Notifications unsupported (on iOS add the app to the Home Screen first).'));const r=await Notification.requestPermission();st({notify:r==='granted'})}
  const usedKb=(localStorage.getItem('lunar-v1')||'').length*2/1024;const pct=Math.min(100,usedKb/5120*100)
  return <div>
    <div className="card"><b>💾 {l('فضای ذخیره‌سازی','Storage')}</b><div className="pbar"><i style={{width:pct+'%',background:pct>80?'#ff4d6d':pct>60?'#ffb347':'#a8f0c0'}}/></div><small className="muted">{l('حدود','About')} {fa(Math.round(usedKb))} KB / {fa(5120)} KB{pct>80?l(' — نزدیک پر شدن؛ پشتیبان بگیرید و عکس‌های سنگین را حذف کنید.',' — almost full; export a backup and remove heavy images.'):''}</small></div>
    <label>{l('زبان','Language')}<select value={s.settings.lang} onChange={e=>st({lang:e.target.value})}><option value="fa">فارسی</option><option value="en">English</option></select></label>
    <label>{l('تم','Theme')}<select value={s.settings.theme} onChange={e=>st({theme:e.target.value})}><option value="purple">Purple</option><option value="rose">Rose</option><option value="midnight">Midnight</option></select></label>
    <label>{l('قلم و لمس انگشت','Pencil & touch')}<select value={pm} onChange={e=>{setPm(e.target.value);setPenMode(e.target.value)}}><option value="auto">{l('خودکار (بعد از اولین نوشتن با قلم، انگشت فقط اسکرول می‌کند)','Auto (after first Pencil stroke, fingers only scroll)')}</option><option value="on">{l('فقط قلم می‌نویسد، انگشت اسکرول می‌کند','Pencil only draws; fingers scroll')}</option><option value="off">{l('انگشت هم می‌نویسد','Fingers draw too')}</option></select></label>
    <label>{l('حالت نمایش','Appearance')}<select value={s.settings.mode} onChange={e=>st({mode:e.target.value})}><option value="auto">{l('خودکار (مطابق سیستم)','Auto (system)')}</option><option value="light">{l('روشن','Light')}</option><option value="dark">{l('تاریک','Dark')}</option></select></label>
    <label>{l('ساعت خلاصه صبح','Morning Brief')}<input type="time" value={s.settings.morning} onChange={e=>st({morning:e.target.value})}/></label>
    <label>{l('ساعت مرور شب','Evening Review')}<input type="time" value={s.settings.evening} onChange={e=>st({evening:e.target.value})}/></label>
    <label>{l('شروع ساعات سکوت','Quiet from')}<input type="time" value={s.settings.quietFrom} onChange={e=>st({quietFrom:e.target.value})}/></label>
    <label>{l('پایان ساعات سکوت','Quiet to')}<input type="time" value={s.settings.quietTo} onChange={e=>st({quietTo:e.target.value})}/></label>
    <label className="item"><input type="checkbox" checked={s.settings.scheduled} onChange={e=>st({scheduled:e.target.checked})}/>{l('بررسی‌های زمان‌بندی‌شده درون برنامه (فقط وقتی برنامه باز است)','In-app scheduled checks (only while the app is open)')}</label>
    <div className="card"><p>{l('اعلان مرورگر:','Browser notifications:')} {perm}</p><button onClick={ask}>{l('فعال‌سازی اعلان','Enable notifications')}</button>
      <small className="muted">{l('اعلان وقتی برنامه کاملاً بسته است به سرور Push نیاز دارد و با GitHub Pages به‌تنهایی ممکن نیست.','Notifications while fully closed need a push backend; GitHub Pages alone cannot do this.')}</small></div>
    <div className="card"><h3>🎵 {l('موسیقی','Music')}</h3>
      {tr.length===0&&<p className="muted">{l('هنوز آهنگی نیست. فایل‌های CC0 را در public/audio بگذارید و در playlist.json بنویسید، یا لینک مستقیم mp3 اضافه کنید.','No tracks yet. Put CC0 files in public/audio and list them in playlist.json, or add a direct mp3 link.')}</p>}
      {tr.map(x=><div className="item" key={x.src}>{x.title}{x.src.startsWith('http')&&<button onClick={()=>{removeUrl(x.src);setTr([...getList()])}}>🗑</button>}</div>)}
      <div className="row"><button onClick={async()=>{if(pl){pause();setPl(false)}else{const ok=await play();setPl(ok);if(!ok)alert(l('آهنگی برای پخش نیست یا مرورگر اجازه نداد.','No playable track.'))}}}>{pl?'⏸':'▶'}</button><button onClick={()=>{next();setPl(true)}}>⏭</button>
        <VolumeGauge init={getVol()} onChange={setVol}/><small>{current()?.title||''}</small></div>
      <div className="row"><input placeholder="https://…/track.mp3" value={url} onChange={e=>setUrl(e.target.value)} style={{flex:1}}/><button onClick={()=>{if(/^https:\/\/\S+$/i.test(url)){addUrl(url);setTr([...getList()]);setUrl('')}else alert(l('لینک مستقیم https به فایل صوتی لازم است','Direct https audio link required'))}}>＋</button></div>
      <small className="muted">{l('فقط موسیقی با مجوز مناسب (مثل CC0) استفاده کنید.','Use properly licensed music (e.g. CC0) only.')}</small></div>
    <IconStudio/>
    <div className="card"><small className="muted">Emoji art: OpenMoji — the open-source emoji and icon project. License: CC BY-SA 4.0.</small></div>
    <div className="row"><button onClick={()=>exportJson(s)}>{l('پشتیبان‌گیری JSON','Export JSON')}</button><label className="btn">{l('بازیابی','Import')}<input hidden type="file" accept="application/json" onChange={e=>imp(e.target.files?.[0])}/></label>
    <button onClick={()=>{if(confirm(l('همه داده‌ها پاک شود؟','Erase all data?'))&&confirm(l('مطمئن هستید؟ بازگشت ندارد.','Sure? This cannot be undone.')))set(()=>empty)}}>{l('بازنشانی کامل','Reset all')}</button></div></div>}
