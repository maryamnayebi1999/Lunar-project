import { createRoot } from 'react-dom/client'
import { Provider } from './store'
import { CloudSyncProvider } from './CloudSyncContext'
import App from './App'
import ErrorBoundary from './ErrorBoundary'
import './style.css'
document.documentElement.style.setProperty('--art-journal', `url("${new URL('art/journal.jpg', document.baseURI).href}")`)
document.documentElement.style.setProperty('--art-universe', `url("${new URL('art/universe.jpg', document.baseURI).href}")`)
if ('serviceWorker' in navigator) {
  const isDevHost = import.meta.env.DEV || /^ais-dev-/i.test(location.hostname)
  if (isDevHost) {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => {
        regs.forEach((r) => {
          void r.unregister()
        })
      })
      .catch(() => {})
    if ('caches' in window) {
      caches
        .keys()
        .then((keys) => {
          keys.forEach((k) => {
            if (k.startsWith('lunar-')) void caches.delete(k)
          })
        })
        .catch(() => {})
    }
  } else if (location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {})
  }
}
createRoot(document.getElementById('root')!).render(<ErrorBoundary><Provider><CloudSyncProvider><App/></CloudSyncProvider></Provider></ErrorBoundary>)
