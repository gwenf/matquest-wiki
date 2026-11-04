<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonList,
  IonModal,
  IonPage,
  IonSearchbar,
  IonTitle,
  IonToolbar,
} from '@ionic/vue'
import { closeOutline, optionsOutline, searchOutline } from 'ionicons/icons'
import { APP_NAME } from '@/brand'
import BrandMark from '@/components/BrandMark.vue'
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

/** With no query and no filters the list is the whole library, not a result set. */
const browsing = computed(() => query.value.trim() === '' && activeCount.value === 0)

const emptyCopy = computed(() =>
  activeCount.value > 0
    ? {
        title: 'Nothing matches all of those',
        message:
          'Filters combine — a result has to satisfy every group you have set. Loosening one usually brings the list back.',
        actionLabel: 'Clear filters',
      }
    : {
        title: 'No match for that',
        message:
          'Search covers names, alternate names, positions and descriptions. Accents and hyphens are ignored, so spelling it roughly is fine.',
        actionLabel: undefined,
      },
)

function clearFilters(): void {
  filters.value = emptyFilters()
}
</script>

<template>
  <IonPage>
    <IonHeader>
      <IonToolbar>
        <IonTitle>
          <span class="brand">
            <BrandMark :size="19" />
            {{ APP_NAME }}
          </span>
        </IonTitle>
        <IonButtons slot="end">
          <IonButton class="filter-btn" :class="{ on: activeCount > 0 }" @click="showFilters = true">
            <IonIcon slot="start" :icon="optionsOutline" aria-hidden="true" />
            {{ activeCount > 0 ? activeCount : 'Filter' }}
          </IonButton>
        </IonButtons>
      </IonToolbar>
      <IonToolbar class="search-bar">
        <IonSearchbar
          v-model="query"
          :debounce="150"
          placeholder="Search moves and drills"
          show-clear-button="focus"
          inputmode="search"
          enterkeyhint="search"
        />
      </IonToolbar>
    </IonHeader>

    <IonContent>
      <div v-if="chips.length" class="chip-row">
        <button
          v-for="chip in chips"
          :key="chip.key"
          type="button"
          class="chip"
          @click="removeChip(chip)"
        >
          {{ chip.label }}
          <IonIcon :icon="closeOutline" aria-hidden="true" />
          <span class="sr-only">Remove filter</span>
        </button>
        <button type="button" class="chip chip-clear" @click="clearFilters">Clear all</button>
      </div>

      <p v-if="results.length" class="count">
        <span>{{ results.length }}</span>
        {{ browsing ? (results.length === 1 ? 'entry' : 'entries') : (results.length === 1 ? 'result' : 'results') }}
      </p>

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
        :title="emptyCopy.title"
        :message="emptyCopy.message"
        :action-label="emptyCopy.actionLabel"
        hint="Try: triangle · half guard · mata leao"
        @action="clearFilters"
      />
    </IonContent>

    <IonModal :is-open="showFilters" @did-dismiss="showFilters = false">
      <FilterSheet v-model="filters" @close="showFilters = false" />
    </IonModal>
  </IonPage>
</template>

<style scoped>
.brand {
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-2);
}

/* Reads as a control with a state, not a link. */
.filter-btn {
  --border-radius: var(--app-radius-md);
  --padding-start: var(--app-space-2);
  --padding-end: var(--app-space-2);
  --color: var(--app-text-dim);
  font-size: var(--app-fs-label);
  font-weight: var(--app-fw-label);
  letter-spacing: var(--app-ls-label);
  text-transform: uppercase;
  min-height: 34px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  margin-inline-end: var(--app-space-3);
}

.filter-btn.on {
  --color: var(--ion-color-primary-contrast);
  --background: var(--ion-color-primary);
  background: var(--ion-color-primary);
  border-color: var(--ion-color-primary);
}

.search-bar ion-searchbar {
  padding: 0 var(--app-space-3) var(--app-space-3);
  min-height: 40px;
  font-size: var(--app-fs-body);
}

.search-bar ion-searchbar input {
  font-size: var(--app-fs-body);
}

.chip-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--app-space-1);
  padding: var(--app-space-3) var(--app-space-4) 0;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px var(--app-space-2);
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
  color: var(--app-text-dim);
  font: inherit;
  font-size: var(--app-fs-small);
  line-height: 1.3;
  cursor: pointer;
}

.chip ion-icon {
  font-size: 13px;
}

.chip-clear {
  border-style: dashed;
  color: var(--ion-color-primary);
}

.count {
  margin: 0;
  padding: var(--app-space-4) var(--app-space-4) var(--app-space-2);
  font-size: var(--app-fs-label);
  font-weight: var(--app-fw-label);
  letter-spacing: var(--app-ls-label);
  text-transform: uppercase;
  color: var(--app-text-dim);
}

.count span {
  color: var(--app-text);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
</style>
