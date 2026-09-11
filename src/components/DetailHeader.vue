<script setup lang="ts">
import { IonBackButton, IonButton, IonButtons, IonHeader, IonIcon, IonTitle, IonToolbar } from '@ionic/vue'
import { heart, heartOutline } from 'ionicons/icons'

defineProps<{
  title: string
  defaultHref: string
  favorite: boolean
}>()

const emit = defineEmits<{ toggleFavorite: [] }>()
</script>

<template>
  <IonHeader>
    <IonToolbar>
      <IonButtons slot="start">
        <IonBackButton :default-href="defaultHref" />
      </IonButtons>
      <IonTitle>{{ title }}</IonTitle>
      <IonButtons slot="end">
        <IonButton
          :aria-label="favorite ? 'Remove from favorites' : 'Add to favorites'"
          @click="emit('toggleFavorite')"
        >
          <IonIcon
            slot="icon-only"
            :icon="favorite ? heart : heartOutline"
            :color="favorite ? 'danger' : undefined"
          />
        </IonButton>
      </IonButtons>
    </IonToolbar>
  </IonHeader>
</template>
