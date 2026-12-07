import { defineStore } from 'pinia'
import { clearRoutelyData, getSettings, saveSettings, type AppSettings, type Theme, type Units } from '../services/storageService'

function applyTheme(theme: Theme) {
  const root = document.documentElement
  root.dataset.theme = theme
  root.style.colorScheme = theme === 'system' ? 'light dark' : theme
}

export const useSettingsStore = defineStore('settings', {
  state: (): AppSettings => ({ preferredMode: 'car', voiceEnabled: true, units: 'km', theme: 'system' }),
  actions: {
    async load() {
      Object.assign(this, await getSettings())
      localStorage.setItem('routely.voice', this.voiceEnabled ? 'on' : 'off')
      applyTheme(this.theme)
    },
    async save(patch: Partial<AppSettings>) {
      Object.assign(this, patch)
      await saveSettings({ preferredMode: this.preferredMode, voiceEnabled: this.voiceEnabled, units: this.units, theme: this.theme })
      localStorage.setItem('routely.voice', this.voiceEnabled ? 'on' : 'off')
      applyTheme(this.theme)
    },
    async clear() {
      await clearRoutelyData()
      Object.assign(this, { preferredMode: 'car', voiceEnabled: true, units: 'km', theme: 'system' })
      applyTheme('system')
    },
  },
})
