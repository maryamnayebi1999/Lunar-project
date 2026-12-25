import { useEffect, useMemo, useRef, useState } from 'react'
import { useS, State } from '../store'
import { fa, dnOfIso, todayIso } from '../jalali'
import { confetti } from '../ui'
import { blip } from '../sound'
import { fx } from '../fx'
import MarketScene from '../MarketScene'
import { SHOP, COSM, Item, Shop, shopOf, coinsOf, xpOf, profileOf, isCosm, rarOf } from '../xp'
const CATS:[string,string,string][]=[['deals','🔥','ویژهٔ امروز'],['skin','🐾','آواتار'],['frame','🖼️','قاب'],['aura','💫','هاله'],['title','🏷️','لقب'],['tools','🧰','ابزار و صندوق']]
const RN={c:'عادی',r:'کمیاب',e:'حماسی',l:'افسانه‌ای'}
const HI=['خوش اومدی مسافر! ✨','امشب جنس‌های نایاب دارم 🔮','سکه‌هات رو جمع کردی؟ 🪙','چیزی چشمت رو گرفت؟ 👀']
const OK=['معامله‌ی خوبی بود! 🎉','به به! انتخاب عالی ✨','این بهت میاد! 💜']
const POOR=['سکه‌هات کمه… کمی تمرکز کن 🍅','هنوز کمه! ولی دیر نیست 💫']
const sh=(x:State,f:(h:Shop)=>Shop):State=>({...x,dayNotes:{...x.dayNotes,shop:JSON.stringify(f(shopOf(x)))}})
const pick=<T,>(a:T[])=>a[Math.floor(Math.random()*a.length)]
function useCount(v:number){const[d,setD]=useState(v);const ref=useRef(v)
  useEffect(()=>{const from=ref.current;if(from===v)return;const t0=performance.now();let raf=0;const f=(n:number)=>{const k=Math.min(1,(n-t0)/700);const val=Math.round(from+(v-from)*k);setD(val);ref.current=val;if(k<1)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f);return()=>cancelAnimationFrame(raf)},[v])
  return d}
