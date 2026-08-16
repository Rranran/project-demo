import { createRouter, createWebHistory } from 'vue-router'


export const routes = [
    {
      path: '/',
      name: 'Home',
      redirect: { name: 'Map' }
    },
    {
      path: '/map',
      name: 'Map',
      component: () => import('@/components/Route.vue'),
      meta: { title: '地图'},
      redirect: { name: 'Compare' },
      children: [
        {
          path: 'compare',
          name: 'Compare',
          component: () => import('../views/compare/Index.vue'),
          meta: { title: '对比' }
        },
        {
          path: 'mapbox',
          name: 'Mapbox',
          component: () => import('../views/mapbox/Index.vue'),
          meta: { title: 'MapLibre(Mapbox)' }
        },
        {
          path: 'open-layers',
          name: 'OpenLayers',
          component: () => import('../views/open-layers/Index.vue'),
          meta: { title: 'OpenLayers' }
        },
        {
          path: 'amap',
          name: 'Amap',
          component: () => import('../views/amap/Index.vue'),
          meta: {title: '高德地图'}
        },
      ]
    },
  ]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router
