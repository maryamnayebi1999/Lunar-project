export type Res={id:string;title:string;sub:string;year:string;pages?:number;cover?:string;desc?:string;genre?:string;kind?:'movie'|'series';src:string}
export type Keys={tmdb:string;gbooks:string}
const KK='lunar-keys'
export const loadKeys=():Keys=>{try{const v=JSON.parse(localStorage.getItem(KK)||'{}');return{tmdb:String(v.tmdb||''),gbooks:String(v.gbooks||'')}}catch{return{tmdb:'',gbooks:''}}}
export const saveKeys=(k:Keys)=>{try{localStorage.setItem(KK,JSON.stringify(k))}catch{}}
async function jget(url:string,ms=9000):Promise<any>{const ac=typeof AbortController!=='undefined'?new AbortController():null;const t=window.setTimeout(()=>ac?.abort(),ms)
  try{const r=await fetch(url,{signal:ac?.signal});if(!r.ok)throw new Error('HTTP '+r.status);return await r.json()}finally{window.clearTimeout(t)}}
const https=(u?:string)=>u?u.replace(/^http:\/\//,'https://'):undefined
const strip=(h?:string)=>(h||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()
export async function searchBooks(q:string,k:Keys):Promise<Res[]>{
  const out:Res[]=[];const errs:string[]=[]
  try{const j=await jget('https://www.googleapis.com/books/v1/volumes?maxResults=8&printType=books&q='+encodeURIComponent(q)+(k.gbooks?'&key='+encodeURIComponent(k.gbooks):''))
    for(const it of j.items||[]){const v=it.volumeInfo||{};if(!v.title)continue
      out.push({id:'g'+it.id,title:v.title+(v.subtitle?': '+v.subtitle:''),sub:(v.authors||[]).join('، '),year:String(v.publishedDate||'').slice(0,4),pages:v.pageCount||undefined,cover:https(v.imageLinks?.thumbnail||v.imageLinks?.smallThumbnail)?.replace('&edge=curl',''),desc:strip(v.description).slice(0,500),genre:(v.categories||[])[0],src:'Google Books'})}}catch(e){errs.push('g')}
  try{const j=await jget('https://openlibrary.org/search.json?limit=8&fields=key,title,author_name,first_publish_year,number_of_pages_median,cover_i,subject&q='+encodeURIComponent(q))
    for(const d of j.docs||[]){if(!d.title)continue
      out.push({id:'o'+d.key,title:d.title,sub:(d.author_name||[]).slice(0,2).join('، '),year:d.first_publish_year?String(d.first_publish_year):'',pages:d.number_of_pages_median||undefined,cover:d.cover_i?'https://covers.openlibrary.org/b/id/'+d.cover_i+'-L.jpg':undefined,genre:(d.subject||[])[0],src:'Open Library'})}}catch(e){errs.push('o')}
  if(!out.length&&errs.length>=2)throw new Error('offline')
  return out}
const TG:Record<number,string>={28:'اکشن',12:'ماجراجویی',16:'انیمیشن',35:'کمدی',80:'جنایی',99:'مستند',18:'درام',10751:'خانوادگی',14:'فانتزی',36:'تاریخی',27:'ترسناک',10402:'موسیقی',9648:'معمایی',10749:'عاشقانه',878:'علمی‌تخیلی',53:'هیجانی',10752:'جنگی',37:'وسترن',10759:'اکشن',10765:'علمی‌تخیلی',10768:'سیاسی'}
const GENRE_FA=['درام','کمدی','اکشن','عاشقانه','علمی‌تخیلی','ترسناک','مستند','انیمیشن','فانتزی','هیجانی']
export async function searchMovies(q:string,k:Keys):Promise<Res[]>{
  const out:Res[]=[];let ok=false
  if(k.tmdb){try{const j=await jget('https://api.themoviedb.org/3/search/multi?include_adult=false&language=fa-IR&query='+encodeURIComponent(q)+'&api_key='+encodeURIComponent(k.tmdb));ok=true
      for(const d of j.results||[]){if(d.media_type!=='movie'&&d.media_type!=='tv')continue
        out.push({id:'t'+d.id,title:d.title||d.name||'',sub:d.original_title||d.original_name||'',year:String(d.release_date||d.first_air_date||'').slice(0,4),cover:d.poster_path?'https://image.tmdb.org/t/p/w500'+d.poster_path:undefined,desc:(d.overview||'').slice(0,500),genre:(d.genre_ids||[]).map((x:number)=>TG[x]).find((x:string|undefined)=>x&&GENRE_FA.includes(x))||TG[(d.genre_ids||[])[0]],kind:d.media_type==='tv'?'series':'movie',src:'TMDB'})}}catch(e){}}
  if(!ok){
    try{const j=await jget('https://api.tvmaze.com/search/shows?q='+encodeURIComponent(q));ok=true
      for(const r of(j||[]).slice(0,6)){const d=r.show;if(!d)continue
        out.push({id:'v'+d.id,title:d.name,sub:(d.genres||[]).join('، '),year:String(d.premiered||'').slice(0,4),cover:https(d.image?.original||d.image?.medium),desc:strip(d.summary).slice(0,500),kind:'series',src:'TVMaze'})}}catch(e){}
    try{const j=await jget('https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=6&prop=pageimages%7Cextracts&piprop=thumbnail&pithumbsize=480&exintro=1&explaintext=1&exchars=420&gsrsearch='+encodeURIComponent(q+' film'));ok=true
      const pages=Object.values((j.query&&j.query.pages)||{}) as any[];pages.sort((a,b)=>(a.index||0)-(b.index||0))
      for(const p of pages){const ex=String(p.extract||'');const y=(ex.match(/\b(19|20)\d{2}\b/)||[''])[0]
        out.push({id:'w'+p.pageid,title:String(p.title||'').replace(/\s*\((?:\d{4} )?(?:film|TV series)\)/i,''),sub:'ویکی‌پدیا',year:y,cover:https(p.thumbnail&&p.thumbnail.source),desc:ex.slice(0,400),kind:/television series|TV series/i.test(ex)?'series':'movie',src:'Wikipedia'})}}catch(e){}}
  if(!out.length&&!ok)throw new Error('offline')
  return out}
export async function toData(url?:string,max=480):Promise<string|undefined>{
  if(!url)return undefined
  try{const r=await fetch(url,{mode:'cors'});if(!r.ok)throw new Error('x');const b=await r.blob();const bmp=await createImageBitmap(b);const sc=Math.min(1,max/Math.max(bmp.width,bmp.height));const c=document.createElement('canvas');c.width=Math.round(bmp.width*sc);c.height=Math.round(bmp.height*sc)
    const g=c.getContext('2d');if(!g)throw new Error('x');g.drawImage(bmp,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.82)}catch{return url}}

export async function searchBeauty(q:string):Promise<Res[]>{
  const j=await jget('https://world.openbeautyfacts.org/cgi/search.pl?search_simple=1&action=process&json=1&page_size=8&fields=code,product_name,brands,image_front_url,image_front_small_url,ingredients_text,categories&search_terms='+encodeURIComponent(q))
  return(j.products||[]).filter((p:any)=>p.product_name).map((p:any)=>({id:'b'+p.code,title:String(p.product_name),sub:String(p.brands||'').split(',')[0].trim(),year:'',cover:https(p.image_front_url||p.image_front_small_url),desc:String(p.ingredients_text||'').slice(0,220),genre:String(p.categories||'').split(',')[0].trim(),src:'Open Beauty Facts'}))}
