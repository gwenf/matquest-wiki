import { watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/stores/settings'
import type { ThemeMode } from '@/stores/settings'

const DARK_CLASS = 'ion-palette-dark'

/**
 * Applies the resolved theme to <html>.
 *
 * Ionic 8's class-based dark palette is opt-in per element, so we own the
 * decision entirely: 'system' follows prefers-color-scheme and reacts to the
 * OS changing mid-session, while 'light' and 'dark' pin it.
 */
export function useTheme(): {
  theme: ReturnType<typeof storeToRefs<ReturnType<typeof useSettingsStore>>>['theme']
  setTheme: (mode: ThemeMode) => Promise<void>
} {
  const settings = useSettingsStore()
  const { theme } = storeToRefs(settings)

  const query = window.matchMedia('(prefers-color-scheme: dark)')

  const apply = (): void => {
    const dark = theme.value === 'dark' || (theme.value === 'system' && query.matches)
    document.documentElement.classList.toggle(DARK_CLASS, dark)
    // Lets the browser paint form controls and scrollbars to match.
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
  }

  watch(theme, apply, { immediate: true })
  query.addEventListener('change', apply)

  return { theme, setTheme: settings.setTheme }
}
