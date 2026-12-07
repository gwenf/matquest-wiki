<script setup lang="ts">
/** A route drawn on the map, listed as steps, with save and share. */
import { ref } from 'vue'
import {
  IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonInput, IonItem, IonTitle, IonToolbar,
} from '@ionic/vue'
import { shareOutline } from 'ionicons/icons'
import RouteSteps from './RouteSteps.vue'
import type { ShownRoute } from '@/composables/useMapSelection'
import { MAX_ROUTE_NAME } from '@/utils/routeLink'

const props = defineProps<{
  route: ShownRoute
  /** Track ids in this route that the current filters would hide. */
  hidden: Set<string>
  canShare: boolean
  moveName: (id: string) => string
  stationName: (id: string) => string
}>()

const emit = defineEmits<{ close: []; open: [moveId: string]; save: [name: string]; share: []; edit: [] }>()

const name = ref('')

function save(): void {
  emit('save', props.route.source === 'planned' ? name.value || 'My A game' : props.route.title)
}
</script>

<template>
  <IonHeader>
    <IonToolbar>
      <!-- A shared name is untrusted input: interpolated as text, never as HTML. -->
      <IonTitle>{{ route.title }}</IonTitle>
      <IonButtons slot="end">
        <IonButton @click="emit('close')">Done</IonButton>
      </IonButtons>
    </IonToolbar>
  </IonHeader>

  <IonContent>
    <p v-if="route.source === 'shared'" class="notice">
      Someone shared this route with you. It is not saved until you save it.
    </p>
    <p v-if="route.dropped > 0" class="notice">
      {{ route.dropped }} step{{ route.dropped === 1 ? ' was' : 's were' }} removed because the move is no
      longer in the library.
    </p>
    <p v-if="route.steps.length === 0" class="notice">Nothing is left of this route to show.</p>

    <RouteSteps
      :steps="route.steps"
      :hidden="hidden"
      :move-name="moveName"
      :station-name="stationName"
      @open="(id) => emit('open', id)"
    />

    <div v-if="route.source !== 'saved' && route.steps.length" class="save">
      <IonItem v-if="route.source === 'planned'" lines="none">
        <IonInput
          v-model="name"
          label="Name"
          label-placement="stacked"
          placeholder="e.g. My A game"
          :maxlength="MAX_ROUTE_NAME"
          @keyup.enter="save"
        />
      </IonItem>
      <IonButton expand="block" @click="save">
        {{ route.source === 'planned' ? 'Save as my A game' : 'Save to my routes' }}
      </IonButton>
    </div>

    <div v-if="route.steps.length && route.source !== 'line'" class="edit">
      <IonButton expand="block" fill="outline" color="medium" @click="emit('edit')">Edit in builder</IonButton>
    </div>

    <div v-if="canShare && route.steps.length" class="share">
      <IonButton expand="block" fill="outline" color="medium" @click="emit('share')">
        <IonIcon slot="start" :icon="shareOutline" aria-hidden="true" />
        Share this route
      </IonButton>
    </div>
  </IonContent>
</template>

<style scoped>
.notice {
  margin: 0;
  padding: var(--app-space-3) var(--app-space-4);
  font-size: var(--app-fs-small);
  line-height: 1.5;
  color: var(--app-text-dim);
  border-bottom: 1px solid var(--app-border);
}

.save {
  padding: var(--app-space-3) var(--app-space-4) 0;
}

.edit {
  padding: var(--app-space-3) var(--app-space-4) 0;
}

.share {
  padding: var(--app-space-3) var(--app-space-4) var(--app-space-5);
}

.save ion-item {
  --background: transparent;
  --padding-start: 0;
  margin-bottom: var(--app-space-3);
}
</style>
