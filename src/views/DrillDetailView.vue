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
        title="Drill not found"
        message="This drill is no longer in the library."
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
  margin: 16px 16px 2px;
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1.2;
}

.actions {
  padding: 12px 16px 0;
}

.body {
  margin: 0;
  line-height: 1.6;
}

.steps {
  margin: 0;
  padding-left: 20px;
  line-height: 1.6;
}

.steps li {
  margin-bottom: 10px;
}
</style>
