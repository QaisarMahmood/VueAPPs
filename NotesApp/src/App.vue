<script setup>
import { computed, ref, watch } from 'vue'
import NoteCard from './components/NoteCard.vue'

const STORAGE_KEY = 'notes-app'

function loadNotes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const notes = ref(loadNotes())
const query = ref('')
const selectedId = ref(null)
const draft = ref({ title: '', body: '', color: 'amber', pinned: false })
const editing = ref(false)
const error = ref('')
const pendingDeleteId = ref(null)
const draggedId = ref(null)
const dragOverId = ref(null)
const dropPosition = ref('before')

watch(
  notes,
  (value) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
  },
  { deep: true },
)

const filteredNotes = computed(() => {
  const term = query.value.trim().toLowerCase()
  const sorted = [...notes.value].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1
    return 0
  })
  if (!term) return sorted
  return sorted.filter(
    (note) =>
      note.title.toLowerCase().includes(term)
      || (note.body ?? '').toLowerCase().includes(term)
      || (note.color ?? '').toLowerCase().includes(term),
  )
})

const selectedNote = computed(() => notes.value.find((note) => note.id === selectedId.value) ?? null)

function startNew() {
  editing.value = true
  selectedId.value = null
  pendingDeleteId.value = null
  error.value = ''
  draft.value = { title: '', body: '', color: 'amber', pinned: false }
}

function openNote(note) {
  editing.value = true
  selectedId.value = note.id
  pendingDeleteId.value = null
  error.value = ''
  draft.value = {
    title: note.title,
    body: note.body,
    color: note.color ?? 'amber',
    pinned: Boolean(note.pinned),
  }
}

function saveNote() {
  const title = draft.value.title.trim()
  const body = draft.value.body.trim()
  const color = draft.value.color
  const pinned = draft.value.pinned

  if (!title && !body) {
    error.value = 'Add a title or some text before saving.'
    return
  }

  const now = Date.now()
  error.value = ''

  if (!selectedId.value) {
    const note = {
      id: crypto.randomUUID(),
      title: title || 'Untitled',
      body,
      color,
      pinned,
      createdAt: now,
      updatedAt: now,
    }
    notes.value.push(note)
    selectedId.value = note.id
    draft.value.title = note.title
    return
  }

  const note = notes.value.find((item) => item.id === selectedId.value)
  if (!note) return
  note.title = title || 'Untitled'
  note.body = body
  note.color = color
  note.pinned = pinned
  note.updatedAt = now
  draft.value.title = note.title
}

function togglePin(note) {
  note.pinned = !note.pinned
  note.updatedAt = Date.now()

  if (selectedId.value === note.id) {
    draft.value.pinned = note.pinned
  }
}

function askDelete(id) {
  pendingDeleteId.value = id
}

function cancelDelete() {
  pendingDeleteId.value = null
}

function confirmDelete() {
  const id = pendingDeleteId.value
  if (!id) return
  notes.value = notes.value.filter((note) => note.id !== id)
  pendingDeleteId.value = null
  if (selectedId.value === id) {
    selectedId.value = null
    editing.value = false
    draft.value = { title: '', body: '', color: 'amber', pinned: false }
  }
}

function formatWhen(timestamp) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(timestamp)
}

function startDrag(event, id) {
  draggedId.value = id
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('text/plain', id)
}

function endDrag() {
  draggedId.value = null
  dragOverId.value = null
  dropPosition.value = 'before'
}

function dragOverNote(event, id) {
  event.preventDefault()

  if (!draggedId.value || draggedId.value === id) return

  const rect = event.currentTarget.getBoundingClientRect()
  dropPosition.value = event.clientY > rect.top + rect.height / 2 ? 'after' : 'before'
  dragOverId.value = id
}

function reorderNotes(targetId) {
  if (!draggedId.value || draggedId.value === targetId) return

  const fromIndex = notes.value.findIndex((note) => note.id === draggedId.value)
  const toIndex = notes.value.findIndex((note) => note.id === targetId)
  if (fromIndex === -1 || toIndex === -1) return

  const draggedNote = notes.value[fromIndex]
  const targetNote = notes.value[toIndex]

  if (Boolean(draggedNote.pinned) !== Boolean(targetNote.pinned)) return

  const reordered = [...notes.value]
  reordered.splice(fromIndex, 1)

  const targetIndex = reordered.findIndex((note) => note.id === targetId)
  const insertIndex = dropPosition.value === 'after' ? targetIndex + 1 : targetIndex
  reordered.splice(insertIndex, 0, draggedNote)
  notes.value = reordered
}
</script>

