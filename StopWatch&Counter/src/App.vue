<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import CountdownTimer from './CountdownTimer.vue'

type Mode = 'stopwatch' | 'countdown'

const mode = ref<Mode>('stopwatch')

// Stopwatch
const stopwatchElapsed = ref(0)
const stopwatchRunning = ref(false)
const laps = ref<number[]>([])
let stopwatchStartedAt = 0
let stopwatchInterval: ReturnType<typeof setInterval> | undefined

function updateStopwatch() {
  stopwatchElapsed.value = Date.now() - stopwatchStartedAt + stopwatchElapsed.value
}

function startStopwatch() {
  if (stopwatchRunning.value) return
  stopwatchRunning.value = true
  stopwatchStartedAt = Date.now()
  stopwatchInterval = setInterval(() => {
    stopwatchElapsed.value = stopwatchElapsed.value + (Date.now() - stopwatchStartedAt)
    stopwatchStartedAt = Date.now()
  }, 25)
}

function pauseStopwatch() {
  if (!stopwatchRunning.value) return
  stopwatchElapsed.value = stopwatchElapsed.value + (Date.now() - stopwatchStartedAt)
  stopwatchRunning.value = false
  if (stopwatchInterval) clearInterval(stopwatchInterval)
}

function resetStopwatch() {
  pauseStopwatch()
  stopwatchElapsed.value = 0
  laps.value = []
}

function addLap() {
  if (stopwatchRunning.value || stopwatchElapsed.value > 0) {
    laps.value.unshift(stopwatchElapsed.value)
  }
}

function formatStopwatch(ms: number) {
  const safeMs = Math.max(0, ms)
  const hundredths = Math.floor((safeMs % 1000) / 10)
  const totalSeconds = Math.floor(safeMs / 1000)
  const seconds = totalSeconds % 60
  const minutes = Math.floor(totalSeconds / 60) % 60
  const hours = Math.floor(totalSeconds / 3600)
  const base = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  return { base, fraction: String(hundredths).padStart(2, '0') }
}

const stopwatchDisplay = computed(() => formatStopwatch(stopwatchElapsed.value))

onUnmounted(() => {
  if (stopwatchInterval) clearInterval(stopwatchInterval)
})
</script>

<template>
  <main class="timer-app">
    <section class="timer-card" aria-label="Time tools">
      <header class="header">
        <div>
          <p class="eyebrow">TIMEKEEPER</p>
          <h1>{{ mode === 'stopwatch' ? 'Stopwatch' : 'Countdown' }}</h1>
        </div>
        <div class="tabs" role="tablist" aria-label="Timer mode">
          <button
            type="button"
            role="tab"
            :aria-selected="mode === 'stopwatch'"
            :class="{ active: mode === 'stopwatch' }"
            @click="mode = 'stopwatch'"
          >
            Stopwatch
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="mode === 'countdown'"
            :class="{ active: mode === 'countdown' }"
            @click="mode = 'countdown'"
          >
            Countdown
          </button>
        </div>
      </header>

      <div v-if="mode === 'stopwatch'" class="tool-panel stopwatch-panel">
        <div class="display" :class="{ running: stopwatchRunning }" aria-live="polite">
          <span>{{ stopwatchDisplay.base }}</span><small>.{{ stopwatchDisplay.fraction }}</small>
        </div>

        <div class="controls">
          <button
            v-if="!stopwatchRunning"
            class="primary"
            type="button"
            @click="startStopwatch"
          >
            <span class="play-icon">▶</span>{{ stopwatchElapsed > 0 ? 'Resume' : 'Start' }}
          </button>
          <button v-else class="primary pause" type="button" @click="pauseStopwatch">
            <span class="pause-icon">Ⅱ</span>Pause
          </button>
          <button class="secondary" type="button" :disabled="!stopwatchRunning && stopwatchElapsed === 0" @click="addLap">
            Lap
          </button>
          <button class="secondary" type="button" :disabled="stopwatchElapsed === 0" @click="resetStopwatch">
            Reset
          </button>
        </div>

        <div class="laps-section">
          <div class="section-heading">
            <h2>Lap times</h2>
            <span v-if="laps.length">{{ laps.length }} laps</span>
          </div>
          <div v-if="laps.length === 0" class="empty">
            <span class="empty-line"></span>
            <p>No laps recorded</p>
            <span class="empty-line"></span>
          </div>
          <ol v-else class="lap-list">
            <li v-for="(lap, index) in laps" :key="`${lap}-${index}`">
              <span>Lap {{ laps.length - index }}</span>
              <strong>{{ formatStopwatch(lap).base }}<small>.{{ formatStopwatch(lap).fraction }}</small></strong>
            </li>
          </ol>
        </div>
      </div>

      <div v-else class="tool-panel countdown-panel">
        <CountdownTimer />
      </div>
    </section>
  </main>
</template>

<style>
* { box-sizing: border-box; }
html, body, #app { min-width: 320px; min-height: 100%; margin: 0; }
body {
  font-family: Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  background: #e9e5dc;
  color: #171a1d;
}
button, input { font: inherit; }
button { cursor: pointer; }
</style>

