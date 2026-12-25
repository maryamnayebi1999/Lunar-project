import { Component, ReactNode } from 'react'
const clearAll=()=>{const p:Promise<unknown>[]=[];if(navigator.serviceWorker)p.push(navigator.serviceWorker.getRegistrations().then(r=>Promise.all(r.map(x=>x.unregister()))));if(window.caches)p.push(caches.keys().then(k=>Promise.all(k.map(n=>caches.delete(n)))));Promise.all(p).finally(()=>location.reload())}
const backup=()=>{try{const d=localStorage.getItem('lunar-v1')||'{}';const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([d],{type:'application/json'}));a.download='lunar-backup.json';a.click()}catch{alert('پشتیبان‌گیری ممکن نشد')}}
export default class ErrorBoundary extends Component<{children:ReactNode},{err:string}>{
  state={err:''}
  static getDerivedStateFromError(e:Error){return{err:e.message||'unknown error'}}
  componentDidCatch(e:Error){console.error(e)}
  render(){
    if(!this.state.err)return this.props.children
    return <div role="alert" style={{padding:24,color:'#fff',background:'#1a0b33',minHeight:'100vh',textAlign:'center'}}><h2>🌙 مشکلی پیش آمد</h2>
      <p>داده‌های شما پاک نشده‌اند.</p>
      <button onClick={()=>this.setState({err:''})}>تلاش دوباره</button>
      <button onClick={()=>location.reload()}>بارگذاری دوباره</button>
      <button onClick={clearAll}>پاک‌کردن کش و بارگذاری دوباره</button>
      <button onClick={backup}>دانلود پشتیبان داده‌ها</button>
      <p><small style={{opacity:.7,wordBreak:'break-word'}}>{this.state.err}</small></p></div>}}
