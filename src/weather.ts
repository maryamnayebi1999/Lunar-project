export const CITIES:[string,number,number][]=[['تهران',35.69,51.39],['مشهد',36.30,59.60],['اصفهان',32.65,51.67],['شیراز',29.59,52.58],['تبریز',38.08,46.29],['کرج',35.84,50.94],['اهواز',31.32,48.67],['قم',34.64,50.88],['رشت',37.28,49.58],['کرمان',30.28,57.08],['یزد',31.90,54.37],['ارومیه',37.55,45.08],['کرمانشاه',34.31,47.07],['ساری',36.56,53.06],['بندرعباس',27.18,56.27],['همدان',34.80,48.51],['زاهدان',29.50,60.86]]
export type Wx={city:string;t:number;cur:{temp:number;feel:number;code:number;wind:number;hum:number};days:{date:string;code:number;max:number;min:number;rain:number}[]}
export const wxInfo=(c:number):[string,string]=>c===0?['☀️','آفتابی']:c<=2?['🌤','نیمه‌ابری']:c===3?['☁️','ابری']:c<=48?['🌫','مه‌آلود']:c<=57?['🌦','نم‌نم باران']:c<=67?['🌧','بارانی']:c<=77?['❄️','برفی']:c<=82?['🌧','رگبار']:c<=86?['🌨','بارش برف']:['⛈','طوفانی']
export const wxTip=(w:Wx):string=>{const d=w.days[0];if(!d)return '';const[,n]=wxInfo(d.code)
  if(d.rain>=60||(d.code>=51&&d.code<=82&&d.code!==0))return '☂️ احتمال بارش بالاست؛ چتر بردار و کارهای بیرون را جابه‌جا کن.'
  if(d.code>=71&&d.code<=86)return '🧣 هوا برفی است؛ گرم بپوش و زودتر راه بیفت.'
  if(d.max>=35)return '🥵 هوا خیلی گرم است؛ آب بیشتر بخور و ضدآفتاب را فراموش نکن.'
  if(d.max>=28)return '🧴 هوا گرم و آفتابی است؛ ضدآفتاب و یک بطری آب همراهت باشد.'
  if(d.min<=2)return '🥶 صبح‌ها یخ‌بندان است؛ لباس گرم بپوش.'
  if(n==='آفتابی')return '🌿 هوای خوبی برای پیاده‌روی و کارهای بیرون است.'
  return '✨ روز مناسبی برای برنامه‌هایت است.'}
const K='lunar-wx'
export const cachedWx=(city:string):Wx|null=>{try{const v=JSON.parse(localStorage.getItem(K)||'null');return v&&v.city===city?v:null}catch{return null}}
export async function getWx(city:string,force=false):Promise<Wx>{
  const c=cachedWx(city);if(c&&!force&&Date.now()-c.t<45*60000)return c
  const ct=CITIES.find(x=>x[0]===city)||CITIES[0]
  const ac=typeof AbortController!=='undefined'?new AbortController():null;const to=window.setTimeout(()=>ac?.abort(),9000)
  try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${ct[1]}&longitude=${ct[2]}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=4`,{signal:ac?.signal})
    if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();const d=j.daily||{};const cu=j.current||{}
    const w:Wx={city,t:Date.now(),cur:{temp:Math.round(cu.temperature_2m),feel:Math.round(cu.apparent_temperature),code:cu.weather_code,wind:Math.round(cu.wind_speed_10m),hum:Math.round(cu.relative_humidity_2m)},days:(d.time||[]).map((x:string,i:number)=>({date:x,code:d.weather_code[i],max:Math.round(d.temperature_2m_max[i]),min:Math.round(d.temperature_2m_min[i]),rain:d.precipitation_probability_max?.[i]||0}))}
    try{localStorage.setItem(K,JSON.stringify(w))}catch{}
    return w}catch(e){if(c)return c;throw e}finally{window.clearTimeout(to)}}
