import { onBeforeUnmount, ref } from 'vue'

export function useNetworkStatus() {
  const isOffline = ref(!navigator.onLine)

  function updateStatus() {
    isOffline.value = !navigator.onLine
  }

  window.addEventListener('online', updateStatus)
  window.addEventListener('offline', updateStatus)

  onBeforeUnmount(() => {
    window.removeEventListener('online', updateStatus)
    window.removeEventListener('offline', updateStatus)
  })

  return { isOffline }
}
