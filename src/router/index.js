import { createRouter, createWebHistory } from 'vue-router'
import { ElMessage } from 'element-plus'
import Login from '@/views/Login.vue'
// 其他页面组件暂未创建，可先注释，后续逐步添加
// import KbList from '@/views/KbList.vue'
// ...

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: Login,
    meta: { requiresAuth: false }
  },
  {
    path: '/',
    redirect: '/kb'
  },
  {
    path: '/kb',
    name: 'KbList',
    component: () => import('@/views/KbList.vue'), // 懒加载
    meta: { requiresAuth: true }
  },
  {
    path: '/doc/:kbId',
    name: 'DocumentManage',
    component: () => import('@/views/DocumentManage.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/qa',
    name: 'QaChat',
    component: () => import('@/views/QaChat.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/cache',
    name: 'CacheManage',
    component: () => import('@/views/CacheManage.vue'),
    meta: { requiresAuth: true, role: 'ADMIN' }
  },
  {
    path: '/logs',
    name: 'LogView',
    component: () => import('@/views/LogView.vue'),
    meta: { requiresAuth: true, role: 'ADMIN' }
  },
  {
  path: '/doc/:kbId',
  name: 'DocumentManage',
  component: () => import('@/views/DocumentManage.vue'),
  meta: { requiresAuth: true }
  },
    {
    path: '/profile',
    name: 'Profile',
    component: () => import('@/views/Profile.vue'),
    meta: { requiresAuth: true }
  },
    {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/Register.vue'),
    meta: { requiresAuth: false }
  },
    {
    path: '/users',
    name: 'UserManage',
    component: () => import('@/views/UserManage.vue'),
    meta: { requiresAuth: true, role: 'ADMIN' }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 导航守卫
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token')
  const role = localStorage.getItem('role')

  if (to.meta.requiresAuth && !token) {
    next('/login')
  } else if (to.meta.role && to.meta.role !== role) {
    ElMessage.error('无权限访问')
    next('/')
  } else {
    next()
  }
})

export default router