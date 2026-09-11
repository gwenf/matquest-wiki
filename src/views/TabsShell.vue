<script setup lang="ts">
import { IonPage, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs } from '@ionic/vue'
</script>

<template>
  <IonPage>
    <IonTabs>
      <IonRouterOutlet />
      <IonTabBar slot="bottom">
        <IonTabButton tab="search" href="/tabs/search">Search</IonTabButton>
      </IonTabBar>
    </IonTabs>
  </IonPage>
</template>
