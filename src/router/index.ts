import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import UserSetup from '@/views/UserSetup.vue'
import Settings from '@/views/Settings.vue'
import TemplateManager from '@/views/TemplateManager.vue'
import WordLibrary from '@/views/WordLibrary.vue'
import RecordEditor from '@/views/RecordEditor.vue'


const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
      meta: { title: '病历管理' }
    },
    {
      path: '/setup',
      name: 'setup',
      component: UserSetup
    },
    {
      path: '/settings',
      name: 'settings',
      component: Settings
    },
    {
      path: '/templates',
      name: 'templates',
      component: TemplateManager
    },
    {
      path: '/word-library',
      name: 'wordLibrary',
      component: WordLibrary
    },
    {
      path: '/statistics',
      name: 'statistics',
      component: () => import('@/views/StatisticsView.vue')
    },

    {
      path: '/records/all',
      name: 'recordsAll',
      component: HomeView
    },
    {
      path: '/records/draft',
      name: 'recordsDraft',
      component: HomeView
    },
    {
      path: '/records/completed',
      name: 'recordsCompleted',
      component: HomeView
    },
    {
      path: '/record/new',
      name: 'recordNew',
      component: RecordEditor
    },
    {
      path: '/record/:id',
      name: 'recordEditor',
      component: RecordEditor
    }
  ]
})

export default router
