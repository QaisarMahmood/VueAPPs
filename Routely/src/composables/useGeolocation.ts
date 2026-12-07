import { onBeforeUnmount, ref } from 'vue'

export type PermissionState = 'unknown' | 'prompt' | 'granted' | 'denied'

export interface TrackedPosition {
  lat: number
  lon: number
  timestamp: number
}

interface WakeLockSentinelLike {
  released: boolean
  release: () => Promise<void>
}

function toRadians(value: number) {
  return value * Math.PI / 180
}

export function distanceKm(from: TrackedPosition, to: TrackedPosition) {
  const earthRadiusKm = 6371
  const dLat = toRadians(to.lat - from.lat)
  const dLon = toRadians(to.lon - from.lon)
  const lat1 = toRadians(from.lat)
  const lat2 = toRadians(to.lat)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function bearingDegrees(from: TrackedPosition, to: TrackedPosition) {
  const lat1 = toRadians(from.lat)
  const lat2 = toRadians(to.lat)
  const dLon = toRadians(to.lon - from.lon)
  const y = Math.sin(dLon) * Math.cos(lat2)
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon)
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360
}

export function useGeolocation() {
  const position = ref<TrackedPosition | null>(null)
  const heading = ref<number | null>(null)
  const speed = ref<number | null>(null)
  const accuracy = ref<number | null>(null)
  const permission = ref<PermissionState>('unknown')
  const error = ref('')
  const isTracking = ref(false)
  const trail = ref<TrackedPosition[]>([])

  let watchId: number | undefined
  let simulatorTimer: ReturnType<typeof setTimeout> | undefined
  let previous: TrackedPosition | null = null
  let wakeLock: WakeLockSentinelLike | null = null

  async function refreshPermission() {
    if (!navigator.permissions) return
    try {
      const result = await navigator.permissions.query({ name: 'geolocation' })
      permission.value = result.state
      result.onchange = () => { permission.value = result.state }
    } catch {
      permission.value = 'unknown'
    }
  }

  function applyPosition(lat: number, lon: number, timestamp: number, suppliedHeading: number | null, suppliedSpeed: number | null, suppliedAccuracy: number | null) {
    const next = { lat, lon, timestamp }
    accuracy.value = suppliedAccuracy

    if (Number.isFinite(suppliedHeading) && suppliedHeading !== null) {
      heading.value = suppliedHeading
    } else if (previous) {
      const distance = distanceKm(previous, next)
      if (distance > 0.00001) heading.value = bearingDegrees(previous, next)
    }

    if (suppliedSpeed !== null && Number.isFinite(suppliedSpeed)) {
      speed.value = Math.max(0, suppliedSpeed * 3.6)
    } else if (previous) {
      const elapsedHours = Math.max((timestamp - previous.timestamp) / 3600000, 1 / 3600000)
      speed.value = distanceKm(previous, next) / elapsedHours
    }

    previous = next
    position.value = next
    trail.value = [...trail.value, next]
  }

  function handleWatch(positionResult: GeolocationPosition) {
    error.value = ''
    const coords = positionResult.coords
    applyPosition(
      coords.latitude,
      coords.longitude,
      positionResult.timestamp,
      coords.heading,
      coords.speed,
      coords.accuracy,
    )
  }

  function handleError(cause: GeolocationPositionError) {
    if (cause.code === cause.PERMISSION_DENIED) {
      permission.value = 'denied'
      error.value = 'Location permission was denied. Enable it in browser settings or enter your location manually.'
    } else if (cause.code === cause.POSITION_UNAVAILABLE) {
      error.value = 'Your location is currently unavailable.'
    } else {
      error.value = 'Finding your location took too long. Please try again.'
    }
  }

  async function acquireWakeLock() {
    if (document.visibilityState !== 'visible') return
    const wakeLockApi = (navigator as Navigator & { wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> } }).wakeLock
    if (!wakeLockApi || wakeLock) return
    try {
      wakeLock = await wakeLockApi.request('screen')
    } catch {
      // Wake Lock is optional and may be unavailable or denied.
    }
  }

  async function releaseWakeLock() {
    if (wakeLock && !wakeLock.released) await wakeLock.release()
    wakeLock = null
  }

  async function handleVisibilityChange() {
    if (document.visibilityState === 'visible' && isTracking.value) await acquireWakeLock()
  }

  async function start() {
    if (isTracking.value) return
    isTracking.value = true
    error.value = ''
    await refreshPermission()

    if (!navigator.geolocation) {
      isTracking.value = false
      error.value = 'Location services are not supported by this browser.'
      return
    }

    watchId = navigator.geolocation.watchPosition(handleWatch, handleError, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 1000,
    })
    await acquireWakeLock()
  }

  function locate(onSuccess: (positionResult: GeolocationPosition) => void) {
    error.value = ''
    if (!navigator.geolocation) {
      error.value = 'Location services are not supported by this browser.'
      return
    }
    navigator.geolocation.getCurrentPosition(onSuccess, handleError, {
      enableHighAccuracy: true,
      timeout: 8000,
      maximumAge: 60000,
    })
  }

  function watch(onSuccess: (positionResult: GeolocationPosition) => void) {
    if (!navigator.geolocation) return
    watchId = navigator.geolocation.watchPosition(onSuccess, handleError, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 30000,
    })
  }

  function stopWatching() {
    if (watchId !== undefined && navigator.geolocation) navigator.geolocation.clearWatch(watchId)
    watchId = undefined
  }

  function stop() {
    stopWatching()
    if (simulatorTimer) clearTimeout(simulatorTimer)
    simulatorTimer = undefined
    isTracking.value = false
    previous = null
    void releaseWakeLock()
  }

  function clearTrail() {
    trail.value = []
  }

  function startSimulator(path: TrackedPosition[], intervalMs = 1000, getInterval?: (pointIndex: number) => number) {
    stop()
    if (!path.length) {
      error.value = 'Simulator needs at least one point.'
      return
    }

    clearTrail()
    isTracking.value = true
    previous = null
    void acquireWakeLock()

    let index = 0
    const replayPath = interpolatePath(path, 5)

    const emitPoint = () => {
      const point = replayPath[index]
      if (!point) return
      applyPosition(point.lat, point.lon, Date.now(), null, null, 5)
      index += 1

      if (index >= replayPath.length) {
        if (simulatorTimer) clearTimeout(simulatorTimer)
        simulatorTimer = undefined
        return
      }

      const delay = getInterval ? getInterval(index) : intervalMs
      simulatorTimer = setTimeout(emitPoint, Math.max(100, delay))
    }

    emitPoint()
    if (index < replayPath.length) simulatorTimer = setTimeout(emitPoint, Math.max(100, intervalMs))
  }

  document.addEventListener('visibilitychange', handleVisibilityChange)

  onBeforeUnmount(() => {
    stop()
    document.removeEventListener('visibilitychange', handleVisibilityChange)
  })

  void refreshPermission()

  return {
    position,
    heading,
    speed,
    accuracy,
    permission,
    error,
    isTracking,
    trail,
    start,
    stop,
    locate,
    watch,
    stopWatching,
    startSimulator,
    clearTrail,
  }
}

export function interpolatePath(path: TrackedPosition[], stepsPerSegment = 5): TrackedPosition[] {
  if (path.length < 2) return [...path]
  const first = path[0]
  if (!first) return []
  const interpolated: TrackedPosition[] = [first]
  for (let index = 0; index < path.length - 1; index += 1) {
    const from = path[index]
    const to = path[index + 1]
    if (!from || !to) continue
    for (let step = 1; step <= stepsPerSegment; step += 1) {
      const progress = step / stepsPerSegment
      interpolated.push({
        lat: from.lat + (to.lat - from.lat) * progress,
        lon: from.lon + (to.lon - from.lon) * progress,
        timestamp: from.timestamp + (to.timestamp - from.timestamp) * progress,
      })
    }
  }
  return interpolated
}
