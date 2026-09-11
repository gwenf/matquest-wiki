<script setup lang="ts">
/**
 * A bordered block of prose with a ruled label. `accent` gives it a coloured
 * left edge, which is reserved for the one thing on a screen that must not be
 * skimmed — in practice, the safety note.
 */
withDefaults(defineProps<{ title: string; accent?: 'none' | 'warning' }>(), {
  accent: 'none',
})
</script>

<template>
  <section class="panel" :class="`accent-${accent}`">
    <h2>{{ title }}</h2>
    <slot />
  </section>
</template>

<style scoped>
.panel {
  margin: var(--app-space-5) var(--app-space-4) 0;
  padding: var(--app-space-4);
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
}

.accent-warning {
  border-left: 3px solid var(--ion-color-warning);
}

.panel h2 {
  margin: 0 0 var(--app-space-2);
  font-size: var(--app-fs-label);
  font-weight: var(--app-fw-label);
  letter-spacing: var(--app-ls-label);
  text-transform: uppercase;
  color: var(--app-text-dim);
}

.panel :slotted(p) {
  margin: 0 0 var(--app-space-2);
  font-size: var(--app-fs-small);
  line-height: 1.6;
  color: var(--app-text-dim);
}

.panel :slotted(p:last-child) {
  margin-bottom: 0;
}
</style>
