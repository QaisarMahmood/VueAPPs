import { nextTick, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'
import L from 'leaflet'
import type { Place, RouteResult } from '../stores/navigation'

export function useLeafletMap(
  origin: Ref<Place | null>,
  destination: Ref<Place | null>,
  route: Ref<RouteResult | null>,
  onMapClick: (lat: number, lng: number) => void,
) {
  const mapElement = ref<HTMLDivElement | null>(null)
  let map: L.Map | null = null
  let routeLayer: L.Polyline | null = null
  let markerLayer: L.LayerGroup | null = null

  function setMarkers() {
    if (!map) return
    markerLayer?.clearLayers()
    markerLayer = L.layerGroup()
    if (origin.value) {
      L.circleMarker([origin.value.lat, origin.value.lon], { radius: 8, color: '#ffffff', weight: 3, fillColor: '#1e88e5', fillOpacity: 1 }).addTo(markerLayer)
    }
    if (destination.value) {
      L.circleMarker([destination.value.lat, destination.value.lon], { radius: 9, color: '#ffffff', weight: 3, fillColor: '#ef5b5b', fillOpacity: 1 }).addTo(markerLayer)
    }
    markerLayer.addTo(map)
  }

  function drawRoute() {
    if (!map) return
    routeLayer?.remove()
    routeLayer = null
    if (!route.value?.coordinates.length) {
      setMarkers()
      return
    }
    routeLayer = L.polyline(route.value.coordinates, { color: '#7c5cff', weight: 7, opacity: 0.95, lineCap: 'round', lineJoin: 'round' }).addTo(map)
    setMarkers()
    map.fitBounds(routeLayer.getBounds(), { padding: [55, 55], maxZoom: 15 })
  }

  function locate(lat: number, lon: number) {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    map?.[reducedMotion ? 'setView' : 'flyTo']([lat, lon], 15, reducedMotion ? undefined : { duration: 0.8 })
  }

  onMounted(async () => {
    await nextTick()
    if (!mapElement.value) return
    map = L.map(mapElement.value, { zoomControl: false, attributionControl: true }).setView([51.5074, -0.1278], 12)
    L.control.zoom({ position: 'bottomright' }).addTo(map)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map)

    const tomtomKey = import.meta.env.VITE_TOMTOM_KEY as string | undefined
    if (tomtomKey) {
      L.tileLayer(`https://api.tomtom.com/map/1/tile/traffic/main/{z}/{x}/{y}.png?key=${tomtomKey}`, {
        attribution: '&copy; TomTom',
        opacity: 0.58,
      }).addTo(map)
    }

    map.on('click', (event: L.LeafletMouseEvent) => onMapClick(event.latlng.lat, event.latlng.lng))
    setMarkers()
    drawRoute()
  })

  watch([origin, destination, route], drawRoute, { deep: true })

  onBeforeUnmount(() => {
    routeLayer?.remove()
    markerLayer?.clearLayers()
    map?.remove()
    map = null
  })

  return { mapElement, locate }
}
