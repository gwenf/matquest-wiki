<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  IonButton,
  IonContent,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonModal,
  IonPage,
} from '@ionic/vue'
import { addOutline, alertCircleOutline } from 'ionicons/icons'
import DetailHeader from '@/components/DetailHeader.vue'
import DetailSection from '@/components/DetailSection.vue'
import EmptyState from '@/components/EmptyState.vue'
import MetaChips from '@/components/MetaChips.vue'
import AddToRoutineSheet from '@/components/AddToRoutineSheet.vue'
import { useContentStore } from '@/stores/content'
import { useFavoritesStore } from '@/stores/favorites'
import { useContentLinks } from '@/composables/useContentLinks'

const route = useRoute()
const content = useContentStore()
const favorites = useFavoritesStore()
const { moveLink } = useContentLinks()

const showAddToRoutine = ref(false)

const drill = computed(() => content.findDrill(String(route.params['id'] ?? '')))
const related = computed(() => (drill.value ? content.resolveMoves(drill.value.relatedMoves) : []))
const isFavorite = computed(() => (drill.value ? favorites.isFavorite(drill.value) : false))

async function toggleFavorite(): Promise<void> {
  if (drill.value) await favorites.toggle(drill.value)
}
</script>

<template>
  <IonPage>
    <DetailHeader
      :title="drill?.name ?? 'Drill'"
      default-href="/tabs/search"
      :favorite="isFavorite"
      @toggle-favorite="toggleFavorite"
    />

    <IonContent>
      <template v-if="drill">
        <h1 class="title">{{ drill.name }}</h1>
        <MetaChips :item="drill" />

        <div class="actions">
          <IonButton expand="block" fill="outline" @click="showAddToRoutine = true">
            <IonIcon slot="start" :icon="addOutline" />
            Add to routine
          </IonButton>
        </div>

        <DetailSection title="Description">
          <p class="body">{{ drill.description }}</p>
        </DetailSection>

        <DetailSection v-if="drill.steps.length" title="How to run it">
          <ol class="steps">
            <li v-for="step in drill.steps" :key="step">{{ step }}</li>
          </ol>
        </DetailSection>

        <DetailSection v-if="related.length" title="Moves in this drill">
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
        title="Drill not found"
        message="Nothing in the library has this id. It may have been renamed, or the link you followed is from an older version."
        action-label="Back to search"
        action-href="/tabs/search"
      />

      <IonModal :is-open="showAddToRoutine" @did-dismiss="showAddToRoutine = false">
        <AddToRoutineSheet
          v-if="drill"
          :drill-id="drill.id"
          @close="showAddToRoutine = false"
        />
      </IonModal>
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

.actions {
  padding: var(--app-space-4) var(--app-space-4) 0;
}

.actions ion-button {
  --border-radius: var(--app-radius-md);
  --border-width: 1px;
  --border-color: var(--ion-color-primary);
  min-height: var(--app-tap-min);
  font-weight: 600;
  letter-spacing: -0.005em;
  text-transform: none;
}

.body {
  margin: 0;
  font-size: var(--app-fs-body);
  line-height: var(--app-lh-body);
  color: var(--app-text);
}

/* Numbered from a counter so the digits can be set in the label style and stay
   aligned on tabular figures — a drill is a procedure, and reads like one. */
.steps {
  margin: 0;
  padding: 0;
  list-style: none;
  counter-reset: step;
}

.steps li {
  position: relative;
  counter-increment: step;
  padding-left: var(--app-space-6);
  margin-bottom: var(--app-space-3);
  font-size: var(--app-fs-body);
  line-height: var(--app-lh-body);
}

.steps li:last-child {
  margin-bottom: 0;
}

.steps li::before {
  content: counter(step, decimal-leading-zero);
  position: absolute;
  left: 0;
  top: 0.15em;
  font-size: var(--app-fs-label);
  font-weight: var(--app-fw-label);
  letter-spacing: var(--app-ls-label);
  font-variant-numeric: tabular-nums;
  color: var(--ion-color-primary);
}
</style>
