import { useEffect, useState } from 'react'
import Gauge from '../Gauge'
import { useS, Tabs } from '../store'
import { todayIso, faDate, fa } from '../jalali'
import CycleTab from './Cycle'
import { Spark, Stat, Stats, Empty, QuickChips } from '../ui'
export default function Rest({sub}:{sub:string}){
  const{s,set}=useS();const d=todayIso();const[tab,setTab]=useState(sub);useEffect(()=>setTab(sub),[sub])
  const r=s.rest.find(x=>x.date===d)||{date:d,sleep:7,quality:3,mood:3,energy:3,note:''}
  const save=(p:object)=>set(x=>({...x,rest:[...x.rest.filter(k=>k.date!==d),{...r,...p}]}))
  const ICO={sleep:'🌙',quality:'✨',mood:'😊',energy:'🔋'}
  const num=(k:'sleep'|'quality'|'mood'|'energy',l:string,max:number)=><Gauge key={k} label={l} icon={ICO[k]} min={k==='sleep'?0:1} max={max} value={r[k]} onChange={v=>save({[k]:v})} tone={k==='sleep'?'calm':'good'}/>
  const last=[...s.rest].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,7)
  const sp=[...s.rest].sort((a,b)=>a.date.localeCompare(b.date)).slice(-7).map(x=>x.sleep)
  const avgS=sp.length?Math.round(sp.reduce((a,b)=>a+b,0)/sp.length*10)/10:0
  return <div><Stats><Stat icon="😴" label="میانگین خواب" value={sp.length?fa(avgS)+'س':'—'}/><div className="stat"><Spark data={sp} max={12}/><small>خواب ۷ شب اخیر</small></div><Stat icon="⚡" label="انرژی امروز" value={fa(r.energy)}/></Stats><Tabs v={tab} on={setTab} items={[['sleep','خواب'],['mood','خلق و انرژی'],['notes','یادداشت'],['cycle','چرخه']]}/>
    {tab==='sleep'&&<div className="gdash">{num('sleep','ساعت خواب',12)}{num('quality','کیفیت خواب',5)}</div>}
    {tab==='mood'&&<div className="gdash">{num('mood','خلق',5)}{num('energy','انرژی',5)}</div>}
    {tab==='notes'&&<div><QuickChips opts={['سردرد','خستگی','انرژی خوب','خواب عمیق','بی‌خوابی','استرس','ورزش سبک','آرام بودم']} onPick={o=>save({note:(r.note?r.note+'، ':'')+o})}/><textarea rows={6} placeholder={'یادداشت سلامت — '+faDate(d)} value={r.note} onChange={e=>save({note:e.target.value})}/></div>}
    {tab==='cycle'&&<CycleTab/>}
    {tab!=='cycle'&&<div className="card"><h3>۷ ثبت اخیر</h3>{last.map(x=><div className="item" key={x.date}>{faDate(x.date)} — خواب {fa(x.sleep)}س · کیفیت {fa(x.quality)} · خلق {fa(x.mood)} · انرژی {fa(x.energy)}</div>)}{last.length===0&&<Empty icon="🌙" text="هنوز ثبتی نیست؛ خواب و حال امروزتان را ثبت کنید."/>}</div>}
  </div>}
