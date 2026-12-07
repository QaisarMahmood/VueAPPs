import { onBeforeUnmount, ref } from 'vue'
import type { Place } from '../stores/navigation'
import { useNavigationApi } from './useNavigationApi'

export function usePlaceSearch() {
  const results = ref<Place[]>([])
  const isSearching = ref(false)
  const error = ref('')
  let timer: ReturnType<typeof setTimeout> | undefined
  const api = useNavigationApi()

  function search(query: string) {
    clearTimeout(timer)
    results.value = []
    error.value = ''
    if (query.trim().length < 3) return

    timer = setTimeout(async () => {
      isSearching.value = true
      try {
        results.value = await api.searchPlaces(query.trim())
      } catch (cause) {
        error.value = cause instanceof Error ? cause.message : 'Place search failed.'
      } finally {
        isSearching.value = false
      }
    }, 320)
  }

  function clear() {
    clearTimeout(timer)
    results.value = []
    error.value = ''
  }

  onBeforeUnmount(() => clearTimeout(timer))

  return { results, isSearching, error, search, clear }
}
