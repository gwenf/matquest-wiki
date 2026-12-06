<script setup lang="ts">
/** The map's two filters: a difficulty ceiling, and gi or no-gi. */
import { IonSelect, IonSelectOption } from '@ionic/vue'
import type { Difficulty } from '@/types/content'
import type { GiChoice, MapFilters } from '@/utils/mapFilter'

const props = defineProps<{ filters: MapFilters }>()
const emit = defineEmits<{ change: [filters: MapFilters] }>()

const LEVELS: Array<{ value: Difficulty; label: string }> = [
  { value: 'fundamental', label: 'Fundamental only' },
  { value: 'intermediate', label: 'Up to intermediate' },
  { value: 'advanced', label: 'All levels' },
]

const GI: Array<{ value: GiChoice; label: string }> = [
  { value: 'all', label: 'Gi & no-gi' },
  { value: 'gi', label: 'Gi' },
  { value: 'no-gi', label: 'No-gi' },
]

function setLevel(e: CustomEvent<{ value: Difficulty }>): void {
  emit('change', { ...props.filters, maxDifficulty: e.detail.value })
}

function setGi(e: CustomEvent<{ value: GiChoice }>): void {
  emit('change', { ...props.filters, gi: e.detail.value })
}
</script>

<template>
  <div class="controls">
    <IonSelect
      class="select"
      aria-label="Difficulty"
      interface="popover"
      :value="filters.maxDifficulty"
      @ion-change="setLevel"
    >
      <IonSelectOption v-for="o in LEVELS" :key="o.value" :value="o.value">{{ o.label }}</IonSelectOption>
    </IonSelect>
    <IonSelect class="select" aria-label="Gi or no-gi" interface="popover" :value="filters.gi" @ion-change="setGi">
      <IonSelectOption v-for="o in GI" :key="o.value" :value="o.value">{{ o.label }}</IonSelectOption>
    </IonSelect>
  </div>
</template>

<style scoped>
.controls {
  display: flex;
  gap: var(--app-space-3);
  padding: 0 var(--app-space-4) var(--app-space-2);
}

.select {
  flex: 1;
  min-width: 0;
  min-height: 44px;
  --padding-start: var(--app-space-3);
  --padding-end: var(--app-space-3);
  font-size: var(--app-fs-small);
  font-weight: 600;
  color: var(--app-text);
  background: var(--app-track);
  border-radius: var(--app-radius-md);
}
</style>
