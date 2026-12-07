<script setup lang="ts">
defineProps<{ enabled: boolean; hasKey: boolean; simulatorMode: boolean }>()
const emit = defineEmits<{ toggle: [] }>()
</script>

<template>
  <section class="traffic-controls" aria-label="Traffic controls">
    <button class="traffic-toggle" type="button" :aria-pressed="enabled" @click="emit('toggle')">
      <span class="traffic-dot" :class="{ on: enabled }"></span>
      Traffic
    </button>

    <div v-if="enabled" class="legend" aria-label="Traffic legend">
      <span><i class="smooth"></i>Smooth</span>
      <span><i class="slow"></i>Slow</span>
      <span><i class="heavy"></i>Heavy</span>
    </div>

    <p v-if="enabled && !hasKey" class="traffic-message" role="status">
      No TomTom key. <template v-if="simulatorMode">Simulated traffic preview is active.</template><template v-else>Enable Demo mode for a simulated traffic preview.</template>
    </p>
  </section>
</template>

<style scoped>
.traffic-controls { position: absolute; z-index: 900; left: 12px; top: 12px; max-width: 290px; }
.traffic-toggle { height: 38px; display: inline-flex; align-items: center; gap: 8px; padding: 0 11px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); color: var(--text); font-size: 12px; font-weight: 800; box-shadow: 0 4px 14px rgba(30, 32, 42, 0.12); cursor: pointer; }
.traffic-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--muted); }.traffic-dot.on { background: #39a96b; }
.legend { display: flex; gap: 8px; margin-top: 7px; padding: 8px 9px; border: 1px solid var(--border); border-radius: 9px; background: color-mix(in srgb, var(--surface) 94%, transparent); box-shadow: 0 4px 14px rgba(30, 32, 42, 0.10); color: var(--text); font-size: 11px; }
.legend span { display: flex; align-items: center; gap: 4px; }.legend i { width: 18px; height: 4px; border-radius: 4px; }.smooth { background: #39a96b; }.slow { background: #f2b84b; }.heavy { background: #e05252; }
.traffic-message { margin: 7px 0 0; padding: 8px 9px; border: 1px solid var(--warning-border); border-radius: 9px; background: var(--warning); color: var(--warning-text); font-size: 11px; box-shadow: 0 4px 14px rgba(30, 32, 42, 0.10); }
@media (max-width: 760px) { .traffic-controls { left: 8px; top: 8px; }.traffic-toggle { height: 34px; }.legend { gap: 5px; }.traffic-message { max-width: 260px; } }
</style>