<template>
  <div class="app">
    <header class="top">
      <div>
        <p class="eyebrow">Notebook</p>
        <h1>Notes</h1>
      </div>
      <button class="primary" type="button" @click="startNew">New note</button>
    </header>

    <div class="layout">
      <aside class="sidebar">
        <label class="search">
          <span class="visually-hidden">Search notes</span>
          <input v-model="query" type="search" placeholder="Search notes" />
        </label>

        <p v-if="notes.length === 0" class="empty-list">No notes yet. Start with a new one.</p>
        <p v-else-if="filteredNotes.length === 0" class="empty-list">No notes match that search.</p>

        <ul v-else class="note-list">
          <li
            v-for="note in filteredNotes"
            :key="note.id"
            draggable="true"
            :class="{
              dragging: draggedId === note.id,
              'drop-before': dragOverId === note.id && dropPosition === 'before',
              'drop-after': dragOverId === note.id && dropPosition === 'after',
            }"
            @dragstart="startDrag($event, note.id)"
            @dragend="endDrag"
            @dragover="dragOverNote($event, note.id)"
            @drop="reorderNotes(note.id); endDrag()"
          >
            <NoteCard
              :note="note"
              :active="note.id === selectedId"
              :format-when="formatWhen"
              @open="openNote"
              @toggle-pin="togglePin(note)"
            />
          </li>
        </ul>
      </aside>

      <main class="editor">
        <form v-if="editing" class="editor-form" @submit.prevent="saveNote">
          <label>
            Title
            <input v-model="draft.title" type="text" maxlength="120" placeholder="Note title" />
          </label>
          <div class="color-picker">
            <span class="color-label">Color</span>
            <label class="color-option amber" title="Amber">
              <input v-model="draft.color" type="radio" value="amber" aria-label="Amber" />
            </label>
            <label class="color-option red" title="Red">
              <input v-model="draft.color" type="radio" value="red" aria-label="Red" />
            </label>
            <label class="color-option green" title="Green">
              <input v-model="draft.color" type="radio" value="green" aria-label="Green" />
            </label>
            <label class="color-option blue" title="Blue">
              <input v-model="draft.color" type="radio" value="blue" aria-label="Blue" />
            </label>
            <label class="color-option purple" title="Purple">
              <input v-model="draft.color" type="radio" value="purple" aria-label="Purple" />
            </label>
          </div>
          <label class="body-label">
            Note
            <textarea v-model="draft.body" rows="12" placeholder="Write something…"></textarea>
          </label>
          <label class="pin-option">
            <input v-model="draft.pinned" type="checkbox" />
            Pin to top
          </label>
          <p v-if="error" class="error" role="alert">{{ error }}</p>
          <p v-else-if="selectedNote" class="meta">Updated {{ formatWhen(selectedNote.updatedAt) }}</p>
          <div class="actions">
            <button class="primary" type="submit">Save</button>
            <button
              v-if="selectedId"
              class="danger"
              type="button"
              @click="askDelete(selectedId)"
            >
              Delete
            </button>
          </div>
        </form>

        <div v-else class="placeholder">
          <h2>Your notes stay in this browser</h2>
          <p>Write a title and a body, then search, edit, or delete them later.</p>
          <button class="primary" type="button" @click="startNew">Write a note</button>
        </div>
      </main>
    </div>

    <div v-if="pendingDeleteId" class="dialog-backdrop" @click.self="cancelDelete">
      <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="delete-title">
        <h2 id="delete-title">Delete this note?</h2>
        <p>This removes it from this browser. You can’t undo it.</p>
        <div class="actions">
          <button class="ghost" type="button" @click="cancelDelete">Cancel</button>
          <button class="danger" type="button" @click="confirmDelete">Delete</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style>
