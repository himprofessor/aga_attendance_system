import { defineStore } from 'pinia'
import axios from 'axios'
import type { ApiEnvelope, AuthenticatedUser } from '~/types/api'

interface LoginResponse {
  accessToken: string
  user: AuthenticatedUser
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    accessToken: null as string | null,
    user: null as AuthenticatedUser | null,
    /** True once the initial cookie-refresh attempt has completed (either way). */
    initialized: false,
  }),

  getters: {
    isAuthenticated: (state) => Boolean(state.accessToken && state.user),
    isAdmin: (state) => state.user?.role === 'ADMIN',
    isProfessor: (state) => state.user?.role === 'PROFESSOR',
    isStudent: (state) => state.user?.role === 'STUDENT',
    fullName: (state) => (state.user ? `${state.user.firstName} ${state.user.lastName}` : ''),
  },

  actions: {
    async login(username: string, password: string) {
      const api = useApi()
      const { data } = await api.post<ApiEnvelope<LoginResponse>>('/auth/login', { username, password })
      this.accessToken = data.data.accessToken
      this.user = data.data.user
      this.initialized = true
    },

    /**
     * Attempts to restore a session from the httpOnly refresh cookie.
     * Uses a bare axios call (not useApi) so a failure here never triggers
     * the interceptor's own refresh-and-retry loop.
     */
    async tryRefresh(): Promise<boolean> {
      const config = useRuntimeConfig()
      try {
        const { data } = await axios.post<ApiEnvelope<{ accessToken: string }>>(
          `${config.public.apiBase}/auth/refresh`,
          {},
          { withCredentials: true },
        )
        this.accessToken = data.data.accessToken

        if (!this.user) {
          const api = useApi()
          const me = await api.get<ApiEnvelope<AuthenticatedUser>>('/users/me')
          this.user = me.data.data
        }
        return true
      } catch {
        return false
      } finally {
        this.initialized = true
      }
    },

    async logout() {
      const api = useApi()
      try {
        await api.post('/auth/logout')
      } catch {
        // Cookie may already be gone; local state is cleared regardless.
      }
      await this.clearSession()
    },

    async clearSession() {
      this.accessToken = null
      this.user = null
      this.initialized = true
    },
  },
})
