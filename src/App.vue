<script setup lang="ts">
import { IonApp, IonRouterOutlet } from '@ionic/vue'
import { useTheme } from '@/composables/useTheme'

// Mounted once at the root so the theme class tracks the setting for the whole
// app lifetime, including OS theme changes while the app is open.
useTheme()
</script>

<template>
  <IonApp>
    <IonRouterOutlet />
  </IonApp>
</template>
