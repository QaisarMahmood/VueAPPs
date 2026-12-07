import { ref } from 'vue'
import type { Place, RouteResult, TravelMode } from '../stores/navigation'
import { routingService } from '../services/routingService'

export function useNavigationApi() {
  const isLoadingRoute = ref(false)
  const error = ref('')

  async function searchPlaces(query: string): Promise<Place[]> {
    if (!navigator.onLine) throw new Error('You are offline. Search is unavailable until your connection returns.')
    const url = new URL('https://nominatim.openstreetmap.org/search')
    url.searchParams.set('q', query)
    url.searchParams.set('format', 'jsonv2')
    url.searchParams.set('limit', '6')
    url.searchParams.set('addressdetails', '1')
    const response = await fetch(url, { headers: { Accept: 'application/json' } })
    if (!response.ok) throw new Error('Place search is unavailable right now.')
    const data = await response.json()
    return data.map((item: { display_name: string; lat: string; lon: string }) => ({
      name: item.display_name,
      lat: Number(item.lat),
      lon: Number(item.lon),
    }))
  }

  async function reverseGeocode(lat: number, lon: number): Promise<Place> {
    try {
      const url = new URL('https://nominatim.openstreetmap.org/reverse')
      url.searchParams.set('lat', String(lat))
      url.searchParams.set('lon', String(lon))
      url.searchParams.set('format', 'jsonv2')
      const response = await fetch(url, { headers: { Accept: 'application/json' } })
      if (!response.ok) throw new Error()
      const data = await response.json()
      return { name: data.display_name || 'Selected location', lat, lon }
    } catch {
      return { name: 'Selected location', lat, lon }
    }
  }

  async function calculateRoute(origin: Place, destination: Place, mode: TravelMode): Promise<RouteResult> {
    if (!navigator.onLine) throw new Error('You are offline. Reconnect to calculate a route.')
    isLoadingRoute.value = true
    error.value = ''
    try {
      const route = await routingService(origin, destination, mode)
      return {
        coordinates: route.path,
        path: route.path,
        cumulativeDistances: route.cumulativeDistances,
        steps: route.steps,
        distance: route.distance,
        duration: route.duration,
      }
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Unable to calculate a route.'
      error.value = message
      throw cause
    } finally {
      isLoadingRoute.value = false
    }
  }

  return { isLoadingRoute, error, searchPlaces, reverseGeocode, calculateRoute }
}
