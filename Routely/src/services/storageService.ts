import { openDB, type DBSchema, type IDBPDatabase } from 'idb'

export type Units = 'km' | 'mi'
export type Theme = 'system' | 'light' | 'dark'
export type TravelMode = 'car' | 'bike'

export interface AppSettings {
  preferredMode: TravelMode
  voiceEnabled: boolean
  units: Units
  theme: Theme
}

export interface RecentDestination {
  id: string
  name: string
  lat: number
  lon: number
  visitedAt: number
}

interface RoutelyDB extends DBSchema {
  settings: { key: string; value: AppSettings }
  history: { key: string; value: RecentDestination }
}

export const defaultSettings: AppSettings = {
  preferredMode: 'car',
  voiceEnabled: true,
  units: 'km',
  theme: 'system',
}

let databasePromise: Promise<IDBPDatabase<RoutelyDB>> | undefined

function database() {
  if (!databasePromise) {
    databasePromise = openDB<RoutelyDB>('routely', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings')
        if (!db.objectStoreNames.contains('history')) db.createObjectStore('history', { keyPath: 'id' })
      },
    })
  }
  return databasePromise
}

export function mergeSettings(value?: Partial<AppSettings> | null): AppSettings {
  return { ...defaultSettings, ...value }
}

export async function getSettings(): Promise<AppSettings> {
  const db = await database()
  const value = await db.get('settings', 'app')
  return mergeSettings(value)
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await database()
  await db.put('settings', settings, 'app')
}

export async function getRecentDestinations(): Promise<RecentDestination[]> {
  const db = await database()
  const values = await db.getAll('history')
  return values.sort((a, b) => b.visitedAt - a.visitedAt).slice(0, 20)
}

export async function addRecentDestination(place: Omit<RecentDestination, 'id' | 'visitedAt'>): Promise<RecentDestination[]> {
  const db = await database()
  const id = `${place.lat.toFixed(6)},${place.lon.toFixed(6)}`
  await db.put('history', { ...place, id, visitedAt: Date.now() })

  const values = await db.getAll('history')
  const sorted = values.sort((a, b) => b.visitedAt - a.visitedAt)
  for (const old of sorted.slice(20)) await db.delete('history', old.id)
  return sorted.slice(0, 20)
}

export async function clearRoutelyData(): Promise<void> {
  const db = await database()
  await db.clear('settings')
  await db.clear('history')
  if (typeof localStorage !== 'undefined' && typeof localStorage.removeItem === 'function') localStorage.removeItem('routely.voice')
}
