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
        <IonButton strong @click="emit('close')">Done</IonButton>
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
  padding: 12px 16px 4px;
}

.group h3 {
  margin: 0 0 8px;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--ion-color-medium);
}
</style>
