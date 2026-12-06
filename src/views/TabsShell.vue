<script setup lang="ts">
import { IonIcon, IonLabel, IonPage, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs } from '@ionic/vue'
import { heartOutline, informationCircleOutline, listOutline, mapOutline, searchOutline } from 'ionicons/icons'
</script>

<template>
  <IonPage>
    <IonTabs>
      <IonRouterOutlet />
      <IonTabBar slot="bottom">
        <IonTabButton tab="search" href="/tabs/search">
          <IonIcon aria-hidden="true" :icon="searchOutline" />
          <IonLabel>Search</IonLabel>
        </IonTabButton>
        <IonTabButton tab="map" href="/tabs/map">
          <IonIcon aria-hidden="true" :icon="mapOutline" />
          <IonLabel>Map</IonLabel>
        </IonTabButton>
        <IonTabButton tab="routines" href="/tabs/routines">
          <IonIcon aria-hidden="true" :icon="listOutline" />
          <IonLabel>Routines</IonLabel>
        </IonTabButton>
        <IonTabButton tab="favorites" href="/tabs/favorites">
          <IonIcon aria-hidden="true" :icon="heartOutline" />
          <IonLabel>Favorites</IonLabel>
        </IonTabButton>
        <IonTabButton tab="about" href="/tabs/about">
          <IonIcon aria-hidden="true" :icon="informationCircleOutline" />
          <IonLabel>About</IonLabel>
        </IonTabButton>
      </IonTabBar>
    </IonTabs>
  </IonPage>
</template>
