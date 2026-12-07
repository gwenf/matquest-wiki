<script setup lang="ts">
import { IonIcon, IonItem, IonLabel, IonList } from '@ionic/vue'
import { openOutline } from 'ionicons/icons'
import { Browser } from '@capacitor/browser'
import DetailSection from '@/components/DetailSection.vue'
import { VIDEO_KIND_LABELS } from '@/types/video'
import type { MoveVideo, VideoSource } from '@/types/video'
import { channelName, youtubeUrl } from '@/utils/video'

defineProps<{ videos: MoveVideo[]; sources: readonly VideoSource[] }>()

/** Links only: the video opens in the system browser or the YouTube app. */
async function open(video: MoveVideo): Promise<void> {
  const url = youtubeUrl(video.youtubeId)
  if (url) await Browser.open({ url })
}
</script>

<template>
  <DetailSection title="Watch on YouTube">
    <IonList lines="full">
      <IonItem
        v-for="video in videos"
        :key="video.youtubeId"
        class="video"
        button
        :detail="false"
        :aria-label="`${video.title}. Opens YouTube.`"
        @click="open(video)"
      >
        <IonLabel class="ion-text-wrap">
          <h3>{{ video.title }}</h3>
          <p>{{ channelName(sources, video.channelId) }} · {{ VIDEO_KIND_LABELS[video.kind] }}</p>
        </IonLabel>
        <IonIcon slot="end" :icon="openOutline" aria-hidden="true" />
      </IonItem>
    </IonList>
    <p class="note">Opens YouTube. Videos are not stored in the app and need a connection.</p>
  </DetailSection>
</template>

<style scoped>
.video {
  --min-height: 56px;
}

.video h3 {
  font-size: var(--app-fs-body);
  line-height: var(--app-lh-body);
  color: var(--app-text);
}

.video p {
  font-size: var(--app-fs-small);
  color: var(--app-text-dim);
}

.video ion-icon {
  font-size: 18px;
  color: var(--app-text-dim);
}

.note {
  margin: var(--app-space-2) 0 0;
  font-size: var(--app-fs-small);
  color: var(--app-text-dim);
}
</style>
