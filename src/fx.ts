export type FxKind='coins'|'fireworks'|'orbs'|'ring'|'stars'|'flash'|'shake'|'victory'|'levelup'
type Cmd={t:FxKind;x:number;y:number}
const ls=new Set<(c:Cmd)=>void>()
let lx=typeof window!=='undefined'?window.innerWidth/2:200,ly=typeof window!=='undefined'?window.innerHeight/2:300
if(typeof window!=='undefined')window.addEventListener('pointerdown',e=>{lx=e.clientX;ly=e.clientY},true)
export const fxMode=():string=>localStorage.getItem('lunar-fx')||'full'
export const setFxMode=(m:string)=>{try{localStorage.setItem('lunar-fx',m)}catch(e){}}
export const onFx=(f:(c:Cmd)=>void)=>{ls.add(f);return()=>{ls.delete(f)}}
export const fx=(t:FxKind,x?:number,y?:number)=>{if(fxMode()==='off')return;ls.forEach(l=>l({t,x:x??lx,y:y??ly}))}
