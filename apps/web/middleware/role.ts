import type { Role } from '~/types/api'

/**
 * Named middleware: pages declare `definePageMeta({ middleware: 'role',
 * roles: [...] })`. UX-only - the backend re-checks every request.
 */
export default defineNuxtRouteMiddleware((to) => {
  const auth = useAuthStore()
  const allowed = to.meta.roles as Role[] | undefined

  if (allowed && auth.user && !allowed.includes(auth.user.role)) {
    return navigateTo('/')
  }
})
