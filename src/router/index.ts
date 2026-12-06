import { createRouter, createWebHistory } from '@ionic/vue-router'
import type { RouteRecordRaw } from 'vue-router'

/**
 * Detail pages are nested under the tab that opens them so Ionic keeps the tab
 * bar mounted and the native back stack behaves correctly.
 */
const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/tabs/search' },
  {
    path: '/tabs/',
    component: () => import('@/views/TabsShell.vue'),
    children: [
      { path: '', redirect: '/tabs/search' },
      {
        path: 'search',
        name: 'search',
        component: () => import('@/views/SearchView.vue'),
      },
      {
        path: 'search/move/:id',
        name: 'search-move',
        component: () => import('@/views/MoveDetailView.vue'),
      },
      {
        path: 'search/drill/:id',
        name: 'search-drill',
        component: () => import('@/views/DrillDetailView.vue'),
      },
      {
        path: 'routines',
        name: 'routines',
        component: () => import('@/views/RoutinesView.vue'),
      },
      {
        path: 'routines/:id',
        name: 'routine-detail',
        component: () => import('@/views/RoutineDetailView.vue'),
      },
      {
        path: 'routines/drill/:id',
        name: 'routines-drill',
        component: () => import('@/views/DrillDetailView.vue'),
      },
      {
        path: 'favorites',
        name: 'favorites',
        component: () => import('@/views/FavoritesView.vue'),
      },
      {
        path: 'favorites/move/:id',
        name: 'favorites-move',
        component: () => import('@/views/MoveDetailView.vue'),
      },
      {
        path: 'favorites/drill/:id',
        name: 'favorites-drill',
        component: () => import('@/views/DrillDetailView.vue'),
      },
      {
        path: 'map',
        name: 'map',
        component: () => import('@/views/MapView.vue'),
      },
      {
        path: 'map/move/:id',
        name: 'map-move',
        component: () => import('@/views/MoveDetailView.vue'),
      },
      {
        path: 'about',
        name: 'about',
        component: () => import('@/views/AboutView.vue'),
      },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/tabs/search' },
]

export default createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})
