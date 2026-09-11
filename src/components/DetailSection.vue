<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <section class="section">
    <h2>{{ title }}</h2>
    <slot />
  </section>
</template>

<style scoped>
.section {
  padding: 4px 16px 16px;
}

.section h2 {
  margin: 16px 0 8px;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--ion-color-medium);
}
</style>
