<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useHistoryStore } from '../stores/history'

const history = useHistoryStore()
const router = useRouter()
onMounted(() => { void history.load() })

function useDestination(lat: number, lon: number, name: string) {
  void router.push({ path: '/', query: { lat: String(lat), lon: String(lon), name } })
}
</script>

<template>
  <main class="history-page">
    <header><button type="button" aria-label="Back to map" @click="router.push('/')">← Map</button><h1>Recent destinations</h1></header>
    <section>
      <p v-if="!history.destinations.length" class="empty">No recent destinations yet.</p>
      <button v-for="place in history.destinations" :key="place.id" type="button" class="destination" @click="useDestination(place.lat, place.lon, place.name)">
        <strong>{{ place.name }}</strong><small>{{ new Date(place.visitedAt).toLocaleString() }}</small>
      </button>
    </section>
  </main>
</template>

<style scoped>
.history-page { min-height: 100dvh; padding: 18px; background: var(--background); color: var(--text); }.history-page header { max-width: 520px; margin: 0 auto 18px; display: flex; align-items: center; gap: 16px; }.history-page h1 { font-size: 22px; }.history-page header button { height: 38px; border: 1px solid var(--border); border-radius: 9px; background: var(--surface); color: var(--text); }.history-page section { max-width: 520px; margin: auto; display: grid; gap: 8px; }.destination { min-height: 64px; padding: 10px 12px; border: 1px solid var(--border); border-radius: 11px; background: var(--surface); color: var(--text); text-align: left; cursor: pointer; }.destination strong, .destination small { display: block; }.destination small { margin-top: 4px; color: var(--muted); }.empty { color: var(--muted); text-align: center; }
</style>
