import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'Amap',
      component: () => import('../views/amap/Index.vue'),
      meta: {title: '高德地图'}
    },
    {
      path: '/open-layers',
      name: 'OpenLayers',
      component: () => import('../views/open-layers/Index.vue'),
      meta: { title: 'OpenLayers' }
    }
  ]
})

export default router
