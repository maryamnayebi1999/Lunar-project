export type Show={id:string;name:string;author:string;art:string;feed:string}
export type Ep={title:string;src:string;date:string;dur:string;desc:string}
export async function searchShows(q:string):Promise<Show[]>{
  const r=await fetch('https://itunes.apple.com/search?media=podcast&limit=24&term='+encodeURIComponent(q));if(!r.ok)throw new Error('search')
  const j=await r.json();return(j.results||[]).filter((x:any)=>x.feedUrl).map((x:any)=>({id:String(x.collectionId),name:String(x.collectionName||''),author:String(x.artistName||''),art:String(x.artworkUrl600||x.artworkUrl100||''),feed:String(x.feedUrl).replace(/^http:\/\//,'https://')}))}
const txt=(n:Element,tag:string)=>(n.getElementsByTagName(tag)[0]?.textContent||'').trim()
export async function loadEps(feed:string):Promise<Ep[]>{
  let body=''
  try{const r=await fetch(feed);if(!r.ok)throw new Error('x');body=await r.text()}
  catch(e){const r=await fetch('https://api.allorigins.win/raw?url='+encodeURIComponent(feed));if(!r.ok)throw new Error('feed');body=await r.text()}
  const doc=new DOMParser().parseFromString(body,'text/xml')
  return Array.from(doc.getElementsByTagName('item')).slice(0,50).map(it=>{const enc=it.getElementsByTagName('enclosure')[0]
    return{title:txt(it,'title')||'قسمت',src:(enc?.getAttribute('url')||'').replace(/^http:\/\//,'https://'),date:txt(it,'pubDate').slice(0,16),dur:txt(it,'itunes:duration'),desc:txt(it,'description').replace(/<[^>]+>/g,'').slice(0,160)}}).filter(e=>e.src)}
export async function showFromFeed(feed:string):Promise<Show>{
  let body='';try{const r=await fetch(feed);if(!r.ok)throw new Error('x');body=await r.text()}catch(e){const r=await fetch('https://api.allorigins.win/raw?url='+encodeURIComponent(feed));if(!r.ok)throw new Error('feed');body=await r.text()}
  const doc=new DOMParser().parseFromString(body,'text/xml');const ch=doc.getElementsByTagName('channel')[0]
  const art=ch?.getElementsByTagName('itunes:image')[0]?.getAttribute('href')||ch?.getElementsByTagName('url')[0]?.textContent||''
  return{id:feed,name:ch?txt(ch,'title'):feed,author:ch?txt(ch,'itunes:author'):'',art,feed}}
export const fmtDur=(d:string)=>{if(!d)return '';if(/^\d+$/.test(d)){const n=+d;return Math.round(n/60)+' دقیقه'}const p=d.split(':').map(Number);if(p.some(isNaN))return d;const m=p.length===3?p[0]*60+p[1]:p[0];return m+' دقیقه'}
