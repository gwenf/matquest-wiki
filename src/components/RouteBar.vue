<script setup lang="ts">
/** The route being built: its stops as chips, and what you can do with it. Pinned under the map. */
import { nextTick, ref, watch } from 'vue'
import type { RouteStop } from '@/composables/useRouteBuilder'

const props = defineProps<{
  stops: RouteStop[]
  /** How many moves can be added from the end of the route. */
  choices: number
  finished: boolean
  canUndo: boolean
  canShare: boolean
}>()

const emit = defineEmits<{ moves: []; cut: [stop: number]; undo: []; clear: []; save: []; share: [] }>()

const strip = ref<HTMLElement | null>(null)
// Keep the newest stop in view as the route grows.
watch(() => props.stops.length, async () => {
  await nextTick()
  strip.value?.scrollTo({ left: strip.value.scrollWidth })
})

const last = (): RouteStop | undefined => props.stops[props.stops.length - 1]
</script>

<template>
  <div class="bar">
    <p v-if="stops.length === 0" class="hint">Tap a station to start your route.</p>
    <p v-else-if="finished" class="hint">Route finished at {{ last()?.name }}. Save it, or undo to keep going.</p>
    <button v-else type="button" class="next" @click="emit('moves')">
      <span>From {{ last()?.name }} · {{ choices }} move{{ choices === 1 ? '' : 's' }}</span>
      <span aria-hidden="true">▴</span>
    </button>

    <ol v-if="stops.length" ref="strip" class="stops" aria-label="Route so far">
      <li v-for="(stop, i) in stops" :key="`${i}-${stop.id}`">
        <span v-if="i > 0" class="arrow" aria-hidden="true">→</span>
        <button
          type="button"
          class="chip"
          :class="{ end: i === stops.length - 1, hidden: stop.hidden }"
          :disabled="i === stops.length - 1"
          :aria-label="i === stops.length - 1 ? `${stop.name}, end of route` : `Cut the route back to ${stop.name}`"
          :title="stop.hidden ? 'The move into this stop is hidden by your filters' : undefined"
          @click="emit('cut', i)"
        >
          {{ stop.name }}<span v-if="stop.hidden" class="mark"> (filtered)</span>
        </button>
      </li>
    </ol>

    <div class="actions">
      <button type="button" :disabled="!canUndo" @click="emit('undo')">Undo</button>
      <button type="button" :disabled="stops.length === 0" @click="emit('clear')">Clear</button>
      <span class="gap" />
      <button v-if="canShare" type="button" :disabled="stops.length < 2" @click="emit('share')">Share</button>
      <button type="button" class="save" :disabled="stops.length < 2" @click="emit('save')">Save</button>
    </div>
  </div>
</template>

<style scoped>
.bar {
  background: var(--app-surface);
  border-top: 1px solid var(--app-border);
}

.hint,
.next {
  margin: 0;
  padding: var(--app-space-2) var(--app-space-4);
  font-size: var(--app-fs-small);
  color: var(--app-text-dim);
}

button {
  min-height: 44px;
  font: inherit;
  font-size: var(--app-fs-small);
  font-weight: 600;
  color: var(--app-text);
  background: transparent;
  border: 0;
  cursor: pointer;
}

button:disabled {
  color: var(--app-text-dim);
  cursor: default;
}

.next {
  display: flex;
  width: 100%;
  justify-content: space-between;
  color: var(--app-text);
  border-bottom: 1px solid var(--app-border);
}

.stops {
  display: flex;
  margin: 0;
  padding: var(--app-space-1) var(--app-space-4);
  overflow-x: auto;
  list-style: none;
  white-space: nowrap;
}

.stops li {
  display: flex;
  flex: none;
  align-items: center;
}

.arrow {
  padding: 0 var(--app-space-2);
  color: var(--app-text-dim);
}

.chip {
  padding: 0 var(--app-space-3);
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
}

.chip.end {
  color: var(--app-text);
  border: 2px solid var(--app-map-route);
}

.mark {
  font-weight: 400;
  color: var(--app-text-dim);
}

.actions {
  display: flex;
  padding: 0 var(--app-space-2);
  border-top: 1px solid var(--app-border);
}

.actions button {
  min-width: 44px;
  padding: 0 var(--app-space-3);
}

.gap { flex: 1; }

.save:not(:disabled) { color: var(--ion-color-primary); }
</style>
