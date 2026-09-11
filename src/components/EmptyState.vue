<script setup lang="ts">
import { IonIcon } from '@ionic/vue'

defineProps<{
  icon: string
  title: string
  message: string
}>()
</script>

<template>
  <div class="empty">
    <IonIcon :icon="icon" aria-hidden="true" />
    <h2>{{ title }}</h2>
    <p>{{ message }}</p>
  </div>
</template>

<style scoped>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 56px 32px;
  color: var(--ion-color-medium);
}

.empty ion-icon {
  font-size: 3rem;
  margin-bottom: 12px;
  opacity: 0.5;
}

.empty h2 {
  margin: 0 0 6px;
  font-size: 1.05rem;
  font-weight: 600;
  color: var(--ion-text-color);
}

.empty p {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.5;
  max-width: 30ch;
}
</style>
