<script setup lang="ts">
/**
 * The state an empty screen is in is information, not an apology.
 *
 * Every use gives the reader three things: what is true right now, why, and the
 * one action that changes it. The icon sits inside a bracketed plate that
 * echoes the app mark, so an empty screen still looks like this app rather than
 * like a screen that failed to load.
 *
 * `tone` picks the accent: 'neutral' for "nothing here yet", 'alert' for "this
 * is genuinely wrong".
 */
import { IonButton, IonIcon } from '@ionic/vue'

withDefaults(
  defineProps<{
    icon: string
    title: string
    message: string
    /** Renders the primary button. Omit for states with nothing to do. */
    actionLabel?: string
    /** Where the button goes. Without it the button emits `action` instead. */
    actionHref?: string
    /** A concrete example under the message — the thing that unsticks people. */
    hint?: string
    tone?: 'neutral' | 'alert'
  }>(),
  { tone: 'neutral' },
)

defineEmits<{ action: [] }>()
</script>

<template>
  <div class="empty" :class="`tone-${tone}`">
    <div class="plate">
      <IonIcon :icon="icon" aria-hidden="true" />
    </div>

    <h2>{{ title }}</h2>
    <p>{{ message }}</p>

    <IonButton
      v-if="actionLabel"
      class="action"
      size="default"
      :router-link="actionHref"
      @click="!actionHref && $emit('action')"
    >
      {{ actionLabel }}
    </IonButton>

    <p v-if="hint" class="hint">{{ hint }}</p>

    <slot />
  </div>
</template>

<style scoped>
/* Fills the content box and centres in it. An empty state stranded at the top
   of an otherwise blank screen is the thing that reads as "failed to load". */
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  min-height: 100%;
  padding: var(--app-space-6) var(--app-space-5);
  color: var(--app-text-dim);
}

/* The bracketed plate: a square frame, the same 2px corner as everything else. */
.plate {
  width: 72px;
  height: 72px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid var(--app-n5);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
  margin-bottom: var(--app-space-4);
}

.plate ion-icon {
  font-size: 28px;
  color: var(--app-text-dim);
}

.tone-alert .plate {
  border-color: var(--ion-color-danger);
}

.tone-alert .plate ion-icon {
  color: var(--ion-color-danger);
}

.empty h2 {
  margin: 0 0 var(--app-space-2);
  font-size: var(--app-fs-subhead);
  font-weight: var(--app-fw-subhead);
  letter-spacing: var(--app-ls-subhead);
  line-height: var(--app-lh-subhead);
  color: var(--app-text);
}

.empty p {
  margin: 0;
  font-size: var(--app-fs-small);
  line-height: 1.55;
  max-width: 32ch;
}

/* Deliberately not a box — a bordered rectangle under a button reads as a
   second button. This is a caption. */
.hint {
  margin-top: var(--app-space-4) !important;
  font-size: var(--app-fs-label);
  font-weight: var(--app-fw-label);
  letter-spacing: var(--app-ls-label);
  text-transform: uppercase;
  color: var(--app-text-dim);
  opacity: 0.85;
}

.action {
  margin-top: var(--app-space-5);
  --border-radius: var(--app-radius-md);
  --padding-start: var(--app-space-5);
  --padding-end: var(--app-space-5);
  min-height: var(--app-tap-min);
  font-weight: 600;
  letter-spacing: -0.005em;
  text-transform: none;
}
</style>
