<script setup>
const props = defineProps({
  note: {
    type: Object,
    required: true,
  },
  active: {
    type: Boolean,
    default: false,
  },
  formatWhen: {
    type: Function,
    required: true,
  },
})

const emit = defineEmits(['open', 'toggle-pin'])

function openCard() {
  emit('open', props.note)
}

function togglePin() {
  emit('toggle-pin', props.note)
}
</script>

<template>
  <article class="note-card" :class="[active ? 'active' : '', `tag-${note.color || 'amber'}`]">
    <button class="open-card" type="button" @click="openCard">
      <span class="note-title">
        <span v-if="note.pinned" class="pin-mark">📌</span>
        {{ note.title }}
      </span>
      <span class="note-preview">{{ note.body || 'No text yet' }}</span>
      <span class="note-time">{{ formatWhen(note.updatedAt) }}</span>
    </button>
    <button
      class="pin-button"
      :class="{ pinned: note.pinned }"
      type="button"
      :aria-label="note.pinned ? 'Unpin note' : 'Pin note'"
      @click="togglePin"
    >
      {{ note.pinned ? 'Pinned' : 'Pin' }}
    </button>
  </article>
</template>

<style scoped>
.note-card {
  position: relative;
  width: 100%;
  border: 1px solid transparent;
  border-left-width: 5px;
  background: transparent;
  border-radius: 14px;
  padding: 12px;
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 4px;
}

.note-card:hover,
.note-card.active {
  background: #f8f1e6;
  border-color: var(--line);
}

.note-card.tag-amber { border-left-color: #d97706; }
.note-card.tag-red { border-left-color: #dc2626; }
.note-card.tag-green { border-left-color: #16a34a; }
.note-card.tag-blue { border-left-color: #2563eb; }
.note-card.tag-purple { border-left-color: #9333ea; }

.open-card {
  min-width: 0;
  text-align: left;
  background: none;
  border: none;
  padding: 0;
  display: grid;
  gap: 4px;
}

.note-title {
  font-weight: 650;
}

.pin-mark {
  margin-right: 4px;
}

.note-preview {
  color: var(--muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-family: 'Avenir Next', 'Segoe UI', sans-serif;
  font-size: 14px;
}

.note-time {
  color: var(--muted);
  font-family: 'Avenir Next', 'Segoe UI', sans-serif;
  font-size: 12px;
}

.pin-button {
  align-self: start;
  background: none;
  border: 1px solid var(--line);
  border-radius: 999px;
  cursor: pointer;
  padding: 4px 8px;
  color: var(--muted);
  font-size: 11px;
  font-weight: 650;
}

.pin-button.pinned {
  color: var(--accent);
  border-color: var(--accent);
}
</style>
