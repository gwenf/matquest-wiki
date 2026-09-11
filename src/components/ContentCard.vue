<script setup lang="ts">
import { computed } from 'vue'
import { IonIcon, IonItem, IonLabel, IonNote } from '@ionic/vue'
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

const move = computed(() => isMove(props.item))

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
      <!-- Most of the library is moves, so filling every move tag with the
           accent would spend it on nothing. Moves get a quiet outline; drills —
           the minority, and the thing you scan for when planning a session —
           get the one filled tag on screen. -->
      <span class="tag" :class="move ? 'tag-move' : 'tag-drill'">{{ kind }}</span>
      <span class="card-difficulty">{{ DIFFICULTY_LABELS[item.difficulty] }}</span>
    </div>
  </IonItem>
</template>

<style scoped>
ion-item {
  --padding-top: var(--app-space-2);
  --padding-bottom: var(--app-space-2);
}

.card-title {
  display: flex;
  align-items: center;
  gap: var(--app-space-1);
  font-size: var(--app-fs-subhead);
  font-weight: var(--app-fw-subhead);
  letter-spacing: var(--app-ls-subhead);
  line-height: var(--app-lh-subhead);
  color: var(--app-text);
}

.fav-icon {
  color: var(--ion-color-danger);
  font-size: 0.8rem;
  flex: none;
}

.card-meta {
  display: block;
  font-size: var(--app-fs-small);
  color: var(--app-text-dim);
  margin-top: 1px;
}

.card-badges {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 3px;
  margin-inline-start: var(--app-space-2);
}

.tag {
  font-size: var(--app-fs-label);
  font-weight: var(--app-fw-label);
  letter-spacing: var(--app-ls-label);
  text-transform: uppercase;
  padding: 3px var(--app-space-2);
  border-radius: var(--app-radius-sm);
  white-space: nowrap;
}

.tag-move {
  border: 1px solid var(--app-border);
  color: var(--app-text-dim);
}

.tag-drill {
  border: 1px solid var(--ion-color-primary);
  background: var(--ion-color-primary);
  color: var(--ion-color-primary-contrast);
}

.card-difficulty {
  font-size: 0.625rem;
  font-weight: 500;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--app-text-dim);
  opacity: 0.8;
  white-space: nowrap;
}
</style>
