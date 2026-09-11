/**
 * In-memory stand-in for @capacitor/preferences so store tests run in node.
 * Mirrors the real plugin's async API and string-only value contract.
 */
import { vi } from 'vitest'

const store = new Map<string, string>()

export const memoryPreferences = {
  get: vi.fn(async ({ key }: { key: string }) => ({ value: store.get(key) ?? null })),
  set: vi.fn(async ({ key, value }: { key: string; value: string }) => {
    store.set(key, value)
  }),
  remove: vi.fn(async ({ key }: { key: string }) => {
    store.delete(key)
  }),
  clear: vi.fn(async () => {
    store.clear()
  }),
}

/** Test helpers for inspecting and seeding the fake storage directly. */
export const rawStorage = {
  reset: (): void => {
    store.clear()
    for (const fn of Object.values(memoryPreferences)) fn.mockClear()
  },
  seed: (key: string, value: string): void => {
    store.set(key, value)
  },
  peek: (key: string): string | undefined => store.get(key),
}

vi.mock('@capacitor/preferences', () => ({ Preferences: memoryPreferences }))
