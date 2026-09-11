<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonModal,
  IonNote,
  IonPage,
  IonReorder,
  IonReorderGroup,
  IonTitle,
  IonToolbar,
  alertController,
} from '@ionic/vue'
import type { ItemReorderEventDetail } from '@ionic/vue'
import { addOutline, createOutline, listOutline, trashOutline } from 'ionicons/icons'
import EmptyState from '@/components/EmptyState.vue'
import AddDrillsModal from '@/components/AddDrillsModal.vue'
import { useContentStore } from '@/stores/content'
import { useRoutinesStore } from '@/stores/routines'
import { formatMinutes, totalMinutes } from '@/utils/routine'

const route = useRoute()
const router = useRouter()
const content = useContentStore()
const routines = useRoutinesStore()

const showAddDrills = ref(false)
const routineId = computed(() => String(route.params['id'] ?? ''))
const routine = computed(() => routines.find(routineId.value))
const drills = computed(() => (routine.value ? content.resolveDrills(routine.value.drillIds) : []))
const duration = computed(() => formatMinutes(totalMinutes(drills.value)))

async function handleReorder(event: CustomEvent<ItemReorderEventDetail>): Promise<void> {
  const { from, to } = event.detail
  // Complete the gesture first so Ionic's DOM matches the store we are about to
  // update; otherwise the list visually snaps back before the state lands.
  event.detail.complete()
  await routines.reorder(routineId.value, from, to)
}

async function promptRename(): Promise<void> {
  if (!routine.value) return
  const alert = await alertController.create({
    header: 'Rename routine',
    inputs: [{ name: 'name', type: 'text', value: routine.value.name }],
    buttons: [
      { text: 'Cancel', role: 'cancel' },
      {
        text: 'Save',
        handler: (data: { name?: string }) => {
          void routines.rename(routineId.value, data.name ?? '')
        },
      },
    ],
  })
  await alert.present()
}

async function confirmDelete(): Promise<void> {
  if (!routine.value) return
  const alert = await alertController.create({
    header: 'Delete routine?',
    message: `"${routine.value.name}" will be permanently removed.`,
    buttons: [
      { text: 'Cancel', role: 'cancel' },
      {
        text: 'Delete',
        role: 'destructive',
        handler: () => {
          void routines.remove(routineId.value).then(() => router.replace('/tabs/routines'))
        },
      },
    ],
  })
  await alert.present()
}
</script>

<template>
  <IonPage>
    <IonHeader>
      <IonToolbar>
        <IonButtons slot="start">
          <IonBackButton default-href="/tabs/routines" />
        </IonButtons>
        <IonTitle>{{ routine?.name ?? 'Routine' }}</IonTitle>
        <IonButtons slot="end">
          <IonButton aria-label="Rename routine" @click="promptRename">
            <IonIcon slot="icon-only" :icon="createOutline" />
          </IonButton>
          <IonButton aria-label="Delete routine" color="danger" @click="confirmDelete">
            <IonIcon slot="icon-only" :icon="trashOutline" />
          </IonButton>
        </IonButtons>
      </IonToolbar>
    </IonHeader>

    <IonContent>
      <template v-if="routine">
        <div class="summary">
          <h1>{{ routine.name }}</h1>
          <IonNote>
            {{ drills.length }} drill{{ drills.length === 1 ? '' : 's' }} · {{ duration }}
          </IonNote>
        </div>

        <div class="actions">
          <IonButton expand="block" fill="outline" @click="showAddDrills = true">
            <IonIcon slot="start" :icon="addOutline" />
            Add drills
          </IonButton>
        </div>

        <IonList v-if="drills.length" lines="full">
          <IonReorderGroup :disabled="false" @ion-item-reorder="handleReorder">
            <IonItem
              v-for="(drill, index) in drills"
              :key="drill.id"
              :router-link="`/tabs/routines/drill/${drill.id}`"
              button
              :detail="false"
            >
              <IonNote slot="start" class="index">{{ index + 1 }}</IonNote>
              <IonLabel>
                <h3>{{ drill.name }}</h3>
                <IonNote>{{ drill.focusArea }} · {{ drill.durationMinutes }} min</IonNote>
              </IonLabel>
              <IonReorder slot="end" />
            </IonItem>
          </IonReorderGroup>
        </IonList>

        <EmptyState
          v-else
          :icon="listOutline"
          title="No drills yet"
          message="Add drills to build your session. Drag to reorder them once you have a few."
        />
      </template>

      <EmptyState
        v-else
        :icon="listOutline"
        title="Routine not found"
        message="This routine has been deleted."
      />

      <IonModal :is-open="showAddDrills" @did-dismiss="showAddDrills = false">
        <AddDrillsModal
          v-if="routine"
          :routine-id="routine.id"
          :existing-ids="routine.drillIds"
          @close="showAddDrills = false"
        />
      </IonModal>
    </IonContent>
  </IonPage>
</template>

<style scoped>
.summary {
  padding: 16px 16px 0;
}

.summary h1 {
  margin: 0 0 2px;
  font-size: 1.5rem;
  font-weight: 700;
}

.actions {
  padding: 12px 16px 4px;
}

.index {
  font-variant-numeric: tabular-nums;
  font-size: 0.85rem;
  min-width: 1.5em;
}
</style>
