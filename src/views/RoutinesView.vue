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
  if (count === 0) return 'Empty — no drills added'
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
              <h2 class="routine-name">{{ routine.name }}</h2>
              <IonNote class="routine-summary">{{ summary(routine.drillIds) }}</IonNote>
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
        message="A routine is an ordered list of drills — what you actually plan to run at training, in the order you plan to run it."
        hint="Stored on this device · never synced"
        action-label="New routine"
        @action="promptCreate"
      />
    </IonContent>
  </IonPage>
</template>

<style scoped>
ion-item {
  --padding-top: var(--app-space-2);
  --padding-bottom: var(--app-space-2);
}

.routine-name {
  font-size: var(--app-fs-subhead);
  font-weight: var(--app-fw-subhead);
  letter-spacing: var(--app-ls-subhead);
  color: var(--app-text);
}

.routine-summary {
  display: block;
  margin-top: 1px;
  font-size: var(--app-fs-label);
  font-weight: var(--app-fw-label);
  letter-spacing: var(--app-ls-label);
  text-transform: uppercase;
  color: var(--app-text-dim);
}
</style>
