const FL:[number,number,number][]=[[13.5,34,1],[16.5,35,1.3],[19,36,.8],[51.5,35,1.1],[54.5,36,.9],[57,34,1.2],[28.3,50,1],[31.2,48,1.4],[60.3,48,1.1]]
export default function BeautyFx(){
  return <div className="bfx" aria-hidden="true">
    {FL.map(([x,y,d],i)=><i key={i} className="bflame" style={{left:x+'%',top:y+'%',animationDelay:i*.37+'s',animationDuration:1.4+d*.5+'s'}}/>)}
    <div className="bmirror"/>{Array.from({length:14},(_,i)=><b key={i} className="bdust" style={{left:(i*7+8)%92+'%',top:(i*13+10)%80+'%',animationDelay:i*.7+'s'}}/>)}</div>}
