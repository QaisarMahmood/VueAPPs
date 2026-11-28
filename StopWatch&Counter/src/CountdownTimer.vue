<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'

const countdownMinutes = ref(5)
const countdownSeconds = ref(0)
const countdownRemaining = ref(5 * 60 * 1000)
const countdownRunning = ref(false)
const countdownFinished = ref(false)
let countdownEndTime = 0
let countdownInterval: ReturnType<typeof setInterval> | undefined

function formatCountdown(ms: number) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

const countdownDisplay = computed(() => formatCountdown(countdownRemaining.value))

function normalizeInputs() {
  const minutes = Math.max(0, Math.min(999, Number(countdownMinutes.value) || 0))
  const seconds = Math.max(0, Math.min(59, Number(countdownSeconds.value) || 0))
  countdownMinutes.value = minutes
  countdownSeconds.value = seconds
  return (minutes * 60 + seconds) * 1000
}

function playAlarm() {
  try {
    const AudioContextClass = window.AudioContext
      ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const context = new AudioContextClass()
    const start = context.currentTime

    ;[0, 0.25, 0.5].forEach((offset) => {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(880, start + offset)
      gain.gain.setValueAtTime(0.0001, start + offset)
      gain.gain.exponentialRampToValueAtTime(0.28, start + offset + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + 0.18)
      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.start(start + offset)
      oscillator.stop(start + offset + 0.2)
    })

    window.setTimeout(() => void context.close(), 1000)
  } catch {
    // The visual alert below still works if Web Audio is unavailable.
  }
}

function finishCountdown() {
  countdownRunning.value = false
  countdownFinished.value = true
  countdownRemaining.value = 0
  if (countdownInterval) clearInterval(countdownInterval)
  playAlarm()
  window.alert('Time’s up!')
}

function countdownTick() {
  countdownRemaining.value = Math.max(0, countdownEndTime - Date.now())
  if (countdownRemaining.value === 0) finishCountdown()
}

function startCountdown() {
  if (countdownRunning.value) return

  if (countdownRemaining.value <= 0 || countdownFinished.value) {
    countdownRemaining.value = normalizeInputs()
  }
  if (countdownRemaining.value <= 0) return

  countdownFinished.value = false
  countdownRunning.value = true
  countdownEndTime = Date.now() + countdownRemaining.value
  countdownInterval = setInterval(countdownTick, 100)
}

function pauseCountdown() {
  if (!countdownRunning.value) return
  countdownRemaining.value = Math.max(0, countdownEndTime - Date.now())
  countdownRunning.value = false
  if (countdownInterval) clearInterval(countdownInterval)
}

function resetCountdown() {
  if (countdownInterval) clearInterval(countdownInterval)
  countdownRunning.value = false
  countdownFinished.value = false
  countdownRemaining.value = normalizeInputs()
}

function setPreset(minutes: number) {
  if (countdownRunning.value) pauseCountdown()
  countdownMinutes.value = minutes
  countdownSeconds.value = 0
  countdownFinished.value = false
  countdownRemaining.value = minutes * 60 * 1000
}

onUnmounted(() => {
  if (countdownInterval) clearInterval(countdownInterval)
})
</script>

<template>
  <div class="tool-panel countdown-panel">
    <div class="display countdown-display" :class="{ running: countdownRunning, finished: countdownFinished }" aria-live="polite">
      {{ countdownDisplay }}
    </div>

    <div class="time-entry">
      <label>
        <span>Minutes</span>
        <input v-model.number="countdownMinutes" type="number" min="0" max="999" :disabled="countdownRunning" @change="resetCountdown" />
      </label>
      <span class="colon">:</span>
      <label>
        <span>Seconds</span>
        <input v-model.number="countdownSeconds" type="number" min="0" max="59" :disabled="countdownRunning" @change="resetCountdown" />
      </label>
    </div>

    <div class="presets" aria-label="Countdown presets">
      <button type="button" @click="setPreset(1)">1 min</button>
      <button type="button" @click="setPreset(5)">5 min</button>
      <button type="button" @click="setPreset(10)">10 min</button>
      <button type="button" class="pomodoro-work" @click="setPreset(25)">Work 25</button>
      <button type="button" class="pomodoro-break" @click="setPreset(5)">Break 5</button>
    </div>

    <div class="controls countdown-controls">
      <button v-if="!countdownRunning" class="primary" type="button" :disabled="countdownRemaining <= 0" @click="startCountdown">
        <span class="play-icon">▶</span>{{ countdownFinished ? 'Restart' : 'Start' }}
      </button>
      <button v-else class="primary pause" type="button" @click="pauseCountdown">
        <span class="pause-icon">Ⅱ</span>Pause
      </button>
      <button class="secondary" type="button" @click="resetCountdown">Reset</button>
    </div>
  </div>
</template>

<style scoped>
.tool-panel { min-height: 507px; padding: 54px 64px 34px; }
.display { height: 142px; display: flex; align-items: flex-end; justify-content: center; font-family: "SFMono-Regular", Consolas, monospace; font-size: clamp(54px, 10vw, 82px); line-height: 1; letter-spacing: -.055em; font-variant-numeric: tabular-nums; color: #25282a; transition: color .2s; }
.display.running { color: #9b3d2e; }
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
.presets { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 18px; }
.presets button { height: 34px; padding: 0 12px; border: 1px solid #dddacf; border-radius: 18px; background: transparent; color: #656760; font-size: 12px; font-weight: 700; }
.presets button:hover { background: #efede6; }
.presets .pomodoro-work { border-color: #b94a38; color: #9b3d2e; }
.presets .pomodoro-break { border-color: #73806b; color: #59634f; }
.controls { display: flex; justify-content: center; gap: 10px; margin-top: 34px; }
.controls button { min-width: 112px; height: 48px; border-radius: 10px; border: 1px solid #d8d5cb; font-weight: 800; }
.controls .primary { background: #242729; color: white; border-color: #242729; }
.controls .primary.pause { background: #9b3d2e; border-color: #9b3d2e; }
.controls .secondary { background: #faf9f5; color: #44474a; }
.controls button:disabled { opacity: .42; cursor: not-allowed; }
.play-icon { display: inline-block; font-size: 11px; margin-right: 9px; }
.pause-icon { display: inline-block; font-size: 15px; margin-right: 8px; letter-spacing: -2px; }
.countdown-controls { margin-top: 28px; }
@media (max-width: 600px) {
  .tool-panel { padding: 44px 20px 24px; }
  .countdown-display { height: 118px; font-size: 68px; }
  .time-entry label, .time-entry input { width: 104px; }
}
</style>
