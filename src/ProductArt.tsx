export const PA_KINDS=['serum','cream','spray','foam','mask','lip','sun','other']
function Defs(){return <defs>
  <linearGradient id="paGlass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity=".7"/><stop offset=".35" stopColor="#e6ccff" stopOpacity=".28"/><stop offset=".7" stopColor="#d3b0ff" stopOpacity=".3"/><stop offset="1" stopColor="#fff" stopOpacity=".6"/></linearGradient>
  <linearGradient id="paLiq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe9a0"/><stop offset=".45" stopColor="#ffb347"/><stop offset="1" stopColor="#ff7f2a"/></linearGradient>
  <linearGradient id="paCop" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#b86a4a"/><stop offset=".35" stopColor="#ffd9bd"/><stop offset=".7" stopColor="#e8a078"/><stop offset="1" stopColor="#a5583a"/></linearGradient>
  <linearGradient id="paBulb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff"/><stop offset=".55" stopColor="#e6d4ff"/><stop offset="1" stopColor="#b79af0"/></linearGradient>
  <linearGradient id="paGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff6c8"/><stop offset=".5" stopColor="#ffd27a"/><stop offset="1" stopColor="#e0a030"/></linearGradient>
  <linearGradient id="paPink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe0f4"/><stop offset="1" stopColor="#ff9ed2"/></linearGradient>
  <radialGradient id="paGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ffd9a0" stopOpacity=".9"/><stop offset=".6" stopColor="#ff9ed2" stopOpacity=".35"/><stop offset="1" stopColor="#c79bff" stopOpacity="0"/></radialGradient></defs>}
const Star=({x,y,r,d=0}:{x:number;y:number;r:number;d?:number})=><g className="twk" style={{animationDelay:d+'s',transformOrigin:`${x}px ${y}px`}}><path d={`M${x} ${y-r} L${x+r*.28} ${y-r*.28} L${x+r} ${y} L${x+r*.28} ${y+r*.28} L${x} ${y+r} L${x-r*.28} ${y+r*.28} L${x-r} ${y} L${x-r*.28} ${y-r*.28} Z`} fill="#fff7d0" opacity=".95"/></g>
const Pedestal=()=><g>
  <ellipse cx="100" cy="274" rx="92" ry="20" fill="url(#paGlow)"/>
  <ellipse cx="100" cy="274" rx="80" ry="14" fill="none" stroke="#ffd27a" strokeOpacity=".75" strokeWidth="2"/><ellipse cx="100" cy="274" rx="62" ry="10" fill="none" stroke="#ffe9a8" strokeOpacity=".8" strokeWidth="2"/><ellipse cx="100" cy="274" rx="44" ry="7" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.6"/></g>
