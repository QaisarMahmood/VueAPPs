<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, watch } from 'vue'
import L from 'leaflet'
import type { LatLngTuple } from '../composables/useMap'
import type { TrackedPosition } from '../composables/useGeolocation'

const props = defineProps<{
  position: TrackedPosition | null
  heading: number | null
  trail: TrackedPosition[]
  addMarker: (position: LatLngTuple, options?: L.MarkerOptions) => L.Marker | undefined
  addPolyline: (coordinates: LatLngTuple[], options?: L.PolylineOptions) => L.Polyline | undefined
}>()

let marker: L.Marker | null = null
let trailLine: L.Polyline | null = null
let animationFrame = 0

function vehicleIcon(heading: number | null) {
  const rotation = heading ?? 0
  return L.divIcon({
    className: 'vehicle-marker',
    html: `<div class="vehicle-arrow" style="transform:rotate(${rotation}deg)"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3 25 27l-9-5-9 5L16 3Z"/></svg></div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  })
}

function moveTo(next: TrackedPosition) {
  if (!marker) {
    marker = props.addMarker([next.lat, next.lon], { icon: vehicleIcon(props.heading), zIndexOffset: 1000 }) ?? null
    return
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    marker.setLatLng([next.lat, next.lon])
  } else {
    const start = marker.getLatLng()
    const startTime = performance.now()
    if (animationFrame) cancelAnimationFrame(animationFrame)

    const animate = (time: number) => {
      const progress = Math.min((time - startTime) / 350, 1)
      const eased = 1 - (1 - progress) ** 3
      marker?.setLatLng([
        start.lat + (next.lat - start.lat) * eased,
        start.lng + (next.lon - start.lng) * eased,
      ])
      if (progress < 1) animationFrame = requestAnimationFrame(animate)
      else animationFrame = 0
    }
    animationFrame = requestAnimationFrame(animate)
  }
  marker.setIcon(vehicleIcon(props.heading))
}

function drawTrail() {
  trailLine?.remove()
  trailLine = null
  if (props.trail.length < 2) return
  const coordinates = props.trail.map((point) => [point.lat, point.lon] as LatLngTuple)
  trailLine = props.addPolyline(coordinates, {
    color: '#2f80ed',
    weight: 5,
    opacity: 0.9,
    lineCap: 'round',
    lineJoin: 'round',
  }) ?? null
}

watch(() => props.position, (value) => { if (value) moveTo(value) }, { deep: true })
watch(() => props.heading, () => { if (props.position) moveTo(props.position) })
watch(() => props.trail, drawTrail, { deep: true })

onMounted(async () => {
  await nextTick()
  if (props.position) moveTo(props.position)
  drawTrail()
})

onBeforeUnmount(() => {
  if (animationFrame) cancelAnimationFrame(animationFrame)
  marker?.remove()
  trailLine?.remove()
  marker = null
  trailLine = null
})
</script>

<template>
  <span hidden aria-hidden="true"></span>
</template>

<style scoped>
:global(.vehicle-marker) {
  border: 0;
  background: transparent;
}

:global(.vehicle-arrow) {
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  border: 3px solid #ffffff;
  border-radius: 50%;
  background: #2f80ed;
  box-shadow: 0 4px 12px rgba(31, 111, 220, 0.38);
  transform-origin: center;
  transition: transform 240ms ease;
}

:global(.vehicle-arrow svg) {
  width: 20px;
  height: 20px;
  fill: #ffffff;
}

@media (prefers-reduced-motion: reduce) {
  :global(.vehicle-arrow) { transition: none; }
}
</style>
