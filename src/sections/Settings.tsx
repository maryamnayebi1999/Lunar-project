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
  const gisRef = (window as unknown as { __gisRef?: React.RefObject<HTMLDivElement> }).__gisRef
  const [copied, setCopied] = useState(false)
  const currentHostname = typeof window !== 'undefined' ? window.location.hostname : 'europe-west2.run.app'

  useEffect(() => {
    if (cloud.user) return
    const clientId = '1050217518057-akdbv9uvut6tj9pfteu8dtf3041bp6ns.apps.googleusercontent.com'
    let active = true

    const setupGis = () => {
      const g = (window as unknown as { google?: { accounts?: { id?: { initialize: (c: unknown) => void; renderButton: (el: HTMLElement, opts: unknown) => void } } } }).google?.accounts?.id
      const el = document.getElementById('lunar-gis-slot')
      if (!g || !el || !active) return
      try {
        g.initialize({
          client_id: clientId,
          callback: async (res: { credential?: string }) => {
            if (res.credential) {
              await cloud.signInWithGoogleCredential(res.credential)
            }
          },
        })
        g.renderButton(el, {
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
          shape: 'pill',
          locale: s.settings.lang === 'fa' ? 'fa' : 'en',
        })
      } catch (err) {
        console.warn('[GIS_SETUP_ERROR]', err)
      }
    }

    if ((window as unknown as { google?: { accounts?: { id?: unknown } } }).google?.accounts?.id) {
      setupGis()
    } else {
      const existing = document.getElementById('google-gsi-script')
      if (!existing) {
        const script = document.createElement('script')
        script.id = 'google-gsi-script'
        script.src = 'https://accounts.google.com/gsi/client'
        script.async = true
        script.defer = true
        script.onload = setupGis
        document.head.appendChild(script)
      } else {
        setupGis()
      }
    }
    return () => {
      active = false
    }
  }, [cloud.user, s.settings.lang, cloud.signInWithGoogleCredential])

  const copyDomain = (dom: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(dom).then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      })
    }
  }

  return <div>
    <div className="card">
      <div className="row" style={{justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}>
        <b>☁️ {l('همگام‌سازی ابری با حساب گوگل','Google Cloud Sync')}</b>
        {cloud.user&&<small className="muted">{cloud.syncStatus==='syncing'?l('در حال همگام‌سازی…','Syncing…'):cloud.syncStatus==='synced'?l('همگام است','Synced'):cloud.syncStatus==='offline'?l('آفلاین (ذخیره روی دستگاه)','Offline (saved locally)'):cloud.syncStatus==='error'?l('نیاز به بررسی','Attention needed'):''}</small>}
      </div>
      {!cloud.user?<>
        <p className="muted" style={{margin:'8px 0'}}>{l('با ورود به حساب گوگل، هر تغییری در پلنر (کارها، کتاب‌ها، فیلم‌ها، ژورنال، رژیم غذایی، لیست خرید و تنظیمات) به‌صورت زنده روی گوشی، تبلت و لپ‌تاپ همگام می‌شود و در حالت آفلاین هم روی دستگاه در دسترس می‌ماند.','Sign in with Google to sync your planner live across phone, tablet, and laptop while keeping offline access on every device.')}</p>
        
        <div style={{display:'flex',gap:10,alignItems:'center',flexWrap:'wrap',margin:'10px 0'}}>
          <div id="lunar-gis-slot" style={{minHeight:40}} />
          <button type="button" onClick={()=>{void cloud.signInWithGoogle()}} disabled={!cloud.authReady}>
            🔐 {l('ورود با حساب گوگل (پاپ‌آپ)','Sign in with Google')}
          </button>
        </div>

        {(cloud.syncErrorCode === 'auth/unauthorized-domain' || (cloud.syncError && cloud.syncError.includes('دامنه‌های مجاز'))) && (
          <div style={{background:'rgba(255,158,210,0.12)',border:'1px solid rgba(255,158,210,0.35)',borderRadius:10,padding:14,marginTop:12}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}>
              <b style={{color:'#ff9ed2'}}>⚠️ {l('دلیل خطا: دامنه هنوز در Firebase ثبت نشده است','Reason: Domain not yet authorized in Firebase')}</b>
              <a
                href="https://console.firebase.google.com/project/startup-stream-h3x0l/authentication/settings"
                target="_blank"
                rel="noreferrer"
                style={{color:'#9fd0ff',textDecoration:'underline',fontWeight:'bold',fontSize:'0.88rem'}}
              >
                ↗ {l('باز کردن تنظیمات Firebase Console','Open Firebase Console Settings')}
              </a>
            </div>
            <p style={{margin:'8px 0 6px',fontSize:'0.86rem',lineHeight:1.6}}>
              {l(
                'فایربیس برای امنیت، فقط به دامنه‌هایی که در کنسول تعریف شده باشند اجازهٔ باز کردن پنجرهٔ ورود گوگل می‌دهد. برای حل این موضوع، فقط ۱ بار مراحل زیر را انجام دهید:',
                'Firebase only allows Google Sign-In popups on authorized domains. Please add your domain once in Firebase Console:'
              )}
            </p>
            <ol style={{paddingRight:18,margin:'6px 0',fontSize:'0.84rem',lineHeight:1.7}}>
              <li>
                {l('روی لینک بالا کلیک کنید تا صفحهٔ تنظیمات احراز هویت پروژهٔ ','Click the link above to open Settings for ')}
                <code>startup-stream-h3x0l</code>
                {l(' باز شود.','.')}
              </li>
              <li>{l('در بخش «Authorized domains» (دامنه‌های مجاز)، دکمهٔ «Add domain» را بزنید.','Under "Authorized domains", click "Add domain".')}</li>
              <li>
                {l('این دو دامنه را اضافه کنید:','Add these domains:')}
                <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:6,alignItems:'center'}}>
                  <button
                    type="button"
                    onClick={()=>copyDomain(currentHostname)}
                    title={l('کلیک برای کپی','Click to copy')}
                    style={{padding:'4px 10px',fontSize:'0.82rem',cursor:'pointer',fontFamily:'monospace'}}
                  >
                    📋 {currentHostname}
                  </button>
                  <button
                    type="button"
                    onClick={()=>copyDomain('github.io')}
                    title={l('کلیک برای کپی','Click to copy')}
                    style={{padding:'4px 10px',fontSize:'0.82rem',cursor:'pointer',fontFamily:'monospace'}}
                  >
                    📋 github.io
                  </button>
                  {copied&&<span style={{color:'#a8f0c0',fontSize:'0.8rem'}}>✓ کپی شد!</span>}
                </div>
              </li>
              <li>{l('سپس دکمهٔ ورود با گوگل را مجدداً بزنید تا بلافاصله وارد شوید.','Then click "Sign in with Google" again to complete sign-in.')}</li>
            </ol>
          </div>
        )}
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
      {cloud.syncError&&!cloud.syncError.includes('دامنه‌های مجاز')&&cloud.syncErrorCode!=='auth/unauthorized-domain'&&<small style={{display:'block',marginTop:6,color:'#ff9aa8'}}>{cloud.syncError}</small>}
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
