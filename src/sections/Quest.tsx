import { useEffect, useMemo, useRef, useState } from 'react'
import { useS, Tabs } from '../store'
import { todayIso, fa, dnOfIso, isoOf, faDate } from '../jalali'
import { confetti } from '../ui'
import { blip } from '../sound'
import MoonGame from '../MoonGame'
import MemoryGame from '../MemoryGame'
import BossArena from '../BossArena'
import WorldHub from '../WorldHub'
import Market from './Market'
import SparkTrail from '../SparkTrail'
import { fx, fxMode, setFxMode } from '../fx'
import { bossSim, DIFF, PH_INFO } from '../boss'
import { GAS, CHS, RN, RW, gaCtx, chStats, chOf, chRange, ChE } from '../game'
import { seasonRange, TIERS, xpOf, dayStats, streakOf, levelOf, needFor, todayQuests, QUESTS, BOSSES, weekStart, COLLECT, rangeStats, WQ, MQ, monthRange, SHOP, Item, shopOf, Shop, coinsOf, profileOf, dayParts, recordsOf, WORLDS, worldOf, SKILL_RANK, BOSS_LINES, PET_SP, PET_AT, petOf, Pet, LOGIN } from '../xp'
const CHESTS:[number,number][]=[[3,30],[7,80],[14,200],[30,500]]
const SK:[string,string,'focus'|'tasks'|'habits'|'body'][]=[['🧠','تمرکز','focus'],['⚔️','انضباط','tasks'],['🌿','عادت و دانش','habits'],['💪','بدن و آرامش','body']]
const WHEEL:[string,number,number,number][]=[['+۱۰ XP',10,0,20],['۵ 🪙',0,5,18],['+۲۵ XP',25,0,16],['۱۰ 🪙',0,10,14],['+۵۰ XP',50,0,10],['۱۵ 🪙',0,15,8],['+۱۵ XP',15,0,10],['+۱۰۰ XP',100,0,4]]
const WCOL=['#6b3fa0','#ff9ed2','#4a8fe0','#ffd27a']
const finalAngle=(i:number)=>360*5-(i*45+22.5)
export default function Quest(){
  const{s,set}=useS();const today=todayIso();const dn=dnOfIso(today);const[tab,setTab]=useState('h')
  const X=useMemo(()=>xpOf(s),[s]);const st=dayStats(s,today);const streak=streakOf(X.day,X.frozen);const pr=profileOf(s,X.level)
  const shop=shopOf(s);const C=coinsOf(s,X.total);const parts=dayParts(s,today);const rec=useMemo(()=>recordsOf(s,X.day),[s,X.day])
  const done=(k:string)=>s.dayNotes['xpb:'+k]!==undefined
  const fan=()=>{[523,659,784,1047].forEach((f,i)=>window.setTimeout(()=>blip(f),i*110))}
  const claim=(k:string,xp:number,coin=0)=>{if(done(k))return;set(x=>({...x,dayNotes:{...x.dayNotes,['xpb:'+k]:String(xp),...(coin?{['coinb:'+k]:String(coin)}:{})}}));confetti();fan();fx('coins');fx('orbs')}
  const setShop=(f:(h:Shop)=>Shop)=>set(x=>({...x,dayNotes:{...x.dayNotes,shop:JSON.stringify(f(shopOf(x)))}}))
  const qs=todayQuests(dn);const sp=QUESTS.find(q=>!qs.includes(q)&&q.id!==qs[0].id&&((dn*3)%8)===QUESTS.indexOf(q))||QUESTS.filter(q=>!qs.includes(q))[dn%4]
  const allClaimed=qs.every(q=>done('q:'+today+':'+q.id))
  const w0=weekStart(dn);const wr=useMemo(()=>rangeStats(s,w0,w0+6,X.day),[s,w0,X.day]);const mr=monthRange(dn);const mrs=useMemo(()=>rangeStats(s,mr.a,mr.b,X.day),[s,mr.a,mr.b,X.day])
  const bi=Math.floor(w0/7)%BOSSES.length;const boss=BOSSES[bi];const diff=Math.max(0,Math.min(2,+(s.dayNotes['bd:'+w0]||0)||0));const sim=useMemo(()=>bossSim(s,w0,dn,X.frozen,X.day,bi,X.level,diff),[s,w0,dn,X,bi,diff]);const hpLeft=sim.hp;const dead=sim.dead;const ph=sim.ph
  const chart=Array.from({length:14},(_,i)=>{const d=isoOf(dn-13+i);return{d,v:X.day[d]||0}});const cmax=Math.max(50,...chart.map(c=>c.v))
  const y=isoOf(dn-1),y2=isoOf(dn-2);const canFreeze=shop.freezes>0&&!X.day[y]&&!X.frozen.has(y)&&(!!X.day[y2]||X.frozen.has(y2))
  const useFreeze=()=>{set(x=>({...x,dayNotes:{...x.dayNotes,['xpfz:'+y]:'1',shop:JSON.stringify({...shopOf(x),freezes:Math.max(0,shopOf(x).freezes-1)})}}));blip(600)}
  const spun=s.dayNotes['spin:'+today];const[rot,setRot]=useState(spun!==undefined?finalAngle(+spun):0);const[spinning,setSpinning]=useState(false)
  const spin=()=>{if(spun!==undefined||spinning)return;const tot=WHEEL.reduce((a,w)=>a+w[3],0);let r=Math.random()*tot,i=0;for(;i<WHEEL.length-1;i++){r-=WHEEL[i][3];if(r<0)break}
    setSpinning(true);setRot(finalAngle(i));set(x=>({...x,dayNotes:{...x.dayNotes,['spin:'+today]:String(i)}}));blip(500)
    window.setTimeout(()=>{const w=WHEEL[i];set(x=>({...x,dayNotes:{...x.dayNotes,...(w[1]?{['xpb:spin:'+today]:String(w[1])}:{}),...(w[2]?{['coinb:spin:'+today]:String(w[2])}:{})}}));confetti();fx('coins');fx('stars');blip(880);setSpinning(false)},3900)}
  const buy=(it:Item)=>{if(C.coins<it.price)return;if(it.kind!=='freeze'&&shop.owned.includes(it.id))return;blip(660);setShop(h=>({...h,spent:h.spent+it.price,owned:it.kind==='freeze'?h.owned:[...h.owned,it.id],freezes:h.freezes+(it.kind==='freeze'?1:0)}))}
  const equip=(kind:'skin'|'aura'|'title',id:string)=>setShop(h=>({...h,equip:{...h.equip,[kind]:h.equip[kind]===id?'':id}}))
  const mapRef=useRef<HTMLDivElement>(null);useEffect(()=>{if(tab==='b')mapRef.current?.querySelector('.cur')?.scrollIntoView({inline:'center',block:'nearest'})},[tab])
  const gid=useRef('');const[play,setPlay]=useState<''|'moon'|'mem'>('');const[res,setRes]=useState<{txt:string;coin:number}|null>(null)
  const used=Object.keys(s.dayNotes).filter(k=>k.startsWith('mg:')||k.startsWith('mm:')).length;const tickets=Math.max(0,Math.floor(rec.focus/25)+shop.tk-used);const best=Math.max(0,...Object.entries(s.dayNotes).filter(([k])=>k.startsWith('mg:')).map(([,v])=>+v||0))
  const startGame=(k:'moon'|'mem')=>{if(tickets<1)return;const id=String(Date.now());gid.current=id;set(x=>({...x,dayNotes:{...x.dayNotes,[(k==='moon'?'mg:':'mm:')+id]:'0'}}));setRes(null);setPlay(k)}
  const endGame=(k:'moon'|'mem',v:number)=>{const id=gid.current;const pre=k==='moon'?'mg:':'mm:';const coin=k==='moon'?Math.min(20,Math.floor(v/2)):v<=8?15:v<=12?10:5
    set(x=>({...x,dayNotes:{...x.dayNotes,[pre+id]:String(v),...(coin?{['coinb:'+pre+id]:String(coin)}:{})}}));setPlay('');setRes({txt:k==='moon'?'امتیاز '+fa(v):fa(v)+' حرکت',coin});if(coin){confetti();fan();fx('coins')}}
  const[vic,setVic]=useState(false);const[fm,setFm]=useState(fxMode());const[hearts,setHearts]=useState<number[]>([])
  const pet=petOf(s);const setPetFn=(f:(p:Pet)=>Pet)=>set(x=>({...x,dayNotes:{...x.dayNotes,pet:JSON.stringify(f(petOf(x)))}}))
  const stage=PET_AT.filter(t=>X.total>=t).length-1;const fedToday=pet.fed[today]||0;const mood=Math.min(100,Math.round((X.day[today]||0)/150*70+fedToday*10+(pet.pet===today?10:0)))
  const petIt=()=>{blip(760);const id=Date.now();setHearts(h=>[...h,id]);window.setTimeout(()=>setHearts(h=>h.filter(v=>v!==id)),1300);if(pet.pet!==today)setPetFn(p=>({...p,pet:today,bond:p.bond+1}))}
  const feed=()=>{if(fedToday>=3||C.coins<3)return;blip(520);set(x=>{const sh=shopOf(x);const p=petOf(x);return{...x,dayNotes:{...x.dayNotes,shop:JSON.stringify({...sh,spent:sh.spent+3}),pet:JSON.stringify({...p,bond:p.bond+1,fed:{...p.fed,[today]:(p.fed[today]||0)+1}})}}});const id=Date.now()+1;setHearts(h=>[...h,id]);window.setTimeout(()=>setHearts(h=>h.filter(v=>v!==id)),1300)}
  let lgv:{last:string;n:number}={last:'',n:0};try{const v=JSON.parse(s.dayNotes['login']||'{}');lgv={last:String(v.last||''),n:+v.n||0}}catch(e){}
  const yIso=isoOf(dn-1);const curN=lgv.last===today||lgv.last===yIso?lgv.n:0;const claimable=lgv.last!==today;const nextN=lgv.last===yIso?(lgv.n%7)+1:1
  const claimLogin=()=>{const[c,xp]=LOGIN[nextN-1];set(x=>({...x,dayNotes:{...x.dayNotes,login:JSON.stringify({last:today,n:nextN}),['coinb:login:'+today]:String(c),...(xp?{['xpb:login:'+today]:String(xp)}:{})}}));confetti();fan()}
  const sr=seasonRange(dn);const sxp=useMemo(()=>{let t=0;for(let d=sr.a;d<=sr.b;d++)t+=X.day[isoOf(d)]||0;return t},[X.day,sr.a,sr.b])
  const relics=new Set(Object.keys(s.dayNotes).filter(k=>k.startsWith('xpb:boss:')).map(k=>Math.floor((+k.slice(9)||0)/7)%BOSSES.length));const rwm=DIFF[diff].rw;const bxp=Math.round(150*rwm),bco=Math.round(30*rwm)
  const heat=Array.from({length:84},(_,i)=>{const d=isoOf(dn-83+i);return{d,v:X.day[d]||0}})
  const rad=SK.map(([,,k],i)=>{const L=levelOf(X.sk[k]);const r=Math.min(1,L/10);const a=-Math.PI/2+i*Math.PI/2;return[50+Math.cos(a)*40*r,50+Math.sin(a)*40*r]})
  const gctx=useMemo(()=>gaCtx(s,X),[s,X]);const ga=GAS.map(a=>{const v=a.val(gctx);return{a,v,ok:v>=a.target,got:done('ga:'+a.id)}});const gaReady=ga.filter(z=>z.ok&&!z.got).length;const gotN=ga.filter(z=>z.got).length
  const chMap=chOf(s);const chInfo=useMemo(()=>CHS.map(c=>{const e=chMap[c.id];if(!e)return{c,e:undefined as ChE|undefined,st:'new' as const,v:0,left:0};const r=chRange(e,c.len);const v=c.val(chStats(s,r.a,r.b));const left=r.b-dn+1
    const st=e.claimed?('claimed' as const):v>=c.target?('ready' as const):left<=0?('expired' as const):('active' as const);return{c,e,st,v,left}}),[s,dn]);const chReady=chInfo.filter(z=>z.st==='ready').length;const chActive=chInfo.filter(z=>z.st==='active'||z.st==='ready').length
  const setCh=(f:(m:Record<string,ChE>)=>Record<string,ChE>)=>set(x=>({...x,dayNotes:{...x.dayNotes,ch:JSON.stringify(f(chOf(x)))}}))
  const wd=worldOf(X.level)
  const qReady=qs.filter(z=>z.val(st)>=z.target&&!done('q:'+today+':'+z.id)).length+(sp.val(st)>=sp.target&&!done('q:'+today+':sp')?1:0)+WQ.filter(z=>z.val(wr)>=z.target&&!done('wq:'+w0+':'+z.id)).length+MQ.filter(z=>z.val(mrs)>=z.target&&!done('mq:'+mr.key+':'+z.id)).length+(claimable?1:0)
  const chestReady=CHESTS.filter(([n])=>streak>=n&&!done('chest:'+n)).length;const crystalsLeft=Math.max(0,8-(+(s.dayNotes['cry:'+today]||0)))
  const collectCrystal=()=>{fx('stars');set(x=>{const n=+(x.dayNotes['cry:'+today]||0);return{...x,dayNotes:{...x.dayNotes,['cry:'+today]:String(n+1),['coinb:cry:'+today]:String(n+1)}}})};const nodes=Array.from({length:12},(_,i)=>Math.max(1,X.level-2)+i)
  const row=(q:{icon:string;title:string;target:number;xp:number;coin:number},k:string,v:number)=>{const ok=v>=q.target;const c=done(k)
    return <div className={'qq'+(ok?' ok':'')+(c?' claimed':'')} key={k}><span className="qi">{q.icon}</span><div style={{flex:1}}><b>{q.title}</b><div className="pbar"><i style={{width:Math.min(100,v/q.target*100)+'%',background:ok?'#a8f0c0':'#c79bff'}}/></div><small>{fa(Math.min(Math.round(v),q.target))}/{fa(q.target)}</small></div>
      {c?<span className="qdone">✓</span>:<button className={ok?'pbig pulse':''} disabled={!ok} onClick={()=>claim(k,q.xp,q.coin)}>+{fa(q.xp)} XP · {fa(q.coin)}🪙</button>}</div>}
  return <div className="quest">
    <SparkTrail/>
    <div className="qhero" style={{['--aura' as any]:pr.aura} as any}><div className="qaura"/><div className={'qav qav-img '+pr.frame+(pr.rainbow?' rainbow':'')}><img src="art/hero-emblem.jpg" alt={pr.title} referrerPolicy="no-referrer"/><b className="qlv">{fa(X.level)}</b></div>
      <div className="qinfo"><h3>{pr.title}</h3><small className="muted">{wd[2]} {wd[1]}</small><div className="xpbar big"><i style={{width:X.pct+'%'}}/></div><small>{fa(X.into)} / {fa(X.span)} XP تا سطح {fa(X.level+1)}</small>
        <div className="qpills"><button className="fxbtn" onClick={()=>{const n=fm==='full'?'low':fm==='low'?'off':'full';setFxMode(n);setFm(n);if(n!=='off')fx('stars')}}>✨ جلوه‌ها: {fm==='full'?'کامل':fm==='low'?'سبک':'خاموش'}</button><span>✨ {fa(X.total)} XP</span><span>🔥 {fa(streak)} روز</span><span>🪙 {fa(C.coins)}</span><span>⚡ امروز {fa(X.day[today]||0)}</span>{st.sessions>=2&&<span>🔥 کمبو ×{fa(st.sessions)}</span>}</div></div></div>
    <div className="pet">{X.day[today]?(X.day[today]>=150?'🤩 همراهت از انرژی می‌ترکد! امروز عالی هستی.':X.day[today]>=50?'😊 همراهت راضی است؛ ادامه بده.':'🙂 همراهت بیدار شد؛ یک قدم دیگر.'):'😴 همراهت خوابیده؛ با اولین کار یا جلسهٔ تمرکز بیدارش کن.'}</div>
    <Tabs v={tab} on={setTab} items={[['h','🏰 قلمرو'],['q','🗡 ماموریت‌ها'],['b','⚔️ باس و سفر'],['g','🎮 بازی'],['p','🐾 همراه'],['c','🏁 چالش'+(chReady?' ('+fa(chReady)+')':'')],['a','🏆 دستاورد'+(gaReady?' ('+fa(gaReady)+')':'')],['s','📈 مهارت و کارنامه'],['m','🛍 فروشگاه']]}/>
    {tab==='h'&&<div className="tc"><div className="hubw"><WorldHub hero={pr.emoji} aura={pr.aura} level={X.level} world={wd[2]+' '+wd[1]} badges={{q:qReady,b:(dead&&!done('boss:'+w0)?1:0)+chestReady,g:tickets,p:pet.sp?0:1,c:chReady,a:gaReady}} subs={{q:qReady?fa(qReady)+' آماده':'',g:fa(tickets)+' بلیت',b:dead?'شکست خورد':fa(Math.round(hpLeft/sim.max*100))+'٪ جان',c:fa(chActive)+'/۳ فعال',a:fa(gotN)+'/'+fa(GAS.length),p:pet.sp?PET_SP[pet.sp].n:'تخم منتظر است',m:'🪙 '+fa(C.coins),s:'سطح '+fa(X.level)}} onOpen={setTab} onCrystal={collectCrystal} crystalsLeft={crystalsLeft}/></div>
      <div className="hubtip">🖐 روی ساختمان‌ها بزن تا قهرمان به آن‌ها برود · صحنه را بکش · کریستال‌های 💎 را بگیر (امروز {fa(8-crystalsLeft)}/۸)</div></div>}
    {tab==='q'&&<div className="tc">
      <div className="card"><h3>🎁 پاداش ورود روزانه</h3><div className="logrow">{LOGIN.map(([c,xp],i)=>{const n=i+1;const got=n<=curN&&!(claimable&&n===nextN);const nowc=claimable&&n===nextN;return <div key={i} className={'lg'+(got?' got':'')+(nowc?' now':'')}><small>روز {fa(n)}</small><span>{got?'✓':n===7?'🎁':'🪙'}</span><b>{fa(c)}{xp?'+'+fa(xp)+'XP':''}</b></div>})}</div>{claimable?<button className="pbig pulse" onClick={claimLogin}>دریافت پاداش امروز</button>:<small className="allok">✓ پاداش امروز را گرفتی؛ فردا برگرد</small>}</div>
      <div className="card"><h3>🗡 ماموریت‌های امروز</h3>{qs.map(q=>row({...q,coin:5},'q:'+today+':'+q.id,q.val(st)))}
        {(()=>{const k='q:'+today+':sp';const v=sp.val(st);const ok=v>=sp.target;const c=done(k);return <div className={'qq special'+(ok?' ok':'')+(c?' claimed':'')}><span className="qi">{sp.icon}</span><div style={{flex:1}}><b>⚡ چالش ویژه: {sp.title}</b><div className="pbar"><i style={{width:Math.min(100,v/sp.target*100)+'%',background:'#ffe9a8'}}/></div><small>{fa(Math.min(v,sp.target))}/{fa(sp.target)} · پاداش دوبرابر</small></div>{c?<span className="qdone">✓</span>:<button className={ok?'pbig pulse':''} disabled={!ok} onClick={()=>claim(k,sp.xp*2,10)}>+{fa(sp.xp*2)} XP · ۱۰🪙</button>}</div>})()}
        {allClaimed&&(done('allq:'+today)?<small className="allok">🌟 همهٔ ماموریت‌های امروز کامل شد!</small>:<button className="pbig pulse" onClick={()=>claim('allq:'+today,50,10)}>🌟 پاداش کامل‌کردن همه: +۵۰ XP · ۱۰🪙</button>)}</div>
      <div className="card"><h3>🎡 گردونهٔ شانس روزانه</h3><div className="wheelbox"><div className="wptr">▼</div>
        <div className="wheel" style={{transform:`rotate(${rot}deg)`,background:`conic-gradient(${WHEEL.map((_,i)=>`${WCOL[i%4]} ${i*45}deg ${(i+1)*45}deg`).join(',')})`}}>{WHEEL.map((w,i)=><div className="wl" key={i} style={{['--r' as any]:(i*45+22.5)+'deg'} as any}><b>{w[0]}</b></div>)}</div></div>
        <div className="row" style={{justifyContent:'center'}}><button className={spun===undefined?'pbig pulse':''} disabled={spun!==undefined||spinning} onClick={spin}>{spun!==undefined?'امروز چرخاندی ✓ · فردا دوباره':spinning?'در حال چرخش…':'🎡 بچرخان!'}</button></div></div>
      <div className="card"><h3>📆 ماموریت‌های هفتگی</h3>{WQ.map(q=>row(q,'wq:'+w0+':'+q.id,q.val(wr)))}</div>
      <div className="card"><h3>🏰 ماموریت‌های ماه</h3>{MQ.map(q=>row(q,'mq:'+mr.key+':'+q.id,q.val(mrs)))}</div></div>}
    {tab==='b'&&<div className="tc">
      <div className={'card boss ph'+ph}><div className="row"><h3>⚔️ باس هفته</h3><div className="chips">{DIFF.map((d,i)=><button key={i} className={diff===i?'on':''} onClick={()=>set(x=>({...x,dayNotes:{...x.dayNotes,['bd:'+w0]:String(i)}}))}>{d.n}</button>)}</div></div>
        <div className="arenaw arena-art" style={{['--bc' as any]:boss.col} as any}><img className="arena-bg-img" src="art/boss-sanctum.jpg" alt="" aria-hidden="true" referrerPolicy="no-referrer"/><BossArena e={boss.e} col={boss.col} hero={pr.emoji} aura={pr.aura} events={sim.log.slice(-8)} dead={dead} phase={ph}/>
          <div className="ahp"><i style={{width:hpLeft/sim.max*100+'%'}}/><u style={{left:'33%'}}/><u style={{left:'66%'}}/><small>{boss.n} · {fa(hpLeft)}/{fa(sim.max)}</small></div>
          {!dead&&ph===1&&<div className="pbadge">🛡 زره</div>}{!dead&&ph===2&&<div className="pbadge rage">😡 خشم</div>}</div>
        <div className="bubble">{dead?'شکست خوردم… تو بی‌رحمی! 🏳️':boss.l[Math.min(2,ph)]}</div><small className="muted">{dead?'باس این هفته نابود شد!':PH_INFO[Math.min(2,ph)]}</small>
        <div className="recs"><div><b>{fa(Math.round(sim.dealt))}</b><small>ضربهٔ وارد‌شده</small></div><div><b>{fa(Math.round(sim.healed))}</b><small>جان بازسازی‌شده 💚</small></div></div>
        {sim.healed>0&&!dead&&<small className="neg">⚠️ روزهای بی‌فعالیت به باس جان داده‌اند. هر روز فعال، یخ‌زن استریک یا یک جلسهٔ تمرکز جلوی این را می‌گیرد.</small>}
        {dead&&(done('boss:'+w0)?<small className="allok">🏆 این هفته شکستش دادی!</small>:<button className="pbig pulse" onClick={()=>{claim('boss:'+w0,bxp,bco);fx('victory');setVic(true);window.setTimeout(()=>setVic(false),4200)}}>🎁 غنیمت: +{fa(bxp)} XP · {fa(bco)}🪙 · {boss.relic}</button>)}
        <details><summary>📜 گزارش نبرد و قوانین</summary><div className="blog">{sim.log.slice(-8).reverse().map((e,i)=><div key={i} className={'item bl '+e.t}><span>{e.t==='ult'?'🔥':e.t==='task'?'⚡':e.t==='habit'?'✦':e.t==='heal'?'💚':'⚔️'}</span><span style={{flex:1}}>{e.t==='ult'?'ضربهٔ نهایی (جلسهٔ سوم)':e.t==='task'?'کار انجام‌شده':e.t==='habit'?'عادت':e.t==='heal'?'روز بی‌فعالیت؛ باس جان گرفت':'جلسهٔ تمرکز'} · {faDate(e.d)}</span><b>{e.t==='heal'?'+':'−'}{fa(e.v)}</b></div>)}{sim.log.length===0&&<small className="muted">هنوز ضربه‌ای نزده‌ای.</small>}
          <ul className="xpinfo"><li>🍅 جلسه: دقیقه × کیفیت (زیر ۱۵ دقیقه ×۰٫۵، ۱۵ تا ۲۴ ×۰٫۸، ۴۵ دقیقه به بالا ×۱٫۳) × کمبوی روز (تا ۴۰٪ بیشتر)</li><li>🔥 جلسهٔ سوم هر روز: ضربهٔ نهایی معادل ۸٪ جان باس</li><li>⚡ هر کار ۶ × اولویت · ✦ هر عادت ۳</li><li>💚 هر روز بدون فعالیت ۶٪ جان باس برمی‌گردد (در خشم ۱۲٪)</li><li>🎚 جان باس با سطح تو بالا می‌رود و حالت سخت یا کابوس جایزهٔ بزرگ‌تری دارد</li></ul></div></details>
        <div className="relics"><b>🏺 غنایم:</b>{BOSSES.map((b2,i)=><span key={i} className={relics.has(i)?'got':''} title={b2.n}>{relics.has(i)?b2.relic:'❔'}</span>)}</div></div>
      <div className="card"><h3>🗺 نقشهٔ سفر</h3><small className="muted">جهان فعلی: {wd[2]} {wd[1]}</small><div className="mapw" ref={mapRef}>{nodes.map(L=>{const w=WORLDS.find(q=>q[0]===L);const it=COLLECT.find(c=>c[0]===L);const st2=L<X.level?'past':L===X.level?'cur':'fut'
        return <div key={L} className={'mnode '+st2}>{w&&<div className="mworld">{w[2]} {w[1]}</div>}<div className="mdot">{st2==='cur'?pr.emoji:st2==='past'?'✓':fa(L)}</div><small>{it?(L<=X.level?it[1]:'🎁'):''}</small><small>سطح {fa(L)}</small></div>})}</div>
        <small className="muted">{fa(needFor(X.level+1)-X.total)} XP تا سطح بعد</small></div>
      <div className="card"><h3>🎁 صندوق‌های پیاپی</h3><div className="chests">{CHESTS.map(([n,xp])=>{const c=done('chest:'+n);const ok=streak>=n
        return <button key={n} className={'chest'+(c?' open':ok?' ready':'')} disabled={!ok||c} onClick={()=>claim('chest:'+n,xp,Math.round(xp/10))}><span>{c?'📭':ok?'🎁':'🔒'}</span><b>{fa(n)} روز</b><small>+{fa(xp)} XP</small></button>})}</div>
        <div className="row"><small>❄️ یخ‌زن‌های شما: {fa(shop.freezes)}</small>{canFreeze&&<button className="pbig pulse" onClick={useFreeze}>❄️ نجات استریک دیروز</button>}</div></div></div>}
    {tab==='g'&&<div className="tc">
      <div className="card arcade-card"><div className="row"><h3>🎮 سالن بازی کیهانی</h3><b>🎟 {fa(tickets)} بلیت</b></div>
        {play==='moon'?<MoonGame onDone={v=>endGame('moon',v)}/>:play==='mem'?<MemoryGame onDone={v=>endGame('mem',v)}/>:<div className="mgstart">
          <div className="art-hero arena-hero">
            <img src="art/arena.jpg" alt="سالن بازی کیهانی لونار" referrerPolicy="no-referrer"/>
            <div className="art-hero-scrim"/>
            <div className="art-hero-body">
              <small className="art-hero-eyebrow">✦ COSMIC ARCADE</small>
              <h2>ماه‌گیر و حافظهٔ ستاره‌ها</h2>
              <p>رکورد فعلی تو در ماه‌گیر: <b>{fa(best)}</b> · هر ۲۵ دقیقه تمرکز یک بلیت جدید می‌دهد.</p>
            </div>
          </div>
          {res&&<div className="mgres">{res.txt} · <b>{fa(res.coin)}</b> 🪙</div>}
          <div className="arcade-grid">
            <button type="button" className={'arcade-tile'+(tickets>0?' ready':'')} disabled={tickets<1} onClick={()=>startGame('moon')}>
              <span className="at-ico">🌙</span>
              <b>ماه‌گیر پرو</b>
              <small>تب ستاره‌ای ×۳ · الماس · نوا · سپر · کیبورد و لمس</small>
            </button>
            <button type="button" className={'arcade-tile mem'+(tickets>0?' ready':'')} disabled={tickets<1} onClick={()=>startGame('mem')}>
              <span className="at-ico">🃏</span>
              <b>حافظهٔ ستاره‌ها</b>
              <small>سه‌بعدی · ۲ درجه سختی · کمبو و امتیاز ستاره‌ای</small>
            </button>
          </div>
          {tickets<1&&<small className="muted">بلیت نداری؛ یک جلسهٔ تمرکز ۲۵ دقیقه‌ای انجام بده 🍅</small>}
        </div>}</div>
      <div className="card"><h3>🏵 پاس فصل {sr.name}</h3><small className="muted">XP این فصل: {fa(sxp)}</small><div className="xpbar big"><i style={{width:Math.min(100,sxp/TIERS[TIERS.length-1][0]*100)+'%'}}/></div>
        <div className="tiers">{TIERS.map(([need,coin],i)=>{const k='ss:'+sr.key+':'+i;const ok=sxp>=need;const c=done(k);return <button key={i} className={'tier'+(c?' open':ok?' ready':'')} disabled={!ok||c} onClick={()=>claim(k,0,coin)}><small>{fa(need)}</small><span>{c?'✓':ok?'🎁':'🔒'}</span><b>{fa(coin)}🪙</b></button>})}</div></div></div>}
    {tab==='p'&&<div className="tc">
      {!pet.sp?<div className="card"><h3>🥚 تخم همراهت را انتخاب کن</h3><div className="eggs">{Object.entries(PET_SP).map(([k,v])=><button key={k} className="egg" onClick={()=>setPetFn(p=>({...p,sp:k,name:v.n}))}><span>🥚</span><b>{v.n}</b><small>{v.st.slice(1).join(' ')}</small></button>)}</div></div>
      :<div className="card petcard"><div className="row"><input value={pet.name} onChange={e=>setPetFn(p=>({...p,name:e.target.value}))} style={{maxWidth:180}}/><small>{'❤️'.repeat(Math.min(10,Math.floor(pet.bond/3)))||'🤍'} پیوند</small></div>
        <div className="petstage" onClick={petIt}><div className={'petE s'+stage+(mood>=60?' happy':'')}>{PET_SP[pet.sp].st[stage]}</div>{hearts.map(h=><i key={h} className="heartf">❤️</i>)}</div>
        <div className="bubble">{mood<20?'گرسنه و خواب‌آلودم… بیدارم کن! 😴':mood<60?'حالم خوبه، بیا کار کنیم 🙂':'عاشق تمرکز کردنتم! 🤩'}</div>
        <small className="muted">حال همراه</small><div className="pbar"><i style={{width:mood+'%',background:'linear-gradient(90deg,#ff9ed2,#a8f0c0)'}}/></div>
        {stage<4?<small className="muted">مرحلهٔ بعد با {fa(PET_AT[stage+1]-X.total)} XP دیگر</small>:<small className="allok">🌟 به آخرین مرحله رسیده!</small>}
        <div className="row" style={{justifyContent:'center'}}><button onClick={petIt}>🖐 نوازش</button><button disabled={fedToday>=3||C.coins<3} onClick={feed}>🍖 غذا · ۳🪙 ({fa(fedToday)}/۳)</button></div></div>}</div>}
    {tab==='c'&&<div className="tc">
      <div className="card"><div className="row"><h3>🏁 چالش‌ها</h3><b>{fa(chActive)}/۳ فعال</b></div><small className="muted">تا ۳ چالش را هم‌زمان قبول کن. هر چالش مهلت دارد و جایزهٔ بزرگ‌تر از ماموریت‌های عادی می‌دهد.</small></div>
      {chInfo.map(({c,e,st,v,left})=><div className={'card chc '+st} key={c.id}><div className="row"><span className="qi">{c.icon}</span><div style={{flex:1}}><b>{c.title}</b> <small>{'★'.repeat(c.star)}</small><br/><small className="muted">{c.desc} · مهلت {fa(c.len)} روز</small></div></div>
        {(st==='active'||st==='ready'||st==='claimed')&&<><div className="pbar"><i style={{width:Math.min(100,v/c.target*100)+'%',background:st==='active'?'#c79bff':'#a8f0c0'}}/></div><small>{fa(Math.min(Math.round(v),c.target))}/{fa(c.target)}{st==='active'?' · '+fa(left)+' روز مانده':''}</small></>}
        <div className="row"><small>🎁 +{fa(c.xp)} XP · {fa(c.coin)}🪙</small>
          {st==='new'&&<button disabled={chActive>=3} onClick={()=>setCh(m=>({...m,[c.id]:{start:today}}))}>شروع چالش</button>}
          {st==='ready'&&e&&<button className="pbig pulse" onClick={()=>{claim('ch:'+c.id+':'+e.start,c.xp,c.coin);setCh(m=>({...m,[c.id]:{...m[c.id],claimed:true}}))}}>دریافت جایزه</button>}
          {st==='claimed'&&<button disabled={chActive>=3} onClick={()=>setCh(m=>({...m,[c.id]:{start:today}}))}>↻ دوباره</button>}
          {st==='expired'&&<button disabled={chActive>=3} onClick={()=>setCh(m=>({...m,[c.id]:{start:today}}))}>⏳ مهلت تمام شد · دوباره</button>}</div></div>)}</div>}
    {tab==='a'&&<div className="tc">
      <div className="card"><div className="row"><h3>🏆 دستاوردهای بازی</h3><b>{fa(gotN)}/{fa(GAS.length)}</b></div><div className="pbar"><i style={{width:gotN/GAS.length*100+'%',background:'linear-gradient(90deg,#c79bff,#ffe9a8)'}}/></div></div>
      <div className="gagrid">{[...ga].sort((p,r)=>(r.ok&&!r.got?2:r.got?0:1)-(p.ok&&!p.got?2:p.got?0:1)||(r.v/r.a.target)-(p.v/p.a.target)).map(({a,v,ok,got})=><div key={a.id} className={'ga r'+a.r+(ok&&!got?' ready':'')+(got?' got':'')}>
        <div className="gai">{ok?a.icon:'🔒'}</div><div style={{flex:1,minWidth:0}}><b>{a.title}</b><br/><small className="muted">{a.desc}</small><div className="pbar"><i style={{width:Math.min(100,v/a.target*100)+'%',background:ok?'#ffe9a8':'#c79bff'}}/></div><small>{fa(Math.min(Math.round(v),a.target))}/{fa(a.target)} · <span className={'rn r'+a.r}>{RN[a.r]}</span></small></div>
        {got?<span className="qdone">✓</span>:<button disabled={!ok} className={ok?'pbig pulse':''} onClick={()=>claim('ga:'+a.id,RW[a.r][0],RW[a.r][1])}>+{fa(RW[a.r][0])}·{fa(RW[a.r][1])}🪙</button>}</div>)}</div></div>}
    {tab==='s'&&<div className="tc">
      <div className="card"><h3>✨ XP امروز از کجا آمد؟</h3>{parts.length===0?<small className="muted">هنوز XP امروز صفر است. یک کار یا جلسهٔ تمرکز شروع کنید.</small>:parts.map(([ic,lb,v])=><div className="item" key={lb}><span>{ic}</span><span style={{flex:1}}>{lb}</span><b>+{fa(v)}</b></div>)}</div>
      <div className="card"><h3>📈 مهارت‌ها</h3>{SK.map(([ic,lb,k])=>{const v=X.sk[k];const L=levelOf(v);const lo=needFor(L),hi=needFor(L+1)
        return <div className="skl" key={k}><span>{ic}</span><div style={{flex:1}}><div className="row"><b>{lb}</b><small>{SKILL_RANK(L)} · سطح {fa(L)}</small></div><div className="pbar"><i style={{width:(v-lo)/(hi-lo)*100+'%',background:'linear-gradient(90deg,#c79bff,#ff9ed2)'}}/></div></div></div>})}</div>
      <div className="card"><h3>🕸 نمودار قدرت</h3><svg viewBox="0 0 100 100" className="radar"><g fill="none" stroke="#ffffff33" strokeWidth=".5">{[.25,.5,.75,1].map(r=><polygon key={r} points={[0,1,2,3].map(i=>{const a=-Math.PI/2+i*Math.PI/2;return (50+Math.cos(a)*40*r)+','+(50+Math.sin(a)*40*r)}).join(' ')}/>)}</g>
        <polygon points={rad.map(p=>p.join(',')).join(' ')} fill="#c79bff77" stroke="#ffe9a8" strokeWidth="1.2"/>{rad.map((p,i)=><circle key={i} cx={p[0]} cy={p[1]} r="2" fill="#ffe9a8"/>)}
        <text x="50" y="6" fontSize="6" fill="#fff" textAnchor="middle">🧠</text><text x="96" y="52" fontSize="6" fill="#fff" textAnchor="middle">⚔️</text><text x="50" y="99" fontSize="6" fill="#fff" textAnchor="middle">🌿</text><text x="4" y="52" fontSize="6" fill="#fff" textAnchor="middle">💪</text></svg></div>
      <div className="card"><h3>🔥 نقشهٔ حرارتی ۱۲ هفته</h3><div className="heat2">{heat.map(h=><i key={h.d} title={h.d} style={{background:h.v===0?'#ffffff10':h.v<30?'#c79bff44':h.v<80?'#c79bff99':h.v<150?'#ff9ed2':'#ffe9a8'}}/>)}</div></div>
      <div className="card"><h3>🏅 کارنامه و رکوردها</h3><div className="recs">
        <div><b>{fa(rec.bestXp)}</b><small>بهترین روز XP{rec.bestDay?' · '+faDate(rec.bestDay):''}</small></div><div><b>{fa(rec.longest)}</b><small>طولانی‌ترین استریک (روز)</small></div>
        <div><b>{fa(Math.round(rec.focus/60))}</b><small>ساعت تمرکز کل</small></div><div><b>{fa(rec.tasks)}</b><small>کار انجام‌شده</small></div><div><b>{fa(rec.sessions)}</b><small>جلسهٔ تمرکز</small></div><div><b>{fa(rec.days)}</b><small>روز فعال</small></div></div></div>
      <div className="card"><h3>📊 XP چهارده روز اخیر</h3><div className="wbars tall">{chart.map((c,i)=><div key={c.d}><i style={{height:Math.max(3,c.v/cmax*100)+'%',animationDelay:i*.05+'s'}} className={c.d===today?'now':''}/><small>{fa(Math.round(c.v))}</small></div>)}</div></div>
      <details className="card"><summary>XP چطور به دست می‌آید؟</summary><ul className="xpinfo"><li>🍅 هر دقیقه تمرکز ۱ XP و هر جلسه ۱۰ XP اضافه؛ از جلسهٔ دوم هر روز پاداش کمبو (۵ تا ۲۰ XP) هم می‌گیرید</li><li>✅ هر کار ۱۰ XP به‌علاوهٔ ۵ برابر اولویت (۱ تا ۳)</li><li>🔁 هر عادت ۵ XP · 📖 هر ۲ صفحه ۱ XP (تا ۳۰ در روز)</li><li>💪 ورزش، روتین پوست و ۸ لیوان آب هم XP دارند</li><li>🪙 به‌ازای هر ۸ XP یک سکه می‌گیرید و ماموریت‌ها سکهٔ جداگانه دارند</li></ul></details></div>}
    {tab==='m'&&<div className="tc"><Market/>
      <div className="card"><h3>🎒 کلکسیون ({fa(COLLECT.filter(c=>X.level>=c[0]).length)}/{fa(COLLECT.length)})</h3><div className="coll">{COLLECT.map(([L,e,n])=><div key={n} className={X.level>=L?'got':''}><span>{X.level>=L?e:'❔'}</span><small>{X.level>=L?n:'سطح '+fa(L)}</small></div>)}</div></div></div>}
  {vic&&<div className="victory" onClick={()=>setVic(false)}><div className="vtxt">VICTORY</div><div className="vboss">{boss.e}</div><b>{boss.n} شکست خورد!</b></div>}
  </div>}
