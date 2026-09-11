<script setup lang="ts">
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonNote,
  IonPage,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
} from '@ionic/vue'
import { cafeOutline } from 'ionicons/icons'
import { Browser } from '@capacitor/browser'
import BrandMark from '@/components/BrandMark.vue'
import InfoPanel from '@/components/InfoPanel.vue'
import { useTheme } from '@/composables/useTheme'
import { useContentStore } from '@/stores/content'
import { APP_NAME, APP_TAGLINE, APP_VERSION, SUPPORT_URL } from '@/brand'
import type { ThemeMode } from '@/stores/settings'

const { theme, setTheme } = useTheme()
const content = useContentStore()

async function openCoffee(): Promise<void> {
  await Browser.open({ url: SUPPORT_URL })
}
</script>

<template>
  <IonPage>
    <IonHeader>
      <IonToolbar>
        <IonTitle>About</IonTitle>
      </IonToolbar>
    </IonHeader>

    <IonContent>
      <!-- The stacked lockup, used here exactly as it appears on the splash. -->
      <div class="intro">
        <BrandMark :size="40" />
        <h1>{{ APP_NAME }}</h1>
        <p class="tagline">{{ APP_TAGLINE }}</p>
        <p class="blurb">
          A free, offline reference for Brazilian Jiu-Jitsu techniques and drills.
          Everything works without a network connection, and nothing you do here
          leaves your device.
        </p>
      </div>

      <IonList>
        <IonListHeader><IonLabel>Appearance</IonLabel></IonListHeader>
        <IonItem lines="none">
          <IonSegment :value="theme" @ion-change="setTheme($event.detail.value as ThemeMode)">
            <IonSegmentButton value="system">System</IonSegmentButton>
            <IonSegmentButton value="light">Light</IonSegmentButton>
            <IonSegmentButton value="dark">Dark</IonSegmentButton>
          </IonSegment>
        </IonItem>
      </IonList>

      <IonList>
        <IonListHeader><IonLabel>Library</IonLabel></IonListHeader>
        <IonItem>
          <IonLabel>Moves</IonLabel>
          <IonNote slot="end" class="figure">{{ content.moves.length }}</IonNote>
        </IonItem>
        <IonItem>
          <IonLabel>Drills</IonLabel>
          <IonNote slot="end" class="figure">{{ content.drills.length }}</IonNote>
        </IonItem>
        <IonItem lines="none">
          <IonLabel>Version</IonLabel>
          <IonNote slot="end" class="figure">{{ APP_VERSION }}</IonNote>
        </IonItem>
      </IonList>

      <div class="support">
        <IonButton expand="block" fill="outline" @click="openCoffee">
          <IonIcon slot="start" :icon="cafeOutline" aria-hidden="true" />
          Buy me a coffee
        </IonButton>
        <p class="support-note">Opens in your browser. The app itself is free and always will be.</p>
      </div>

      <InfoPanel title="A note on safety" accent="warning">
        <p>
          This app is a reference, not an instructor. Techniques are described in
          general terms and are no substitute for supervised training with a
          qualified coach. Apply submissions slowly, tap early, and release
          immediately. Leg locks, neck cranks, and compression locks deserve
          particular care and are not legal in every ruleset.
        </p>
      </InfoPanel>

      <InfoPanel title="Privacy">
        <p>
          No accounts, no analytics, no tracking, no network requests. Favourites
          and routines are stored only on this device and are removed when you
          delete the app.
        </p>
      </InfoPanel>

      <InfoPanel title="Colophon" class="last">
        <p>Set in Inter, licensed under the SIL Open Font License 1.1 and bundled with the app.</p>
      </InfoPanel>
    </IonContent>
  </IonPage>
</template>

<style scoped>
.intro {
  padding: var(--app-space-6) var(--app-space-4) var(--app-space-2);
}

.intro h1 {
  margin: var(--app-space-3) 0 0;
  font-size: var(--app-fs-title);
  font-weight: var(--app-fw-title);
  letter-spacing: var(--app-ls-title);
  line-height: var(--app-lh-title);
  color: var(--app-text);
}

.tagline {
  margin: 2px 0 0;
  font-size: var(--app-fs-label);
  font-weight: var(--app-fw-label);
  letter-spacing: var(--app-ls-label);
  text-transform: uppercase;
  color: var(--app-text-dim);
}

.blurb {
  margin: var(--app-space-4) 0 0;
  font-size: var(--app-fs-body);
  line-height: var(--app-lh-body);
  color: var(--app-text-dim);
}

ion-list-header {
  --color: var(--app-text-dim);
  font-size: var(--app-fs-label);
  font-weight: var(--app-fw-label);
  letter-spacing: var(--app-ls-label);
  text-transform: uppercase;
  min-height: 36px;
}

.figure {
  font-variant-numeric: tabular-nums;
  color: var(--app-text);
}

.support {
  padding: var(--app-space-5) var(--app-space-4) 0;
}

.support ion-button {
  --border-radius: var(--app-radius-md);
  --border-width: 1px;
  --border-color: var(--ion-color-primary);
  min-height: var(--app-tap-min);
  font-weight: 600;
  letter-spacing: -0.005em;
  text-transform: none;
}

.support-note {
  margin: var(--app-space-2) 0 0;
  font-size: var(--app-fs-small);
  line-height: 1.5;
  color: var(--app-text-dim);
}

.last {
  margin-bottom: var(--app-space-7);
}
</style>
