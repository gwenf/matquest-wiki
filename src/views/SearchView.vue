<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  IonButton,
  IonButtons,
  IonChip,
  IonContent,
  IonHeader,
  IonIcon,
  IonLabel,
  IonList,
  IonModal,
  IonNote,
  IonPage,
  IonSearchbar,
  IonTitle,
  IonToolbar,
} from '@ionic/vue'
import { closeCircle, optionsOutline, searchOutline } from 'ionicons/icons'
import ContentCard from '@/components/ContentCard.vue'
import EmptyState from '@/components/EmptyState.vue'
import FilterSheet from '@/components/FilterSheet.vue'
import { useContentStore } from '@/stores/content'
import { useFavoritesStore } from '@/stores/favorites'
import { useContentLinks } from '@/composables/useContentLinks'
import { useFilterChips } from '@/composables/useFilterChips'
import { countActiveFilters, emptyFilters, filterAndSearch } from '@/utils/search'
import type { Filters } from '@/utils/search'

const content = useContentStore()
const favorites = useFavoritesStore()
const { linkTo } = useContentLinks()

const query = ref('')
const filters = ref<Filters>(emptyFilters())
const showFilters = ref(false)

const isFavorite = favorites.isFavorite
const results = computed(() => filterAndSearch(content.all, query.value, filters.value, isFavorite))
const activeCount = computed(() => countActiveFilters(filters.value))
const { chips, removeChip } = useFilterChips(filters)
</script>

<template>
  <IonPage>
    <IonHeader>
      <IonToolbar>
        <IonTitle>Mat Notes</IonTitle>
        <IonButtons slot="end">
          <IonButton :strong="activeCount > 0" @click="showFilters = true">
            <IonIcon slot="start" :icon="optionsOutline" />
            {{ activeCount > 0 ? activeCount : 'Filter' }}
          </IonButton>
        </IonButtons>
      </IonToolbar>
      <IonToolbar>
        <IonSearchbar
          v-model="query"
          :debounce="150"
          placeholder="Search moves and drills"
          show-clear-button="focus"
        />
      </IonToolbar>
    </IonHeader>

    <IonContent>
      <div v-if="chips.length" class="chip-row">
        <IonChip v-for="chip in chips" :key="chip.key" @click="removeChip(chip)">
          <IonLabel>{{ chip.label }}</IonLabel>
          <IonIcon :icon="closeCircle" aria-label="Remove filter" />
        </IonChip>
        <IonButton fill="clear" size="small" @click="filters = emptyFilters()">Clear all</IonButton>
      </div>

      <IonNote v-if="results.length" class="count">
        {{ results.length }} result{{ results.length === 1 ? '' : 's' }}
      </IonNote>

      <IonList v-if="results.length" lines="full">
        <ContentCard
          v-for="item in results"
          :key="item.id"
          :item="item"
          :href="linkTo(item)"
          :favorite="isFavorite(item)"
        />
      </IonList>

      <EmptyState
        v-else
        :icon="searchOutline"
        title="Nothing found"
        :message="
          activeCount > 0
            ? 'No moves or drills match this search and these filters. Try clearing a filter.'
            : 'No moves or drills match that search. Try a different term.'
        "
      />
    </IonContent>

    <IonModal :is-open="showFilters" @did-dismiss="showFilters = false">
      <FilterSheet v-model="filters" @close="showFilters = false" />
    </IonModal>
  </IonPage>
</template>

<style scoped>
.chip-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  padding: 8px 12px 0;
}

.count {
  display: block;
  padding: 10px 16px 2px;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
</style>
