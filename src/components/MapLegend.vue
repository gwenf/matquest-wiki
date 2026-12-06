<script setup lang="ts">
/** The named lines. Tapping one highlights the whole line on the map. */
import type { MapLine } from '@/types/map'

defineProps<{ lines: MapLine[]; active: string | null }>()
const emit = defineEmits<{ toggle: [id: string] }>()
</script>

<template>
  <div class="legend" role="group" aria-label="Lines">
    <button
      v-for="line in lines"
      :key="line.id"
      type="button"
      class="chip"
      :class="{ on: active === line.id }"
      :aria-pressed="active === line.id"
      @click="emit('toggle', line.id)"
    >
      <span class="swatch" :style="{ background: `var(--app-map-line-${line.color})` }" aria-hidden="true" />
      {{ line.name }}
    </button>
    <span class="key"><span class="swatch sub" aria-hidden="true" /> Submission</span>
    <span class="key"><span class="swatch dash" aria-hidden="true" /> Escape</span>
  </div>
</template>

<style scoped>
.legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--app-space-2) var(--app-space-3);
  padding: var(--app-space-2) var(--app-space-4);
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-2);
  min-height: 44px;
  padding: 0 var(--app-space-3);
  font: inherit;
  font-size: var(--app-fs-small);
  font-weight: 600;
  color: var(--app-text);
  background: var(--app-surface);
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  cursor: pointer;
}

.chip.on {
  border-color: var(--app-text);
  box-shadow: inset 0 0 0 1px var(--app-text);
}

.key {
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-2);
  font-size: var(--app-fs-small);
  color: var(--app-text-dim);
}

.swatch {
  display: block;
  width: 22px;
  height: 5px;
  border-radius: var(--app-radius-sm);
}

.swatch.sub { background: var(--app-map-submission); }

.swatch.dash {
  height: 0;
  border-top: 3px dashed var(--app-map-rail);
  border-radius: 0;
}
</style>
