import { CSSProperties } from 'react'
export const Sprig=({a='#eaa7c8',b='#b9a2e6',cls=''}:{a?:string;b?:string;cls?:string})=><svg className={'dc-sprig '+cls} viewBox="0 0 120 170" aria-hidden="true">
  <path d="M60 168 C58 126 52 92 38 48" stroke="#7d9a82" strokeWidth="2.2" fill="none" strokeLinecap="round"/><path d="M60 168 C66 124 80 88 98 54" stroke="#7d9a82" strokeWidth="2.2" fill="none" strokeLinecap="round"/><path d="M60 168 C60 138 62 112 66 92" stroke="#7d9a82" strokeWidth="2" fill="none" strokeLinecap="round"/>
  {[[50,120,-35],[44,92,-50],[40,68,-30],[74,126,40],[84,96,35],[90,72,25]].map(([x,y,r],i)=><ellipse key={i} cx={x} cy={y} rx="12" ry="4.6" fill="#9ebfa6" opacity=".85" transform={`rotate(${r} ${x} ${y})`}/>)}
  {[[38,46,a],[98,52,b],[66,90,a]].map(([x,y,c],i)=><g key={i} transform={`translate(${x} ${y})`}>{[0,72,144,216,288].map(r=><ellipse key={r} cx="0" cy="-7" rx="4.4" ry="7" fill={c as string} opacity=".92" transform={`rotate(${r})`}/>)}<circle r="3.2" fill="#f2cf7a"/></g>)}
  {[[22,36],[112,44],[52,18],[84,30]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="2.4" fill={i%2?b:a} opacity=".8"/>)}</svg>
export const MoonStars=({cls=''}:{cls?:string})=><svg className={'dc-moon '+cls} viewBox="0 0 120 110" aria-hidden="true"><defs><linearGradient id="dcm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff1c9"/><stop offset="1" stopColor="#e4b869"/></linearGradient></defs>
  <path d="M70 8 A44 44 0 1 0 70 100 A34 34 0 1 1 70 8Z" fill="url(#dcm)"/>
  {[[96,26,7],[108,62,5],[84,84,4],[22,16,4]].map(([x,y,s],i)=><path key={i} d={`M${x} ${(y as number)-(s as number)} L${(x as number)+(s as number)/3} ${(y as number)-(s as number)/3} L${(x as number)+(s as number)} ${y} L${(x as number)+(s as number)/3} ${(y as number)+(s as number)/3} L${x} ${(y as number)+(s as number)} L${(x as number)-(s as number)/3} ${(y as number)+(s as number)/3} L${(x as number)-(s as number)} ${y} L${(x as number)-(s as number)/3} ${(y as number)-(s as number)/3}Z`} fill="#fff3c9"/>)}</svg>
export const Tape=({c='#f7c6dc',r=-6,style,cls=''}:{c?:string;r?:number;style?:CSSProperties;cls?:string})=><i className={'dc-tape '+cls} style={{background:`linear-gradient(90deg,${c}dd,${c}aa)`,transform:`rotate(${r}deg)`,...style}}/>
export const Ribbon=()=><svg className="dc-ribbon" viewBox="0 0 34 120" aria-hidden="true"><defs><linearGradient id="dcr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8f3d6e"/><stop offset=".5" stopColor="#c0578f"/><stop offset="1" stopColor="#8f3d6e"/></linearGradient></defs><path d="M0 0 H34 V118 L17 98 L0 118Z" fill="url(#dcr)"/><path d="M5 0 V104 M29 0 V104" stroke="#f2cf7a" strokeOpacity=".5" strokeWidth="1" strokeDasharray="3 3"/></svg>
export const Stars=({n=7,cls=''}:{n?:number;cls?:string})=><span className={'dc-stars '+cls} aria-hidden="true">{Array.from({length:n},(_,i)=><i key={i} style={{left:(8+(i*37)%84)+'%',top:(6+(i*53)%80)+'%',animationDelay:(i*.6)+'s',fontSize:(8+(i%3)*4)+'px'}}>✦</i>)}</span>
export default function ScrapDeco({paper}:{paper:string}){
  const night=paper==='night',lil=paper==='lilac',kr=paper==='kraft'
  return <div className="dc-layer" aria-hidden="true">
    <Tape c={lil?'#e6c8f2':night?'#b9a2e6':'#f7c6dc'} r={-8} cls="t1"/><Tape c={kr?'#f2d27a':'#c9e8d5'} r={7} cls="t2"/>
    {(night||lil)&&<MoonStars cls={night?'big':''}/>}{night&&<Stars n={12}/>}
    <Sprig cls="s1" a={lil?'#d3a7ee':'#eaa7c8'} b={lil?'#f2bddb':'#b9a2e6'}/>{!night&&<Sprig cls="s2" a="#f2bddb" b="#c4b0ee"/>}
    <span className="dc-corner c1"/><span className="dc-corner c2"/></div>}
