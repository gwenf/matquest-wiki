<script setup lang="ts">
/** One station: a pill with its name inside. Submissions are red with square corners. */
import { computed } from 'vue'
import { STATION_HEIGHT } from '@/utils/mapLayout'
import type { DrawnStation } from '@/composables/useMapData'

const props = defineProps<{
  station: DrawnStation
  faded: boolean
  /** Smallest allowed tap target, in map units at the current zoom. */
  hit: number
  /** Route builder: the end of the route, or a station one move away. */
  mark?: 'end' | 'reachable'
  /** False takes the station out of the tab order (it can still be tapped). */
  tabbable?: boolean
}>()

const emit = defineEmits<{ tap: []; activate: [] }>()

const hitW = computed(() => Math.max(props.station.width, props.hit))
const hitH = computed(() => Math.max(STATION_HEIGHT, props.hit))
</script>

<template>
  <g
    class="station"
    :class="[{ faded, terminal: station.terminal }, mark]"
    role="button"
    :tabindex="tabbable === false ? -1 : 0"
    :aria-label="mark === 'end' ? `${station.name}, end of route` : mark === 'reachable' ? `Add ${station.name}` : station.name"
    :data-station="station.id"
    @click.stop="emit('tap')"
    @keydown.enter.prevent="emit('activate')"
    @keydown.space.prevent="emit('activate')"
  >
    <rect
      v-if="mark === 'end'"
      class="ring"
      :x="station.x - station.width / 2 - 6"
      :y="station.y - STATION_HEIGHT / 2 - 6"
      :width="station.width + 12"
      :height="STATION_HEIGHT + 12"
      :rx="station.terminal ? 8 : STATION_HEIGHT / 2 + 6"
    />
    <rect class="hit" :x="station.x - hitW / 2" :y="station.y - hitH / 2" :width="hitW" :height="hitH" />
    <rect
      class="pill"
      :x="station.x - station.width / 2"
      :y="station.y - STATION_HEIGHT / 2"
      :width="station.width"
      :height="STATION_HEIGHT"
      :rx="station.terminal ? 4 : STATION_HEIGHT / 2"
    />
    <text class="name" :x="station.x" :y="station.y + 5" text-anchor="middle">{{ station.name }}</text>
  </g>
</template>

<style scoped>
.station {
  cursor: pointer;
  transition: opacity 0.2s;
}

.station:focus-visible { outline: none; }
.station:focus-visible .pill { stroke-width: 4; }

.hit { fill: transparent; }

.pill {
  fill: var(--app-map-station);
  stroke: var(--app-map-station-ink);
  stroke-width: 2;
}

.name {
  fill: var(--app-map-station-ink);
  font-size: 14px;
  font-weight: 600;
  pointer-events: none;
}

.reachable .pill {
  stroke: var(--app-map-route);
  stroke-width: 4;
}

.ring {
  fill: none;
  stroke: var(--app-map-route);
  stroke-width: 4;
}

.terminal .pill {
  fill: var(--app-map-submission);
  stroke: var(--app-map-submission);
}

.terminal .name { fill: var(--app-map-on-submission); }

.faded { opacity: var(--map-fade, 0.14); }

@media (prefers-reduced-motion: reduce) {
  .station { transition: none; }
}
</style>
