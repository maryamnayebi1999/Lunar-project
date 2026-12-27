import { useEffect, useState } from 'react'
import { VolumeGauge } from '../Gauge'
import { IconStudio } from '../Icons'
import { addUrl, removeUrl, getList, loadList, next, setVol, getVol, usePlayer, toggle as toggleMusic } from '../music'
import { penMode, setPenMode } from '../pen'
import { useS, exportJson, validate, empty, useL } from '../store'
import { formatBytes, getStorageSummary, requestPersistentStorage, StorageSummary } from '../idbStore'
import { useCloudSync } from '../CloudSyncContext'
export default function Settings(){
  const{s,set}=useS();const l=useL()
  const cloud=useCloudSync()
  const imp=(f?:File)=>{if(!f)return;f.text().then(t=>{try{const o=validate(JSON.parse(t));if(!o)return alert(l('فایل نامعتبر','Invalid file'));if(confirm(l('داده‌های فعلی جایگزین شود؟','Replace current data?')))set(()=>o)}catch{alert(l('فایل نامعتبر','Invalid file'))}})}
  const st=(p:object)=>set(x=>({...x,settings:{...x.settings,...p}}))
  const[pm,setPm]=useState(penMode());const[tr,setTr]=useState(getList());const[url,setUrl]=useState('');const musicP=usePlayer()
  const[storage,setStorage]=useState<StorageSummary|null>(null)
  const refreshStorage=async()=>{
    let raw=''
    try{raw=JSON.stringify(s)}catch{}
    setStorage(await getStorageSummary(raw))
  }
  useEffect(()=>{void loadList().then(x=>setTr([...x]));void refreshStorage()},[])
  const perm=typeof Notification!=='undefined'?Notification.permission:'unsupported'
  const ask=async()=>{if(typeof Notification==='undefined')return alert(l('این مرورگر اعلان را پشتیبانی نمی‌کند (در iOS ابتدا برنامه را به صفحهٔ اصلی اضافه کنید).','Notifications unsupported (on iOS add the app to the Home Screen first).'));const r=await Notification.requestPermission();st({notify:r==='granted'})}
  const usedBytes=storage?.usedBytes??(localStorage.getItem('lunar-v1')||'').length*2
  const quotaBytes=storage?.quotaBytes??(250*1024*1024)
  const pct=storage?.pct??Math.min(100,usedBytes/quotaBytes*100)
  return <div>
    <div className="card">
      <div className="row" style={{justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}>
        <b>☁️ {l('همگام‌سازی ابری با حساب گوگل','Google Cloud Sync')}</b>
        {cloud.user&&<small className="muted">{cloud.syncStatus==='syncing'?l('در حال همگام‌سازی…','Syncing…'):cloud.syncStatus==='synced'?l('همگام است','Synced'):cloud.syncStatus==='offline'?l('آفلاین (ذخیره روی دستگاه)','Offline (saved locally)'):cloud.syncStatus==='error'?l('نیاز به بررسی','Attention needed'):''}</small>}
      </div>
      {!cloud.user?<>
        <p className="muted" style={{margin:'8px 0'}}>{l('با ورود به حساب گوگل، هر تغییری در پلنر (کارها، کتاب‌ها، فیلم‌ها، ژورنال، رژیم غذایی، لیست خرید و تنظیمات) به‌صورت زنده روی گوشی، تبلت و لپ‌تاپ همگام می‌شود و در حالت آفلاین هم روی دستگاه در دسترس می‌ماند.','Sign in with Google to sync your planner live across phone, tablet, and laptop while keeping offline access on every device.')}</p>
        <div className="row">
          <button type="button" onClick={()=>{void cloud.signInWithGoogle()}} disabled={!cloud.authReady}>🔐 {l('ورود با حساب گوگل','Sign in with Google')}</button>
        </div>
      </>:<>
        <div className="row" style={{alignItems:'center',gap:10,margin:'8px 0',flexWrap:'wrap'}}>
          {cloud.user.photoURL&&<img src={cloud.user.photoURL} alt="" referrerPolicy="no-referrer" style={{width:34,height:34,borderRadius:'50%',objectFit:'cover'}}/>}
          <div style={{flex:1,minWidth:160}}>
            <div><b>{cloud.user.displayName||l('حساب گوگل','Google Account')}</b></div>
            <small className="muted">{cloud.user.email}</small>
          </div>
          <button type="button" onClick={()=>{void cloud.syncNow()}} disabled={cloud.syncStatus==='syncing'}>↻ {l('همگام‌سازی الان','Sync now')}</button>
          <button type="button" onClick={()=>{void cloud.signOutCloud()}}>{l('خروج','Sign out')}</button>
        </div>
        {cloud.lastSyncedAt&&<small className="muted">{l('آخرین همگام‌سازی: ','Last synced: ')}{new Date(cloud.lastSyncedAt).toLocaleTimeString(s.settings.lang==='fa'?'fa-IR':'en-US',{hour:'2-digit',minute:'2-digit'})}</small>}
        {cloud.trimmedWarning&&<small className="muted" style={{display:'block',marginTop:6}}>{l('توجه: عکس‌های خیلی حجیم فقط در حافظهٔ آفلاین همین دستگاه نگهداری می‌شوند تا سهمیهٔ ابری پر نشود.','Note: very large images stay stored locally on this device so cloud quota is preserved.')}</small>}
      </>}
      {cloud.syncError&&<small style={{display:'block',marginTop:6,color:'#ff9aa8'}}>{cloud.syncError}</small>}
    </div>
    <div className="card">
      <div className="row" style={{justifyContent:'space-between',alignItems:'center'}}>
        <b>💾 {l('حافظهٔ توسعه‌یافتهٔ پلنر','Expanded Planner Storage')}</b>
        {!storage?.persisted&&<button type="button" onClick={async()=>{await requestPersistentStorage();await refreshStorage()}}>{l('محافظت از داده‌ها','Keep persistent')}</button>}
      </div>
      <div className="pbar"><i style={{width:Math.max(pct,1.5)+'%',background:pct>85?'#ff4d6d':pct>65?'#ffb347':'#a8f0c0'}}/></div>
      <small className="muted">
        {l('مصرف‌شده:','Used:')} {formatBytes(usedBytes)} {l('از حدود','of ~')} {formatBytes(quotaBytes)}
        {' · '}
        {storage?.backend==='indexeddb'?l('حافظهٔ پرظرفیت IndexedDB فعال است','High-capacity IndexedDB active'):l('حالت استاندارد مرورگر','Standard browser storage')}
        {storage?.persisted?l(' · محافظت‌شده',' · Persistent'):''}
        {pct>85?l(' — نزدیک پر شدن؛ پشتیبان بگیرید.',' — almost full; export a backup.'):''}
      </small>
    </div>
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
      {tr.length===0&&<p className="muted">{l('هنوز آهنگی نیست.','No tracks yet.')}</p>}
      {tr.map(x=><div className="item" key={x.src}>{x.emoji?x.emoji+' ':''}{x.title}{x.src.startsWith('http')&&!x.src.includes('somafm.com')&&<button onClick={()=>{removeUrl(x.src);setTr([...getList()])}}>🗑</button>}</div>)}
      <div className="row"><button onClick={()=>{void toggleMusic()}}>{musicP.playing?'⏸':'▶'}</button><button onClick={()=>next()}>⏭</button>
        <VolumeGauge init={getVol()} onChange={setVol}/><small>{musicP.cur?.title||tr[0]?.title||''}</small></div>
      <div className="row"><input placeholder="https://…/track.mp3" value={url} onChange={e=>setUrl(e.target.value)} style={{flex:1}}/><button onClick={()=>{if(/^https:\/\/\S+$/i.test(url)){addUrl(url);setTr([...getList()]);setUrl('')}else alert(l('لینک مستقیم https به فایل صوتی لازم است','Direct https audio link required'))}}>＋</button></div>
      <small className="muted">{l('موسیقی آمادهٔ LUNAR به‌طور خودکار در همهٔ بخش‌ها قابل پخش است.','Built-in LUNAR tracks play seamlessly across all sections.')}</small></div>
    <IconStudio/>
    <div className="card"><small className="muted">Emoji art: OpenMoji — the open-source emoji and icon project. License: CC BY-SA 4.0.</small></div>
    <div className="row"><button onClick={()=>exportJson(s)}>{l('پشتیبان‌گیری JSON','Export JSON')}</button><label className="btn">{l('بازیابی','Import')}<input hidden type="file" accept="application/json" onChange={e=>imp(e.target.files?.[0])}/></label>
    <button onClick={()=>{if(confirm(l('همه داده‌ها پاک شود؟','Erase all data?'))&&confirm(l('مطمئن هستید؟ بازگشت ندارد.','Sure? This cannot be undone.')))set(()=>empty)}}>{l('بازنشانی کامل','Reset all')}</button></div></div>}
