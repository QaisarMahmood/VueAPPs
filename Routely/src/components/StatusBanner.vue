<script setup lang="ts">
defineProps<{ message: string }>()
const emit = defineEmits<{ dismiss: [] }>()
</script>

<template>
  <div v-if="message" class="status-banner" role="alert">
    <span>{{ message }}</span>
    <button type="button" aria-label="Dismiss message" @click="emit('dismiss')">×</button>
  </div>
</template>

<style scoped>
.status-banner { display: flex; align-items: flex-start; gap: 10px; margin: 10px 28px 0; padding: 10px 12px; border: 1px solid var(--warning-border); border-radius: 10px; background: var(--warning); color: var(--warning-text); font-size: 13px; }
button { margin-left: auto; border: 0; background: transparent; color: inherit; cursor: pointer; font-size: 18px; line-height: 1; }
@media (max-width: 760px) { .status-banner { margin: 6px 16px 0; } }
</style>
