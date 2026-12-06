<script setup lang="ts">
/** A route as numbered steps. Used for planned, saved and shared routes, and for lines. */
import { IonItem, IonLabel, IonList, IonNote } from '@ionic/vue'
import type { MapTrack } from '@/types/map'

defineProps<{
  steps: MapTrack[]
  moveName: (id: string) => string
  stationName: (id: string) => string
  /** Track ids the current filters would normally hide. */
  hidden: Set<string>
}>()

const emit = defineEmits<{ open: [moveId: string] }>()
</script>

<template>
  <IonList lines="full">
    <IonItem v-for="(step, i) in steps" :key="`${i}-${step.id}`" button :detail="true" @click="emit('open', step.move)">
      <span slot="start" class="number" aria-hidden="true">{{ i + 1 }}</span>
      <IonLabel>
        <h3 class="move">{{ moveName(step.move) }}</h3>
        <IonNote class="to">
          {{ stationName(step.from) }} to {{ stationName(step.to) }}
          <template v-if="hidden.has(step.id)"> · hidden by your filters</template>
        </IonNote>
      </IonLabel>
    </IonItem>
  </IonList>
</template>

<style scoped>
.number {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  margin-right: var(--app-space-3);
  font-size: var(--app-fs-small);
  font-weight: 700;
  color: var(--app-bg);
  background: var(--app-text);
  border-radius: var(--app-radius-sm);
}

.move {
  font-size: var(--app-fs-subhead);
  font-weight: var(--app-fw-subhead);
  letter-spacing: var(--app-ls-subhead);
  color: var(--app-text);
}

.to {
  display: block;
  margin-top: 1px;
  font-size: var(--app-fs-small);
  color: var(--app-text-dim);
}
</style>
