<script setup lang="ts">
import type { RouteResult, TravelMode } from '../stores/navigation'
import { computed } from 'vue'
import { useSettingsStore } from '../stores/settings'

const props = defineProps<{ route: RouteResult; mode: TravelMode }>()
const settings = useSettingsStore()

const distance = computed(() => {
  const km = props.route.distance / 1000
  if (settings.units === 'mi') {
    const miles = km * 0.621371
    return miles < 10 ? `${miles.toFixed(1)} mi` : `${Math.round(miles)} mi`
  }
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`
})
const duration = computed(() => {
  const minutes = Math.round(props.route.duration / 60)
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  return `${hours} hr ${minutes % 60} min`
})
</script>

<template>
  <section class="route-card" aria-live="polite">
    <div><span class="eyebrow">Fastest route</span><strong>{{ duration }}</strong></div>
    <div class="route-distance"><span>{{ distance }}</span><small>{{ mode === 'bike' ? 'via cycling route' : 'via road network' }}</small></div>
  </section>
</template>

<style scoped>
.route-card { margin: 0 28px; padding: 18px; display: flex; justify-content: space-between; align-items: center; border: 1px solid var(--accent-border); border-radius: 14px; background: var(--accent-soft); }
strong { display: block; color: var(--accent); font-size: 24px; line-height: 1.2; }
.eyebrow { display: block; margin-bottom: 3px; color: var(--muted); font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.7px; }
.route-distance { text-align: right; }.route-distance span { display: block; font-weight: 800; }.route-distance small { color: var(--muted); }
@media (max-width: 760px) { .route-card { margin: 8px 16px 0; padding: 10px 14px; } strong { font-size: 20px; } }
</style>
