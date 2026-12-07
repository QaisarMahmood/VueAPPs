import { defineStore } from 'pinia'
import { addRecentDestination, getRecentDestinations, type RecentDestination } from '../services/storageService'

export const useHistoryStore = defineStore('history', {
  state: () => ({ destinations: [] as RecentDestination[] }),
  actions: {
    async load() {
      this.destinations = await getRecentDestinations()
    },
    async add(place: Omit<RecentDestination, 'id' | 'visitedAt'>) {
      this.destinations = await addRecentDestination(place)
    },
  },
})
