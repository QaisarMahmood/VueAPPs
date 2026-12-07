import { describe, expect, it } from 'vitest'
import { formatManeuverInstruction } from './routingService'

describe('formatManeuverInstruction', () => {
  it('formats common OSRM maneuver types', () => {
    expect(formatManeuverInstruction('depart', undefined, undefined, 'Main Street')).toContain('Depart')
    expect(formatManeuverInstruction('turn', 'right', undefined, 'East Road')).toBe('Turn right onto East Road')
    expect(formatManeuverInstruction('roundabout', 'straight', 2, 'North Road')).toContain('exit 2')
    expect(formatManeuverInstruction('merge', 'left')).toContain('Merge left')
    expect(formatManeuverInstruction('fork', 'right')).toContain('right')
    expect(formatManeuverInstruction('end of road', 'left')).toContain('go left')
    expect(formatManeuverInstruction('arrive')).toContain('Arrive')
  })
})
