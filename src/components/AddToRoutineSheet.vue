<script setup lang="ts">
import { ref } from 'vue'
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonNote,
  IonTitle,
  IonToolbar,
  toastController,
} from '@ionic/vue'
import { useRoutinesStore } from '@/stores/routines'

const props = defineProps<{ drillId: string }>()
const emit = defineEmits<{ close: [] }>()

const routines = useRoutinesStore()
const newName = ref('')

async function notify(message: string): Promise<void> {
  const toast = await toastController.create({ message, duration: 1600, position: 'bottom' })
  await toast.present()
}

async function addTo(routineId: string, routineName: string): Promise<void> {
  await routines.addDrills(routineId, [props.drillId])
  await notify(`Added to ${routineName}`)
  emit('close')
}

async function createAndAdd(): Promise<void> {
  const name = newName.value.trim()
  if (!name) return
  const routine = await routines.create(name, [props.drillId])
  newName.value = ''
  await notify(`Created ${routine.name}`)
  emit('close')
}
</script>

<template>
  <IonHeader>
    <IonToolbar>
      <IonTitle>Add to routine</IonTitle>
      <IonButtons slot="end">
        <IonButton @click="emit('close')">Cancel</IonButton>
      </IonButtons>
    </IonToolbar>
  </IonHeader>

  <IonContent>
    <IonList>
      <IonListHeader><IonLabel>New routine</IonLabel></IonListHeader>
      <IonItem>
        <IonInput
          v-model="newName"
          label="Name"
          label-placement="stacked"
          placeholder="e.g. Tuesday guard work"
          @keyup.enter="createAndAdd"
        />
      </IonItem>
      <IonItem lines="none">
        <IonButton slot="end" :disabled="!newName.trim()" @click="createAndAdd">
          Create and add
        </IonButton>
      </IonItem>
    </IonList>

    <IonList v-if="routines.count > 0">
      <IonListHeader><IonLabel>Existing routines</IonLabel></IonListHeader>
      <IonItem
        v-for="routine in routines.sorted"
        :key="routine.id"
        button
        :detail="false"
        @click="addTo(routine.id, routine.name)"
      >
        <IonLabel>
          <h3 class="routine-name">{{ routine.name }}</h3>
          <IonNote class="routine-meta">
            {{ routine.drillIds.length }} drill{{ routine.drillIds.length === 1 ? '' : 's' }}
          </IonNote>
        </IonLabel>
      </IonItem>
    </IonList>
    <p v-else class="first-time">
      You have no routines yet — name one above and this drill becomes its first entry.
    </p>
  </IonContent>
</template>

<style scoped>
ion-list-header {
  --color: var(--app-text-dim);
  font-size: var(--app-fs-label);
  font-weight: var(--app-fw-label);
  letter-spacing: var(--app-ls-label);
  text-transform: uppercase;
  min-height: 36px;
}

.routine-name {
  font-size: var(--app-fs-subhead);
  font-weight: var(--app-fw-subhead);
  letter-spacing: var(--app-ls-subhead);
  color: var(--app-text);
}

.routine-meta {
  display: block;
  margin-top: 1px;
  font-size: var(--app-fs-label);
  font-weight: var(--app-fw-label);
  letter-spacing: var(--app-ls-label);
  text-transform: uppercase;
  color: var(--app-text-dim);
}

/* Not an empty state — the form above it is the action, so this is one line of
   orientation rather than a full plate. */
.first-time {
  margin: 0;
  padding: var(--app-space-5) var(--app-space-5) 0;
  font-size: var(--app-fs-small);
  line-height: 1.55;
  text-align: center;
  color: var(--app-text-dim);
}
</style>
