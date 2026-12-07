<script setup lang="ts">
import type { TravelMode } from '../stores/navigation'
defineProps<{ mode: TravelMode }>()
const emit = defineEmits<{ change: [mode: TravelMode] }>()
</script>

<template>
  <div class="mode-toggle" role="group" aria-label="Travel mode">
    <button type="button" :class="{ active: mode === 'car' }" :aria-pressed="mode === 'car'" @click="emit('change', 'car')">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 16h14l-1.2-5.1A2.8 2.8 0 0 0 15.1 9H8.9a2.8 2.8 0 0 0-2.7 1.9L5 16Z"/><path d="M6 16v3M18 16v3M3.5 16.5h17M7 13h10"/><circle cx="6.5" cy="18.5" r="1.5"/><circle cx="17.5" cy="18.5" r="1.5"/></svg>
      <span>Drive</span>
    </button>
    <button type="button" :class="{ active: mode === 'bike' }" :aria-pressed="mode === 'bike'" @click="emit('change', 'bike')">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5.5" cy="17.5" r="3"/><circle cx="18.5" cy="17.5" r="3"/><path d="M5.5 17.5 9 10l4 7.5M9 10l5.5 7.5M9 10h5l2-3M14 10l2 2"/></svg>
      <span>Cycle</span>
    </button>
  </div>
</template>

<style scoped>
.mode-toggle { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 18px; }
button { height: 46px; border: 1px solid var(--border); border-radius: 12px; background: var(--surface); color: var(--muted); display: flex; align-items: center; justify-content: center; gap: 8px; font-weight: 700; cursor: pointer; }
button.active { color: var(--accent); border-color: var(--accent-border); background: var(--accent-soft); }
svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
@media (max-width: 760px) { .mode-toggle { margin-bottom: 8px; } button { height: 38px; } }
</style>
