const PUBLIC_ROUTES = new Set(['/login', '/reset-password'])

export default defineNuxtRouteMiddleware(async (to) => {
  const auth = useAuthStore()

  // First navigation after a hard reload: try to restore the session from
  // the httpOnly refresh cookie before deciding anything.
  if (!auth.initialized) {
    await auth.tryRefresh()
  }

  const isPublic = PUBLIC_ROUTES.has(to.path)

  if (!auth.isAuthenticated && !isPublic) {
    return navigateTo('/login')
  }

  if (auth.isAuthenticated && isPublic) {
    return navigateTo('/')
  }
})
