<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  IonContent,
  IonHeader,
  IonList,
  IonPage,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
} from '@ionic/vue'
import { heartOutline } from 'ionicons/icons'
import ContentCard from '@/components/ContentCard.vue'
import EmptyState from '@/components/EmptyState.vue'
import { useContentStore } from '@/stores/content'
import { useFavoritesStore } from '@/stores/favorites'
import { useContentLinks } from '@/composables/useContentLinks'
import type { ContentItem } from '@/types/content'

type Segment = 'moves' | 'drills'

const content = useContentStore()
const favorites = useFavoritesStore()
const { linkTo } = useContentLinks()

const segment = ref<Segment>('moves')

const favoriteMoves = computed<ContentItem[]>(() =>
  content.resolveMoves(favorites.moveIds).sort((a, b) => a.name.localeCompare(b.name)),
)
const favoriteDrills = computed<ContentItem[]>(() =>
  content.resolveDrills(favorites.drillIds).sort((a, b) => a.name.localeCompare(b.name)),
)

const shown = computed(() => (segment.value === 'moves' ? favoriteMoves.value : favoriteDrills.value))
</script>

<template>
  <IonPage>
    <IonHeader>
      <IonToolbar>
        <IonTitle>Favorites</IonTitle>
      </IonToolbar>
      <IonToolbar>
        <IonSegment :value="segment" @ion-change="segment = $event.detail.value as Segment">
          <IonSegmentButton value="moves">Moves ({{ favoriteMoves.length }})</IonSegmentButton>
          <IonSegmentButton value="drills">Drills ({{ favoriteDrills.length }})</IonSegmentButton>
        </IonSegment>
      </IonToolbar>
    </IonHeader>

    <IonContent>
      <IonList v-if="shown.length" lines="full">
        <ContentCard
          v-for="item in shown"
          :key="item.id"
          :item="item"
          :href="linkTo(item)"
          :favorite="true"
        />
      </IonList>

      <EmptyState
        v-else
        :icon="heartOutline"
        :title="segment === 'moves' ? 'No favorite moves' : 'No favorite drills'"
        message="Tap the heart on any move or drill to keep it here for quick access."
      />
    </IonContent>
  </IonPage>
</template>