function Serum(){
  const dots:[number,number,number,number][]=[[100,258,3.2,0],[80,246,2.2,.3],[118,232,3,.6],[100,208,2.6,.9],[82,192,2.2,1.2],[118,174,3,1.5],[100,152,2.4,1.8],[92,224,1.6,2.1],[110,196,1.6,2.4]]
  return <g>
    <Pedestal/>
    <path d="M84 84 L116 84 L116 100 Q138 104 138 124 L138 256 Q138 272 122 272 L78 272 Q62 272 62 256 L62 124 Q62 104 84 100 Z" fill="url(#paGlass)" stroke="#fff" strokeOpacity=".75" strokeWidth="2"/>
    <path d="M68 140 Q100 128 132 140 L132 254 Q132 266 120 266 L80 266 Q68 266 68 254 Z" fill="url(#paLiq)" opacity=".92"/>
    <ellipse cx="100" cy="140" rx="32" ry="6" fill="#fff3b8" opacity=".75"/>
    <path d="M100 258 C 66 242, 134 222, 100 202 C 66 182, 134 164, 100 144" fill="none" stroke="#fff3b8" strokeWidth="6" strokeLinecap="round" opacity=".35"/>
    <path d="M100 258 C 66 242, 134 222, 100 202 C 66 182, 134 164, 100 144" fill="none" stroke="url(#paGold)" strokeWidth="3" strokeLinecap="round"/>
    {dots.map(([x,y,r,d],i)=><circle key={i} className="twk" style={{animationDelay:d+'s',transformOrigin:`${x}px ${y}px`}} cx={x} cy={y} r={r} fill="#fffbe0"/>)}
    <rect x="68" y="128" width="8" height="124" rx="4" fill="#fff" opacity=".4"/><rect x="124" y="140" width="4" height="90" rx="2" fill="#fff" opacity=".28"/>
    <rect x="82" y="64" width="36" height="24" rx="5" fill="url(#paCop)"/><rect x="82" y="72" width="36" height="3" fill="#fff" opacity=".35"/><rect x="82" y="80" width="36" height="2" fill="#7a3a24" opacity=".35"/>
    <path d="M88 66 Q86 26 100 22 Q114 26 112 66 Z" fill="url(#paBulb)" stroke="#fff" strokeOpacity=".8" strokeWidth="1.5"/><path d="M93 58 Q92 36 98 30" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".7"/>
    <Star x={36} y={74} r={9} d={.2}/><Star x={168} y={104} r={11} d={.9}/><Star x={28} y={196} r={7} d={1.4}/><Star x={172} y={228} r={9} d={.5}/><Star x={150} y={52} r={6} d={1.1}/></g>}
function Cream(){return <g><Pedestal/>
  <path d="M46 176 H154 V252 Q154 270 136 270 H64 Q46 270 46 252 Z" fill="url(#paGlass)" stroke="#fff" strokeOpacity=".75" strokeWidth="2"/><path d="M52 186 H148 V252 Q148 264 134 264 H66 Q52 264 52 252 Z" fill="url(#paPink)" opacity=".9"/>
  <rect x="42" y="142" width="116" height="38" rx="9" fill="url(#paCop)"/><rect x="42" y="152" width="116" height="3" fill="#fff" opacity=".35"/><rect x="54" y="190" width="9" height="66" rx="4" fill="#fff" opacity=".4"/>
  <Star x={30} y={120} r={9} d={.2}/><Star x={170} y={150} r={8} d={1}/><Star x={164} y={96} r={6} d={.6}/></g>}
function Spray(){return <g><Pedestal/>
  <path d="M70 120 H130 V252 Q130 270 112 270 H88 Q70 270 70 252 Z" fill="url(#paGlass)" stroke="#fff" strokeOpacity=".75" strokeWidth="2"/><path d="M76 160 H124 V252 Q124 264 110 264 H90 Q76 264 76 252 Z" fill="url(#paPink)" opacity=".9"/>
  <rect x="86" y="96" width="28" height="26" rx="4" fill="url(#paCop)"/><path d="M82 96 L82 70 Q82 58 94 58 L128 58 L128 74 L112 74 L112 96 Z" fill="url(#paBulb)" stroke="#fff" strokeOpacity=".8" strokeWidth="1.5"/><circle cx="134" cy="66" r="3" fill="#fff" opacity=".7"/><circle cx="144" cy="60" r="2" fill="#fff" opacity=".6"/>
  <rect x="78" y="136" width="7" height="100" rx="3" fill="#fff" opacity=".4"/><Star x={36} y={110} r={8} d={.3}/><Star x={168} y={160} r={9} d={1}/></g>}
function Foam(){return <g><Pedestal/>
  <path d="M66 134 H134 V250 Q134 270 114 270 H86 Q66 270 66 250 Z" fill="url(#paGlass)" stroke="#fff" strokeOpacity=".75" strokeWidth="2"/><path d="M72 170 H128 V250 Q128 264 112 264 H88 Q72 264 72 250 Z" fill="url(#paGold)" opacity=".8"/>
  <rect x="92" y="108" width="16" height="30" rx="3" fill="url(#paCop)"/><path d="M90 108 L90 84 Q90 74 102 74 L130 74 L130 88 L110 88 L110 108 Z" fill="url(#paBulb)" stroke="#fff" strokeOpacity=".8" strokeWidth="1.5"/><rect x="74" y="146" width="7" height="96" rx="3" fill="#fff" opacity=".4"/>
  <Star x={34} y={130} r={8} d={.4}/><Star x={168} y={200} r={9} d={1.2}/></g>}
