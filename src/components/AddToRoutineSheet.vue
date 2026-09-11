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
          <h3>{{ routine.name }}</h3>
          <IonNote>{{ routine.drillIds.length }} drill{{ routine.drillIds.length === 1 ? '' : 's' }}</IonNote>
        </IonLabel>
      </IonItem>
    </IonList>
  </IonContent>
</template>