:root {
  color-scheme: light;
  --paper: #f3ecdf;
  --ink: #1e1a16;
  --muted: #6f655b;
  --line: #e2d6c4;
  --card: #fffdf8;
  --accent: #b5522a;
  --accent-ink: #fff8f3;
  --danger: #8d2f2f;
  --shadow: 0 18px 40px rgba(62, 42, 22, 0.08);
  font-family: 'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-height: 100vh;
  background:
    radial-gradient(circle at top left, rgba(181, 82, 42, 0.12), transparent 28%),
    var(--paper);
  color: var(--ink);
}

button,
input,
textarea {
  font: inherit;
}

button {
  cursor: pointer;
}

.app {
  max-width: 1080px;
  margin: 0 auto;
  padding: 32px 20px 48px;
}

.top {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
}

.eyebrow {
  margin: 0 0 4px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  font-size: 12px;
  color: var(--accent);
  font-family: 'Avenir Next', 'Segoe UI', sans-serif;
}

h1,
h2 {
  margin: 0;
  font-weight: 600;
}

h1 {
  font-size: 44px;
  line-height: 1;
}

.layout {
  display: grid;
  grid-template-columns: minmax(240px, 320px) 1fr;
  gap: 20px;
  align-items: start;
}

.sidebar,
.editor,
.dialog {
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 18px;
  box-shadow: var(--shadow);
}

.sidebar {
  padding: 14px;
}

.search input,
.editor-form input,
.editor-form textarea,
.editor-form select {
  width: 100%;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: #fff;
  color: var(--ink);
  padding: 12px 14px;
}

.search input:focus,
.editor-form input:focus,
.editor-form textarea:focus,
.editor-form select:focus {
  outline: 2px solid rgba(181, 82, 42, 0.35);
  border-color: var(--accent);
}

.note-list {
  list-style: none;
  margin: 12px 0 0;
  padding: 0;
  display: grid;
  gap: 8px;
  max-height: 68vh;
  overflow: auto;
}

.note-list li {
  cursor: grab;
  transition: opacity 120ms ease, transform 120ms ease;
}

.note-list li.dragging {
  cursor: grabbing;
  opacity: 0.45;
  transform: scale(0.98);
}

.note-list li.drop-before {
  border-top: 3px solid var(--accent);
}

.note-list li.drop-after {
  border-bottom: 3px solid var(--accent);
}

.meta,
.empty-list {
  font-family: 'Avenir Next', 'Segoe UI', sans-serif;
  font-size: 12px;
}

.editor {
  min-height: 460px;
  padding: 22px;
}

.editor-form,
.placeholder {
  display: grid;
  gap: 14px;
}

.editor-form label {
  display: grid;
  gap: 6px;
  font-family: 'Avenir Next', 'Segoe UI', sans-serif;
  font-size: 13px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--muted);
}

.editor-form textarea {
  min-height: 260px;
  resize: vertical;
  text-transform: none;
  letter-spacing: 0;
  font-family: 'Iowan Old Style', Palatino, Georgia, serif;
  font-size: 18px;
  line-height: 1.5;
  color: var(--ink);
}

.editor-form input {
  text-transform: none;
  letter-spacing: 0;
  font-size: 22px;
  color: var(--ink);
}

.editor-form .pin-option {
  display: flex;
  align-items: center;
  gap: 8px;
  text-transform: none;
  letter-spacing: 0;
}

.editor-form .pin-option input {
  width: 18px;
  height: 18px;
  accent-color: var(--accent);
}

.editor-form .color-picker {
  height: 18px;
  padding: 0;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 18px;
}

