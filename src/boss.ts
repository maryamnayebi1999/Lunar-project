import { State } from './store'
import { isoOf } from './jalali'
import { BOSSES } from './xp'
export const DIFF=[{n:'عادی',hp:1,rw:1},{n:'سخت ×۱٫۶',hp:1.6,rw:1.7},{n:'کابوس ×۲٫۴',hp:2.4,rw:2.8}]
export const PH_INFO=['مرحلهٔ ۱ · عادی؛ هر چه ضربه‌ات قوی‌تر، بهتر.','مرحلهٔ ۲ · زره: جلسه‌های کوتاه‌تر از ۲۵ دقیقه ۴۰٪ ضعیف‌تر می‌زنند.','مرحلهٔ ۳ · خشم: بازسازی دو برابر و جلسه‌های زیر ۱۵ دقیقه بی‌اثر است.']
export type Ev={d:string;t:'hit'|'ult'|'task'|'habit'|'heal';v:number;ph:number}
export function bossSim(s:State,w0:number,today:number,frozen:Set<string>,day:Record<string,number>,bi:number,level:number,diff:number){
  const b=BOSSES[bi];const max=Math.round(b.hp*(1+0.05*(level-1))*DIFF[diff].hp);let hp=max;const log:Ev[]=[];let healed=0,dealt=0
  const phase=()=>hp/max>.66?0:hp/max>.33?1:2
  for(let d=w0;d<=Math.min(today,w0+6)&&hp>0;d++){const iso=isoOf(d)
    if(d>w0){const py=isoOf(d-1);if(!day[py]&&!frozen.has(py)){const h=Math.min(max-hp,Math.round(max*(phase()===2?.12:.06)));if(h>0){hp+=h;healed+=h;log.push({d:py,t:'heal',v:h,ph:phase()})}}}
    const ss=s.sessions.filter(x=>x.date===iso).sort((a,c)=>(a.at||0)-(c.at||0))
    for(let i=0;i<ss.length&&hp>0;i++){const m=ss[i].mins;const ph=phase();let q=m<15?.5:m<25?.8:m<45?1:1.3;if(ph===1&&m<25)q*=.6;if(ph===2&&m<15)q=0
      const v=Math.round(m*q*(1+.1*Math.min(4,i)));hp-=v;dealt+=v;log.push({d:iso,t:'hit',v,ph})
      if(i===2&&hp>0){const u=Math.round(max*.08);hp-=u;dealt+=u;log.push({d:iso,t:'ult',v:u,ph:phase()})}}
    const tasks=s.tasks.filter(t=>(t.repeat&&t.repeat!=='none')?(t.doneDates||[]).includes(iso):(t.done&&t.date===iso))
    for(const t of tasks){if(hp<=0)break;const v=6*(t.prio||1);hp-=v;dealt+=v;log.push({d:iso,t:'task',v,ph:phase()})}
    const hb=s.habits.filter(h=>h.days.includes(iso)).length;if(hb>0&&hp>0){const v=3*hb;hp-=v;dealt+=v;log.push({d:iso,t:'habit',v,ph:phase()})}}
  hp=Math.max(0,Math.round(hp));return{max,hp,dead:hp===0,ph:hp===0?3:phase(),log,healed,dealt}}
