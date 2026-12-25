import { useEffect, useState } from 'react'
export type Track={title:string;src:string;art?:string;emoji?:string;kind?:'radio'|'podcast'|'file'|'track';sub?:string}
const KEY='lunar-music-urls';const POS='lunar-pos'
let list:Track[]=[];let idx=0;let a:HTMLAudioElement|null=null;let cur:Track|null=null;let queue:Track[]=[];let qi=0
let rate=Number(localStorage.getItem('lunar-rate')||1)||1;let sleepAt=0;let sleepT=0
const subs=new Set<()=>void>();const emit=()=>{subs.forEach(f=>f())}
export const subscribe=(f:()=>void)=>{subs.add(f);return()=>{subs.delete(f)}}
const urls=():string[]=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(v)?v.filter((x:any)=>typeof x==='string'):[]}catch{return []}}
const extra=():Track[]=>{try{return urls().map(u=>({title:decodeURIComponent(u.split('/').pop()||u),src:u,kind:'track' as const}))}catch(e){return []}}
const posMap=():Record<string,number>=>{try{return JSON.parse(localStorage.getItem(POS)||'{}')||{}}catch{return{}}}
export const getPos=(src:string)=>posMap()[src]||0
function savePos(){if(!a||!cur||cur.kind!=='podcast'||!isFinite(a.duration))return;const m=posMap();m[cur.src]=a.currentTime>a.duration-8?0:Math.floor(a.currentTime);const k=Object.keys(m);if(k.length>60)delete m[k[0]];try{localStorage.setItem(POS,JSON.stringify(m))}catch{}}
export async function loadList():Promise<Track[]>{
  let base:Track[]=[]
  try{const r=await fetch('audio/playlist.json');if(r.ok){const j=await r.json();if(Array.isArray(j))base=j.map((x:any)=>typeof x==='string'?{title:x,src:'audio/'+x,kind:'track' as const}:{title:String(x.title||x.src),src:String(x.src).startsWith('http')?String(x.src):'audio/'+x.src,kind:'track' as const})}}catch(e){}
  list=[...base,...extra()];return list}
export const getList=()=>list
export function addUrl(u:string){const c=urls();c.push(u);localStorage.setItem(KEY,JSON.stringify(c));list=[...list,{title:decodeURIComponent(u.split('/').pop()||u),src:u,kind:'track'}];emit()}
export function removeUrl(u:string){const c=urls().filter(x=>x!==u);localStorage.setItem(KEY,JSON.stringify(c));list=list.filter(t=>t.src!==u);emit()}
function el():HTMLAudioElement{
  if(!a){const e=new Audio();e.preload='none';e.volume=Number(localStorage.getItem('lunar-vol')||0.4);e.setAttribute('playsinline','');a=e
    ;['play','pause','loadedmetadata','durationchange','waiting','playing','ratechange','volumechange','error'].forEach(ev=>e.addEventListener(ev,emit))
    let last=0;e.addEventListener('timeupdate',()=>{const n=Date.now();if(n-last>900){last=n;savePos();emit()}})
    e.addEventListener('ended',()=>{savePos();emit();if(queue.length>1)nextQ()})
    e.addEventListener('error',()=>{if(cur?.kind==='track'&&queue.length>1)nextQ()})}
  return a}
function setMS(){const nav=navigator as any;const m=nav.mediaSession;if(!m||!cur)return
  try{m.metadata=new (window as any).MediaMetadata({title:cur.title,artist:cur.sub||'LUNAR',artwork:cur.art?[{src:cur.art,sizes:'512x512'}]:[]})
    m.setActionHandler('play',()=>{void play()});m.setActionHandler('pause',()=>pause());m.setActionHandler('seekbackward',()=>skip(-15));m.setActionHandler('seekforward',()=>skip(30))
    m.setActionHandler('nexttrack',()=>next());m.setActionHandler('previoustrack',()=>prev())}catch(e){}}
export async function playTrack(t:Track,q?:Track[]):Promise<boolean>{
  const e=el();cur=t;queue=q&&q.length?q:[t];qi=Math.max(0,queue.findIndex(x=>x.src===t.src))
  e.src=t.src;const r=t.kind==='radio'?1:rate;e.defaultPlaybackRate=r;e.playbackRate=r
  if(t.kind==='podcast'){const p=getPos(t.src);if(p>5){const f=()=>{try{e.currentTime=p}catch(err){};e.removeEventListener('loadedmetadata',f)};e.addEventListener('loadedmetadata',f)}}
  setMS();emit()
  try{await e.play();return true}catch(err){emit();return false}}
function nextQ(){if(queue.length<2)return;qi=(qi+1)%queue.length;void playTrack(queue[qi],queue)}
export function isPlaying(){return !!a&&!a.paused}
export async function play(){const e=el();if(cur&&e.src){try{await e.play();return true}catch(err){return false}}
  if(!list.length)await loadList();if(!list.length)return false;return playTrack(list[idx%list.length],list)}
export function pause(){if(a)a.pause()}
export function stop(){window.clearTimeout(sleepT);sleepAt=0;if(a){savePos();try{a.pause();a.removeAttribute('src');a.load()}catch(e){}}cur=null;queue=[];qi=0;try{const ms=(navigator as any).mediaSession;if(ms){ms.metadata=null;ms.playbackState='none'}}catch(e){};emit()}
export async function toggle(){if(isPlaying())pause();else await play()}
export function next(){if(queue.length>1)nextQ();else if(list.length&&!cur){idx=(idx+1)%list.length;void playTrack(list[idx],list)}}
export function prev(){if(queue.length>1){qi=(qi-1+queue.length)%queue.length;void playTrack(queue[qi],queue)}}
export function seek(t:number){if(a&&isFinite(a.duration))a.currentTime=Math.max(0,Math.min(a.duration,t))}
export function skip(d:number){if(a&&isFinite(a.duration))seek(a.currentTime+d)}
export function setRate(r:number){rate=r;localStorage.setItem('lunar-rate',String(r));if(a&&cur?.kind!=='radio'){a.defaultPlaybackRate=r;a.playbackRate=r}emit()}
export const getRate=()=>rate
export function setVol(v:number){localStorage.setItem('lunar-vol',String(v));el().volume=v;emit()}
export const getVol=()=>Number(localStorage.getItem('lunar-vol')||0.4)
export function setSleep(min:number){window.clearTimeout(sleepT);if(!min){sleepAt=0;emit();return}sleepAt=Date.now()+min*60000;sleepT=window.setTimeout(()=>{pause();sleepAt=0;emit()},min*60000);emit()}
export const current=()=>(cur||list[idx%Math.max(1,list.length)]) as Track
export const hasCurrent=()=>!!cur
export function snap(){const e=a;const live=!!cur&&(cur.kind==='radio'||(!!e&&!isFinite(e.duration)&&e.readyState>0))
  return{cur,playing:!!e&&!e.paused,time:e?e.currentTime:0,dur:e&&isFinite(e.duration)?e.duration:0,rate,vol:getVol(),live,sleepLeft:sleepAt?Math.max(0,Math.round((sleepAt-Date.now())/1000)):0,buffering:!!e&&!e.paused&&e.readyState<3}}
export function usePlayer(){const[,t]=useState(0);useEffect(()=>subscribe(()=>t(n=>n+1)),[]);return snap()}
