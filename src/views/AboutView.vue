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
import { useTheme } from '@/composables/useTheme'
import { useContentStore } from '@/stores/content'
import type { ThemeMode } from '@/stores/settings'

const COFFEE_URL = 'https://buymeacoffee.com'

const { theme, setTheme } = useTheme()
const content = useContentStore()

async function openCoffee(): Promise<void> {
  await Browser.open({ url: COFFEE_URL })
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
      <div class="intro">
        <h1>Mat Notes</h1>
        <p>
          A free, offline reference for Brazilian Jiu-Jitsu techniques and drills.
          Everything works without a network connection, and nothing you do here
          leaves your device.
        </p>
      </div>

      <IonList>
        <IonListHeader><IonLabel>Appearance</IonLabel></IonListHeader>
        <IonItem lines="none">
          <IonSegment
            :value="theme"
            @ion-change="setTheme($event.detail.value as ThemeMode)"
          >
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
          <IonNote slot="end">{{ content.moves.length }}</IonNote>
        </IonItem>
        <IonItem>
          <IonLabel>Drills</IonLabel>
          <IonNote slot="end">{{ content.drills.length }}</IonNote>
        </IonItem>
      </IonList>

      <div class="support">
        <IonButton expand="block" fill="outline" @click="openCoffee">
          <IonIcon slot="start" :icon="cafeOutline" />
          Buy me a coffee
        </IonButton>
        <IonNote class="support-note">Opens in your browser. The app itself is free and always will be.</IonNote>
      </div>

      <div class="disclaimer">
        <h2>A note on safety</h2>
        <p>
          This app is a reference, not an instructor. Techniques are described in
          general terms and are no substitute for supervised training with a
          qualified coach. Apply submissions slowly, tap early, and release
          immediately. Leg locks, neck cranks, and compression locks deserve
          particular care and are not legal in every ruleset.
        </p>
        <p class="privacy">
          No accounts, no analytics, no tracking. Favorites and routines are stored
          only on this device.
        </p>
      </div>
    </IonContent>
  </IonPage>
</template>

<style scoped>
.intro {
  padding: 20px 16px 4px;
}

.intro h1 {
  margin: 0 0 8px;
  font-size: 1.5rem;
  font-weight: 700;
}

.intro p {
  margin: 0;
  line-height: 1.6;
  color: var(--ion-color-medium-shade);
}

.support {
  padding: 20px 16px 0;
}

.support-note {
  display: block;
  padding-top: 8px;
  font-size: 0.78rem;
  line-height: 1.4;
}

.disclaimer {
  padding: 24px 16px 32px;
}

.disclaimer h2 {
  margin: 0 0 8px;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--ion-color-medium);
}

.disclaimer p {
  margin: 0 0 10px;
  font-size: 0.85rem;
  line-height: 1.6;
  color: var(--ion-color-medium-shade);
}

.privacy {
  font-style: italic;
}
</style>
