import { State } from './store'
import { d2j, dnOfIso, monthLen, fa, todayIso } from './jalali'
import { debtToIncomeRatio, monthlyLoanCommitment, upcomingLoans } from './financeLoans'
export const fmt=(n:number)=>fa(Math.round(n).toLocaleString('en-US'))
export function words(n:number):string{n=Math.round(Math.abs(n));if(!n)return '';const p:string[]=[];const mg=Math.floor(n/1e9),ml=Math.floor(n%1e9/1e6),th=Math.floor(n%1e6/1e3),r=n%1e3
  if(mg)p.push(fa(mg)+' میلیارد');if(ml)p.push(fa(ml)+' میلیون');if(th)p.push(fa(th)+' هزار');if(r)p.push(fa(r));return p.join(' و ')+' تومان'}
export const OUTC:[string,string][]=[['خوراک','🍜'],['حمل‌ونقل','🚕'],['خرید','🛍️'],['قبوض','💡'],['سلامت','💊'],['زیبایی','💄'],['سرگرمی','🎬'],['آموزش','📚'],['اجاره','🏠'],['وام و قسط','🏦'],['سایر','✨']]
export const NEEDS:[string,number][]=[['اجاره',.35],['خوراک',.25],['حمل‌ونقل',.12],['قبوض',.1],['سلامت',.1],['آموزش',.08]]
export const WANTS:[string,number][]=[['خرید',.3],['زیبایی',.25],['سرگرمی',.3],['سایر',.15]]
export function allocate(income:number,needs:number,wants:number,fixedCommitments=0){
  const b:Record<string,number>={}
  const r=(x:number)=>Math.round(x/10000)*10000
  const base=Math.max(0,income-fixedCommitments)
  NEEDS.forEach(([k,w])=>{b[k]=r(base*needs/100*w)})
  WANTS.forEach(([k,w])=>{b[k]=r(base*wants/100*w)})
  if(fixedCommitments>0)b['وام و قسط']=r(fixedCommitments)
  return b
}
export const loan=(P:number,rate:number,n:number)=>{const r=rate/1200;const pay=r?P*r/(1-Math.pow(1+r,-n)):P/n;return{pay,total:pay*n,interest:pay*n-P}}
export const fv=(P:number,rate:number,n:number)=>P*Math.pow(1+rate/1200,n)
export const toGoal=(target:number,saved:number,months:number)=>Math.max(0,(target-saved)/Math.max(1,months))
export type Adv={ic:string;t:string;tone:'good'|'warn'|'tip';act?:{l:string;id:string}}
const ym=(iso:string)=>{const j=d2j(dnOfIso(iso));return j.jy*100+j.jm}
export function monthStats(s:State,y:number,m:number,todayJd?:number){
  const k=y*100+m;const tx=s.txs.filter(t=>ym(t.date)===k);const inc=tx.filter(t=>t.type==='in').reduce((a,b)=>a+b.amount,0);const exp=tx.filter(t=>t.type==='out').reduce((a,b)=>a+b.amount,0)
  const by:Record<string,number>={};tx.filter(t=>t.type==='out').forEach(t=>{by[t.cat]=(by[t.cat]||0)+t.amount})
  const dim=monthLen(y,m);const day=todayJd||dim;const left=Math.max(1,dim-day+1)
  return{tx,inc,exp,by,dim,day,left,avg:day?exp/day:0}}
