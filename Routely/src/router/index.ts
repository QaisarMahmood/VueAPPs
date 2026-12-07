import { createRouter, createWebHistory } from 'vue-router'
import NavigationView from '../views/NavigationView.vue'
import SettingsView from '../views/SettingsView.vue'
import HistoryView from '../views/HistoryView.vue'
import PrivacyView from '../views/PrivacyView.vue'

export default createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'map', component: NavigationView },
    { path: '/settings', name: 'settings', component: SettingsView },
    { path: '/history', name: 'history', component: HistoryView },
    { path: '/privacy', name: 'privacy', component: PrivacyView },
  ],
})
