<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useSettingsStore } from '../stores/settings'

const settings = useSettingsStore()
const router = useRouter()

onMounted(() => { void settings.load() })

async function clearData() {
  if (!window.confirm('Clear all Routely settings and recent destinations?')) return
  await settings.clear()
}
</script>

<template>
  <main class="settings-page">
    <header>
      <button type="button" aria-label="Back to map" @click="router.push('/')">← Map</button>
      <h1>Settings</h1>
    </header>

    <section>
      <label>Preferred travel mode
        <select :value="settings.preferredMode" @change="settings.save({ preferredMode: ($event.target as HTMLSelectElement).value as 'car' | 'bike' })">
          <option value="car">Car</option>
          <option value="bike">Bike</option>
        </select>
      </label>

      <label><span>Voice guidance</span><input type="checkbox" :checked="settings.voiceEnabled" @change="settings.save({ voiceEnabled: ($event.target as HTMLInputElement).checked })" /></label>

      <label>Units
        <select :value="settings.units" @change="settings.save({ units: ($event.target as HTMLSelectElement).value as 'km' | 'mi' })">
          <option value="km">Kilometres</option>
          <option value="mi">Miles</option>
        </select>
      </label>

      <label>Theme
        <select :value="settings.theme" @change="settings.save({ theme: ($event.target as HTMLSelectElement).value as 'system' | 'light' | 'dark' })">
          <option value="system">System</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </label>

      <RouterLink to="/privacy">Privacy information</RouterLink>
      <button class="clear-button" type="button" @click="clearData">Clear data</button>
    </section>
  </main>
</template>

<style scoped>
.settings-page { min-height: 100dvh; padding: 18px; background: var(--background); color: var(--text); }.settings-page header { display: flex; align-items: center; gap: 16px; max-width: 520px; margin: 0 auto 18px; }.settings-page h1 { font-size: 22px; }.settings-page header button { height: 38px; border: 1px solid var(--border); border-radius: 9px; background: var(--surface); color: var(--text); cursor: pointer; }
.settings-page section { max-width: 520px; margin: auto; display: grid; gap: 12px; padding: 16px; border: 1px solid var(--border); border-radius: 14px; background: var(--surface); }.settings-page label { min-height: 52px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--border); }.settings-page select { min-height: 38px; border: 1px solid var(--border); border-radius: 8px; background: var(--field); color: var(--text); }.settings-page input { width: 20px; height: 20px; }.settings-page a { color: var(--accent); }.clear-button { height: 44px; border: 1px solid #e05252; border-radius: 9px; background: transparent; color: #e05252; font-weight: 800; cursor: pointer; }
</style>
