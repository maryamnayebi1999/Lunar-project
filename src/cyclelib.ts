import { dnOfIso, isoOf } from './jalali'
export type Per={id:string;start:string;end:string}
export type PhaseK='period'|'follicular'|'ovulation'|'luteal'|'none'
export const PHN:Record<string,{n:string;ic:string;c:string;bg:string}>={
  period:{n:'پریود',ic:'🔴',c:'#f2708f',bg:'#fbc9d8'},follicular:{n:'فولیکولار',ic:'🌱',c:'#6fb59a',bg:'#d9efe6'},
  ovulation:{n:'تخمک‌گذاری',ic:'⭐',c:'#e0a02a',bg:'#ffe2a0'},luteal:{n:'لوتئال',ic:'🌙',c:'#9a86d4',bg:'#e3d9fa'},none:{n:'—',ic:'',c:'#999',bg:'transparent'}}
export function stats(cs:Per[]){
  const cy=[...cs].sort((a,b)=>a.start.localeCompare(b.start))
  const lens=cy.slice(1).map((c,i)=>dnOfIso(c.start)-dnOfIso(cy[i].start)).filter(n=>n>=15&&n<=60).slice(-6)
  const avg=lens.length?Math.round(lens.reduce((a,b)=>a+b,0)/lens.length):28
  const durs=cy.filter(c=>c.end&&c.end>=c.start).map(c=>dnOfIso(c.end)-dnOfIso(c.start)+1).filter(n=>n>=1&&n<=14).slice(-6)
  const pavg=durs.length?Math.round(durs.reduce((a,b)=>a+b,0)/durs.length):5
  const spread=lens.length>1?Math.max(...lens)-Math.min(...lens):0
  return{cy,avg,pavg,n:lens.length,spread,irregular:spread>7}}
export type Cyc={start:string;len:number;pEnd:number;ov:number;fs:number;next:string;predicted:boolean}
export function cycleAt(start:string,len:number,pavg:number,predicted:boolean,recordedEnd?:string):Cyc{
  const pEnd=recordedEnd&&recordedEnd>=start?Math.min(len-8,dnOfIso(recordedEnd)-dnOfIso(start)+1):pavg
  const ov=Math.max(pEnd+3,len-14);return{start,len,pEnd,ov,fs:Math.max(pEnd+1,ov-5),next:isoOf(dnOfIso(start)+len),predicted}}
export function timeline(cs:Per[],upto:number=3){
  const st=stats(cs);const out:Cyc[]=[]
  st.cy.forEach((c,i)=>{const nx=st.cy[i+1];out.push(cycleAt(c.start,nx?dnOfIso(nx.start)-dnOfIso(c.start):st.avg,st.pavg,false,c.end))})
  if(st.cy.length){let s=out[out.length-1];const lastRec=st.cy[st.cy.length-1]
    const dn0=dnOfIso(lastRec.start)
    // last recorded cycle uses average length (no following start yet)
    out[out.length-1]=cycleAt(lastRec.start,st.avg,st.pavg,false,lastRec.end);s=out[out.length-1]
    for(let k=0;k<upto;k++){const c=cycleAt(s.next,st.avg,st.pavg,true);out.push(c);s=c}void dn0}
  return{st,list:out}}
export function phaseOn(iso:string,cs:Per[]):{p:PhaseK;day:number;len:number;fertile:boolean;predicted:boolean;isOv:boolean}{
  const{list}=timeline(cs,24);const dn=dnOfIso(iso)
  for(const c of list){const a=dnOfIso(c.start),b=a+c.len
    if(dn>=a&&dn<b){const d=dn-a+1;let p:PhaseK='luteal'
      if(d<=c.pEnd)p='period';else if(d<c.ov-1)p='follicular';else if(d<=c.ov+1)p='ovulation'
      return{p,day:d,len:c.len,fertile:d>=c.fs&&d<=c.ov+1,predicted:c.predicted,isOv:d===c.ov}}}
  return{p:'none',day:0,len:0,fertile:false,predicted:false,isOv:false}}
export type Seg={p:PhaseK;from:string;to:string}
export function segments(c:Cyc):Seg[]{const a=dnOfIso(c.start),d=(n:number)=>isoOf(a+n-1)
  const s:Seg[]=[{p:'period',from:d(1),to:d(c.pEnd)}]
  if(c.ov-2>=c.pEnd+1)s.push({p:'follicular',from:d(c.pEnd+1),to:d(c.ov-2)})
  s.push({p:'ovulation',from:d(Math.max(c.pEnd+1,c.ov-1)),to:d(c.ov+1)})
  if(c.ov+2<=c.len)s.push({p:'luteal',from:d(c.ov+2),to:d(c.len)})
  return s}
export function addPeriod(cs:Per[],start:string,days:number,id:string):Per[]{
  const end=isoOf(dnOfIso(start)+Math.max(1,days)-1)
  const near=cs.find(c=>Math.abs(dnOfIso(c.start)-dnOfIso(start))<=3)
  if(near)return cs.map(c=>c.id===near.id?{...c,start:start<near.start?start:near.start,end}:c)
  return[...cs,{id,start,end}]}
export const removeAt=(cs:Per[],iso:string)=>cs.filter(c=>!(iso>=c.start&&iso<=(c.end||c.start)))
