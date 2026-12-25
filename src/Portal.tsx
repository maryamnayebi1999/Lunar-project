export default function Portal({x,y,c,out}:{x:number;y:number;c:string;out?:boolean}){
  const st:any={'--px':x+'px','--py':y+'px','--pc':c}
  return <div className={'portal'+(out?' out':'')} style={st} aria-hidden="true"><div className="pt-fill"/><div className="pt-ring"/><div className="pt-ring r2"/>
    {Array.from({length:28},(_,i)=><i key={i} className="pt-ray" style={{['--a' as any]:i*(360/28)+'deg',['--d' as any]:(i%7)*.025+'s',['--l' as any]:50+(i*13)%40+'vmax'} as any}/>)}
    {Array.from({length:18},(_,i)=><b key={i} className="pt-star" style={{['--a' as any]:(i*20+7)+'deg',['--r' as any]:20+(i*17)%50+'vmax',animationDelay:(i%6)*.05+'s'} as any}>✦</b>)}</div>}
