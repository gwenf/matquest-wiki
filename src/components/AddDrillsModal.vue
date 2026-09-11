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
        <IonButton strong :disabled="selected.length === 0" @click="confirm">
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
          <h3>{{ drill.name }}</h3>
          <IonNote>{{ drill.focusArea }} · {{ drill.durationMinutes }} min</IonNote>
        </IonLabel>
      </IonItem>
    </IonList>

    <p v-else class="empty">
      {{ available.length === 0 ? 'Every drill is already in this routine.' : 'No drills match that search.' }}
    </p>
  </IonContent>
</template>

<style scoped>
.empty {
  padding: 40px 32px;
  text-align: center;
  color: var(--ion-color-medium);
  line-height: 1.5;
}
</style>
