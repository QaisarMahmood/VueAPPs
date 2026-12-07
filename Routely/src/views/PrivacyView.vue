<script setup lang="ts">
import { useRouter } from 'vue-router'
const router = useRouter()
</script>

<template>
  <main class="privacy-page">
    <header><button type="button" aria-label="Back to settings" @click="router.push('/settings')">← Settings</button><h1>Privacy</h1></header>
    <section>
      <h2>Your location stays on your device</h2>
      <p>Routely uses your location only to display and guide the current trip. Location history and settings are stored locally with IndexedDB and are not sent to Routely servers.</p>
      <p>Search and routing requests are sent to OpenStreetMap and OSRM services. Optional TomTom traffic requests use the configured API key.</p>
    </section>
  </main>
</template>

<style scoped>
.privacy-page { min-height: 100dvh; padding: 18px; background: var(--background); color: var(--text); }.privacy-page header { max-width: 520px; margin: 0 auto 18px; display: flex; align-items: center; gap: 16px; }.privacy-page h1 { font-size: 22px; }.privacy-page header button { height: 38px; border: 1px solid var(--border); border-radius: 9px; background: var(--surface); color: var(--text); }.privacy-page section { max-width: 520px; margin: auto; padding: 18px; border: 1px solid var(--border); border-radius: 14px; background: var(--surface); }.privacy-page h2 { margin-bottom: 8px; }.privacy-page p { color: var(--muted); line-height: 1.6; }
</style>
