<script setup lang="ts">
defineProps<{ updateAvailable: boolean }>()
const emit = defineEmits<{ reload: [] }>()
</script>

<template>
  <div v-if="updateAvailable" class="update-toast" role="status" aria-live="polite">
    <span>Update available</span>
    <button type="button" @click="emit('reload')">Reload</button>
  </div>
</template>

<style scoped>
.update-toast { position: fixed; z-index: 2000; right: 16px; bottom: 16px; display: flex; align-items: center; gap: 14px; padding: 12px 12px 12px 16px; border: 1px solid var(--accent-border); border-radius: 12px; background: var(--surface); color: var(--text); box-shadow: 0 10px 30px rgba(30, 32, 42, 0.18); }
button { height: 36px; padding: 0 12px; border: 0; border-radius: 8px; background: var(--accent); color: #fff; font-weight: 800; cursor: pointer; }
@media (max-width: 760px) { .update-toast { left: 16px; justify-content: space-between; } }
</style>
