<script setup lang="ts">
import { IonButton, IonButtons, IonContent, IonHeader, IonModal, IonPage, IonTitle, IonToolbar } from '@ionic/vue'
import MapControls from '@/components/MapControls.vue'
import MapLegend from '@/components/MapLegend.vue'
import MapStatus from '@/components/MapStatus.vue'
import RoutePlanner from '@/components/RoutePlanner.vue'
import RouteSheet from '@/components/RouteSheet.vue'
import StationSheet from '@/components/StationSheet.vue'
import TransitMap from '@/components/TransitMap.vue'
import { useMapPage } from '@/composables/useMapPage'

const {
  data, selection, highlight, highlightStations, focus, title, activeLineId, canShare,
  filters, sheetOpen, plannerOpen, passing, visible, hidden, shown, find,
  selectStation, reset, toggleLine, showPlanned, showSaved, saveShown, shareShown, openMove, details,
} = useMapPage()
</script>

<template>
  <IonPage>
    <IonHeader>
      <IonToolbar>
        <IonTitle>Map</IonTitle>
        <IonButtons slot="end">
          <IonButton @click="plannerOpen = true">Routes</IonButton>
        </IonButtons>
      </IonToolbar>
    </IonHeader>

    <IonContent :scroll-y="false">
      <div class="layout">
        <MapLegend :lines="data.map.lines" :active="activeLineId" @toggle="toggleLine" />
        <MapControls :filters="filters" @change="(f) => (filters = f)" />
        <MapStatus v-if="selection.kind !== 'none'" :title="title" @details="details" @clear="reset" />
        <div class="stage">
          <TransitMap
            :width="data.map.width"
            :height="data.map.height"
            :bands="data.map.bands"
            :tracks="data.drawnTracks"
            :stations="data.drawnStations"
            :visible="visible"
            :highlight="highlight"
            :highlight-stations="highlightStations"
            :focus="focus"
            @station="selectStation"
            @background="reset"
          />
        </div>
        <p class="note">
          Stations are positions and tracks are moves. Every track is the same width for now: competition data is
          coming, and width will then show how often a move is used.
        </p>
      </div>

      <!-- expand-to-scroll off: the list scrolls at the half breakpoint too, so a wheel or trackpad can reach it. -->
      <IonModal
        :is-open="sheetOpen"
        :initial-breakpoint="0.45"
        :breakpoints="[0, 0.45, 0.9]"
        :backdrop-breakpoint="0.5"
        :expand-to-scroll="false"
        @did-dismiss="sheetOpen = false"
      >
        <StationSheet
          v-if="selection.kind === 'station'"
          :station-id="selection.id"
          :tracks="passing"
          :move-name="data.moveName"
          :station-name="data.stationName"
          @close="sheetOpen = false"
          @open="openMove"
        />
        <RouteSheet
          v-else-if="shown"
          :route="shown"
          :hidden="hidden"
          :can-share="canShare"
          :move-name="data.moveName"
          :station-name="data.stationName"
          @close="sheetOpen = false"
          @open="openMove"
          @save="saveShown"
          @share="shareShown"
        />
      </IonModal>

      <IonModal :is-open="plannerOpen" :initial-breakpoint="0.9" :breakpoints="[0, 0.9]" @did-dismiss="plannerOpen = false">
        <RoutePlanner
          :stations="data.drawnStations"
          :find="find"
          @close="plannerOpen = false"
          @found="showPlanned"
          @saved="showSaved"
        />
      </IonModal>
    </IonContent>
  </IonPage>
</template>

<style scoped>
.layout {
  display: flex;
  flex-direction: column;
  height: 100%;
  /* The map pans inside its own frame; the page itself never scrolls sideways. */
  overflow: hidden;
}

.stage {
  display: flex;
  flex: 1;
  min-height: 0;
}

.note {
  margin: 0;
  padding: var(--app-space-2) var(--app-space-4);
  font-size: var(--app-fs-small);
  line-height: 1.45;
  color: var(--app-text-dim);
}
</style>
