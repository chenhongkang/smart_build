import { createRouter, createWebHistory } from 'vue-router'
import Overview from '../views/tianhe-screen/Overview.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/tianhe-screen/overview' },
    {
      path: '/tianhe-screen/overview',
      name: 'tianhe-overview',
      component: Overview,
      meta: { title: '天河区城市管理运行大屏' }
    }
  ]
})
