import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { IonicVue } from '@ionic/vue'

import App from './App.vue'
import router from './router'
import { useContentStore } from './stores/content'
import { useFavoritesStore } from './stores/favorites'
import { useMapRoutesStore } from './stores/mapRoutes'
import { useRoutinesStore } from './stores/routines'
import { useSettingsStore } from './stores/settings'

import '@ionic/vue/css/core.css'
import '@ionic/vue/css/normalize.css'
import '@ionic/vue/css/structure.css'
import '@ionic/vue/css/typography.css'
import '@ionic/vue/css/padding.css'
import '@ionic/vue/css/text-alignment.css'
import '@ionic/vue/css/flex-utils.css'
import '@ionic/vue/css/palettes/dark.class.css'
import './theme/variables.css'

const pinia = createPinia()
const app = createApp(App).use(IonicVue).use(pinia).use(router)

/**
 * Hydrate persisted state before the first paint. Mounting first would flash
 * the wrong theme and briefly render every favorite as unfavorited.
 */
async function bootstrap(): Promise<void> {
  await Promise.all([
    useSettingsStore(pinia).hydrate(),
    useFavoritesStore(pinia).hydrate(),
    useRoutinesStore(pinia).hydrate(),
    useMapRoutesStore(pinia).hydrate(useContentStore(pinia).map.exampleRoute),
  ])
  await router.isReady()
  app.mount('#app')
}

void bootstrap()