export default function Market(){
  const{s,set}=useS();const X=useMemo(()=>xpOf(s),[s]);const shop=shopOf(s);const C=coinsOf(s,X.total);const pr=profileOf(s,X.level)
  const[cat,setCat]=useState('deals');const[sel,setSel]=useState<Item|null>(null);const[msg,setMsg]=useState(pick(HI));const[pulse,setPulse]=useState(0);const[sold,setSold]=useState('')
  const[box,setBox]=useState<{ph:number;icon:string;txt:string}|null>(null);const shown=useCount(C.coins)
  const dn=dnOfIso(todayIso());const deals=useMemo(()=>{const L=COSM;const ids:string[]=[];let i=0;while(ids.length<3&&i<40){const it=L[(dn*7+i*13+i*i)%L.length];if(!ids.includes(it.id))ids.push(it.id);i++}return ids},[dn])
  const priceOf=(it:Item)=>deals.includes(it.id)?Math.round(it.price*.7):it.price
  const owns=(it:Item)=>isCosm(it)&&shop.owned.includes(it.id);const locked=(it:Item)=>!!it.lvl&&X.level<it.lvl&&!owns(it)
  const eqd=(it:Item)=>it.kind==='skin'||it.kind==='aura'||it.kind==='title'||it.kind==='frame'?shop.equip[it.kind]===it.id:false
  const items=cat==='deals'?SHOP.filter(i=>deals.includes(i.id)):cat==='tools'?SHOP.filter(i=>!isCosm(i)):SHOP.filter(i=>i.kind===cat)
  const fan=()=>{[523,659,784,1047].forEach((f,i)=>window.setTimeout(()=>blip(f),i*110))}
  const equip=(it:Item)=>{if(!(it.kind==='skin'||it.kind==='aura'||it.kind==='title'||it.kind==='frame'))return;const k=it.kind;set(x=>sh(x,h=>({...h,equip:{...h.equip,[k]:h.equip[k]===it.id?'':it.id}})));blip(640);setMsg(eqd(it)?'درش آوردی؟ باشه 😅':'چه جلوه‌ای! ✨')}
  const buy=(it:Item)=>{const price=priceOf(it);if(owns(it))return;if(locked(it)){setMsg('هنوز به این سطح نرسیدی 🔒');blip(200);return}
    if(C.coins<price){setMsg(pick(POOR));blip(200);return}
    set(x=>sh(x,h=>({...h,spent:h.spent+price,owned:isCosm(it)?[...h.owned,it.id]:h.owned,freezes:h.freezes+(it.kind==='freeze'?1:0),tk:h.tk+(it.kind==='ticket'?1:0)})))
    setPulse(p=>p+1);fx('coins');setSold(it.name);window.setTimeout(()=>setSold(''),1500);setMsg(pick(OK));fan()
    if(it.kind==='box')openBox();else confetti()}
  const openBox=()=>{const r=Math.random(),ts=Date.now();let icon='🪙',txt='';let patch:(x:State)=>State=x=>x
    if(r<.40){const c=15+Math.floor(Math.random()*21);icon='🪙';txt=fa(c)+' سکه';patch=x=>({...x,dayNotes:{...x.dayNotes,['coinb:box:'+ts]:String(c)}})}
    else if(r<.65){const v=30+Math.floor(Math.random()*61);icon='✨';txt=fa(v)+' امتیاز XP';patch=x=>({...x,dayNotes:{...x.dayNotes,['xpb:box:'+ts]:String(v)}})}
    else if(r<.80){const n=1+Math.floor(Math.random()*2);icon='🎟️';txt=fa(n)+' بلیت بازی';patch=x=>sh(x,h=>({...h,tk:h.tk+n}))}
    else if(r<.92){icon='❄️';txt='یک یخ‌زن استریک';patch=x=>sh(x,h=>({...h,freezes:h.freezes+1}))}
    else if(r<.99){const pool=COSM.filter(i=>i.price<=150&&!shop.owned.includes(i.id));if(pool.length){const it=pick(pool);icon=it.icon;txt=it.name+' (آیتم نایاب!)';patch=x=>sh(x,h=>({...h,owned:[...h.owned,it.id]}))}else{icon='🪙';txt=fa(60)+' سکه';patch=x=>({...x,dayNotes:{...x.dayNotes,['coinb:box:'+ts]:'60'}})}}
    else{icon='💰';txt='جکپات! '+fa(150)+' سکه';patch=x=>({...x,dayNotes:{...x.dayNotes,['coinb:box:'+ts]:'150'}})}
    set(patch);setBox({ph:0,icon,txt});window.setTimeout(()=>{setBox(b=>b?{...b,ph:1}:b);confetti();fx('fireworks');fan()},1500)}
  const pv=sel&&sel.kind==='skin'?sel.icon:pr.emoji;const pa=sel&&sel.kind==='aura'?(sel.val==='rainbow'?'#ff9ed2':sel.val||pr.aura):pr.aura;const pf=sel&&sel.kind==='frame'?sel.val||'':pr.frame;const pt=sel&&sel.kind==='title'?sel.val||pr.title:pr.title
  const now=new Date();const left=Math.max(0,Math.floor((new Date(now.getFullYear(),now.getMonth(),now.getDate()+1).getTime()-now.getTime())/3600000))
  return <div className="mkt">
    <div className="mktscene"><MarketScene msg={msg} active={cat} pulse={pulse} onMerchant={()=>setMsg(pick([...HI,'تخفیف امروز فقط تا نیمه‌شبه! ⏳','صندوق اسرارآمیز امتحان کن 🎁']))} onStall={id=>{setCat(id);setMsg('این غرفه رو ببین ✨')}}/>
      <div className="purse"><span>🪙 {fa(shown)}</span><small>🎟 {fa(shop.tk)} بلیت اضافه · ❄️ {fa(shop.freezes)}</small></div></div>
    <div className="chips cats">{CATS.map(([id,ic,nm])=><button key={id} className={cat===id?'on':''} onClick={()=>{setCat(id);setSel(null)}}>{ic} {nm}{id==='deals'?' · '+fa(left)+'س':''}</button>)}</div>
    <div className="mkbody">
      <div className="mirror"><div className="mrtitle">🪞 آینهٔ جادو</div>
        <div className={'mrav '+pf+(sel&&sel.kind==='aura'&&sel.val==='rainbow'||(!sel||sel.kind!=='aura')&&pr.rainbow?' rainbow':'')} style={{['--aura' as any]:pa} as any}><span>{pv}</span></div>
        <b className="mrt">{pt}</b>
        {sel?<div className="pact"><div className={'mnm r'+rarOf(sel)}>{sel.icon} {sel.name}</div><small className="muted">{RN[rarOf(sel)]}{sel.lvl?' · نیاز به سطح '+fa(sel.lvl):''}</small>
          {owns(sel)?<button className="pbig" onClick={()=>equip(sel)}>{eqd(sel)?'درآوردن':'پوشیدن ✨'}</button>:<button className="pbig" disabled={locked(sel)} onClick={()=>buy(sel)}>{locked(sel)?'🔒 سطح '+fa(sel.lvl||0):<>{deals.includes(sel.id)&&<s>{fa(sel.price)}</s>} 🪙 {fa(priceOf(sel))} · {isCosm(sel)?'خرید':'بخر'}</>}</button>}</div>
        :<small className="muted">یک آیتم را لمس کن تا روی خودت امتحانش کنی</small>}</div>
      <div className="mgrid">{items.map(it=>{const r=rarOf(it);const o=owns(it);const e=eqd(it);const lk=locked(it)
        return <button key={it.id} className={'mitem r'+r+(sel?.id===it.id?' sel':'')+(o?' own':'')+(e?' eq':'')+(lk?' lk':'')} onClick={()=>{setSel(it);blip(480)}}>
          {deals.includes(it.id)&&!o&&<i className="tag">−۳۰٪</i>}{e&&<i className="tag eqt">پوشیده</i>}{o&&!e&&<i className="tag own">✓</i>}
          <span className="mic" style={it.kind==='aura'&&it.val&&it.val!=='rainbow'?{textShadow:'0 0 18px '+it.val}:undefined}>{lk?'🔒':it.icon}</span><b>{it.name}</b>
          <small>{o?'در اختیار تو':lk?'سطح '+fa(it.lvl||0):'🪙 '+fa(priceOf(it))}</small></button>})}
        {items.length===0&&<small className="muted">اینجا چیزی نیست.</small>}</div></div>
    {sold&&<div className="soldst"><b>SOLD</b><small>{sold}</small></div>}
    {box&&<div className="boxm" onClick={()=>box.ph&&setBox(null)}><div className={'boxc '+(box.ph?'open':'shake')}>{box.ph?box.icon:'🎁'}</div>{box.ph?<><b>{box.txt}</b><small>برای بستن لمس کن</small></>:<small>در حال باز کردن…</small>}</div>}
  </div>}
