export type TravelMode = 'car' | 'bike'
export type RouteCoordinate = [number, number]

export interface RouteStep {
  instruction: string
  maneuver: string
  modifier?: string
  exit?: number
  name?: string
  distance: number
  duration: number
  startDistance: number
}

export interface TypedRoute {
  path: RouteCoordinate[]
  cumulativeDistances: number[]
  steps: RouteStep[]
  distance: number
  duration: number
}

interface OsrmPoint {
  lat: number
  lon: number
}

export async function routingService(
  origin: OsrmPoint,
  destination: OsrmPoint,
  mode: TravelMode,
  fetchImpl: typeof fetch = fetch,
): Promise<TypedRoute> {
  const profile = mode === 'bike' ? 'routed-bike' : 'routed-car'
  const url = `https://routing.openstreetmap.de/${profile}/route/v1/driving/${origin.lon},${origin.lat};${destination.lon},${destination.lat}?overview=full&geometries=geojson&steps=true`
  const response = await fetchImpl(url, { headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error('Route service is unavailable right now.')

  const data = await response.json()
  const route = data.routes?.[0]
  if (!route) throw new Error('No route could be found between these places.')

  const path: RouteCoordinate[] = route.geometry.coordinates.map((point: [number, number]) => [point[1], point[0]])
  const cumulativeDistances = [0]
  for (let index = 1; index < path.length; index += 1) {
    const previous = path[index - 1]
    const current = path[index]
    if (!previous || !current) continue
    cumulativeDistances.push(cumulativeDistances[index - 1]! + haversineMeters(previous, current))
  }

  let stepStartDistance = 0
  const steps: RouteStep[] = []
  for (const leg of route.legs ?? []) {
    for (const step of leg.steps ?? []) {
      const maneuver = step.maneuver?.type ?? 'continue'
      const modifier = step.maneuver?.modifier
      const exit = step.maneuver?.exit
      const name = step.name || undefined
      steps.push({
        instruction: formatManeuverInstruction(maneuver, modifier, exit, name),
        maneuver,
        modifier,
        exit,
        name,
        distance: step.distance ?? 0,
        duration: step.duration ?? 0,
        startDistance: stepStartDistance,
      })
      stepStartDistance += step.distance ?? 0
    }
  }

  return {
    path,
    cumulativeDistances,
    steps,
    distance: route.distance ?? cumulativeDistances.at(-1) ?? 0,
    duration: route.duration ?? 0,
  }
}

export function haversineMeters(a: RouteCoordinate, b: RouteCoordinate) {
  const earthRadius = 6371000
  const lat1 = a[0] * Math.PI / 180
  const lat2 = b[0] * Math.PI / 180
  const dLat = (b[0] - a[0]) * Math.PI / 180
  const dLon = (b[1] - a[1]) * Math.PI / 180
  const value = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2
  return earthRadius * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value))
}

export function formatManeuverInstruction(maneuver: string, modifier?: string, exit?: number, name?: string) {
  const road = name ? ` onto ${name}` : ''
  switch (maneuver) {
    case 'depart': return `Depart${road}`
    case 'arrive': return `Arrive at your destination${road}`
    case 'roundabout': return `Enter the roundabout${exit ? ` and take exit ${exit}` : ''}${road}`
    case 'rotary': return `Enter the rotary${exit ? ` and take exit ${exit}` : ''}${road}`
    case 'merge': return `Merge ${modifier ?? 'ahead'}${road}`
    case 'fork': return `Take the ${modifier ?? 'fork'}${road}`
    case 'end of road': return `At the end of the road, go ${modifier ?? 'straight'}${road}`
    case 'turn': return `Turn ${modifier ?? 'ahead'}${road}`
    case 'continue': return `Continue ${modifier ?? 'straight'}${road}`
    case 'ramp': return `Take the ramp ${modifier ?? 'ahead'}${road}`
    case 'on ramp': return `Take the on ramp ${modifier ?? 'ahead'}${road}`
    case 'off ramp': return `Take the off ramp ${modifier ?? 'ahead'}${road}`
    default: return modifier ? `Go ${modifier}${road}` : `Continue${road}`
  }
}
