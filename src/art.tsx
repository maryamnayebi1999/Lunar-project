import { CSSProperties } from 'react'
const h=(s:string)=>{let x=2166136261;for(let i=0;i<s.length;i++){x=Math.imul(x^s.charCodeAt(i),16777619)}return x>>>0}
const rng=(seed:number)=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const PAL=[['#2a1450','#6b3fa0','#c79bff'],['#0f2a4a','#2d5f9a','#8fd0ff'],['#3b0f2e','#a02d6b','#ff9ed2'],['#10331f','#2f7a4f','#a8f0c0'],['#3a1a0a','#a05a2a','#ffd29a'],['#1a1a40','#4a3aa0','#d0b0ff'],['#2b0a0a','#8a2030','#ff9aa8'],['#06303a','#1f7f8f','#9af0ff']]
function wrap(t:string,n=10){const out:string[]=[];let cur='';for(const w of t.split(/\s+/)){if((cur+' '+w).trim().length>n&&cur){out.push(cur);cur=w}else cur=(cur+' '+w).trim()}if(cur)out.push(cur);return out.slice(0,4)}
export function BookCover({title,author}:{title:string;author:string}){
  const hs=h(title+'|'+author);if(hs%3===0)return <OrnateBook title={title} author={author}/>;const r=rng(hs);const p=PAL[hs%PAL.length];const motif=(hs>>>3)%5;const id='g'+hs;const lines=wrap(title)
  const stars=Array.from({length:16},()=>({x:14+r()*172,y:16+r()*120,s:0.6+r()*1.6}))
  const burst=Array.from({length:16},(_,i)=>{const a=i*Math.PI/8,rr=i%2?20:46;return(100+Math.cos(a)*rr).toFixed(1)+','+(92+Math.sin(a)*rr).toFixed(1)}).join(' ')
  return <svg viewBox="0 0 200 300" className="bcover" role="img" aria-label={title}>
    <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={p[0]}/><stop offset=".6" stopColor={p[1]}/><stop offset="1" stopColor={p[0]}/></linearGradient>
      <radialGradient id={id+'r'} cx=".5" cy=".35" r=".6"><stop offset="0" stopColor={p[2]} stopOpacity=".55"/><stop offset="1" stopColor={p[2]} stopOpacity="0"/></radialGradient></defs>
    <rect width="200" height="300" rx="6" fill={`url(#${id})`}/><rect width="200" height="300" rx="6" fill={`url(#${id}r)`}/>
    {stars.map((s,i)=><circle key={i} cx={s.x} cy={s.y} r={s.s} fill="#fff" opacity={.5+r()*.5}/>)}
    {motif===0&&<g><circle cx="100" cy="92" r="40" fill="#f6dc9a"/><circle cx="116" cy="82" r="36" fill={p[1]}/></g>}
    {motif===1&&<polygon points={burst} fill="#f6dc9a" stroke="#fff3" strokeWidth="1"/>}
    {motif===2&&<g><circle cx="130" cy="64" r="20" fill="#f6dc9a"/><polygon points="0,170 50,90 90,140 130,80 200,170" fill={p[0]} opacity=".9"/><polygon points="0,170 40,120 80,160 120,110 200,170" fill="#000" opacity=".25"/></g>}
    {motif===3&&<g transform="translate(100 92)">{Array.from({length:8},(_,i)=><ellipse key={i} rx="12" ry="38" fill="none" stroke="#f6dc9a" strokeWidth="1.6" transform={`rotate(${i*22.5})`}/>)}<circle r="8" fill="#f6dc9a"/></g>}
    {motif===4&&<g><circle cx="100" cy="92" r="30" fill="none" stroke="#f6dc9a" strokeWidth="3"/><circle cx="100" cy="92" r="12" fill="#f6dc9a"/>{Array.from({length:12},(_,i)=><line key={i} x1="100" y1="92" x2={100+Math.cos(i*Math.PI/6)*52} y2={92+Math.sin(i*Math.PI/6)*52} stroke="#f6dc9a" strokeWidth="1" opacity=".7"/>)}</g>}
    <rect x="9" y="9" width="182" height="282" rx="4" fill="none" stroke="#f6dc9a" strokeWidth="2"/><rect x="15" y="15" width="170" height="270" rx="3" fill="none" stroke="#f6dc9a" strokeWidth=".7" opacity=".8"/>
    {[[15,15],[185,15],[15,285],[185,285]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="3.4" fill="#f6dc9a"/>)}
    <rect x="0" y="0" width="13" height="300" rx="4" fill="#000" opacity=".28"/><line x1="13" y1="0" x2="13" y2="300" stroke="#fff3"/>
    <rect x="28" y="168" width="144" height={lines.length*22+16} rx="6" fill="#00000055"/>
    {lines.map((l,i)=><text key={i} x="100" y={192+i*22} textAnchor="middle" fontSize="17" fontWeight="700" fill="#ffeab8" style={{fontFamily:'Georgia,Tahoma,serif'}}>{l}</text>)}
    <text x="100" y="276" textAnchor="middle" fontSize="10" fill="#f6dc9a" opacity=".9">{author}</text></svg>}

