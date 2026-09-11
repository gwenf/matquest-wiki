<script setup lang="ts">
import { computed } from 'vue'
import { IonBadge, IonIcon, IonItem, IonLabel, IonNote } from '@ionic/vue'
import { heart } from 'ionicons/icons'
import {
  CATEGORY_LABELS,
  DIFFICULTY_LABELS,
  DRILL_TYPE_LABELS,
  MOVE_TYPE_LABELS,
  POSITION_LABELS,
  isMove,
} from '@/types/content'
import type { ContentItem } from '@/types/content'

const props = defineProps<{
  item: ContentItem
  href: string
  favorite?: boolean
}>()

const kind = computed(() =>
  isMove(props.item) ? MOVE_TYPE_LABELS[props.item.moveType] : DRILL_TYPE_LABELS[props.item.drillType],
)

const meta = computed(() => {
  const parts = [POSITION_LABELS[props.item.position], CATEGORY_LABELS[props.item.category]]
  if (!isMove(props.item)) parts.push(`${props.item.durationMinutes} min`)
  return parts.join(' · ')
})
</script>

<template>
  <IonItem :router-link="href" :detail="true" button>
    <IonLabel>
      <h2 class="card-title">
        {{ item.name }}
        <IonIcon v-if="favorite" :icon="heart" class="fav-icon" aria-label="Favorited" />
      </h2>
      <IonNote class="card-meta">{{ meta }}</IonNote>
    </IonLabel>
    <div slot="end" class="card-badges">
      <IonBadge :color="isMove(item) ? 'primary' : 'success'">{{ kind }}</IonBadge>
      <IonNote class="card-difficulty">{{ DIFFICULTY_LABELS[item.difficulty] }}</IonNote>
    </div>
  </IonItem>
</template>

<style scoped>
.card-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
}

.fav-icon {
  color: var(--ion-color-danger);
  font-size: 0.85rem;
}

.card-meta {
  display: block;
  font-size: 0.8rem;
  margin-top: 2px;
}

.card-badges {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}

.card-difficulty {
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
</style>
