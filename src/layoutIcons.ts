export type IcIn={sub:string;x:number;y:number}
export type Rect={left:number;top:number;width:number;height:number}
export type Safe={l:number;r:number;t:number;b:number}
export type IcOut={sub:string;px:number;py:number}
export type Layout='phoneP'|'phoneL'|'tabP'|'tabL'
export const layoutOf=(w:number,h:number):Layout=>(w<600||h<500)?(w>h?'phoneL':'phoneP'):(w>h?'tabL':'tabP')
export const ICON_PX:Record<Layout,number>={phoneP:54,phoneL:42,tabP:76,tabL:70}
export function placeIcons(ic:IcIn[],rect:Rect,vp:{w:number;h:number},safe:Safe,us:number):IcOut[]{
  const bw=Math.max(us,Math.min(us*1.9,92))+8,bh=us+34
  const L=safe.l+bw/2,R=vp.w-safe.r-bw/2,T=safe.t+bh/2,B=vp.h-safe.b-bh/2
  const out=ic.map(o=>({sub:o.sub,px:rect.left+o.x/100*rect.width,py:rect.top+o.y/100*rect.height}))
  const clamp=()=>out.forEach(o=>{o.px=Math.max(L,Math.min(Math.max(L,R),o.px));o.py=Math.max(T,Math.min(Math.max(T,B),o.py))})
  clamp()
  for(let it=0;it<120;it++){let moved=false
    for(let a=0;a<out.length;a++)for(let b=a+1;b<out.length;b++){
      const dx=out[b].px-out[a].px,dy=out[b].py-out[a].py;const ox=bw-Math.abs(dx),oy=bh-Math.abs(dy)
      if(ox>0&&oy>0){moved=true;if(ox<oy){const k=(ox/2+.5)*(dx>=0?1:-1);out[a].px-=k;out[b].px+=k}else{const k=(oy/2+.5)*(dy>=0?1:-1);out[a].py-=k;out[b].py+=k}}}
    clamp();if(!moved)break}
  return out}
