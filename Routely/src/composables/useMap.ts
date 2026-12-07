import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import L from 'leaflet'
import markerIconUrl from 'leaflet/dist/images/marker-icon.png'
import markerIconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png'
import markerShadowUrl from 'leaflet/dist/images/marker-shadow.png'

export type LatLngTuple = [number, number]

L.Icon.Default.mergeOptions({
  iconUrl: markerIconUrl,
  iconRetinaUrl: markerIconRetinaUrl,
  shadowUrl: markerShadowUrl,
})

export interface MapController {
  setView: (center: LatLngTuple, zoom: number) => void
  panTo: (center: LatLngTuple, options?: L.PanOptions) => void
  fitBounds: (bounds: L.LatLngBoundsExpression, options?: L.FitBoundsOptions) => void
  addMarker: (position: LatLngTuple, options?: L.MarkerOptions) => L.Marker
  addPolyline: (coordinates: LatLngTuple[], options?: L.PolylineOptions) => L.Polyline
  setTrafficEnabled: (enabled: boolean, key?: string) => void
  invalidateSize: () => void
  destroy: () => void
}

export function createMapController(
  element: HTMLElement,
  leaflet: typeof L = L,
  onMapClick?: (lat: number, lng: number) => void,
): MapController {
  const map = leaflet.map(element, { zoomControl: false, attributionControl: true }).setView([51.5074, -0.1278], 12)

  leaflet.control.zoom({ position: 'bottomright' }).addTo(map)
  leaflet.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  }).addTo(map)

  let trafficLayer: L.TileLayer | null = null

  const setTrafficEnabled = (enabled: boolean, key?: string) => {
    trafficLayer?.remove()
    trafficLayer = null
    if (!enabled || !key) return

    trafficLayer = leaflet.tileLayer(
      `https://api.tomtom.com/traffic/map/4/tile/flow/relative/{z}/{x}/{y}.png?key=${key}&refresh=${Date.now()}`,
      { attribution: '&copy; TomTom', opacity: 0.58, maxZoom: 22 },
    ).addTo(map)
  }

  if (onMapClick) {
    map.on('click', (event: L.LeafletMouseEvent) => onMapClick(event.latlng.lat, event.latlng.lng))
  }

  return {
    setView: (center, zoom) => map.setView(center, zoom),
    panTo: (center, options) => map.panTo(center, options),
    fitBounds: (bounds, options) => map.fitBounds(bounds, options),
    addMarker: (position, options) => leaflet.marker(position, options).addTo(map),
    addPolyline: (coordinates, options) => leaflet.polyline(coordinates, options).addTo(map),
    setTrafficEnabled,
    invalidateSize: () => map.invalidateSize({ pan: false }),
    destroy: () => map.remove(),
  }
}

export function useMap(onMapClick?: (lat: number, lng: number) => void) {
  const mapElement = ref<HTMLDivElement | null>(null)
  let controller: MapController | null = null
  let resizeObserver: ResizeObserver | null = null
  let resizeFrame = 0

  function invalidateSize() {
    if (resizeFrame) cancelAnimationFrame(resizeFrame)
    resizeFrame = requestAnimationFrame(() => {
      controller?.invalidateSize()
      resizeFrame = 0
    })
  }

  function setView(center: LatLngTuple, zoom: number) {
    controller?.setView(center, zoom)
  }

  function panTo(center: LatLngTuple, options?: L.PanOptions) {
    controller?.panTo(center, options)
  }

  function fitBounds(bounds: L.LatLngBoundsExpression, options?: L.FitBoundsOptions) {
    controller?.fitBounds(bounds, options)
  }

  function addMarker(position: LatLngTuple, options?: L.MarkerOptions) {
    return controller?.addMarker(position, options)
  }

  function addPolyline(coordinates: LatLngTuple[], options?: L.PolylineOptions) {
    return controller?.addPolyline(coordinates, options)
  }

  function setTrafficEnabled(enabled: boolean, key?: string) {
    controller?.setTrafficEnabled(enabled, key)
  }

  onMounted(async () => {
    await nextTick()
    if (!mapElement.value) return

    controller = createMapController(mapElement.value, L, onMapClick)

    resizeObserver = new ResizeObserver(() => invalidateSize())
    resizeObserver.observe(mapElement.value)
    if (mapElement.value.parentElement) resizeObserver.observe(mapElement.value.parentElement)
    window.addEventListener('resize', invalidateSize)
    invalidateSize()
  })

  onBeforeUnmount(() => {
    if (resizeFrame) cancelAnimationFrame(resizeFrame)
    resizeObserver?.disconnect()
    resizeObserver = null
    window.removeEventListener('resize', invalidateSize)
    controller?.destroy()
    controller = null
  })

  return { mapElement, setView, panTo, fitBounds, addMarker, addPolyline, setTrafficEnabled, invalidateSize }
}