<style scoped>
.timer-app {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 32px 20px;
  background:
    radial-gradient(circle at 15% 10%, rgba(255,255,255,.72), transparent 28%),
    linear-gradient(135deg, #eeece5 0%, #ded9ce 100%);
}
.timer-card {
  width: min(720px, 100%);
  min-height: 620px;
  background: rgba(250, 249, 245, .96);
  border: 1px solid rgba(35, 39, 42, .08);
  border-radius: 24px;
  box-shadow: 0 24px 70px rgba(67, 61, 48, .15);
  overflow: hidden;
}
.header {
  height: 112px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24px 32px;
  border-bottom: 1px solid #dfddd5;
}
.eyebrow { margin: 0 0 4px; font-size: 11px; letter-spacing: .22em; font-weight: 800; color: #9b3d2e; }
h1 { margin: 0; font-family: Georgia, "Times New Roman", serif; font-size: 34px; line-height: 1; font-weight: 600; }
.tabs { display: flex; gap: 4px; padding: 4px; background: #ebe8df; border-radius: 12px; }
.tabs button { border: 0; border-radius: 8px; padding: 10px 14px; background: transparent; color: #72736f; font-size: 13px; font-weight: 700; }
.tabs button.active { background: #fff; color: #1d2022; box-shadow: 0 2px 8px rgba(58,53,43,.1); }
.tool-panel { min-height: 507px; padding: 54px 64px 34px; }
.display { height: 142px; display: flex; align-items: flex-end; justify-content: center; font-family: "SFMono-Regular", Consolas, monospace; font-size: clamp(54px, 10vw, 82px); line-height: 1; letter-spacing: -.055em; font-variant-numeric: tabular-nums; color: #25282a; transition: color .2s; }
.display.running { color: #9b3d2e; }
.display span { line-height: 1; }
.display small { font-size: 28px; line-height: 1.15; letter-spacing: 0; color: #77796f; margin-left: 5px; }
.controls { display: flex; justify-content: center; gap: 10px; margin-top: 34px; }
.controls button { min-width: 112px; height: 48px; border-radius: 10px; border: 1px solid #d8d5cb; font-weight: 800; }
.controls .primary { background: #242729; color: white; border-color: #242729; }
.controls .primary.pause { background: #9b3d2e; border-color: #9b3d2e; }
.controls .secondary { background: #faf9f5; color: #44474a; }
.controls button:disabled { opacity: .42; cursor: not-allowed; }
.play-icon { display: inline-block; font-size: 11px; margin-right: 9px; }
.pause-icon { display: inline-block; font-size: 15px; margin-right: 8px; letter-spacing: -2px; }
.laps-section { margin-top: 44px; }
.section-heading { height: 34px; display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #dfddd5; }
.section-heading h2 { margin: 0; font-size: 12px; text-transform: uppercase; letter-spacing: .12em; color: #77796f; }
.section-heading span { font-size: 12px; color: #9a9a92; }
.empty { height: 82px; display: flex; align-items: center; justify-content: center; gap: 14px; color: #aaa99f; }
.empty p { margin: 0; font-size: 13px; }
.empty-line { width: 44px; height: 1px; background: #e1dfd6; }
.lap-list { max-height: 160px; margin: 0; padding: 0; list-style: none; overflow-y: auto; }
.lap-list li { height: 44px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #e8e5dc; font-size: 13px; }
.lap-list li span { color: #77796f; }
.lap-list strong { font-family: "SFMono-Regular", Consolas, monospace; font-size: 16px; font-variant-numeric: tabular-nums; }
.lap-list strong small { color: #77796f; }
.countdown-panel { padding-top: 44px; }
.countdown-display { align-items: center; height: 132px; font-size: clamp(76px, 13vw, 112px); letter-spacing: -.06em; }
.countdown-display.finished { color: #9b3d2e; }
.time-entry { display: flex; align-items: end; justify-content: center; gap: 12px; margin-top: 28px; }
.time-entry label { width: 118px; }
.time-entry label span { display: block; margin-bottom: 7px; text-align: center; font-size: 11px; text-transform: uppercase; letter-spacing: .12em; color: #77796f; font-weight: 800; }
.time-entry input { width: 118px; height: 58px; text-align: center; border: 1px solid #d7d4c9; border-radius: 10px; background: #fff; font-family: "SFMono-Regular", Consolas, monospace; font-size: 28px; outline: none; }
.time-entry input:focus { border-color: #9b3d2e; box-shadow: 0 0 0 3px rgba(155,61,46,.08); }
.time-entry input:disabled { background: #efede6; }
.colon { height: 58px; display: flex; align-items: center; font-size: 28px; color: #77796f; }
.presets { display: flex; justify-content: center; gap: 8px; margin-top: 18px; }
.presets button { height: 34px; padding: 0 12px; border: 1px solid #dddacf; border-radius: 18px; background: transparent; color: #656760; font-size: 12px; font-weight: 700; }
.presets button:hover { background: #efede6; }
.countdown-controls { margin-top: 28px; }
@media (max-width: 600px) {
  .timer-app { padding: 0; align-items: start; }
  .timer-card { min-height: 100vh; border-radius: 0; border-left: 0; border-right: 0; }
  .header { height: 136px; padding: 20px; align-items: flex-start; }
  .tabs { position: absolute; left: 20px; right: 20px; top: 78px; }
  .tabs button { flex: 1; }
  .tool-panel { padding: 44px 20px 24px; }
  .display { height: 120px; font-size: 54px; }
  .display small { font-size: 20px; }
  .controls button { min-width: 92px; }
  .countdown-display { height: 118px; font-size: 68px; }
  .time-entry label, .time-entry input { width: 104px; }
}
</style>
