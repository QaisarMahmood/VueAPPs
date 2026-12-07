<script setup lang="ts">
import 'leaflet/dist/leaflet.css'
import { onBeforeUnmount, onMounted, watch } from 'vue'
import type { Place, RouteResult } from '../stores/navigation'
import { useMap, type LatLngTuple } from '../composables/useMap'
import L from 'leaflet'
import VehicleMarker from './VehicleMarker.vue'
import type { TrackedPosition } from '../composables/useGeolocation'
import { haversineMeters } from '../services/routingService'
import { trafficStatusForChunk } from '../composables/useTraffic'

const props = defineProps<{
  origin: Place | null
  destination: Place | null
  route: RouteResult | null
  vehiclePosition?: TrackedPosition | null
  vehicleHeading?: number | null
  vehicleTrail?: TrackedPosition[]
  trafficEnabled?: boolean
  simulatedTraffic?: boolean
}>()
const emit = defineEmits<{ mapClick: [lat: number, lng: number] }>()

const map = useMap((lat, lng) => emit('mapClick', lat, lng))
const { mapElement, setView, panTo, fitBounds, addMarker, addPolyline, setTrafficEnabled } = map
let routeLayer: L.Polyline | null = null
let originMarker: L.Marker | null = null
let destinationMarker: L.Marker | null = null
let userLocationMarker: L.Marker | null = null
let trafficLayers: L.Polyline[] = []

function markerIcon(colour: string) {
  return L.divIcon({
    className: 'routely-marker',
    html: `<span style="background:${colour}"></span>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  })
}

function drawRoute() {
  routeLayer?.remove()
  routeLayer = null
  originMarker?.remove()
  destinationMarker?.remove()
  userLocationMarker?.remove()
  originMarker = null
  destinationMarker = null
  userLocationMarker = null

  if (props.origin) {
    originMarker = addMarker([props.origin.lat, props.origin.lon], { icon: markerIcon('#1e88e5') }) ?? null
  }
  if (props.destination) {
    destinationMarker = addMarker([props.destination.lat, props.destination.lon], { icon: markerIcon('#ef5b5b') }) ?? null
  }

  if (props.route?.coordinates.length) {
    const coordinates = props.route.coordinates as LatLngTuple[]
    routeLayer = addPolyline(coordinates, {
      color: props.trafficEnabled && props.simulatedTraffic ? '#9e9e9e' : '#7c5cff',
      weight: props.trafficEnabled && props.simulatedTraffic ? 2 : 7,
      opacity: props.trafficEnabled && props.simulatedTraffic ? 0.35 : 0.95,
      lineCap: 'round',
      lineJoin: 'round',
    }) ?? null
    if (routeLayer) fitBounds(routeLayer.getBounds(), { padding: [55, 55], maxZoom: 15 })
  }
}

function drawSimulatedTraffic() {
  trafficLayers.forEach((layer) => layer.remove())
  trafficLayers = []
  if (!props.trafficEnabled || !props.simulatedTraffic || !props.route?.coordinates.length) return

  const coordinates = props.route.coordinates as LatLngTuple[]
  const chunkSize = 1500
  let chunk: LatLngTuple[] = coordinates[0] ? [coordinates[0]] : []
  let distance = 0
  let chunkIndex = 0

  for (let index = 1; index < coordinates.length; index += 1) {
    const previous = coordinates[index - 1]!
    const current = coordinates[index]!
    const segmentDistance = haversineMeters(previous, current)

    if (distance + segmentDistance >= chunkSize) {
      const ratio = segmentDistance > 0 ? (chunkSize - distance) / segmentDistance : 1
      const split: LatLngTuple = [
        previous[0] + (current[0] - previous[0]) * ratio,
        previous[1] + (current[1] - previous[1]) * ratio,
      ]
      chunk.push(split)
      drawTrafficChunk(chunk, chunkIndex)
      chunkIndex += 1
      chunk = [split]
      distance = segmentDistance - (chunkSize - distance)
    } else {
      distance += segmentDistance
      chunk.push(current)
    }
  }

  if (chunk.length > 1) drawTrafficChunk(chunk, chunkIndex)
}

function drawTrafficChunk(chunk: LatLngTuple[], chunkIndex: number) {
  const status = trafficStatusForChunk(chunkIndex)
  const color = status === 'smooth' ? '#39a96b' : status === 'slow' ? '#f2b84b' : '#e05252'
  const layer = addPolyline(chunk, { color, weight: 8, opacity: 0.9, lineCap: 'round', lineJoin: 'round' })
  if (layer) trafficLayers.push(layer)
}

onMounted(() => {
  drawRoute()
  drawSimulatedTraffic()
})

watch(() => [props.origin, props.destination, props.route, props.trafficEnabled, props.simulatedTraffic], () => {
  drawRoute()
  drawSimulatedTraffic()
}, { deep: true })

onBeforeUnmount(() => {
  routeLayer?.remove()
  originMarker?.remove()
  destinationMarker?.remove()
  userLocationMarker?.remove()
  trafficLayers.forEach((layer) => layer.remove())
})

defineExpose({ setView, panTo, fitBounds, addMarker, addPolyline, setTrafficEnabled, locate: (lat: number, lon: number) => setView([lat, lon], 15) })
</script>

<template>
  <div ref="mapElement" class="map-view" aria-label="Interactive navigation map">
    <VehicleMarker
      :position="vehiclePosition ?? null"
      :heading="vehicleHeading ?? null"
      :trail="vehicleTrail ?? []"
      :add-marker="addMarker"
      :add-polyline="addPolyline"
    />
  </div>
</template>

<style scoped>
.map-view { width: 100%; height: 100%; }
:deep(.routely-marker) { background: transparent; border: 0; }
:deep(.routely-marker span) { display: block; width: 18px; height: 18px; border: 3px solid #fff; border-radius: 50%; box-shadow: 0 2px 8px rgba(20, 22, 30, 0.35); }
:deep(.leaflet-control-zoom a) { border: 0; color: var(--text); background: var(--surface); }
:deep(.leaflet-control-zoom) { border: 0; box-shadow: 0 4px 16px rgba(32, 38, 55, 0.14); border-radius: 10px; overflow: hidden; }
:deep(.leaflet-control-attribution) { font-size: 10px; background: color-mix(in srgb, var(--surface) 88%, transparent); color: var(--text); }
@media (prefers-color-scheme: dark) { :deep(.leaflet-tile-pane) { filter: brightness(0.78) contrast(1.12) saturate(0.75); } }
</style>
