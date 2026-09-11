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
        title="Move not found"
        message="This move is no longer in the library."
      />
    </IonContent>
  </IonPage>
</template>

<style scoped>
.title {
  margin: 16px 16px 2px;
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1.2;
}

.aliases {
  display: block;
  padding: 0 16px;
  font-size: 0.8rem;
  font-style: italic;
}

.body {
  margin: 0;
  line-height: 1.6;
}

.bullets {
  margin: 0;
  padding-left: 20px;
  line-height: 1.6;
}

.bullets li {
  margin-bottom: 8px;
}

.mistakes li::marker {
  color: var(--ion-color-warning);
}
</style>
