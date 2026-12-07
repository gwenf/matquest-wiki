<script setup lang="ts">
/**
 * The map itself: plain SVG, hand-placed stations, tracks that only run
 * horizontal, vertical or at 45 degrees. No graph library and no force layout —
 * the geometry comes from data/map/layout.json via src/utils/mapLayout.ts.
 */
import { computed, ref, watch } from 'vue'
import { MAP_ZONE_LABELS } from '@/types/content'
import type { MapBand } from '@/types/map'
import MapStation from './MapStation.vue'
import MapZoomButtons from './MapZoomButtons.vue'
import { usePanZoom } from '@/composables/usePanZoom'
import type { DrawnStation, DrawnTrack } from '@/composables/useMapData'

const props = defineProps<{
  width: number
  height: number
  bands: MapBand[]
  tracks: DrawnTrack[]
  stations: DrawnStation[]
  /** Track ids to draw. Anything else is filtered out. */
  visible: Set<string>
  /** Track ids to keep at full strength; null fades nothing. */
  highlight: Set<string> | null
  highlightStations: Set<string> | null
  /** A point, in map units, to bring into view when the selection changes. */
  focus: { x: number; y: number } | null
  /** Route builder: the route so far, drawn thick in the accent over everything else. */
  route?: string[]
  marks?: Map<string, 'end' | 'reachable'>
}>()

const emit = defineEmits<{ station: [id: string]; background: []; back: [] }>()

const TAP_MIN = 44
const frame = ref<HTMLElement | null>(null)
// A phone opens on the first station (Standing), wherever the canvas has grown to.
const pz = usePanZoom(frame, props.width, props.height, props.stations[0]?.x)

watch(() => props.focus, (point) => { if (point) pz.panTo(point.x, point.y) })

const shown = computed(() => props.tracks.filter((t) => props.visible.has(t.id)))
const routePaths = computed(() => props.tracks.filter((t) => props.route?.includes(t.id)))
/** While building, only the stations you can add are tab stops. */
const tabbable = (id: string): boolean => !props.marks?.size || props.marks.get(id) === 'reachable'
/** Hit areas grow as the map shrinks, so a station is never a smaller target than 44px. */
const hit = computed(() => TAP_MIN / pz.k.value)

const trackFaded = (id: string): boolean => props.highlight !== null && !props.highlight.has(id)
const stationFaded = (id: string): boolean => props.highlightStations !== null && !props.highlightStations.has(id)

function tapStation(id: string): void {
  if (!pz.wasDrag()) emit('station', id)
}

function tapBackground(): void {
  if (!pz.wasDrag()) emit('background')
}
</script>

<template>
  <div
    ref="frame"
    class="frame"
    @pointerdown="pz.onPointerDown"
    @pointermove="pz.onPointerMove"
    @pointerup="pz.onPointerUp"
    @pointercancel="pz.onPointerUp"
    @pointerleave="pz.onPointerUp"
    @wheel.prevent="pz.onWheel"
  >
    <svg
      class="map"
      :class="{ building: route !== undefined }"
      role="group"
      aria-label="Map of positions and the moves between them"
      @click="tapBackground"
      @keydown.backspace.prevent="emit('back')"
    >
      <g :transform="pz.transform.value">
        <g v-for="(band, i) in bands" :key="band.zone">
          <rect
            class="band"
            :class="{ shaded: i % 2 === 1 }"
            :x="-width"
            :y="band.y0"
            :width="width * 3"
            :height="band.y1 - band.y0"
          />
          <text class="band-label" x="18" :y="band.y0 + 24">{{ MAP_ZONE_LABELS[band.zone] }}</text>
        </g>

        <path
          v-for="t in shown"
          :key="t.id"
          class="track"
          :class="{ faded: trackFaded(t.id) }"
          :d="t.d"
          :style="{ stroke: t.stroke }"
          :stroke-width="t.width"
          :stroke-dasharray="t.dashed ? '7 7' : undefined"
          :data-track="t.id"
        />

        <path v-for="t in routePaths" :key="`route-${t.id}`" class="track route" :d="t.d" />

        <MapStation
          v-for="s in stations"
          :key="s.id"
          :station="s"
          :faded="stationFaded(s.id)"
          :hit="hit"
          :mark="marks?.get(s.id)"
          :tabbable="tabbable(s.id)"
          @tap="tapStation(s.id)"
          @activate="emit('station', s.id)"
        />
      </g>
    </svg>

    <MapZoomButtons @zoom="pz.zoomBy" @reset="pz.reset" />
  </div>
</template>

<style scoped>
.frame {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  background: var(--app-map-ground);
  border-top: 1px solid var(--app-border);
  border-bottom: 1px solid var(--app-border);
  /* The map handles its own drags and pinches; the page must not scroll or zoom. */
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  cursor: grab;
}

.map {
  display: block;
  width: 100%;
  height: 100%;
}

.band { fill: var(--app-map-ground); }
.band.shaded { fill: var(--app-map-band); }

.band-label {
  fill: var(--app-text-dim);
  font-size: 13px;
  font-weight: 600;
}

.track {
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: opacity 0.2s;
}

.faded { opacity: var(--map-fade, 0.14); }

/* While building, what you cannot add yet dims but stays readable. */
.building { --map-fade: 0.32; }

.route {
  stroke: var(--app-map-route);
  stroke-width: 9;
}

@media (prefers-reduced-motion: reduce) {
  .track { transition: none; }
}
</style>