function Mask(){return <g><Pedestal/><g transform="rotate(-8 100 190)"><rect x="52" y="120" width="96" height="134" rx="10" fill="url(#paPink)" stroke="#fff" strokeOpacity=".8" strokeWidth="2"/><path d="M52 132 h96 M52 244 h96" stroke="#fff" strokeOpacity=".7" strokeDasharray="4 4" strokeWidth="2"/><ellipse cx="100" cy="188" rx="24" ry="32" fill="#fff" opacity=".85"/><ellipse cx="90" cy="180" rx="5" ry="3" fill="#b79af0"/><ellipse cx="110" cy="180" rx="5" ry="3" fill="#b79af0"/><path d="M92 202 Q100 210 108 202" stroke="#ff9ed2" strokeWidth="3" fill="none" strokeLinecap="round"/></g><Star x={36} y={116} r={9} d={.2}/><Star x={168} y={140} r={8} d={.9}/></g>}
function Lip(){return <g><Pedestal/><rect x="74" y="190" width="52" height="78" rx="8" fill="url(#paGold)"/><rect x="74" y="200" width="52" height="4" fill="#fff" opacity=".5"/><rect x="80" y="150" width="40" height="44" rx="5" fill="url(#paCop)"/><path d="M84 150 L84 104 Q100 82 116 104 L116 150 Z" fill="#ff5fa2"/><path d="M90 140 L90 108" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".5"/><Star x={44} y={120} r={8} d={.3}/><Star x={160} y={170} r={9} d={1}/></g>}
function Sun(){return <g><Pedestal/><path d="M72 96 H128 L134 256 Q134 270 120 270 H80 Q66 270 66 256 Z" fill="url(#paGold)" stroke="#fff" strokeOpacity=".8" strokeWidth="2"/><rect x="76" y="76" width="48" height="22" rx="5" fill="url(#paBulb)"/><circle cx="100" cy="176" r="22" fill="#fff" opacity=".85"/>{Array.from({length:8},(_,i)=><line key={i} x1="100" y1="176" x2={100+Math.cos(i*Math.PI/4)*34} y2={176+Math.sin(i*Math.PI/4)*34} stroke="#ffb347" strokeWidth="4" strokeLinecap="round"/>)}<circle cx="100" cy="176" r="14" fill="#ffd27a"/><Star x={38} y={110} r={8} d={.5}/><Star x={166} y={140} r={8} d={1.1}/></g>}
function Other(){return <g><Pedestal/><path d="M72 112 H128 V252 Q128 270 110 270 H90 Q72 270 72 252 Z" fill="url(#paGlass)" stroke="#fff" strokeOpacity=".75" strokeWidth="2"/><path d="M78 150 H122 V252 Q122 264 108 264 H92 Q78 264 78 252 Z" fill="url(#paPink)" opacity=".9"/><rect x="86" y="84" width="28" height="30" rx="5" fill="url(#paCop)"/><rect x="80" y="130" width="7" height="110" rx="3" fill="#fff" opacity=".4"/><Star x={38} y={120} r={8} d={.4}/><Star x={166} y={170} r={9} d={1}/></g>}
export default function ProductArt({kind,size=120}:{kind:string;size?:number}){
  return <svg viewBox="0 0 200 300" width={size*2/3} height={size} role="img" aria-label={kind} className="prodart"><Defs/>
    {kind==='serum'?<Serum/>:kind==='cream'?<Cream/>:kind==='spray'?<Spray/>:kind==='foam'?<Foam/>:kind==='mask'?<Mask/>:kind==='lip'?<Lip/>:kind==='sun'?<Sun/>:<Other/>}</svg>}
