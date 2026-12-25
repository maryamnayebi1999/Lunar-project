import { useEffect, useState } from 'react'
import Gauge from '../Gauge'
import { useS, Tabs } from '../store'
import { fa } from '../jalali'
import { pj, Empty } from '../ui'
import { usePlayer, stop, playTrack, toggle, next, prev, skip, seek, setRate, setVol, setSleep, getList, loadList, addUrl, removeUrl, getPos, Track, BUILT_IN_TRACKS } from '../music'
import { searchShows, loadEps, showFromFeed, fmtDur, Show, Ep } from '../podcast'
export const STATIONS:Track[]=[
 {title:'Drone Zone',sub:'SomaFM · فضای ambient آرام',src:'https://ice.somafm.com/dronezone',kind:'radio',emoji:'🛰️'},
 {title:'Deep Space One',sub:'SomaFM · موسیقی فضایی عمیق',src:'https://ice.somafm.com/deepspaceone',kind:'radio',emoji:'🌌'},
 {title:'Space Station Soma',sub:'SomaFM · الکترونیک ملایم',src:'https://ice.somafm.com/spacestation',kind:'radio',emoji:'🚀'},
 {title:'Groove Salad',sub:'SomaFM · چیل و ریتم آرام',src:'https://ice.somafm.com/groovesalad',kind:'radio',emoji:'🥗'},
 {title:'Lush',sub:'SomaFM · نرم و رؤیایی',src:'https://ice.somafm.com/lush',kind:'radio',emoji:'🌸'}]
const GR=['#3a1d68,#6b3fa0','#0b0b3a,#4a2a8a','#17375e,#5b8eff','#2d5a3d,#9fd8a0','#7a2a6a,#ff9ed2','#4d1d58,#9c56a8']
const mmss=(n:number)=>{n=Math.max(0,Math.floor(n));return fa(Math.floor(n/60)+':'+String(n%60).padStart(2,'0'))}
let localFiles:Track[]=[]
export function Eq({n=16,on=true,cls=''}:{n?:number;on?:boolean;cls?:string}){return <div className={'eq '+cls}>{Array.from({length:n},(_,i)=><i key={i} style={{animationDelay:i*.09+'s',animationPlayState:on?'running':'paused'}}/>)}</div>}
export function MiniPlayer({onOpen}:{onOpen:()=>void}){
  const P=usePlayer();const[min,setMin]=useState(()=>{try{return localStorage.getItem('lunar-mini')==='1'}catch{return false}})
  const sm=(v:boolean)=>{setMin(v);try{localStorage.setItem('lunar-mini',v?'1':'0')}catch{}}
  if(!P.cur)return null
  if(min)return <button className={'mpbub'+(P.playing?' on':'')} aria-label="open player" onClick={()=>sm(false)}>{P.playing?'🎧':'🎵'}</button>
  return <div className={'mplay'+(P.playing?' on':'')} onClick={onOpen}><div className="mvin">{P.cur.art?<img src={P.cur.art} alt=""/>:<span>{P.cur.emoji||'🎵'}</span>}</div>
    <div className="mtx"><b>{P.cur.title}</b><small>{P.buffering?'در حال بارگذاری…':P.isSynth?'✦ پخش مستمر داخلی':P.live?'● زنده':mmss(P.time)}</small></div><Eq n={6} on={P.playing} cls="sm"/>
    <button aria-label="play" onClick={e=>{e.stopPropagation();void toggle()}}>{P.playing?'⏸':'▶'}</button>
    <button className="mpx" aria-label="minimize" title="کوچک‌کردن" onClick={e=>{e.stopPropagation();sm(true)}}>▾</button>
    <button className="mpx" aria-label="stop and close" title="توقف و بستن" onClick={e=>{e.stopPropagation();stop()}}>✕</button></div>}
