import { fa } from './jalali'
const FL:[number,number,number][]=[[91.3,17.5,1],[94.5,19.5,1.3],[88.3,29,.9],[14,30,.8]]
export default function StudyFx({date,open,next}:{date:string;open:number;next:string}){
  return <div className="sfx" aria-hidden="true">
    <div className="stab" style={{left:'36%',top:'71%',width:'28%',height:'20%'}}><i/></div>
    <svg className="szod" viewBox="0 0 100 100" style={{left:'44.5%',top:'74.5%',width:'11%'}}><g fill="none" stroke="#bfe6ff" strokeWidth="1.2"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="34" strokeDasharray="3 4"/>{Array.from({length:12},(_,i)=><line key={i} x1="50" y1="4" x2="50" y2="14" transform={`rotate(${i*30} 50 50)`}/>)}<path d="M50 20 L58 44 L82 44 L63 58 L70 82 L50 67 L30 82 L37 58 L18 44 L42 44 Z" strokeWidth="1"/></g></svg>
    <div className="stext" style={{left:'38.3%',top:'73.5%',width:'23.4%'}}><b>{date}</b><span>⏳ {fa(open)}</span></div>
    {next&&<div className="stext nx" style={{left:'38.3%',top:'84%',width:'23.4%'}}><span>▸ {next.length>26?next.slice(0,26)+'…':next}</span></div>}
    <div className="smoon" style={{left:'51%',top:'7%'}}/>
    <div className="sglobe" style={{left:'63.5%',top:'27.5%',width:'17%'}}/>
    <div className="sball" style={{left:'93.4%',top:'79%',width:'8%'}}/>
    <i className="sclock" style={{left:'18.4%',top:'54.8%'}}/>
    {Array.from({length:16},(_,i)=><b key={i} className="swin" style={{left:38+(i*37)%23+'%',top:4+(i*53)%30+'%',animationDelay:(i%7)*.5+'s'}}/>)}
    {Array.from({length:9},(_,i)=><b key={i} className="sbub" style={{left:41+i*3.2+'%',top:'49%',animationDelay:i*.7+'s',animationDuration:3+(i%3)+'s'}}/>)}
    {FL.map(([x,y,d],i)=><i key={i} className="bflame" style={{left:x+'%',top:y+'%',animationDelay:i*.41+'s',animationDuration:1.4+d*.5+'s'}}/>)}
    {Array.from({length:34},(_,i)=><b key={i} className="sdust" style={{left:(i*29+7)%96+'%',top:(i*17)%70+'%',animationDelay:(i%9)*.6+'s',animationDuration:6+(i%5)+'s'}}/>)}</div>}
