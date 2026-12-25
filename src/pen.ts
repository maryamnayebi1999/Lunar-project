import { PointerEvent as PE } from 'react'
let seen=false
export const penMode=()=>localStorage.getItem('lunar-pen')||'auto'
export const setPenMode=(v:string)=>localStorage.setItem('lunar-pen',v)
export function allowed(e:PE){
  if(e.pointerType==='pen'){seen=true;return true}
  if(e.pointerType==='touch'){const m=penMode();return !(m==='on'||(m==='auto'&&seen))}
  return true}
export type Opt={color:string;width:number;erase:boolean}
export type St={on:boolean;scroll:boolean;x:number;y:number;mx:number;my:number;sy:number}
export const newSt=():St=>({on:false,scroll:false,x:0,y:0,mx:0,my:0,sy:0})
const pt=(c:HTMLCanvasElement,e:{clientX:number;clientY:number})=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]}
function setup(g:CanvasRenderingContext2D,o:Opt,pr:number,type:string){
  g.globalCompositeOperation=o.erase?'destination-out':'source-over';g.strokeStyle=o.erase?'#000':o.color
  const p=type==='pen'&&pr>0?pr:.5;g.lineWidth=o.erase?o.width*8:o.width*(.45+p*1.1);g.lineCap='round';g.lineJoin='round'}
function scrollParent(el:HTMLElement|null):HTMLElement|null{
  while(el){const o=getComputedStyle(el).overflowY;if((o==='auto'||o==='scroll')&&el.scrollHeight>el.clientHeight)return el;el=el.parentElement}
  return null}
export function inkDown(e:PE,c:HTMLCanvasElement,st:St,o:Opt){
  c.setPointerCapture(e.pointerId)
  if(!allowed(e)){st.scroll=true;st.sy=e.clientY;return}
  st.on=true;const[x,y]=pt(c,e);st.x=st.mx=x;st.y=st.my=y
  const g=c.getContext('2d')!;setup(g,o,e.pressure,e.pointerType);g.beginPath();g.moveTo(x,y);g.lineTo(x+.1,y);g.stroke()}
export function inkMove(e:PE,c:HTMLCanvasElement,st:St,o:Opt){
  if(st.scroll){const b=scrollParent(c);if(b)b.scrollTop-=e.clientY-st.sy;st.sy=e.clientY;return}
  if(!st.on)return
  const g=c.getContext('2d')!;const list=(e.nativeEvent as PointerEvent).getCoalescedEvents?.();const evs=list&&list.length?list:[e.nativeEvent as PointerEvent]
  for(const ev of evs){const[x,y]=pt(c,ev);const mx=(st.x+x)/2,my=(st.y+y)/2;setup(g,o,ev.pressure,ev.pointerType)
    g.beginPath();g.moveTo(st.mx,st.my);g.quadraticCurveTo(st.x,st.y,mx,my);g.stroke();st.x=x;st.y=y;st.mx=mx;st.my=my}}
export function packInk(c:HTMLCanvasElement){const w=c.toDataURL('image/webp',0.85);return w.startsWith('data:image/webp')?w:c.toDataURL('image/png')}
export function inkUp(c:HTMLCanvasElement,st:St,end:(d:string)=>void){
  st.scroll=false;if(!st.on)return;st.on=false;end(packInk(c))}
