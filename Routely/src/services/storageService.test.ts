import { beforeEach, describe, expect, it, vi } from 'vitest'

const values = vi.hoisted(() => new Map<string, unknown>())

vi.mock('idb', () => ({
  openDB: vi.fn(async () => {
    const db = {
      get: vi.fn(async (_store: string, key: string) => values.get(`${_store}:${key}`)),
      put: vi.fn(async (store: string, value: unknown, key?: string) => {
        const recordKey = key ?? (value as { id?: string }).id
        values.set(`${store}:${recordKey}`, value)
      }),
      getAll: vi.fn(async (store: string) => Array.from(values.entries()).filter(([key]) => key.startsWith(`${store}:`)).map(([, value]) => value)),
      delete: vi.fn(async (store: string, key: string) => values.delete(`${store}:${key}`)),
      clear: vi.fn(async (store: string) => {
        for (const key of values.keys()) if (key.startsWith(`${store}:`)) values.delete(key)
      }),
      objectStoreNames: { contains: () => false },
    }
    return db
  }),
}))

import { addRecentDestination, clearRoutelyData, defaultSettings, getRecentDestinations, getSettings, mergeSettings, saveSettings } from './storageService'

describe('Routely IndexedDB storage', () => {
  beforeEach(() => values.clear())

  it('returns defaults and persists settings', async () => {
    expect(await getSettings()).toEqual(defaultSettings)
    await saveSettings({ preferredMode: 'bike', voiceEnabled: false, units: 'mi', theme: 'dark' })
    expect(await getSettings()).toEqual({ preferredMode: 'bike', voiceEnabled: false, units: 'mi', theme: 'dark' })
  })

  it('merges partial settings safely', () => {
    expect(mergeSettings({ units: 'mi' })).toEqual({ preferredMode: 'car', voiceEnabled: true, units: 'mi', theme: 'system' })
  })

  it('keeps only the 20 most recent destinations', async () => {
    for (let index = 0; index < 22; index += 1) {
      await addRecentDestination({ name: `Place ${index}`, lat: 51 + index / 1000, lon: -0.1 })
    }
    const recent = await getRecentDestinations()
    expect(recent).toHaveLength(20)
  })

  it('clears settings and history', async () => {
    await saveSettings(defaultSettings)
    await addRecentDestination({ name: 'Place', lat: 51, lon: -0.1 })
    await clearRoutelyData()
    expect(await getSettings()).toEqual(defaultSettings)
    expect(await getRecentDestinations()).toEqual([])
  })
})
