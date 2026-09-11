<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { IonContent, IonItem, IonLabel, IonList, IonNote, IonPage } from '@ionic/vue'
import { alertCircleOutline } from 'ionicons/icons'
import DetailHeader from '@/components/DetailHeader.vue'
import DetailSection from '@/components/DetailSection.vue'
import EmptyState from '@/components/EmptyState.vue'
import MetaChips from '@/components/MetaChips.vue'
import { useContentStore } from '@/stores/content'
import { useFavoritesStore } from '@/stores/favorites'
import { useContentLinks } from '@/composables/useContentLinks'

const route = useRoute()
const content = useContentStore()
const favorites = useFavoritesStore()
const { moveLink } = useContentLinks()

const move = computed(() => content.findMove(String(route.params['id'] ?? '')))
const related = computed(() => (move.value ? content.resolveMoves(move.value.relatedMoves) : []))
const isFavorite = computed(() => (move.value ? favorites.isFavorite(move.value) : false))

async function toggleFavorite(): Promise<void> {
  if (move.value) await favorites.toggle(move.value)
}
</script>

<template>
  <IonPage>
    <DetailHeader
      :title="move?.name ?? 'Move'"
      default-href="/tabs/search"
      :favorite="isFavorite"
      @toggle-favorite="toggleFavorite"
    />

    <IonContent>
      <template v-if="move">
        <h1 class="title">{{ move.name }}</h1>
        <IonNote v-if="move.aliases.length" class="aliases">
          Also known as {{ move.aliases.join(', ') }}
        </IonNote>

        <MetaChips :item="move" />

        <DetailSection title="Description">
          <p class="body">{{ move.description }}</p>
        </DetailSection>

        <DetailSection v-if="move.keyDetails.length" title="Key details">
          <ul class="bullets">
            <li v-for="detail in move.keyDetails" :key="detail">{{ detail }}</li>
          </ul>
        </DetailSection>

        <DetailSection v-if="move.commonMistakes.length" title="Common mistakes">
          <ul class="bullets mistakes">
            <li v-for="mistake in move.commonMistakes" :key="mistake">{{ mistake }}</li>
          </ul>
        </DetailSection>

        <DetailSection v-if="related.length" title="Related moves">
          <IonList lines="full">
            <IonItem
              v-for="item in related"
              :key="item.id"
              :router-link="moveLink(item.id)"
              :detail="true"
              button
            >
              <IonLabel>{{ item.name }}</IonLabel>
            </IonItem>
          </IonList>
        </DetailSection>
      </template>

      <EmptyState
        v-else
        :icon="alertCircleOutline"
        tone="alert"
        title="Move not found"
        message="Nothing in the library has this id. It may have been renamed, or the link you followed is from an older version."
        action-label="Back to search"
        action-href="/tabs/search"
      />
    </IonContent>
  </IonPage>
</template>

<style scoped>
.title {
  margin: var(--app-space-4) var(--app-space-4) 2px;
  font-size: var(--app-fs-title);
  font-weight: var(--app-fw-title);
  letter-spacing: var(--app-ls-title);
  line-height: var(--app-lh-title);
  color: var(--app-text);
}

.aliases {
  display: block;
  padding: 0 var(--app-space-4);
  font-size: var(--app-fs-small);
  color: var(--app-text-dim);
}

.body {
  margin: 0;
  font-size: var(--app-fs-body);
  line-height: var(--app-lh-body);
  color: var(--app-text);
}

/* Square markers rather than discs — the same 2px vocabulary as everything
   else, and they let the two lists differ by colour instead of by shape. */
.bullets {
  margin: 0;
  padding: 0;
  list-style: none;
}

.bullets li {
  position: relative;
  padding-left: var(--app-space-4);
  margin-bottom: var(--app-space-3);
  font-size: var(--app-fs-body);
  line-height: var(--app-lh-body);
}

.bullets li:last-child {
  margin-bottom: 0;
}

.bullets li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0.55em;
  width: 6px;
  height: 6px;
  border-radius: var(--app-radius-xs);
  background: var(--ion-color-primary);
}

.mistakes li::before {
  background: var(--ion-color-danger);
}
</style>
