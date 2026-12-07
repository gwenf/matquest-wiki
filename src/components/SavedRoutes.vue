<script setup lang="ts">
/** Saved routes: open one on the map, rename it, or delete it. */
import {
  IonButton, IonIcon, IonItem, IonLabel, IonList, IonListHeader, IonNote, alertController,
} from '@ionic/vue'
import { createOutline, trashOutline } from 'ionicons/icons'
import { useMapRoutesStore } from '@/stores/mapRoutes'
import type { SavedRoute } from '@/stores/mapRoutes'
import { MAX_ROUTE_NAME } from '@/utils/routeLink'

const emit = defineEmits<{ open: [route: SavedRoute]; edit: [route: SavedRoute] }>()
const routes = useMapRoutesStore()

async function rename(route: SavedRoute): Promise<void> {
  const alert = await alertController.create({
    header: 'Rename route',
    inputs: [{ name: 'name', type: 'text', value: route.name, attributes: { maxlength: MAX_ROUTE_NAME } }],
    buttons: [
      { text: 'Cancel', role: 'cancel' },
      {
        text: 'Rename',
        handler: (data: { name?: string }) => {
          if (!(data.name ?? '').trim()) return false
          void routes.rename(route.id, data.name ?? '')
          return true
        },
      },
    ],
  })
  await alert.present()
}

async function confirmDelete(route: SavedRoute): Promise<void> {
  const alert = await alertController.create({
    header: 'Delete route?',
    // Alert messages can render markup, and a route name may have come from a
    // shared link — so the name stays out of the message.
    message: 'This saved route will be permanently removed.',
    buttons: [
      { text: 'Cancel', role: 'cancel' },
      { text: 'Delete', role: 'destructive', handler: () => void routes.remove(route.id) },
    ],
  })
  await alert.present()
}
</script>

<template>
  <IonList lines="full">
    <IonListHeader><IonLabel>My routes</IonLabel></IonListHeader>
    <IonItem v-for="route in routes.sorted" :key="route.id" button :detail="false" @click="emit('open', route)">
      <IonLabel>
        <h3 class="name">{{ route.name }}</h3>
        <IonNote class="meta">{{ route.moveIds.length }} move{{ route.moveIds.length === 1 ? '' : 's' }}</IonNote>
      </IonLabel>
      <IonButton slot="end" fill="clear" color="medium" :aria-label="`Edit ${route.name} in the builder`" @click.stop="emit('edit', route)">
        Edit
      </IonButton>
      <IonButton slot="end" fill="clear" color="medium" :aria-label="`Rename ${route.name}`" @click.stop="rename(route)">
        <IonIcon slot="icon-only" :icon="createOutline" />
      </IonButton>
      <IonButton slot="end" fill="clear" color="danger" :aria-label="`Delete ${route.name}`" @click.stop="confirmDelete(route)">
        <IonIcon slot="icon-only" :icon="trashOutline" />
      </IonButton>
    </IonItem>
  </IonList>
  <p v-if="routes.count === 0" class="none">
    No saved routes yet. Find a route above and save it as your A game. Routes stay on this device.
  </p>
</template>

<style scoped>
ion-list-header {
  --color: var(--app-text-dim);
  font-size: var(--app-fs-label);
  font-weight: var(--app-fw-label);
  letter-spacing: var(--app-ls-label);
  text-transform: uppercase;
  min-height: 36px;
}

ion-item ion-button {
  min-width: 44px;
  min-height: 44px;
  margin: 0;
}

.name {
  font-size: var(--app-fs-subhead);
  font-weight: var(--app-fw-subhead);
  letter-spacing: var(--app-ls-subhead);
  color: var(--app-text);
}

.meta {
  display: block;
  margin-top: 1px;
  font-size: var(--app-fs-label);
  font-weight: var(--app-fw-label);
  letter-spacing: var(--app-ls-label);
  text-transform: uppercase;
  color: var(--app-text-dim);
}

.none {
  margin: 0;
  padding: var(--app-space-3) var(--app-space-5) var(--app-space-5);
  font-size: var(--app-fs-small);
  line-height: 1.55;
  text-align: center;
  color: var(--app-text-dim);
}
</style>
