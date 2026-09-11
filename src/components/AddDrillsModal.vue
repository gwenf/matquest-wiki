<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  IonButton,
  IonButtons,
  IonCheckbox,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonSearchbar,
  IonTitle,
  IonToolbar,
} from '@ionic/vue'
import { checkmarkCircleOutline, searchOutline } from 'ionicons/icons'
import EmptyState from '@/components/EmptyState.vue'
import { useContentStore } from '@/stores/content'
import { useRoutinesStore } from '@/stores/routines'
import { searchContent } from '@/utils/search'
import { isDrill } from '@/types/content'
import type { Drill } from '@/types/content'

const props = defineProps<{
  routineId: string
  existingIds: string[]
}>()
const emit = defineEmits<{ close: [] }>()

const content = useContentStore()
const routines = useRoutinesStore()

const query = ref('')
const selected = ref<string[]>([])

const available = computed<Drill[]>(() => {
  const existing = new Set(props.existingIds)
  return content.drills.filter((drill) => !existing.has(drill.id))
})

const results = computed<Drill[]>(() =>
  searchContent(available.value, query.value).filter(isDrill),
)

function toggle(id: string): void {
  const index = selected.value.indexOf(id)
  if (index === -1) selected.value.push(id)
  else selected.value.splice(index, 1)
}

async function confirm(): Promise<void> {
  if (selected.value.length > 0) {
    await routines.addDrills(props.routineId, selected.value)
  }
  emit('close')
}
</script>

<template>
  <IonHeader>
    <IonToolbar>
      <IonTitle>Add drills</IonTitle>
      <IonButtons slot="start">
        <IonButton @click="emit('close')">Cancel</IonButton>
      </IonButtons>
      <IonButtons slot="end">
        <IonButton strong color="primary" :disabled="selected.length === 0" @click="confirm">
          Add{{ selected.length > 0 ? ` (${selected.length})` : '' }}
        </IonButton>
      </IonButtons>
    </IonToolbar>
    <IonToolbar>
      <IonSearchbar v-model="query" :debounce="150" placeholder="Search drills" />
    </IonToolbar>
  </IonHeader>

  <IonContent>
    <IonList v-if="results.length" lines="full">
      <IonItem v-for="drill in results" :key="drill.id" button :detail="false" @click="toggle(drill.id)">
        <IonCheckbox slot="start" :checked="selected.includes(drill.id)" aria-hidden="true" />
        <IonLabel>
          <h3 class="drill-name">{{ drill.name }}</h3>
          <IonNote class="drill-meta">{{ drill.focusArea }} · {{ drill.durationMinutes }} min</IonNote>
        </IonLabel>
      </IonItem>
    </IonList>

    <EmptyState
      v-else
      :icon="available.length === 0 ? checkmarkCircleOutline : searchOutline"
      :title="available.length === 0 ? 'Everything is already in' : 'No drills match that'"
      :message="
        available.length === 0
          ? 'Every drill in the library is already part of this routine. Remove one to make room, or start a second routine.'
          : 'This picker searches drills only — moves are not addable to a routine. Try a focus area like retention or takedowns.'
      "
    />
  </IonContent>
</template>

<style scoped>
ion-searchbar {
  padding: 0 var(--app-space-3) var(--app-space-3);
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
