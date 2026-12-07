import 'leaflet/dist/leaflet.css'
import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { useSettingsStore } from './stores/settings'

const app = createApp(App)
const pinia = createPinia()
app.use(pinia).use(router)

void useSettingsStore(pinia).load().finally(() => app.mount('#app'))

const redirect = sessionStorage.getItem('routely.redirect')
if (redirect) {
  sessionStorage.removeItem('routely.redirect')
  const target = new URL(redirect)
  const base = location.pathname.endsWith('/') ? location.pathname : `${location.pathname}/`
  const routePath = target.pathname.startsWith(base)
    ? `/${target.pathname.slice(base.length)}${target.search}${target.hash}`
    : `${target.pathname}${target.search}${target.hash}`
  history.replaceState(null, '', routePath)
}
