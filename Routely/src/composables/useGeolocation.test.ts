import { describe, expect, it } from 'vitest'
import { bearingDegrees, distanceKm, interpolatePath } from './useGeolocation'

describe('useGeolocation helpers', () => {
  it('calculates distance and north-east bearing', () => {
    const london = { lat: 51.5074, lon: -0.1278, timestamp: 0 }
    const nearby = { lat: 51.5174, lon: -0.1178, timestamp: 1000 }

    expect(distanceKm(london, nearby)).toBeGreaterThan(1)
    expect(distanceKm(london, nearby)).toBeLessThan(2)
    expect(bearingDegrees(london, nearby)).toBeGreaterThan(25)
    expect(bearingDegrees(london, nearby)).toBeLessThan(35)
  })

  it('interpolates points along a simulator path', () => {
    const path = [
      { lat: 51.0, lon: -0.1, timestamp: 0 },
      { lat: 52.0, lon: -0.2, timestamp: 1000 },
    ]

    const replay = interpolatePath(path, 4)

    expect(replay).toHaveLength(5)
    expect(replay[0]).toEqual(path[0])
    expect(replay[2]!.lat).toBe(51.5)
    expect(replay[2]!.lon).toBeCloseTo(-0.15, 10)
    expect(replay[2]!.timestamp).toBe(500)
    expect(replay[4]).toEqual(path[1])
  })
})
