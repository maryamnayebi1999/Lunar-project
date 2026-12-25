import { useState } from 'react'
const STEPS:[string,string,string][]=[
 ['🌙','به LUNAR خوش آمدید','پلنر شخصی شما در یک اتاق فانتزی. همهٔ داده‌ها فقط روی همین دستگاه ذخیره می‌شوند.'],
 ['🏠','اتاق و نقطه‌های لمسی','روی بخش‌های اتاق بزنید تا داخلشان بروید: تخت، میز مطالعه، کتابخانه، میز آرایش و فضای کار. در هر صحنه هم چیزهای قابل لمس هست (✦ چشمک‌زن).'],
 ['⊞','منوی همهٔ بخش‌ها','دکمهٔ ⊞ پایین، همهٔ بخش‌ها را با جست‌وجو نشان می‌دهد. با ☆ تا ۵ میان‌بر در نوار پایین نگه دارید. در منو می‌توانید داخل داده‌هایتان هم جست‌وجو کنید.'],
 ['✍️','قلم و دست‌نویس','ژورنال، تقویم و یادداشت پومودورو با Apple Pencil کار می‌کنند. بعد از اولین نوشتن با قلم، انگشت فقط اسکرول می‌کند (قابل تغییر در تنظیمات).'],
 ['🏆','نشان‌ها و مرور هفته','با ثبت داده‌ها نشان می‌گیرید و هر هفته یک کارت خلاصه می‌سازید. از تنظیمات هم حتماً گاهی پشتیبان بگیرید.']]
export default function Tour({onClose,onDemo}:{onClose:()=>void;onDemo:()=>void}){
  const[i,setI]=useState(0);const last=i===STEPS.length-1;const[e,t,d]=STEPS[i]
  return <div className="tour" role="dialog" aria-modal="true"><div className="tourbox"><div className="tourE" key={i}>{e}</div><h3>{t}</h3><p>{d}</p>
    <div className="pdots">{STEPS.map((_,k)=><i key={k} className={k<=i?'on':''}/>)}</div>
    <div className="row" style={{justifyContent:'center'}}>{i>0&&<button onClick={()=>setI(i-1)}>قبلی</button>}{!last&&<button className="pbig" onClick={()=>setI(i+1)}>بعدی</button>}
      {last&&<><button className="pbig" onClick={onClose}>شروع کنیم</button><button onClick={()=>{onDemo();onClose()}}>افزودن داده‌های نمونه</button></>}</div>
    {!last&&<button className="tourskip" onClick={onClose}>رد کردن</button>}</div></div>}