export function advice(s:State,y:number,m:number,todayJd:number,isNow:boolean):Adv[]{
  const{inc,exp,by,dim,left,avg}=monthStats(s,y,m,isNow?todayJd:undefined);const out:Adv[]=[]
  const tb=Object.values(s.budgets).reduce((a,b)=>a+(b||0),0)
  const subs=s.subs.reduce((a,b)=>a+b.amount,0)
  const loanMonth=monthlyLoanCommitment(s.loans||[])
  const soonLoans=upcomingLoans(s.loans||[],todayIso(),7)
  if(soonLoans.length){
    const nxt=soonLoans[0]
    const when=nxt.daysLeft<0?`${fa(Math.abs(nxt.daysLeft))} روز معوق`:nxt.daysLeft===0?'امروز':`${fa(nxt.daysLeft)} روز دیگر`
    out.push({ic:'🏦',t:`سررسید نزدیک قسط «${nxt.title}» (${fmt(nxt.installmentAmount)} تومان) — ${when}.`,tone:nxt.daysLeft<=2?'warn':'tip',act:{l:'مدیریت وام‌ها',id:'tab:loans'}})
  }
  const dti=debtToIncomeRatio(loanMonth,inc||+(s.dayNotes['fin:inc']||0))
  if(loanMonth>0&&dti>35){
    out.push({ic:'📉',t:`نسبت قسط به درآمد (DTI) ${fa(dti)}٪ است؛ بیش از ۳۵٪ فشار نقدینگی ایجاد می‌کند. فعلاً خریدهای غیرضروری و وام جدید را محدود کن.`,tone:'warn',act:{l:'وام و قسط',id:'tab:loans'}})
  }else if(loanMonth>0&&dti>0){
    out.push({ic:'🏦',t:`تعهد اقساط ماهانه ${fmt(loanMonth)} تومان (${fa(dti)}٪ درآمد) در سطح قابل‌کنترل است.`,tone:'good',act:{l:'وام و قسط',id:'tab:loans'}})
  }
  if(!inc&&!exp){
    out.push({ic:'🪙',t:'هنوز تراکنشی در این ماه نیست. درآمد و چند هزینه ثبت کن تا بودجه‌بندی و پیشنهاد دقیق بدهم.',tone:'tip',act:{l:'ثبت تراکنش',id:'tab:tx'}})
    return out
  }
  if(!inc)out.push({ic:'💼',t:'درآمد این ماه ثبت نشده؛ بدون آن نمی‌توانم بودجه و نرخ پس‌انداز را حساب کنم.',tone:'tip',act:{l:'ثبت درآمد',id:'tab:tx'}})
  if(inc&&exp>inc)out.push({ic:'🚨',t:`هزینه‌ها ${fmt(exp-inc)} تومان از درآمد بیشتر شده است. سه دستهٔ پرهزینه را ببین و برای بقیهٔ ماه سقف بگذار.`,tone:'warn'})
  if(inc){const rate=(inc-exp)/inc*100;const need=inc*.2-(inc-exp)
    if(rate>=20)out.push({ic:'🌱',t:`نرخ پس‌انداز ${fa(Math.round(rate))}٪ است؛ از هدف ۲۰٪ بالاتر. ${fmt(inc-exp)} تومان را به هدف پس‌انداز منتقل کن.`,tone:'good'})
    else if(exp<=inc)out.push({ic:'🎯',t:`برای رسیدن به پس‌انداز ۲۰٪ باید تا پایان ماه حدود ${fmt(need)} تومان کمتر خرج کنی.`,tone:'tip'})}
  const cats=Object.entries(by).sort((a,b)=>b[1]-a[1]).filter(([k])=>k!=='اجاره'&&k!=='وام و قسط')
  if(cats[0]&&exp&&cats[0][1]/exp>.35)out.push({ic:'🔎',t:`«${cats[0][0]}» ${fa(Math.round(cats[0][1]/exp*100))}٪ هزینه‌هاست. ۱۰٪ کاهش حدود ${fmt(cats[0][1]*.1)} تومان صرفه‌جویی می‌کند.`,tone:'tip'})
  const over=Object.entries(s.budgets).filter(([k,b])=>b>0&&(by[k]||0)>b),near=Object.entries(s.budgets).filter(([k,b])=>b>0&&(by[k]||0)>b*.85&&(by[k]||0)<=b)
  if(over.length)out.push({ic:'⚠️',t:'از سقف گذشته: '+over.map(([k,b])=>`${k} (+${fmt((by[k]||0)-b)})`).join('، '),tone:'warn'})
  if(near.length)out.push({ic:'🟡',t:'نزدیک سقف: '+near.map(([k])=>k).join('، ')+'؛ بقیهٔ ماه مراقب باش.',tone:'tip'})
  if(isNow){const room=tb?tb-exp:inc?inc*.8-exp:0;if(room>0)out.push({ic:'📅',t:`برای ${fa(left)} روز باقی‌مانده، حدود ${fmt(room/left)} تومان در روز می‌توانی خرج کنی${tb?'':' (بدون کم‌شدن ۲۰٪ پس‌انداز)'}.`,tone:'good'})
    else if(tb||inc)out.push({ic:'🛑',t:'سقف مجاز این ماه تمام شده؛ تا آخر ماه فقط هزینه‌های ضروری.',tone:'warn'})
    const fc=avg*dim;if(inc&&fc>inc)out.push({ic:'🔮',t:`با روند فعلی هزینهٔ ماه حدود ${fmt(fc)} تومان می‌شود که از درآمد بیشتر است.`,tone:'warn'})}
  if(inc&&subs>inc*.1)out.push({ic:'🔁',t:`اشتراک‌ها ${fmt(subs)} تومان (${fa(Math.round(subs/inc*100))}٪ درآمد) است؛ موارد کم‌استفاده را لغو کن.`,tone:'tip'})
  const owe=s.debts.filter(d=>d.dir==='owe').reduce((a,b)=>a+b.amount-b.paid,0);if(owe>0)out.push({ic:'🤝',t:`بدهی شخصی باقی‌مانده ${fmt(owe)} تومان؛ پیشنهاد: ${inc?fmt(inc*.1):'۱۰٪ درآمد'} تومان در ماه برای تسویه.`,tone:'tip'})
  if(!tb)out.push({ic:'🧭',t:'برای دسته‌ها سقف تعیین نشده. با «بودجه‌بندی خودکار» یک شروع ۵۰/۳۰/۲۰ بساز و بعد دستی تنظیم کن.',tone:'tip',act:{l:'بودجه‌بندی',id:'tab:plan'}})
  if(!out.length)out.push({ic:'✨',t:'وضع مالی این ماه متعادل به نظر می‌رسد. ادامه بده!',tone:'good'})
  return out}