export function OrnateBook({title,author,emblem}:{title:string;author?:string;emblem?:string}){
  const id='ob'+h(title);const lines=wrap(title,11)
  const star=(x:number,y:number,r:number)=>`M${x} ${y-r}L${x+r*.28} ${y-r*.28}L${x+r} ${y}L${x+r*.28} ${y+r*.28}L${x} ${y+r}L${x-r*.28} ${y+r*.28}L${x-r} ${y}L${x-r*.28} ${y-r*.28}Z`
  const dots=Array.from({length:34},(_,i)=>({x:24+(i*53)%152,y:24+(i*89)%150,r:.6+(i%3)*.5}))
  const corner=(tx:string)=><g transform={tx}><path d="M10 34 C10 18 18 10 34 10" fill="none" stroke="#f1c75a" strokeWidth="3"/><path d="M16 40 C16 24 24 16 40 16" fill="none" stroke="#f1c75a" strokeWidth="1.4"/><path d="M10 34 C16 30 18 24 16 18 M34 10 C30 16 24 18 18 16" fill="none" stroke="#f1c75a" strokeWidth="1.6"/><circle cx="22" cy="22" r="6.5" fill="#5fe0f0" stroke="#f1c75a" strokeWidth="2"/><circle cx="20" cy="20" r="2" fill="#fff" opacity=".8"/></g>
  return <svg viewBox="0 0 200 300" className="bcover" role="img" aria-label={title}>
    <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0f4d63"/><stop offset=".55" stopColor="#0a3347"/><stop offset="1" stopColor="#062033"/></linearGradient>
      <radialGradient id={id+'g'} cx=".42" cy=".4" r=".6"><stop offset="0" stopColor="#38d6e8" stopOpacity=".6"/><stop offset="1" stopColor="#38d6e8" stopOpacity="0"/></radialGradient>
      <linearGradient id={id+'f'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe9a0"/><stop offset=".5" stopColor="#e5b548"/><stop offset="1" stopColor="#b9892a"/></linearGradient></defs>
    <rect width="200" height="300" rx="7" fill={`url(#${id})`}/><rect width="200" height="300" rx="7" fill={`url(#${id}g)`}/>
    <path d="M30 150 C60 110 90 190 130 140 S170 120 186 100" fill="none" stroke="#5fe0f0" strokeWidth="14" opacity=".12"/><path d="M20 190 C70 160 100 230 150 190" fill="none" stroke="#9af0ff" strokeWidth="8" opacity=".1"/>
    {dots.map((d,i)=><circle key={i} cx={d.x} cy={d.y} r={d.r} fill="#fff" opacity={.35+(i%4)*.15}/>)}
    <rect x="8" y="8" width="184" height="284" rx="5" fill="none" stroke={`url(#${id}f)`} strokeWidth="4"/><rect x="15" y="15" width="170" height="270" rx="3" fill="none" stroke="#f1c75a" strokeWidth=".9" opacity=".8"/>
    {corner('')}{corner('matrix(-1 0 0 1 200 0)')}{corner('matrix(1 0 0 -1 0 300)')}{corner('matrix(-1 0 0 -1 200 300)')}
    <g transform="translate(100 112)"><circle r="52" fill="#06283a" stroke={`url(#${id}f)`} strokeWidth="3.5"/><circle r="44" fill="none" stroke="#f1c75a" strokeWidth="1" strokeDasharray="2 3"/>
      {Array.from({length:16},(_,i)=><path key={i} d="M0 -34 L4 -22 L-4 -22 Z" fill={`url(#${id}f)`} transform={`rotate(${i*22.5})`} opacity={i%2?.7:1}/>)}
      <circle r="18" fill={`url(#${id}f)`}/>{emblem?<text textAnchor="middle" y="9" fontSize="26">{emblem}</text>:<path d={star(0,0,12)} fill="#fff7d0"/>}
      {[[-42,-30],[44,-26],[-40,34],[42,36]].map(([x,y],i)=><path key={i} d={star(x,y,6)} fill="#fff7d0"/>)}</g>
    <rect x="30" y="184" width="140" height={lines.length*20+34} rx="7" fill="#04202f" stroke={`url(#${id}f)`} strokeWidth="2"/>
    {lines.map((l,i)=><text key={i} x="100" y={206+i*20} textAnchor="middle" fontSize="16" fontWeight="700" fill="#ffeab8" style={{fontFamily:'Georgia,Tahoma,serif'}}>{l}</text>)}
    {author&&<text x="100" y={206+lines.length*20+8} textAnchor="middle" fontSize="10" fill="#9af0ff" opacity=".9">{author}</text>}
    <rect x="0" y="0" width="14" height="300" rx="5" fill="#000" opacity=".35"/>{[40,100,160,220].map(y=><rect key={y} x="0" y={y} width="14" height="5" fill={`url(#${id}f)`} opacity=".85"/>)}<line x1="14" y1="0" x2="14" y2="300" stroke="#fff3"/></svg>}

const GEMO:Record<string,string>={'درام':'🎭','کمدی':'😂','عاشقانه':'💞','اکشن':'💥','فانتزی':'🧙','علمی‌تخیلی':'🚀','ترسناک':'👻','انیمیشن':'🎨','مستند':'🌍','جنایی':'🕵️'}
export const genreEmoji=(g:string)=>GEMO[g]||'🎬'
export function posterStyle(title:string):CSSProperties{
  const hs=h(title);const p=PAL[hs%PAL.length];const a=(hs>>>4)%360
  return{background:`radial-gradient(circle at ${20+hs%60}% 25%,${p[2]}88,transparent 55%),linear-gradient(${a}deg,${p[0]},${p[1]})`}}
export function Poster({title,genre,poster}:{title:string;genre:string;poster?:string}){
  if(poster)return <div className="poster" style={{backgroundImage:`url("${poster}")`,backgroundSize:'cover',backgroundPosition:'center'}}/>
  return <div className="poster" style={posterStyle(title)}><span className="pemo">{genreEmoji(genre)}</span><b className="ptitle">{title}</b></div>}
