import { createRouter, createWebHistory } from 'vue-router'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/case-detail', alias: '/popups/case-detail', component: () => import('../popups/caseDetail/CaseDetailPreview.vue') },
    { path: '/popups/human-list', component: () => import('../popups/humanList/HumanListPanel.vue') },
    { path: '/popups/case-list', component: () => import('../popups/caseList/CaseListPanel.vue') },
    { path: '/popups/car-list', component: () => import('../popups/carList/CarListPanel.vue') },
  ],
})
