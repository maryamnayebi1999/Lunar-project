import { COLLAGE } from './collage'
import { SCRAP_PACK, SCRAP_CATS, ScrapCat } from './scrapbookPack'
import { useRef, useState, ReactNode, PointerEvent as PE } from 'react'
import { useS, uid, Placed } from './store'
export const CATS:[string,string][]=[['moon','ماه و ستاره'],['magic','جادو و فانتزی'],['academia','دارک‌آکادمیا'],['cute','ناز و دخترانه'],['planner','پلنر و بهره‌وری'],['care','مراقبت و سلامت']]
export const LIB:{e:string;cat:string;n:string}[]=[
{e:'🌙',cat:'moon',n:'ماه هلال moon crescent'},{e:'⭐',cat:'moon',n:'ستاره star'},{e:'🌟',cat:'moon',n:'ستاره درخشان'},{e:'🪐',cat:'moon',n:'سیاره planet'},{e:'✨',cat:'moon',n:'برق sparkle'},{e:'🌌',cat:'moon',n:'کهکشان constellation'},
{e:'🔮',cat:'magic',n:'کریستال crystal'},{e:'🧪',cat:'magic',n:'معجون potion'},{e:'🦋',cat:'magic',n:'پروانه butterfly'},{e:'🍄',cat:'magic',n:'قارچ mushroom'},{e:'💎',cat:'magic',n:'جواهر crystal'},{e:'🧚',cat:'magic',n:'پری'},
{e:'📚',cat:'academia',n:'کتاب books'},{e:'🕯️',cat:'academia',n:'شمع candle'},{e:'🪶',cat:'academia',n:'پر نوشتن'},{e:'✉️',cat:'academia',n:'نامه letter'},{e:'🗝️',cat:'academia',n:'کلید'},{e:'🕰️',cat:'academia',n:'ساعت'},
{e:'🌸',cat:'cute',n:'گل flower'},{e:'🎀',cat:'cute',n:'روبان ribbon bow'},{e:'💜',cat:'cute',n:'قلب heart'},{e:'🐱',cat:'cute',n:'گربه cat'},{e:'🌷',cat:'cute',n:'گل لاله flower'},{e:'🧸',cat:'cute',n:'عروسک'},
{e:'✅',cat:'planner',n:'چک‌لیست checklist'},{e:'⏰',cat:'planner',n:'مهلت deadline'},{e:'📌',cat:'planner',n:'سنجاق'},{e:'📝',cat:'planner',n:'یادداشت'},{e:'🎯',cat:'planner',n:'هدف goal'},{e:'☕',cat:'planner',n:'قهوه coffee'},
{e:'🧴',cat:'care',n:'مراقبت پوست skincare'},{e:'🧘',cat:'care',n:'یوگا yoga'},{e:'😴',cat:'care',n:'خواب sleep'},{e:'📖',cat:'care',n:'مطالعه reading'},{e:'🏃',cat:'care',n:'ورزش exercise'},{e:'💧',cat:'care',n:'آب hydration'}]
function shrink(f:File):Promise<string>{return new Promise(res=>{const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');const k=Math.min(1,160/Math.max(im.width,im.height));c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));c.getContext('2d')!.drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/png'))};im.src=String(r.result)};r.readAsDataURL(f)})}
const hex=(s:string,strip:boolean)=>Array.from(s).filter(c=>!(strip&&c==='\uFE0F')).map(c=>c.codePointAt(0)!.toString(16).toUpperCase()).join('-')
export function Emo({e}:{e:string}){
  const[st,setSt]=useState(0)
  if(st>=2)return <span>{e}</span>
  return <img src={`https://cdn.jsdelivr.net/gh/hfg-gmuend/openmoji/color/svg/${hex(e,st===0)}.svg`} alt={e} draggable={false} onError={()=>setSt(st+1)} style={{width:'100%',height:'100%'}}/>}
