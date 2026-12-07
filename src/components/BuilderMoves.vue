<script setup lang="ts">
/** The moves that can be added to the route next. Also the picker when several moves reach one station. */
import { IonButton, IonButtons, IonContent, IonHeader, IonItem, IonLabel, IonList, IonNote, IonTitle, IonToolbar } from '@ionic/vue'
import type { MoveChoice } from '@/composables/useRouteBuilder'

defineProps<{ title: string; rows: MoveChoice[] }>()
const emit = defineEmits<{ close: []; add: [moveId: string] }>()
</script>

<template>
  <IonHeader>
    <IonToolbar>
      <IonTitle>{{ title }}</IonTitle>
      <IonButtons slot="end">
        <IonButton @click="emit('close')">Done</IonButton>
      </IonButtons>
    </IonToolbar>
  </IonHeader>

  <IonContent>
    <IonList v-if="rows.length" lines="full">
      <IonItem v-for="row in rows" :key="row.track.id" button :detail="false" @click="emit('add', row.track.move)">
        <IonLabel>
          <h3 class="move">{{ row.name }}</h3>
          <IonNote class="meta">to {{ row.to }} · {{ row.meta }}</IonNote>
        </IonLabel>
        <IonNote slot="end" class="add">Add</IonNote>
      </IonItem>
    </IonList>
    <p v-else class="none">No moves leave here with the current filters.</p>
  </IonContent>
</template>

<style scoped>
.move {
  font-size: var(--app-fs-subhead);
  font-weight: var(--app-fw-subhead);
  letter-spacing: var(--app-ls-subhead);
  color: var(--app-text);
}

.meta {
  display: block;
  margin-top: 1px;
  font-size: var(--app-fs-small);
  color: var(--app-text-dim);
}

.add {
  font-size: var(--app-fs-small);
  font-weight: 600;
  color: var(--app-text);
}

.none {
  margin: 0;
  padding: var(--app-space-5);
  font-size: var(--app-fs-small);
  text-align: center;
  color: var(--app-text-dim);
}
</style>
