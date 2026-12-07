import { describe, expect, it, vi } from 'vitest'
import type { TypedRoute } from '../services/routingService'
import { snapToRoute, useNavigation } from './useNavigation'

const fixtureRoute: TypedRoute = {
  path: [[51.5074, -0.1278], [51.5074, -0.1268], [51.5074, -0.1258]],
  cumulativeDistances: [0, 69.4, 138.8],
  steps: [
    { instruction: 'Head east', maneuver: 'depart', distance: 69.4, duration: 30, startDistance: 0 },
    { instruction: 'Continue east', maneuver: 'continue', distance: 69.4, duration: 30, startDistance: 69.4 },
  ],
  distance: 138.8,
  duration: 60,
}

describe('useNavigation', () => {
  it('snaps a point to the nearest route segment', () => {
    const snapped = snapToRoute([51.5076, -0.1268], fixtureRoute)

    expect(snapped.segmentIndex).toBe(0)
    expect(snapped.point[0]).toBeCloseTo(51.5074, 5)
    expect(snapped.point[1]).toBeCloseTo(-0.1268, 5)
    expect(snapped.distanceFromRoute).toBeLessThan(25)
  })

  it('detects off-route and throttles rerouting to once per 15 seconds', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    const reroute = vi.fn().mockResolvedValue(undefined)
    const navigation = useNavigation(reroute)

    navigation.update([51.5100, -0.1268], fixtureRoute)
    await Promise.resolve()
    expect(navigation.isOffRoute.value).toBe(true)
    expect(reroute).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(14999)
    navigation.update([51.5100, -0.1268], fixtureRoute)
    expect(reroute).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(1)
    navigation.update([51.5100, -0.1268], fixtureRoute)
    await Promise.resolve()
    expect(reroute).toHaveBeenCalledTimes(2)
    vi.useRealTimers()
  })

  it('detects arrival within 25 metres and reports progress and remaining distance', () => {
    const navigation = useNavigation()

    navigation.update([51.5074, -0.1258], fixtureRoute)

    expect(navigation.isArrived.value).toBe(true)
    expect(navigation.distanceRemaining.value).toBeLessThanOrEqual(25)
    expect(navigation.progress.value).toBeCloseTo(1, 5)
  })
})
