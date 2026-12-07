<script setup lang="ts">
/** Pick a start and a finish; get the route with the fewest moves. */
import { ref } from 'vue'
import {
  IonButton, IonButtons, IonContent, IonHeader, IonItem, IonList, IonSelect, IonSelectOption, IonTitle, IonToolbar,
} from '@ionic/vue'
import SavedRoutes from './SavedRoutes.vue'
import type { DrawnStation } from '@/composables/useMapData'
import type { SavedRoute } from '@/stores/mapRoutes'
import type { MapTrack } from '@/types/map'

const props = defineProps<{
  stations: DrawnStation[]
  /** Route finding with the active filters already applied. */
  find: (start: string, finish: string) => MapTrack[] | null
}>()

const emit = defineEmits<{
  close: []
  found: [start: string, finish: string, steps: MapTrack[]]
  saved: [route: SavedRoute]
  edit: [route: SavedRoute]
}>()

// A submission ends a route, so it can be a finish but never a start.
const starts = props.stations.filter((s) => !s.terminal)
const start = ref(starts[0]?.id ?? '')
const finish = ref(props.stations[props.stations.length - 1]?.id ?? '')
const message = ref('')

const nameOf = (id: string): string => props.stations.find((s) => s.id === id)?.name ?? id

function go(): void {
  const steps = props.find(start.value, finish.value)
  if (steps === null) {
    message.value = `No route from ${nameOf(start.value)} to ${nameOf(finish.value)} with the current filters.`
  } else if (steps.length === 0) {
    message.value = 'You are already there. Pick a different finish.'
  } else {
    message.value = ''
    emit('found', start.value, finish.value, steps)
  }
}
</script>

<template>
  <IonHeader>
    <IonToolbar>
      <IonTitle>Routes</IonTitle>
      <IonButtons slot="end">
        <IonButton @click="emit('close')">Done</IonButton>
      </IonButtons>
    </IonToolbar>
  </IonHeader>

  <IonContent>
    <IonList lines="full">
      <IonItem>
        <IonSelect v-model="start" label="Start" interface="popover">
          <IonSelectOption v-for="s in starts" :key="s.id" :value="s.id">{{ s.name }}</IonSelectOption>
        </IonSelect>
      </IonItem>
      <IonItem>
        <IonSelect v-model="finish" label="Finish" interface="popover">
          <IonSelectOption v-for="s in stations" :key="s.id" :value="s.id">{{ s.name }}</IonSelectOption>
        </IonSelect>
      </IonItem>
    </IonList>

    <div class="actions">
      <IonButton expand="block" @click="go">Find route</IonButton>
      <p v-if="message" class="message" role="status">{{ message }}</p>
    </div>

    <SavedRoutes @open="(route) => emit('saved', route)" @edit="(route) => emit('edit', route)" />
  </IonContent>
</template>

<style scoped>
.actions {
  padding: var(--app-space-4);
}

.message {
  margin: var(--app-space-3) 0 0;
  font-size: var(--app-fs-small);
  line-height: 1.5;
  text-align: center;
  color: var(--app-text-dim);
}
</style>
