import { onBeforeUnmount, ref, watch, type Ref } from 'vue'
import type { RouteStep } from '../services/routingService'

export function useGuidanceVoice(
  steps: Ref<RouteStep[]>,
  distanceAlong: Ref<number>,
  arrived: Ref<boolean>,
) {
  const voiceEnabled = ref(localStorage.getItem('routely.voice') !== 'off')
  let announcedStep = -1
  let arrivalAnnounced = false

  function persist() {
    localStorage.setItem('routely.voice', voiceEnabled.value ? 'on' : 'off')
  }

  function toggle() {
    voiceEnabled.value = !voiceEnabled.value
    persist()
    if (!voiceEnabled.value && 'speechSynthesis' in window) window.speechSynthesis.cancel()
  }

  function speak(message: string) {
    if (!voiceEnabled.value || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(message)
    utterance.rate = 1
    utterance.pitch = 1
    window.speechSynthesis.speak(utterance)
  }

  watch([steps, distanceAlong, arrived], ([currentSteps, currentDistance, hasArrived]) => {
    const routeSteps = currentSteps as RouteStep[]
    const along = currentDistance as number

    if (hasArrived) {
      if (!arrivalAnnounced) {
        arrivalAnnounced = true
        speak('You have arrived at your destination.')
      }
      return
    }

    for (let index = routeSteps.length - 1; index >= 0; index -= 1) {
      const step = routeSteps[index]
      if (!step) continue
      const remaining = step.startDistance - along
      if (remaining <= 150 && remaining >= -25 && index !== announcedStep) {
        announcedStep = index
        const meters = Math.max(0, Math.round(remaining))
        speak(meters < 40 ? step.instruction : `In ${meters} meters, ${step.instruction}`)
        break
      }
    }
  }, { deep: true })

  function resetAnnouncements() {
    announcedStep = -1
    arrivalAnnounced = false
  }

  onBeforeUnmount(() => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()
  })

  return { voiceEnabled, toggle, speak, resetAnnouncements }
}
