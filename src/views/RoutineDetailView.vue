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
import { addOutline, alertCircleOutline, createOutline, listOutline, trashOutline } from 'ionicons/icons'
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
              <IonNote slot="start" class="index">{{ String(index + 1).padStart(2, '0') }}</IonNote>
              <IonLabel>
                <h3 class="drill-name">{{ drill.name }}</h3>
                <IonNote class="drill-meta">{{ drill.focusArea }} · {{ drill.durationMinutes }} min</IonNote>
              </IonLabel>
              <IonReorder slot="end" />
            </IonItem>
          </IonReorderGroup>
        </IonList>

        <EmptyState
          v-else
          :icon="listOutline"
          title="No drills yet"
          message="Add drills to build the session. Once there are two or more you can drag the handle on the right to set the order you will run them in."
          action-label="Add drills"
          @action="showAddDrills = true"
        />
      </template>

      <EmptyState
        v-else
        :icon="alertCircleOutline"
        tone="alert"
        title="Routine not found"
        message="This routine has been deleted, or it was never on this device — routines are stored locally and do not sync."
        action-label="Back to routines"
        action-href="/tabs/routines"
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
  padding: var(--app-space-4) var(--app-space-4) 0;
}

.summary h1 {
  margin: 0 0 2px;
  font-size: var(--app-fs-title);
  font-weight: var(--app-fw-title);
  letter-spacing: var(--app-ls-title);
  line-height: var(--app-lh-title);
  color: var(--app-text);
}

.summary ion-note {
  font-size: var(--app-fs-label);
  font-weight: var(--app-fw-label);
  letter-spacing: var(--app-ls-label);
  text-transform: uppercase;
  color: var(--app-text-dim);
}

.actions {
  padding: var(--app-space-4) var(--app-space-4) var(--app-space-1);
}

.actions ion-button {
  --border-radius: var(--app-radius-md);
  --border-width: 1px;
  --border-color: var(--ion-color-primary);
  min-height: var(--app-tap-min);
  font-weight: 600;
  letter-spacing: -0.005em;
  text-transform: none;
}

/* The running order is the point of a routine, so the number is set in the
   accent and on tabular figures — it stays put as the list is dragged. */
.index {
  font-variant-numeric: tabular-nums;
  font-size: var(--app-fs-label);
  font-weight: var(--app-fw-label);
  letter-spacing: var(--app-ls-label);
  color: var(--ion-color-primary);
  min-width: 2ch;
  margin-inline-end: var(--app-space-3);
}

.drill-name {
  font-size: var(--app-fs-subhead);
  font-weight: var(--app-fw-subhead);
  letter-spacing: var(--app-ls-subhead);
  color: var(--app-text);
}

.drill-meta {
  display: block;
  margin-top: 1px;
  font-size: var(--app-fs-small);
  color: var(--app-text-dim);
}
</style>
