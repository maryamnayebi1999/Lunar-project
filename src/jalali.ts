const div=(a:number,b:number)=>Math.trunc(a/b)
const mod=(a:number,b:number)=>a-Math.floor(a/b)*b
const B=[-61,9,38,199,426,686,756,818,1111,1181,1210,1635,2060,2097,2192,2262,2324,2394,2456,3178]
function cal(jy:number){
  const gy=jy+621;let leapJ=-14,jp=B[0],jump=0
  for(let i=1;i<B.length;i++){const jm=B[i];jump=jm-jp;if(jy<jm)break;leapJ+=div(jump,33)*8+div(mod(jump,33),4);jp=jm}
  let n=jy-jp;leapJ+=div(n,33)*8+div(mod(n,33)+3,4)
  if(mod(jump,33)===4&&jump-n===4)leapJ+=1
  const leapG=div(gy,4)-div((div(gy,100)+1)*3,4)-150
  const march=20+leapJ-leapG
  if(jump-n<6)n=n-jump+div(jump+4,33)*33*1
  let leap=mod(mod(n+1,33)-1,4);if(leap===-1)leap=4
  return {leap,gy,march}
}
export function g2d(gy:number,gm:number,gd:number){
  let d=div((gy+div(gm-8,6)+100100)*1461,4)+div(153*mod(gm+9,12)+2,5)+gd-34840408
  return d-div(div(gy+100100+div(gm-8,6),100)*3,4)+752
}
export function d2g(j:number){
  let x=4*j+139361631;x=x+div(div(4*j+183187720,146097)*3,4)*4-3908
  const i=div(mod(x,1461),4)*5+308
  const gd=div(mod(i,153),5)+1,gm=mod(div(i,153),12)+1,gy=div(x,1461)-100100+div(8-gm,6)
  return {gy,gm,gd}
}
export function j2d(jy:number,jm:number,jd:number){const r=cal(jy);return g2d(r.gy,3,r.march)+(jm-1)*31-div(jm,7)*(jm-7)+jd-1}
export function d2j(j:number){
  const gy=d2g(j).gy;let jy=gy-621;const r=cal(jy);const f=g2d(gy,3,r.march);let k=j-f
  if(k>=0){if(k<=185)return{jy,jm:1+div(k,31),jd:mod(k,31)+1};k-=186}else{jy-=1;k+=179;if(r.leap===1)k+=1}
  return{jy,jm:7+div(k,30),jd:mod(k,30)+1}
}
export const isLeap=(jy:number)=>cal(jy).leap===0
export const monthLen=(jy:number,jm:number)=>jm<=6?31:jm<=11?30:isLeap(jy)?30:29
export const MONTHS=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند']
export const WEEKDAYS=['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه']
export const fa=(n:number|string)=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[+d])
export const pad=(n:number)=>String(n).padStart(2,'0')
export function isoOf(j:number){const g=d2g(j);return `${g.gy}-${pad(g.gm)}-${pad(g.gd)}`}
export function dnOfIso(s:string):number{if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))s=todayIso();const[a,b,c]=s.split('-').map(Number);return g2d(a,b,c)}
export function todayIso(){const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`}
export function faDate(iso:string){const j=d2j(dnOfIso(iso));return `${fa(j.jd)} ${MONTHS[j.jm-1]} ${fa(j.jy)}`}
export const weekdayIdx=(jdn:number)=>mod(jdn+2,7)
