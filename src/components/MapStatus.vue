<script setup lang="ts">
/** A strip above the map naming what is highlighted or in progress, with its actions. */
defineProps<{ title: string; actions: Array<{ id: string; label: string }> }>()
const emit = defineEmits<{ action: [id: string] }>()
</script>

<template>
  <div class="status" role="status">
    <span class="title">{{ title }}</span>
    <button v-for="a in actions" :key="a.id" type="button" @click="emit('action', a.id)">{{ a.label }}</button>
  </div>
</template>
<style scoped>
.status {
  display: flex;
  margin: 0 var(--app-space-4) var(--app-space-2);
  align-items: center;
  gap: var(--app-space-2);
  padding-left: var(--app-space-3);
  background: var(--app-surface);
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
}

.title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: var(--app-fs-small);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--app-text);
}

button {
  min-width: 44px;
  min-height: 44px;
  padding: 0 var(--app-space-3);
  font: inherit;
  font-size: var(--app-fs-small);
  font-weight: 600;
  color: var(--app-text);
  background: transparent;
  border: 0;
  border-left: 1px solid var(--app-border);
  cursor: pointer;
}
</style>
