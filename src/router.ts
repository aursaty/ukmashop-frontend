import { createRouter, createWebHistory } from 'vue-router'
import LoginPage from './pages/LoginPage.vue'
import UserPage from './pages/UserPage.vue'
import AdminPage from './pages/AdminPage.vue'
import { useSession } from './composables/useSession'

type Role = 'user' | 'admin'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/login' },
    { path: '/login', component: LoginPage, meta: { public: true } },
    { path: '/user', component: UserPage, meta: { requiresAuth: true, role: 'user' as Role } },
    { path: '/admin', component: AdminPage, meta: { requiresAuth: true, role: 'admin' as Role } },
  ],
})

router.beforeEach(async (to) => {
  const session = useSession()
  const user = await session.ensureSessionInitialized()

  if (to.path === '/login' && user) {
    return user.role === 'admin' ? '/admin' : '/user'
  }

  if (to.meta.public) {
    return true
  }

  if (!to.meta.requiresAuth) {
    return true
  }

  if (!user) {
    return '/login'
  }

  const requiredRole = to.meta.role as Role | undefined
  if (requiredRole && user.role !== requiredRole) {
    return user.role === 'admin' ? '/admin' : '/user'
  }

  return true
})
