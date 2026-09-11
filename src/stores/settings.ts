import { ref } from 'vue'
import { defineStore } from 'pinia'
import { load, save, StorageKeys } from '@/utils/storage'

export type ThemeMode = 'system' | 'light' | 'dark'

const THEME_MODES: ThemeMode[] = ['system', 'light', 'dark']

function parse(raw: unknown): { theme: ThemeMode } | null {
  if (typeof raw !== 'object' || raw === null) return null
  const theme = (raw as Record<string, unknown>)['theme']
  return typeof theme === 'string' && THEME_MODES.includes(theme as ThemeMode)
    ? { theme: theme as ThemeMode }
    : null
}

export const useSettingsStore = defineStore('settings', () => {
  const theme = ref<ThemeMode>('system')
  const hydrated = ref(false)

  async function setTheme(mode: ThemeMode): Promise<void> {
    theme.value = mode
    await save(StorageKeys.settings, { theme: mode })
  }

  async function hydrate(): Promise<void> {
    const data = await load(StorageKeys.settings, parse, { theme: 'system' as ThemeMode })
    theme.value = data.theme
    hydrated.value = true
  }

  return { theme, hydrated, setTheme, hydrate }
})
