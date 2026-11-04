<script setup lang="ts">
/**
 * The MatQuest Wiki mark — a reading bracketed on a scale.
 *
 * Geometry is authored on a 64x64 grid in design/marks.mjs and mirrored here;
 * the two must stay in step, which is why the path data is commented in both.
 * The brackets inherit `currentColor` so the mark tracks whatever text colour
 * it sits in, and only the reading bar is painted with the brand accent.
 */
withDefaults(defineProps<{ size?: number; muted?: boolean }>(), {
  size: 28,
  muted: false,
})
</script>

<template>
  <svg
    class="mark"
    :class="{ muted }"
    :width="size"
    :height="size"
    viewBox="0 0 64 64"
    fill="none"
    role="img"
    aria-label="MatQuest Wiki"
  >
    <g
      fill="none"
      stroke="currentColor"
      stroke-width="7"
      stroke-linecap="butt"
      stroke-linejoin="miter"
    >
      <path d="M23 9 H9 V55 H23" />
      <path d="M41 9 H55 V55 H41" />
    </g>
    <rect x="28" y="18" width="8" height="28" class="reading" />
  </svg>
</template>

<style scoped>
.mark {
  display: block;
  flex: none;
}

.reading {
  fill: var(--ion-color-primary);
}

/* On a muted ground the accent would shout; drop it to the bracket colour. */
.muted .reading {
  fill: currentColor;
}
</style>
