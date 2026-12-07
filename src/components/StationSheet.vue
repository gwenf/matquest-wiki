<script setup lang="ts">
/** What a station connects to: the moves out of it and the moves into it. */
import { computed } from 'vue'
import {
  IonButton, IonButtons, IonContent, IonHeader, IonItem, IonLabel, IonList, IonListHeader, IonNote, IonTitle, IonToolbar,
} from '@ionic/vue'
import type { MapTrack } from '@/types/map'
import { tracksFrom, tracksInto } from '@/utils/mapGraph'

const props = defineProps<{
  stationId: string
  /** Tracks that pass the current filters. */
  tracks: MapTrack[]
  moveName: (id: string) => string
  stationName: (id: string) => string
}>()

const emit = defineEmits<{ close: []; open: [moveId: string]; start: [] }>()

const groups = computed(() => [
  { title: 'From here', word: 'to', rows: tracksFrom(props.tracks, props.stationId).map((t) => ({ t, other: t.to })) },
  { title: 'Ways in', word: 'from', rows: tracksInto(props.tracks, props.stationId).map((t) => ({ t, other: t.from })) },
])
const canStart = computed(() => props.tracks.some((t) => t.from === props.stationId))
const empty = computed(() => groups.value.every((g) => g.rows.length === 0))
</script>

<template>
  <IonHeader>
    <IonToolbar>
      <IonTitle>{{ stationName(stationId) }}</IonTitle>
      <IonButtons slot="end">
        <IonButton @click="emit('close')">Done</IonButton>
      </IonButtons>
    </IonToolbar>
  </IonHeader>

  <IonContent>
    <div v-if="canStart" class="start">
      <IonButton expand="block" fill="outline" color="medium" @click="emit('start')">Start a route here</IonButton>
    </div>
    <template v-for="group in groups" :key="group.title">
      <IonList v-if="group.rows.length" lines="full">
        <IonListHeader><IonLabel>{{ group.title }}</IonLabel></IonListHeader>
        <IonItem v-for="row in group.rows" :key="row.t.id" button :detail="true" @click="emit('open', row.t.move)">
          <IonLabel>
            <h3 class="move">{{ moveName(row.t.move) }}</h3>
            <IonNote class="other">{{ group.word }} {{ stationName(row.other) }}</IonNote>
          </IonLabel>
        </IonItem>
      </IonList>
    </template>
    <p v-if="empty" class="none">No moves connect here with the current filters.</p>
  </IonContent>
</template>

<style scoped>
.start { padding: var(--app-space-3) var(--app-space-4) 0; }

ion-list-header {
  --color: var(--app-text-dim);
  font-size: var(--app-fs-label);
  font-weight: var(--app-fw-label);
  letter-spacing: var(--app-ls-label);
  text-transform: uppercase;
  min-height: 36px;
}

.move {
  font-size: var(--app-fs-subhead);
  font-weight: var(--app-fw-subhead);
  letter-spacing: var(--app-ls-subhead);
  color: var(--app-text);
}

.other {
  display: block;
  margin-top: 1px;
  font-size: var(--app-fs-small);
  color: var(--app-text-dim);
}

.none {
  margin: 0;
  padding: var(--app-space-5);
  font-size: var(--app-fs-small);
  text-align: center;
  color: var(--app-text-dim);
}
</style>
