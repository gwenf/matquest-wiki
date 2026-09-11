import { createRouter, createWebHistory } from '@ionic/vue-router'
import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/tabs/search' },
  {
    path: '/tabs/',
    component: () => import('@/views/TabsShell.vue'),
    children: [
      { path: '', redirect: '/tabs/search' },
      { path: 'search', component: () => import('@/views/SearchView.vue') },
    ],
  },
]

export default createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})
