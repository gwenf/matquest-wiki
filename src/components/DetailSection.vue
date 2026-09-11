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
  padding: 0 var(--app-space-4) var(--app-space-4);
}

/* A ruled label, the way a manual heads a clause. The rule runs to the margin
   so consecutive sections read as a numbered spec rather than as cards. */
.section h2 {
  display: flex;
  align-items: center;
  gap: var(--app-space-3);
  margin: var(--app-space-5) 0 var(--app-space-3);
  font-size: var(--app-fs-label);
  font-weight: var(--app-fw-label);
  letter-spacing: var(--app-ls-label);
  line-height: var(--app-lh-label);
  text-transform: uppercase;
  color: var(--app-text-dim);
}

.section h2::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--app-border);
}
</style>
