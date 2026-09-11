<script setup lang="ts">
import { computed } from 'vue'
import { IonChip, IonLabel } from '@ionic/vue'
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
  <div class="chips">
    <IonChip v-for="label in labels" :key="label" outline>
      <IonLabel>{{ label }}</IonLabel>
    </IonChip>
  </div>
</template>

<style scoped>
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  padding: 8px 12px 0;
}
</style>