export function Palette({onPick}:{onPick:(src:string,kind:'emoji'|'img'|'text',frame?:boolean,w?:number)=>void}){
  const{s,set}=useS();const[mode,setMode]=useState<'scrap'|'emoji'>('scrap');const[scat,setScat]=useState<'all'|ScrapCat>('all');const[cat,setCat]=useState('all');const[q,setQ]=useState('')
  const slist=SCRAP_PACK.filter(x=>(scat==='all'||x.cat===scat)&&(!q||x.n.includes(q)))
  const list=LIB.filter(x=>(cat==='all'||cat===x.cat||(cat==='fav'&&s.favStickers.includes(x.e)))&&(!q||x.n.includes(q)))
  const fav=(e:string)=>set(x=>({...x,favStickers:x.favStickers.includes(e)?x.favStickers.filter(k=>k!==e):[...x.favStickers,e]}))
  return <div className="card stk-palette">
    <div className="row stk-mode-row">
      <div className="stk-tabs">
        <button type="button" className={mode==='scrap'?'on':''} onClick={()=>setMode('scrap')}>پک اسکرپ‌بوک ({SCRAP_PACK.length})</button>
        <button type="button" className={mode==='emoji'?'on':''} onClick={()=>setMode('emoji')}>مینی‌استیکرها</button>
      </div>
      <input placeholder="جست‌وجوی استیکر…" value={q} onChange={e=>setQ(e.target.value)}/>
      <label className="btn">آپلود استیکر<input hidden type="file" accept="image/*" onChange={async e=>{const f=e.target.files?.[0];if(!f)return;const src=await shrink(f);set(x=>({...x,customStickers:[...x.customStickers,{id:uid(),src,name:f.name}]}))}}/></label>
    </div>
    {mode==='scrap'?<>
      <div className="stk-cats">
        <button type="button" className={scat==='all'?'on':''} onClick={()=>setScat('all')}>همه ({SCRAP_PACK.length})</button>
        {SCRAP_CATS.map(([k,l])=><button type="button" key={k} className={scat===k?'on':''} onClick={()=>setScat(k)}>{l}</button>)}
      </div>
      <div className="pal stk-scrap-grid">
        {slist.map(x=><button type="button" key={x.id} className="stk-scbtn" title={x.n} onClick={()=>onPick(x.src,'img',false,x.w)}><img src={x.src} alt={x.n} draggable={false}/><small>{x.n}</small></button>)}
        {scat==='all'&&s.customStickers.map(c=><span key={c.id} className="pk"><button type="button" onClick={()=>onPick(c.src,'img')}><img src={c.src} alt={c.name} width={38} height={38}/></button><i onClick={()=>set(x=>({...x,customStickers:x.customStickers.filter(k=>k.id!==c.id)}))}>✕</i></span>)}
      </div>
    </>:<>
      <div className="stk-cats">
        <button type="button" className={cat==='all'?'on':''} onClick={()=>setCat('all')}>همه</button>
        <button type="button" className={cat==='fav'?'on':''} onClick={()=>setCat('fav')}>علاقه‌مندی‌ها</button>
        {CATS.map(c=><button type="button" key={c[0]} className={cat===c[0]?'on':''} onClick={()=>setCat(c[0])}>{c[1]}</button>)}
      </div>
      <div className="pal">{list.map(x=><span key={x.e} className="pk"><button type="button" onClick={()=>onPick(x.e,'emoji')}><span style={{display:'inline-block',width:28,height:28}}><Emo e={x.e}/></span></button><i onClick={()=>fav(x.e)}>{s.favStickers.includes(x.e)?'♥':'♡'}</i></span>)}</div>
    </>}
  </div>}
