<script setup lang="ts">
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  IonList,
  IonNote,
  IonPage,
  IonTitle,
  IonToolbar,
  alertController,
} from '@ionic/vue'
import { addOutline, listOutline } from 'ionicons/icons'
import EmptyState from '@/components/EmptyState.vue'
import { useRoutinesStore } from '@/stores/routines'
import { useContentStore } from '@/stores/content'
import { totalMinutes } from '@/utils/routine'

const routines = useRoutinesStore()
const content = useContentStore()

async function promptCreate(): Promise<void> {
  const alert = await alertController.create({
    header: 'New routine',
    inputs: [{ name: 'name', type: 'text', placeholder: 'e.g. Tuesday guard work' }],
    buttons: [
      { text: 'Cancel', role: 'cancel' },
      {
        text: 'Create',
        handler: (data: { name?: string }) => {
          const name = (data.name ?? '').trim()
          if (!name) return false
          void routines.create(name)
          return true
        },
      },
    ],
  })
  await alert.present()
}

async function confirmDelete(id: string, name: string): Promise<void> {
  const alert = await alertController.create({
    header: 'Delete routine?',
    message: `"${name}" will be permanently removed.`,
    buttons: [
      { text: 'Cancel', role: 'cancel' },
      { text: 'Delete', role: 'destructive', handler: () => void routines.remove(id) },
    ],
  })
  await alert.present()
}

function summary(drillIds: string[]): string {
  const count = drillIds.length
  const minutes = totalMinutes(content.resolveDrills(drillIds))
  const drills = `${count} drill${count === 1 ? '' : 's'}`
  return minutes > 0 ? `${drills} · ${minutes} min` : drills
}
</script>

<template>
  <IonPage>
    <IonHeader>
      <IonToolbar>
        <IonTitle>Routines</IonTitle>
        <IonButtons slot="end">
          <IonButton aria-label="New routine" @click="promptCreate">
            <IonIcon slot="icon-only" :icon="addOutline" />
          </IonButton>
        </IonButtons>
      </IonToolbar>
    </IonHeader>

    <IonContent>
      <IonList v-if="routines.count > 0" lines="full">
        <IonItemSliding v-for="routine in routines.sorted" :key="routine.id">
          <IonItem :router-link="`/tabs/routines/${routine.id}`" :detail="true" button>
            <IonLabel>
              <h2>{{ routine.name }}</h2>
              <IonNote>{{ summary(routine.drillIds) }}</IonNote>
            </IonLabel>
          </IonItem>
          <IonItemOptions side="end">
            <IonItemOption color="danger" @click="confirmDelete(routine.id, routine.name)">
              Delete
            </IonItemOption>
          </IonItemOptions>
        </IonItemSliding>
      </IonList>

      <EmptyState
        v-else
        :icon="listOutline"
        title="No routines yet"
        message="Build an ordered sequence of drills for your next session. Tap + to start one, or add drills from any drill page."
      />
    </IonContent>
  </IonPage>
</template>
