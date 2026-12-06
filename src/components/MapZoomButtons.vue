<script setup lang="ts">
import { IonIcon } from '@ionic/vue'
import { addOutline, removeOutline, scanOutline } from 'ionicons/icons'

const emit = defineEmits<{ zoom: [factor: number]; reset: [] }>()
const STEP = 1.3
</script>

<template>
  <!-- Stops its own taps and drags from reaching the map underneath. -->
  <div class="zoom" @click.stop @pointerdown.stop>
    <button type="button" aria-label="Zoom in" @click="emit('zoom', STEP)">
      <IonIcon :icon="addOutline" aria-hidden="true" />
    </button>
    <button type="button" aria-label="Zoom out" @click="emit('zoom', 1 / STEP)">
      <IonIcon :icon="removeOutline" aria-hidden="true" />
    </button>
    <button type="button" aria-label="Reset view" @click="emit('reset')">
      <IonIcon :icon="scanOutline" aria-hidden="true" />
    </button>
  </div>
</template>

<style scoped>
.zoom {
  position: absolute;
  right: var(--app-space-3);
  bottom: var(--app-space-3);
  display: flex;
  flex-direction: column;
  gap: var(--app-space-2);
}

.zoom button {
  display: grid;
  place-items: center;
  width: var(--app-tap-min);
  height: var(--app-tap-min);
  padding: 0;
  font-size: 1.25rem;
  color: var(--app-text);
  background: var(--app-surface);
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  cursor: pointer;
}
</style>
