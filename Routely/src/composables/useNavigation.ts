import { ref } from 'vue'
import type { TypedRoute, RouteCoordinate } from '../services/routingService'
import { haversineMeters } from '../services/routingService'

export interface SnappedPoint {
  point: RouteCoordinate
  distanceFromRoute: number
  segmentIndex: number
  distanceAlong: number
}

export function snapToRoute(position: RouteCoordinate, route: TypedRoute): SnappedPoint {
  let bestDistance = Number.POSITIVE_INFINITY
  let bestPoint: RouteCoordinate = route.path[0] ?? position
  let bestSegment = 0
  let bestDistanceAlong = 0

  for (let index = 0; index < route.path.length - 1; index += 1) {
    const start = route.path[index]
    const end = route.path[index + 1]
    if (!start || !end) continue

    const cosLat = Math.max(Math.cos(position[0] * Math.PI / 180), 0.01)
    const projectedPosition: [number, number] = [position[0], position[1] * cosLat]
    const projectedStart: [number, number] = [start[0], start[1] * cosLat]
    const projectedEnd: [number, number] = [end[0], end[1] * cosLat]
    const segmentX = projectedEnd[0] - projectedStart[0]
    const segmentY = projectedEnd[1] - projectedStart[1]
    const lengthSquared = segmentX * segmentX + segmentY * segmentY
    let t = 0

    if (lengthSquared > 0) {
      t = ((projectedPosition[0] - projectedStart[0]) * segmentX + (projectedPosition[1] - projectedStart[1]) * segmentY) / lengthSquared
      t = Math.max(0, Math.min(1, t))
    }

    const candidate: RouteCoordinate = [
      projectedStart[0] + segmentX * t,
      (projectedStart[1] + segmentY * t) / cosLat,
    ]
    const distance = haversineMeters(position, candidate)

    if (distance < bestDistance) {
      bestDistance = distance
      bestPoint = candidate
      bestSegment = index
      const segmentStart = route.cumulativeDistances[index] ?? 0
      const segmentLength = (route.cumulativeDistances[index + 1] ?? segmentStart) - segmentStart
      bestDistanceAlong = segmentStart + segmentLength * t
    }
  }

  return { point: bestPoint, distanceFromRoute: bestDistance, segmentIndex: bestSegment, distanceAlong: bestDistanceAlong }
}

export function useNavigation(onReroute?: (position: RouteCoordinate) => Promise<void>) {
  const snappedPosition = ref<RouteCoordinate | null>(null)
  const distanceRemaining = ref<number | null>(null)
  const etaSeconds = ref<number | null>(null)
  const progress = ref(0)
  const distanceAlong = ref(0)
  const isOffRoute = ref(false)
  const isArrived = ref(false)
  const routeError = ref('')

  let lastRerouteAt = 0
  let rerouteInProgress = false

  function update(position: RouteCoordinate, route: TypedRoute, speedKmH: number | null = null) {
    if (!route.path.length) return

    const snapped = snapToRoute(position, route)
    snappedPosition.value = snapped.point
    isOffRoute.value = snapped.distanceFromRoute > 80

    distanceAlong.value = snapped.distanceAlong

    const total = route.distance || route.cumulativeDistances.at(-1) || 0
    const remaining = Math.max(0, total - snapped.distanceAlong)
    distanceRemaining.value = remaining
    progress.value = total > 0 ? Math.max(0, Math.min(1, snapped.distanceAlong / total)) : 0

    const speedMetersPerSecond = speedKmH !== null && speedKmH > 0 ? speedKmH / 3.6 : 5.5
    etaSeconds.value = remaining / speedMetersPerSecond

    const destination = route.path.at(-1)
    isArrived.value = destination ? haversineMeters(position, destination) <= 25 : false

    if (isOffRoute.value && !rerouteInProgress && !isArrived.value) {
      const now = Date.now()
      if (now - lastRerouteAt >= 15000) {
        lastRerouteAt = now
        rerouteInProgress = true
        if (onReroute) {
          void onReroute(position).finally(() => { rerouteInProgress = false })
        } else {
          rerouteInProgress = false
        }
      }
    }

    return snapped
  }

  function reset() {
    snappedPosition.value = null
    distanceRemaining.value = null
    etaSeconds.value = null
    progress.value = 0
    isOffRoute.value = false
    isArrived.value = false
    routeError.value = ''
    distanceAlong.value = 0
  }

  return {
    snappedPosition,
    distanceRemaining,
    etaSeconds,
    progress,
    isOffRoute,
    isArrived,
    routeError,
    update,
    reset,
    distanceAlong,
  }
}
