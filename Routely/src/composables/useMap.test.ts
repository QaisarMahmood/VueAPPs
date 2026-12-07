import { beforeEach, describe, expect, it, vi } from 'vitest'
import type L from 'leaflet'

vi.mock('leaflet/dist/images/marker-icon.png', () => ({ default: '/marker-icon.png' }))
vi.mock('leaflet/dist/images/marker-icon-2x.png', () => ({ default: '/marker-icon-2x.png' }))
vi.mock('leaflet/dist/images/marker-shadow.png', () => ({ default: '/marker-shadow.png' }))

import { createMapController } from './useMap'

const map = {
  setView: vi.fn().mockReturnThis(),
  panTo: vi.fn(),
  fitBounds: vi.fn(),
  invalidateSize: vi.fn(),
  remove: vi.fn(),
  on: vi.fn(),
}

const leaflet = {
  Icon: { Default: { mergeOptions: vi.fn() } },
  map: vi.fn(() => map),
  control: { zoom: vi.fn(() => ({ addTo: vi.fn() })) },
  tileLayer: vi.fn(() => ({ addTo: vi.fn() })),
  marker: vi.fn(() => ({ addTo: vi.fn() })),
  polyline: vi.fn(() => ({ addTo: vi.fn(), getBounds: vi.fn(() => 'bounds') })),
}

vi.mock('leaflet', () => ({
  default: { Icon: { Default: { mergeOptions: vi.fn() } } },
}))

describe('useMap', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('creates OSM map and exposes Leaflet map operations', () => {
    const onClick = vi.fn()
    const controller = createMapController({} as HTMLElement, leaflet as unknown as typeof L, onClick)

    controller.setView([51.5, -0.1], 14)
    controller.panTo([51.4, -0.2])
    controller.fitBounds([[51.4, -0.2], [51.5, -0.1]])
    controller.invalidateSize()

    expect(map.setView).toHaveBeenCalledWith([51.5074, -0.1278], 12)
    expect(map.setView).toHaveBeenCalledWith([51.5, -0.1], 14)
    expect(map.panTo).toHaveBeenCalledWith([51.4, -0.2], undefined)
    expect(map.fitBounds).toHaveBeenCalled()
    expect(map.invalidateSize).toHaveBeenCalledWith({ pan: false })
    expect(leaflet.tileLayer).toHaveBeenCalledWith(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      expect.objectContaining({ maxZoom: 19, attribution: expect.stringContaining('OpenStreetMap') }),
    )
    expect(map.on).toHaveBeenCalledWith('click', expect.any(Function))

    controller.destroy()
    expect(map.remove).toHaveBeenCalled()
  })

  it('adds markers and polylines', () => {
    const controller = createMapController({} as HTMLElement, leaflet as unknown as typeof L)

    controller.addMarker([51.5, -0.1])
    controller.addPolyline([[51.5, -0.1], [51.6, -0.2]])

    expect(leaflet.marker).toHaveBeenCalledWith([51.5, -0.1], undefined)
    expect(leaflet.polyline).toHaveBeenCalledWith([[51.5, -0.1], [51.6, -0.2]], undefined)
  })
})
