/**
 * Versioned wrapper around @capacitor/preferences.
 *
 * Every payload is stored as `{ v: SCHEMA_VERSION, data }`. Reads validate the
 * envelope and hand the raw value to a caller-supplied parser; anything
 * malformed, corrupt, or from a future schema version degrades to the supplied
 * fallback rather than throwing. Losing a user's favorites is bad, but crashing
 * on launch because of one bad key is worse.
 */
import { Preferences } from '@capacitor/preferences'

export const SCHEMA_VERSION = 1

export const StorageKeys = {
  favorites: 'matquest.favorites',
  routines: 'matquest.routines',
  settings: 'matquest.settings',
  mapRoutes: 'matquest.mapRoutes',
} as const

interface Envelope {
  v: number
  data: unknown
}

function isEnvelope(value: unknown): value is Envelope {
  return (
    typeof value === 'object' &&
    value !== null &&
    'v' in value &&
    typeof (value as Envelope).v === 'number' &&
    'data' in value
  )
}

/**
 * Reads a key and runs `parse` over the stored payload.
 * `parse` should return `null` for anything it does not recognise.
 */
export async function load<T>(
  key: string,
  parse: (raw: unknown) => T | null,
  fallback: T,
): Promise<T> {
  try {
    const { value } = await Preferences.get({ key })
    if (value === null) return fallback

    const parsed: unknown = JSON.parse(value)
    if (!isEnvelope(parsed)) return fallback
    if (parsed.v > SCHEMA_VERSION) return fallback

    return parse(parsed.data) ?? fallback
  } catch {
    return fallback
  }
}

export async function save(key: string, data: unknown): Promise<void> {
  try {
    const envelope: Envelope = { v: SCHEMA_VERSION, data }
    await Preferences.set({ key, value: JSON.stringify(envelope) })
  } catch {
    // A failed write is not worth crashing the app over. The in-memory store
    // stays correct for this session; the next write will try again.
  }
}

export async function remove(key: string): Promise<void> {
  try {
    await Preferences.remove({ key })
  } catch {
    // See above.
  }
}

/** Narrowing helper for parsers: an array of strings, or null. */
export function asStringArray(raw: unknown): string[] | null {
  if (!Array.isArray(raw)) return null
  return raw.every((x) => typeof x === 'string') ? (raw as string[]) : null
}
