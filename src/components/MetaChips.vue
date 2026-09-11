<script setup lang="ts">
import { computed } from 'vue'
import {
  CATEGORY_LABELS,
  DIFFICULTY_LABELS,
  DRILL_TYPE_LABELS,
  GI_NO_GI_LABELS,
  MOVE_TYPE_LABELS,
  POSITION_LABELS,
  isMove,
} from '@/types/content'
import type { ContentItem } from '@/types/content'

const props = defineProps<{ item: ContentItem }>()

const labels = computed(() => {
  const item = props.item
  const shared = [
    POSITION_LABELS[item.position],
    CATEGORY_LABELS[item.category],
    DIFFICULTY_LABELS[item.difficulty],
    GI_NO_GI_LABELS[item.giNoGi],
  ]
  return isMove(item)
    ? [MOVE_TYPE_LABELS[item.moveType], ...shared, ...(item.origin ? [item.origin] : [])]
    : [DRILL_TYPE_LABELS[item.drillType], item.focusArea, `${item.durationMinutes} min`, ...shared]
})
</script>

<template>
  <!-- Facts about the item, not controls. Quiet, square, and uniform so the eye
       skips them until it wants them. -->
  <ul class="chips">
    <li v-for="label in labels" :key="label">{{ label }}</li>
  </ul>
</template>

<style scoped>
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--app-space-1);
  margin: 0;
  padding: var(--app-space-3) var(--app-space-4) 0;
  list-style: none;
}

.chips li {
  padding: 3px var(--app-space-2);
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-sm);
  font-size: var(--app-fs-label);
  font-weight: var(--app-fw-label);
  letter-spacing: var(--app-ls-label);
  text-transform: uppercase;
  color: var(--app-text-dim);
}
</style>