.editor-form .color-picker .color-label {
  height: 18px;
  margin: 0 4px 0 0;
  display: flex;
  align-items: center;
  color: var(--muted);
  font-family: 'Avenir Next', 'Segoe UI', sans-serif;
  font-size: 12px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.editor-form .color-option {
  width: 14px;
  height: 14px;
  display: block;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 50%;
}

.editor-form .color-option input {
  appearance: none;
  width: 12px;
  height: 12px;
  display: block;
  margin: 1px;
  border: 1px solid #fff;
  border-radius: 50%;
  box-shadow: 0 0 0 1px rgba(62, 42, 22, 0.18);
}

.editor-form .color-option input:checked {
  box-shadow: 0 0 0 2px currentColor;
}

.editor-form .color-option.amber input { background: #d97706; color: #d97706; }
.editor-form .color-option.red input { background: #dc2626; color: #dc2626; }
.editor-form .color-option.green input { background: #16a34a; color: #16a34a; }
.editor-form .color-option.blue input { background: #2563eb; color: #2563eb; }
.editor-form .color-option.purple input { background: #9333ea; color: #9333ea; }

.placeholder {
  min-height: 380px;
  align-content: center;
  justify-items: start;
}

.placeholder h2 {
  font-size: 32px;
}

.actions {
  display: flex;
  gap: 10px;
}

.primary,
.danger,
.ghost {
  border-radius: 999px;
  padding: 10px 16px;
  border: 1px solid transparent;
  font-family: 'Avenir Next', 'Segoe UI', sans-serif;
}

.primary {
  background: var(--accent);
  color: var(--accent-ink);
}

.danger {
  background: transparent;
  color: var(--danger);
  border-color: #e4c4c4;
}

.ghost {
  background: transparent;
  border-color: var(--line);
  color: var(--ink);
}

.error {
  margin: 0;
  color: var(--danger);
  font-family: 'Avenir Next', 'Segoe UI', sans-serif;
}

.dialog-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(30, 26, 22, 0.35);
  display: grid;
  place-items: center;
  padding: 20px;
}

.dialog {
  width: min(420px, 100%);
  padding: 22px;
  display: grid;
  gap: 12px;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  border: 0;
}

@media (max-width: 900px) {
  .app {
    max-width: 760px;
  }

  .layout {
    grid-template-columns: 260px minmax(0, 1fr);
  }

  .note-list {
    max-height: 62vh;
  }

  .editor {
    min-height: 420px;
  }
}

@media (max-width: 680px) {
  body {
    min-height: 100dvh;
  }

  .app {
    min-height: 100dvh;
    padding:
      max(16px, env(safe-area-inset-top))
      max(12px, env(safe-area-inset-right))
      max(20px, env(safe-area-inset-bottom))
      max(12px, env(safe-area-inset-left));
  }

  .top {
    align-items: center;
    margin-bottom: 16px;
  }

  h1 {
    font-size: clamp(34px, 11vw, 42px);
  }

  .layout {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .sidebar,
  .editor,
  .dialog {
    border-radius: 14px;
  }

  .sidebar {
    padding: 10px;
  }

  .search input {
    min-height: 44px;
  }

  .note-list {
    max-height: 220px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .note-list li {
    min-width: 0;
  }

  .note-card {
    min-height: 118px;
  }

  .editor {
    min-height: 0;
    padding: 16px;
  }

  .editor-form {
    gap: 12px;
  }

  .editor-form input {
    min-height: 44px;
    font-size: 18px;
  }

  .editor-form textarea {
    min-height: min(38dvh, 280px);
    font-size: 16px;
  }

  .editor-form .color-picker {
    height: 44px;
  }

  .editor-form .color-option {
    width: 22px;
    height: 22px;
  }

  .editor-form .color-option input {
    width: 18px;
    height: 18px;
  }

  .primary,
  .danger,
  .ghost,
  .pin-button {
    min-height: 44px;
  }

  .placeholder {
    min-height: 300px;
  }

  .placeholder h2 {
    font-size: clamp(24px, 8vw, 32px);
  }

  .actions {
    flex-wrap: wrap;
  }

  .actions button {
    flex: 1 1 120px;
  }
}

@media (max-width: 420px) {
  .top {
    gap: 10px;
  }

  .eyebrow {
    font-size: 10px;
  }

  .top .primary {
    padding-inline: 12px;
  }

  .note-list {
    grid-template-columns: 1fr;
    max-height: 190px;
  }

  .note-card {
    min-height: 100px;
  }

  .editor-form .color-picker {
    gap: 12px;
  }

  .editor-form .color-label {
    margin-right: 0;
  }

  .dialog-backdrop {
    align-items: end;
  }

  .dialog {
    width: 100%;
  }
}

@media (max-height: 600px) and (orientation: landscape) {
  .app {
    padding-top: 12px;
  }

  .top {
    margin-bottom: 12px;
  }

  .layout {
    grid-template-columns: minmax(220px, 35%) minmax(0, 1fr);
  }

  .note-list {
    max-height: calc(100dvh - 180px);
  }

  .editor {
    max-height: calc(100dvh - 110px);
    overflow-y: auto;
  }

  .editor-form textarea {
    min-height: 180px;
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    transition: none !important;
  }
}
</style>
