import { defineStore } from 'pinia'
import type { RouteCoordinate, RouteStep } from '../services/routingService'

export type TravelMode = 'car' | 'bike'

export interface Place {
  name: string
  lat: number
  lon: number
}

export interface RouteResult {
  coordinates: [number, number][]
  path: RouteCoordinate[]
  cumulativeDistances: number[]
  steps: RouteStep[]
  distance: number
  duration: number
}

export const useNavigationStore = defineStore('navigation', {
  state: () => ({
    mode: 'car' as TravelMode,
    origin: null as Place | null,
    destination: null as Place | null,
    route: null as RouteResult | null,
  }),
  actions: {
    setMode(mode: TravelMode) {
      this.mode = mode
    },
  },
})
