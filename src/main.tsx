import { createRoot } from 'react-dom/client'
import { Provider } from './store'
import App from './App'
import ErrorBoundary from './ErrorBoundary'
import './style.css'
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{})
createRoot(document.getElementById('root')!).render(<ErrorBoundary><Provider><App/></Provider></ErrorBoundary>)
