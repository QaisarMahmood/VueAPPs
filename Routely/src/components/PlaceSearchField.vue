<script setup lang="ts">
import type { Place } from '../stores/navigation'

defineProps<{ modelValue: string; id: string; label: string; placeholder: string; results: Place[]; error: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: string]; search: [value: string]; select: [place: Place]; clear: [] }>()

function onInput(event: Event) {
  const value = (event.target as HTMLInputElement).value
  emit('update:modelValue', value)
  emit('search', value)
}

function clear() {
  emit('update:modelValue', '')
  emit('search', '')
  emit('clear')
}
</script>

<template>
  <div class="field-wrap">
    <label class="sr-only" :for="id">{{ label }}</label>
    <input :id="id" :value="modelValue" :placeholder="placeholder" :aria-label="label" @input="onInput" />
    <button v-if="modelValue" class="clear-button" type="button" :aria-label="`Clear ${label.toLowerCase()}`" @click="clear">×</button>
    <div v-if="results.length" class="suggestions" role="listbox">
      <button v-for="place in results" :key="place.name" type="button" role="option" @click="emit('select', place)">
        <span>{{ place.name }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.field-wrap { position: relative; }
input { width: 100%; height: 52px; border: 1px solid var(--border); border-radius: 12px; outline: none; background: var(--field); padding: 0 38px 0 14px; color: var(--text); font-size: 14px; }
input:focus { border-color: var(--accent); box-shadow: 0 0 0 3px var(--focus); }
.clear-button { position: absolute; right: 10px; top: 12px; width: 28px; height: 28px; border: 0; border-radius: 50%; background: transparent; color: var(--muted); font-size: 20px; cursor: pointer; }
.suggestions { position: absolute; z-index: 1000; top: 58px; left: 0; right: 0; max-height: 210px; overflow-y: auto; border: 1px solid var(--border); border-radius: 12px; background: var(--surface); box-shadow: 0 12px 30px rgba(35, 38, 48, 0.14); }
.suggestions button { width: 100%; min-height: 48px; padding: 8px 12px; border: 0; border-bottom: 1px solid var(--border); background: var(--surface); text-align: left; color: var(--text); cursor: pointer; }
.suggestions button:hover, .suggestions button:focus-visible { background: var(--accent-soft); }
.suggestions span { display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
@media (max-width: 760px) { input { height: 44px; } .clear-button { top: 8px; } }
</style>