export default function Player(){
  const{s,set}=useS();const P=usePlayer();const[tab,setTab]=useState(P.cur?'now':'radio')
  const[pl,setPl]=useState<Track[]>(getList());const[url,setUrl]=useState('');const[,tk]=useState(0)
  const[q,setQ]=useState('');const[res,setRes]=useState<Show[]>([]);const[busy,setBusy]=useState(false);const[err,setErr]=useState('')
  const[show,setShow]=useState<Show|null>(null);const[eps,setEps]=useState<Ep[]>([]);const[rss,setRss]=useState('')
  const subs=pj<Show[]>(s.dayNotes['pod'],[]);const isSub=(x:Show)=>subs.some(v=>v.feed===x.feed)
  const saveSubs=(a:Show[])=>set(x=>({...x,dayNotes:{...x.dayNotes,pod:JSON.stringify(a)}}))
  useEffect(()=>{void loadList().then(l=>setPl(l))},[])
  const search=async(term:string)=>{if(!term.trim())return;setBusy(true);setErr('');setTab('pod');try{setRes(await searchShows(term))}catch(e){setErr('جست‌وجو انجام نشد؛ اینترنت را بررسی کنید.')}setBusy(false)}
  const open=async(sh:Show)=>{setShow(sh);setEps([]);setBusy(true);setErr('');try{setEps(await loadEps(sh.feed))}catch(e){setErr('دریافت قسمت‌ها ممکن نشد. این پادکست اجازهٔ دسترسی مرورگر را نمی‌دهد؛ پادکست دیگری را امتحان کنید.')}setBusy(false)}
  const addRss=async()=>{if(!rss.trim())return;setBusy(true);setErr('');try{const sh=await showFromFeed(rss.trim());setRss('');await open(sh)}catch(e){setErr('این آدرس RSS خوانده نشد.');setBusy(false)}}
  const epTrack=(e:Ep):Track=>({title:e.title,src:e.src,art:show?.art,kind:'podcast',sub:show?.name})
  const customTracks=pl.filter(t=>!t.src.startsWith('synth:')&&!t.src.startsWith('https://ice.somafm.com/'))
  return <div className="plr">
    <Tabs v={tab} on={setTab} items={[['now','🎧 اکنون'],['radio','📻 موسیقی'],['pod','🎙 پادکست']]}/>
    {tab==='now'&&<div className={'pcard'+(P.playing?' on':'')}>
      {!P.cur?<Empty icon="🎧" text="هنوز چیزی پخش نشده است. یکی از آهنگ‌های آمادهٔ LUNAR را پخش کنید یا به تب موسیقی بروید."/>:<>
      <div className={'vinyl'+(P.playing?' spin':'')} style={P.cur.art?{backgroundImage:`url(${P.cur.art})`,backgroundSize:'cover'}:{background:'conic-gradient(from 0deg,#2a1450,#6b3fa0,#ff9ed2,#2a1450)'}}>{!P.cur.art&&<span>{P.cur.emoji||'🎵'}</span>}<u/></div>
      <b className="ptitle">{P.cur.title}</b><small className="muted">{P.cur.sub}</small>
      {P.error&&<div className="cmpmsg" data-up="false">{P.error}</div>}
      <Eq n={22} on={P.playing}/>
      {P.isSynth?<div className="livetag">✦ پخش پیوسته و آفلاین LUNAR · {mmss(P.time)}</div>:P.live?<div className="livetag">● پخش زنده{P.buffering?' · در حال اتصال…':''}</div>:P.dur>0?<div className="seek"><small>{mmss(P.time)}</small><input type="range" min={0} max={Math.floor(P.dur)} value={Math.floor(P.time)} onChange={e=>seek(+e.target.value)}/><small>{mmss(P.dur)}</small></div>:<small className="muted">{P.buffering?'در حال بارگذاری…':''}</small>}
      <div className="row"><button onClick={()=>stop()}>⏹ توقف و بستن پخش</button></div>
      <div className="pctl2"><button onClick={()=>prev()}>⏮</button><button onClick={()=>skip(-15)} disabled={P.live||P.isSynth}>⟲ ۱۵</button><button className="pbig" onClick={()=>{void toggle()}}>{P.playing?'⏸':'▶'}</button><button onClick={()=>skip(30)} disabled={P.live||P.isSynth}>۳۰ ⟳</button><button onClick={()=>next()}>⏭</button></div>
      {!P.live&&<div className="chips">{[0.8,1,1.25,1.5,2].map(r=><button key={r} className={P.rate===r?'on':''} onClick={()=>setRate(r)}>{fa(r)}×</button>)}</div>}
      <div className="chips"><small>😴 خواب:</small>{[0,15,30,60].map(m=><button key={m} className={(m===0&&!P.sleepLeft)?'on':''} onClick={()=>setSleep(m)}>{m?fa(m)+' د':'خاموش'}</button>)}{P.sleepLeft>0&&<small>⏳ {mmss(P.sleepLeft)}</small>}</div>
      <div className="row"><Gauge sm label="بلندی صدا" icon="🔊" min={0} max={100} step={5} value={Math.round(P.vol*100)} onChange={v=>setVol(v/100)}/></div></>}
    </div>}
    {tab==='radio'&&<div>
      {P.error&&<div className="cmpmsg" data-up="false">{P.error}</div>}
      <h4>🌙 موسیقی آمادهٔ LUNAR (بدون نیاز به اینترنت، قابل پخش در همهٔ بخش‌ها)</h4>
      <div className="stgrid">{BUILT_IN_TRACKS.map((t,i)=><button key={t.src} className={'stn'+(P.cur?.src===t.src?' on':'')} style={{background:`linear-gradient(145deg,${GR[i%GR.length]})`}} onClick={()=>{void playTrack(t,BUILT_IN_TRACKS);setTab('now')}}>
        <span className="stne">{t.emoji}</span><b>{t.title}</b><small>{t.sub}</small>{P.cur?.src===t.src&&P.playing&&<Eq n={8} cls="sm"/>}</button>)}</div>
      <h4>📻 ایستگاه‌های رادیویی آنلاین</h4><div className="stgrid">{STATIONS.map((t,i)=><button key={t.src} className={'stn'+(P.cur?.src===t.src?' on':'')} style={{background:`linear-gradient(145deg,${GR[i%GR.length]})`}} onClick={()=>{void playTrack(t,[...STATIONS,...BUILT_IN_TRACKS]);setTab('now')}}>
        <span className="stne">{t.emoji}</span><b>{t.title}</b><small>{t.sub}</small>{P.cur?.src===t.src&&P.playing&&<Eq n={8} cls="sm"/>}</button>)}</div>
      <small className="muted">اگر سرور ایستگاه زنده در شبکهٔ شما در دسترس نباشد، پخش به‌طور خودکار به موسیقی آمادهٔ LUNAR برمی‌گردد.</small>
      <h4>🎼 لیست شخصی</h4>
      {customTracks.length===0&&localFiles.length===0&&<small className="muted">فایل یا لینک صوتی خودتان را اضافه کنید.</small>}
      {[...customTracks,...localFiles].map(t=><div className="item" key={t.src}><button onClick={()=>{void playTrack(t,[...customTracks,...localFiles]);setTab('now')}}>{P.cur?.src===t.src&&P.playing?'⏸':'▶'}</button><span style={{flex:1}} className="ell">{t.title}</span>{t.kind==='track'&&!t.src.startsWith('audio/')&&<button onClick={()=>{removeUrl(t.src);setPl([...getList()])}}>🗑</button>}</div>)}
      <div className="row"><input placeholder="لینک مستقیم mp3 یا m4a" value={url} onChange={e=>setUrl(e.target.value)}/><button onClick={()=>{if(/^https?:\/\//.test(url.trim())){addUrl(url.trim());setPl([...getList()]);setUrl('')}}}>＋ افزودن</button></div>
      <label className="filebtn">📂 انتخاب فایل صوتی از دستگاه<input type="file" accept="audio/*" multiple hidden onChange={e=>{const fs=Array.from(e.target.files||[]);const ts:Track[]=fs.map(f=>({title:f.name.replace(/\.[^.]+$/,''),src:URL.createObjectURL(f),kind:'file',sub:'فایل دستگاه',emoji:'📂'}));localFiles=[...localFiles,...ts];tk(n=>n+1);if(ts[0]){void playTrack(ts[0],localFiles);setTab('now')}}}/></label>
      <small className="muted">فایل‌های دستگاه فقط تا بستن اپ در دسترس‌اند. فقط موسیقی با مجوز مناسب استفاده کنید.</small></div>}
    {tab==='pod'&&<div>
      <div className="row"><input placeholder="جست‌وجوی پادکست…" value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')void search(q)}}/><button className="pbig" onClick={()=>{void search(q)}}>🔍</button></div>
      <div className="chips">{['پادکست فارسی','داستان','بهره‌وری و تمرکز','مدیتیشن','روانشناسی','English learning'].map(c=><button key={c} onClick={()=>{setQ(c);void search(c)}}>{c}</button>)}</div>
      {err&&<div className="cmpmsg" data-up="false">{err}</div>}{busy&&<small className="muted">⏳ در حال بارگذاری…</small>}
      {subs.length>0&&<><h4>⭐ دنبال‌شده‌ها</h4><div className="subrow">{subs.map(x=><button key={x.feed} onClick={()=>{void open(x)}}><img src={x.art} alt="" loading="lazy"/><small>{x.name}</small></button>)}</div></>}
      {show&&<div className="card"><div className="row"><img className="pcov" src={show.art} alt=""/><div style={{flex:1}}><b>{show.name}</b><br/><small className="muted">{show.author}</small></div>
        <button onClick={()=>saveSubs(isSub(show)?subs.filter(v=>v.feed!==show.feed):[...subs,show])}>{isSub(show)?'⭐ دنبال می‌کنید':'☆ دنبال کردن'}</button></div>
        {eps.map(e=>{const pos=getPos(e.src);const now=P.cur?.src===e.src;return <div className={'item epi'+(now?' now':'')} key={e.src}><button onClick={()=>{if(now)void toggle();else{void playTrack(epTrack(e),eps.map(epTrack));setTab('now')}}}>{now&&P.playing?'⏸':'▶'}</button>
          <div style={{flex:1,minWidth:0}}><b className="ell">{e.title}</b><small className="muted">{e.date}{e.dur?' · '+fmtDur(e.dur):''}{pos>5?' · ادامه از '+mmss(pos):''}</small></div></div>})}
        {!busy&&eps.length===0&&!err&&<small className="muted">قسمتی پیدا نشد.</small>}</div>}
      {!show&&res.length>0&&<><h4>نتایج</h4>{res.map(x=><div className="item" key={x.id}><img className="pcov" src={x.art} alt="" loading="lazy"/><div style={{flex:1,minWidth:0}}><b className="ell">{x.name}</b><br/><small className="muted ell">{x.author}</small></div><button onClick={()=>{void open(x)}}>قسمت‌ها</button><button onClick={()=>saveSubs(isSub(x)?subs.filter(v=>v.feed!==x.feed):[...subs,x])}>{isSub(x)?'⭐':'☆'}</button></div>)}</>}
      {show&&<button onClick={()=>{setShow(null);setEps([])}}>‹ بازگشت به نتایج</button>}
      <h4>افزودن با آدرس RSS</h4><div className="row"><input placeholder="https://…/feed.xml" value={rss} onChange={e=>setRss(e.target.value)}/><button onClick={()=>{void addRss()}}>＋</button></div>
      <small className="muted">فهرست پادکست‌ها از Apple Podcasts گرفته می‌شود. بعضی پادکست‌ها خواندن مستقیم را در مرورگر مسدود می‌کنند؛ در آن حالت از یک سرویس واسط عمومی استفاده می‌شود. موقعیت هر قسمت ذخیره می‌شود تا از همان‌جا ادامه دهید.</small></div>}
  </div>}
