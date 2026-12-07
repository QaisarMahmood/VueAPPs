import { onBeforeUnmount, ref } from 'vue'

export type TrafficStatus = 'smooth' | 'slow' | 'heavy'

export function useTraffic(onLayerChange?: (enabled: boolean, key?: string) => void) {
  const key = (import.meta.env.VITE_TOMTOM_KEY as string | undefined)?.trim() || ''
  const enabled = ref(false)
  const hasKey = ref(Boolean(key))
  let refreshTimer: ReturnType<typeof setInterval> | undefined

  function applyLayer() {
    onLayerChange?.(enabled.value && hasKey.value, hasKey.value ? key : undefined)
  }

  function toggle() {
    enabled.value = !enabled.value
    applyLayer()
    if (enabled.value && hasKey.value) startRefresh()
    else stopRefresh()
  }

  function startRefresh() {
    stopRefresh()
    refreshTimer = setInterval(() => {
      if (enabled.value) applyLayer()
    }, 2 * 60 * 1000)
  }

  function stopRefresh() {
    if (refreshTimer) clearInterval(refreshTimer)
    refreshTimer = undefined
  }

  if (enabled.value) startRefresh()

  onBeforeUnmount(() => {
    stopRefresh()
    onLayerChange?.(false)
  })

  return { enabled, hasKey, toggle, startRefresh, stopRefresh }
}

export function trafficStatusForChunk(index: number): TrafficStatus {
  if (index % 3 === 1) return 'slow'
  if (index % 3 === 2) return 'heavy'
  return 'smooth'
}