function photo(f:File):Promise<string>{return new Promise(res=>{const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');const k=Math.min(1,520/Math.max(im.width,im.height));c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));c.getContext('2d')!.drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',0.8))};im.src=String(r.result)};r.readAsDataURL(f)})}
export function StickerBoard({k,height=260,ratio,under,locked=false,tools=true,wrap,collage=false}:{k:string;height?:number;ratio?:string;under?:ReactNode;locked?:boolean;tools?:boolean;wrap?:(b:ReactNode)=>ReactNode;collage?:boolean}){
  const{s,set}=useS();const list:Placed[]=s.placed[k]||[];const[sel,setSel]=useState<string|null>(null)
  const box=useRef<HTMLDivElement>(null);const drag=useRef<{id:string;ox:number;oy:number}|null>(null)
  const put=(fn:(l:Placed[])=>Placed[])=>set(x=>({...x,placed:{...x.placed,[k]:fn(x.placed[k]||[])}}))
  const upd=(id:string,p:Partial<Placed>)=>put(l=>l.map(i=>i.id===id?{...i,...p}:i))
  const add=(src:string,kind:'emoji'|'img'|'text',frame?:boolean,w?:number)=>{const id=uid();put(l=>[...l,{id,src,kind,frame,x:50,y:50,size:w||(kind==='img'?(frame?120:90):kind==='text'?40:48),rot:kind==='img'&&w?((l.length*7)%14)-7:0,z:l.length+1}]);setSel(id)}
  const cur=list.find(i=>i.id===sel)
  const down=(e:PE,i:Placed)=>{setSel(i.id);const r=box.current!.getBoundingClientRect();drag.current={id:i.id,ox:(e.clientX-r.left)/r.width*100-i.x,oy:(e.clientY-r.top)/r.height*100-i.y};(e.target as HTMLElement).setPointerCapture(e.pointerId)}
  const move=(e:PE)=>{const d=drag.current;if(!d)return;const r=box.current!.getBoundingClientRect();upd(d.id,{x:Math.min(100,Math.max(0,(e.clientX-r.left)/r.width*100-d.ox)),y:Math.min(100,Math.max(0,(e.clientY-r.top)/r.height*100-d.oy))})}
  const z=list.map(i=>i.z)
  const style=ratio?{aspectRatio:ratio}:{height}
  const bd=<div className={'board'+(locked?' locked':'')} ref={box} style={style} onPointerMove={move} onPointerUp={()=>{drag.current=null}} onPointerDown={e=>{if(e.target===box.current)setSel(null)}}>
    {under}
    {list.map(i=><div key={i.id} className={'stk'+(i.id===sel&&!locked?' sel':'')+(i.frame?' polaroid':'')} style={{left:i.x+'%',top:i.y+'%',zIndex:i.z+2,fontSize:i.kind==='text'?i.size*0.5:i.size,width:i.kind==='text'?'auto':i.size,height:i.kind==='text'?'auto':i.size,transform:`translate(-50%,-50%) rotate(${i.rot}deg)`}}
      onPointerDown={e=>down(e,i)} onDoubleClick={()=>{if(i.kind==='text'){const v=prompt('متن',i.src);if(v!==null)upd(i.id,{src:v})}}}>
      {i.kind==='emoji'?<Emo e={i.src}/>:i.kind==='text'?<span className="ptext">{i.src}</span>:<img src={i.src} alt="" draggable={false} style={{width:'100%',height:'100%',objectFit:i.frame?'cover':'contain'}}/>}</div>)}</div>
    const tl=<><div className="row">
      <label className="btn">📷 عکس<input hidden type="file" accept="image/*" onChange={async e=>{const f=e.target.files?.[0];if(f){add(await photo(f),'img',true)}e.target.value=''}}/></label>
      <button onClick={()=>{const v=prompt('متن را بنویسید');if(v)add(v,'text')}}>🔤 متن</button>
      {cur&&<><button onClick={()=>upd(cur.id,{size:Math.min(260,cur.size+10)})}>＋</button><button onClick={()=>upd(cur.id,{size:Math.max(16,cur.size-10)})}>－</button>
      <button onClick={()=>upd(cur.id,{rot:cur.rot-12})}>⟲</button><button onClick={()=>upd(cur.id,{rot:cur.rot+12})}>⟳</button>
      <button onClick={()=>upd(cur.id,{z:Math.max(...z)+1})}>⬆</button><button onClick={()=>upd(cur.id,{z:Math.min(...z)-1})}>⬇</button>
      <button onClick={()=>{const id=uid();put(l=>[...l,{...cur,id,x:Math.min(95,cur.x+6),y:Math.min(95,cur.y+6),z:Math.max(...z)+1}]);setSel(id)}}>⧉</button>
      <button onClick={()=>{put(l=>l.filter(i=>i.id!==cur.id));setSel(null)}}>🗑</button></>}</div>
    <Palette onPick={add}/>{collage&&<div className="collrow"><small>🧷 اسکرپ‌بوک</small>{COLLAGE.map(c=><button key={c.id} title={c.n} onClick={()=>add(c.src,'img',false,c.w)}><img src={c.src} alt={c.n}/></button>)}</div>}</>
  return <div>{wrap?wrap(bd):bd}{tools&&tl}</div>}
