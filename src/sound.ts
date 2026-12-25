let ctx:AudioContext|null=null
let amb:{o:OscillatorNode[];g:GainNode}|null=null
const KEY='lunar-sound'
export const soundPref=()=>localStorage.getItem(KEY)==='1'
function ac():AudioContext|null{
  if(!ctx){const C=(window as any).AudioContext||(window as any).webkitAudioContext;if(!C)return null;ctx=new C() as AudioContext}
  if(ctx.state==='suspended')void ctx.resume()
  return ctx}
export function setSound(on:boolean){
  localStorage.setItem(KEY,on?'1':'0')
  if(!on){if(amb){amb.o.forEach(o=>{try{o.stop()}catch(e){}});amb=null}return}
  const c=ac();if(!c||amb)return
  const g=c.createGain();g.gain.value=0.03;g.connect(c.destination)
  const o=[110,164.8,220.5].map(f=>{const x=c.createOscillator();x.type='sine';x.frequency.value=f;const v=c.createGain();v.gain.value=0.35;x.connect(v);v.connect(g);x.start();return x})
  const lfo=c.createOscillator();lfo.frequency.value=0.12;const lg=c.createGain();lg.gain.value=0.015;lfo.connect(lg);lg.connect(g.gain);lfo.start();o.push(lfo)
  amb={o,g}}
export function blip(f=660){
  if(!soundPref())return
  const c=ac();if(!c)return
  const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=f
  g.gain.setValueAtTime(0.0001,c.currentTime);g.gain.exponentialRampToValueAtTime(0.06,c.currentTime+0.02);g.gain.exponentialRampToValueAtTime(0.0001,c.currentTime+0.25)
  o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+0.3)}
