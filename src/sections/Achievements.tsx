import { useS } from '../store'
import { fa } from '../jalali'
import { Ring, Stat, Stats } from '../ui'
import { ACH } from '../achievements'
export default function Achievements(){
  const{s}=useS();const rows=ACH.map(a=>{const[p,m]=a.p(s);return{a,p,m,ok:p>=m}});const n=rows.filter(r=>r.ok).length
  return <div>
    <Stats><Ring value={n} max={ACH.length} label="نشان‌های گرفته‌شده" color="#ffe9a8"/><Stat icon="🏆" label="نشان" value={fa(n)+'/'+fa(ACH.length)}/><Stat icon="🎯" label="نزدیک‌ترین" value={(()=>{const c=rows.filter(r=>!r.ok).sort((x,y)=>y.p/y.m-x.p/x.m)[0];return c?c.a.icon+' '+fa(Math.round(c.p/c.m*100))+'٪':'🎉'})()}/></Stats>
    <div className="achgrid">{rows.map(({a,p,m,ok})=><div key={a.id} className={'card ach'+(ok?' ok':'')}><div className="achi">{ok?a.icon:'🔒'}</div><b>{a.title}</b><small className="muted">{a.desc}</small>
      <div className="pbar"><i style={{width:Math.min(100,p/m*100)+'%',background:ok?'#ffe9a8':'#c79bff'}}/></div><small>{fa(Math.round(p))} / {fa(m)}</small></div>)}</div></div>}
