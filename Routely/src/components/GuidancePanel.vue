<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { RouteStep } from '../services/routingService'

const props = defineProps<{ steps: RouteStep[]; distanceAlong: number; arrived: boolean; voiceEnabled: boolean }>()
const emit = defineEmits<{ toggleVoice: [] }>()

const currentElement = ref<HTMLElement | null>(null)

const currentIndex = computed(() => {
  if (!props.steps.length) return -1
  let current = 0
  for (let index = 0; index < props.steps.length; index += 1) {
    if ((props.steps[index]?.startDistance ?? 0) <= props.distanceAlong) current = index
  }
  return props.arrived ? props.steps.length - 1 : current
})

const upcomingIndex = computed(() => {
  if (!props.steps.length) return -1
  for (let index = 0; index < props.steps.length; index += 1) {
    const step = props.steps[index]
    if (!step) continue
    if (step.startDistance > props.distanceAlong) return index
  }
  return props.steps.length - 1
})

const nextStep = computed(() => props.steps[upcomingIndex.value] ?? null)

const nextDistance = computed(() => {
  if (!nextStep.value) return null
  const distance = nextStep.value.startDistance - props.distanceAlong
  return Math.max(0, distance)
})

function formatDistance(distance: number) {
  if (distance < 1000) return distance < 100 ? `${Math.round(distance)} m` : `${Math.round(distance / 10) * 10} m`
  return `${(distance / 1000).toFixed(1)} km`
}

watch(() => currentIndex.value, async () => {
  await nextTick()
  currentElement.value?.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
})
</script>

<template>
  <section v-if="steps.length" class="guidance-panel" aria-label="Turn guidance">
    <div class="banner">
      <div class="turn-icon" aria-hidden="true">↱</div>
      <div>
        <span v-if="nextDistance !== null" class="distance">{{ formatDistance(nextDistance) }}</span>
        <strong>{{ arrived ? 'Arrived at destination' : nextStep?.instruction ?? 'Continue' }}</strong>
      </div>
      <button class="voice-toggle" type="button" :aria-pressed="voiceEnabled" @click="emit('toggleVoice')">
        {{ voiceEnabled ? 'Voice on' : 'Voice off' }}
      </button>
    </div>

    <ol class="step-list">
      <li
        v-for="(step, index) in steps"
        :id="`guidance-step-${index}`"
        :ref="(element) => { if (index === currentIndex) currentElement = element as HTMLElement }"
        :key="`${step.startDistance}-${index}`"
        :class="{ done: index < currentIndex, current: index === currentIndex }"
      >
        <span class="state-dot" aria-hidden="true"></span>
        <div>
          <strong>{{ step.instruction }}</strong>
          <small>{{ formatDistance(step.distance) }}</small>
        </div>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.guidance-panel { min-height: 0; margin: 10px 28px 0; border: 1px solid var(--border); border-radius: 14px; background: var(--surface); overflow: hidden; }
.banner { display: grid; grid-template-columns: 44px 1fr auto; align-items: center; gap: 10px; min-height: 68px; padding: 10px 12px; border-bottom: 1px solid var(--border); background: var(--accent-soft); }
.turn-icon { width: 44px; height: 44px; display: grid; place-items: center; border-radius: 12px; background: var(--accent); color: #fff; font-size: 24px; }
.distance { display: block; color: var(--accent); font-size: 13px; font-weight: 800; }.banner strong { display: block; font-size: 14px; line-height: 1.25; }
.voice-toggle { height: 36px; border: 1px solid var(--accent-border); border-radius: 9px; background: var(--surface); color: var(--text); font-size: 12px; font-weight: 800; cursor: pointer; }
.step-list { max-height: 170px; margin: 0; padding: 6px 10px; overflow-y: auto; list-style: none; }
.step-list li { display: grid; grid-template-columns: 16px 1fr; gap: 9px; align-items: start; padding: 8px 4px; border-radius: 8px; color: var(--muted); }
.step-list li.current { background: var(--accent-soft); color: var(--text); }.step-list li.done { opacity: 0.55; }
.state-dot { width: 9px; height: 9px; margin-top: 5px; border: 2px solid var(--muted); border-radius: 50%; }.current .state-dot { border-color: var(--accent); background: var(--accent); }.done .state-dot { border-color: var(--muted); background: var(--muted); }
.step-list strong { display: block; font-size: 13px; }.step-list small { display: block; margin-top: 2px; }
@media (max-width: 760px) { .guidance-panel { margin: 6px 16px 0; }.step-list { max-height: 92px; }.banner { min-height: 60px; }.voice-toggle { font-size: 11px; } }
</style>
