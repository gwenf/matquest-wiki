<script setup lang="ts">
import {
  IonButton,
  IonButtons,
  IonChip,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonTitle,
  IonToggle,
  IonToolbar,
} from '@ionic/vue'
import {
  CATEGORIES,
  CATEGORY_LABELS,
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  DRILL_TYPES,
  DRILL_TYPE_LABELS,
  GI_NO_GI,
  GI_NO_GI_LABELS,
  MOVE_TYPES,
  MOVE_TYPE_LABELS,
  POSITIONS,
  POSITION_LABELS,
} from '@/types/content'
import type { Filters } from '@/utils/search'
import { countActiveFilters, emptyFilters } from '@/utils/search'

const filters = defineModel<Filters>({ required: true })
const emit = defineEmits<{ close: [] }>()

/** Toggles one value inside a filter group, replacing the array so Vue reacts. */
function toggle<K extends keyof Filters>(
  group: K,
  value: Filters[K] extends Array<infer V> ? V : never,
): void {
  const current = filters.value[group] as unknown as Array<typeof value>
  const next = current.includes(value)
    ? current.filter((v) => v !== value)
    : [...current, value]
  filters.value = { ...filters.value, [group]: next }
}

function isOn<K extends keyof Filters>(
  group: K,
  value: Filters[K] extends Array<infer V> ? V : never,
): boolean {
  return (filters.value[group] as unknown as Array<typeof value>).includes(value)
}

function clearAll(): void {
  filters.value = emptyFilters()
}
</script>

<template>
  <IonHeader>
    <IonToolbar>
      <IonTitle>Filters</IonTitle>
      <IonButtons slot="start">
        <IonButton :disabled="countActiveFilters(filters) === 0" @click="clearAll">Clear</IonButton>
      </IonButtons>
      <IonButtons slot="end">
        <IonButton strong color="primary" @click="emit('close')">Done</IonButton>
      </IonButtons>
    </IonToolbar>
  </IonHeader>

  <IonContent class="ion-padding-bottom">
    <IonList>
      <IonItem lines="none">
        <IonToggle
          :checked="filters.favoritesOnly"
          @ion-change="filters = { ...filters, favoritesOnly: !filters.favoritesOnly }"
        >
          Favorites only
        </IonToggle>
      </IonItem>
      <IonItem lines="none">
        <IonToggle
          :checked="filters.hasVideo"
          @ion-change="filters = { ...filters, hasVideo: !filters.hasVideo }"
        >
          Has video
        </IonToggle>
      </IonItem>
    </IonList>

    <section class="group">
      <h3>Show</h3>
      <IonChip
        v-for="t in (['move', 'drill'] as const)"
        :key="t"
        :outline="!isOn('types', t)"
        :color="isOn('types', t) ? 'primary' : undefined"
        @click="toggle('types', t)"
      >
        <IonLabel>{{ t === 'move' ? 'Moves' : 'Drills' }}</IonLabel>
      </IonChip>
    </section>

    <section class="group">
      <h3>Category</h3>
      <IonChip
        v-for="c in CATEGORIES"
        :key="c"
        :outline="!isOn('categories', c)"
        :color="isOn('categories', c) ? 'primary' : undefined"
        @click="toggle('categories', c)"
      >
        <IonLabel>{{ CATEGORY_LABELS[c] }}</IonLabel>
      </IonChip>
    </section>

    <section class="group">
      <h3>Position</h3>
      <IonChip
        v-for="p in POSITIONS"
        :key="p"
        :outline="!isOn('positions', p)"
        :color="isOn('positions', p) ? 'primary' : undefined"
        @click="toggle('positions', p)"
      >
        <IonLabel>{{ POSITION_LABELS[p] }}</IonLabel>
      </IonChip>
    </section>

    <section class="group">
      <h3>Move type</h3>
      <IonChip
        v-for="m in MOVE_TYPES"
        :key="m"
        :outline="!isOn('moveTypes', m)"
        :color="isOn('moveTypes', m) ? 'primary' : undefined"
        @click="toggle('moveTypes', m)"
      >
        <IonLabel>{{ MOVE_TYPE_LABELS[m] }}</IonLabel>
      </IonChip>
    </section>

    <section class="group">
      <h3>Drill type</h3>
      <IonChip
        v-for="d in DRILL_TYPES"
        :key="d"
        :outline="!isOn('drillTypes', d)"
        :color="isOn('drillTypes', d) ? 'primary' : undefined"
        @click="toggle('drillTypes', d)"
      >
        <IonLabel>{{ DRILL_TYPE_LABELS[d] }}</IonLabel>
      </IonChip>
    </section>

    <section class="group">
      <h3>Difficulty</h3>
      <IonChip
        v-for="d in DIFFICULTIES"
        :key="d"
        :outline="!isOn('difficulties', d)"
        :color="isOn('difficulties', d) ? 'primary' : undefined"
        @click="toggle('difficulties', d)"
      >
        <IonLabel>{{ DIFFICULTY_LABELS[d] }}</IonLabel>
      </IonChip>
    </section>

    <section class="group">
      <h3>Gi / No-gi</h3>
      <IonChip
        v-for="g in GI_NO_GI"
        :key="g"
        :outline="!isOn('giNoGi', g)"
        :color="isOn('giNoGi', g) ? 'primary' : undefined"
        @click="toggle('giNoGi', g)"
      >
        <IonLabel>{{ GI_NO_GI_LABELS[g] }}</IonLabel>
      </IonChip>
    </section>
  </IonContent>
</template>

<style scoped>
.group {
  padding: var(--app-space-3) var(--app-space-4) var(--app-space-1);
}

/* Same ruled label as DetailSection, so a filter group and a spec section read
   as the same kind of thing. */
.group h3 {
  display: flex;
  align-items: center;
  gap: var(--app-space-3);
  margin: 0 0 var(--app-space-3);
  font-size: var(--app-fs-label);
  font-weight: var(--app-fw-label);
  letter-spacing: var(--app-ls-label);
  text-transform: uppercase;
  color: var(--app-text-dim);
}

.group h3::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--app-border);
}

/* Chips are the one place the user sets state, so on/off has to be unmissable
   at arm's length: filled and inverted, not merely tinted. */
.group ion-chip {
  --background: var(--app-surface);
  --color: var(--app-text-dim);
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  min-height: 34px;
  margin: 0 var(--app-space-1) var(--app-space-1) 0;
  font-size: var(--app-fs-small);
}

.group ion-chip[color='primary'] {
  --background: var(--ion-color-primary);
  --color: var(--ion-color-primary-contrast);
  border-color: var(--ion-color-primary);
  font-weight: 600;
}

ion-toolbar ion-button[strong] {
  font-weight: 600;
}
</style>
