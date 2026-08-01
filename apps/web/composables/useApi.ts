import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'
import type { ApiError } from '~/types/api'

let instance: AxiosInstance | null = null

/**
 * Shared axios instance: attaches the in-memory access token, and on a 401
 * transparently attempts one cookie-based refresh before failing. The
 * refresh cookie is httpOnly and owned by the API - this client never sees
 * or stores tokens beyond the in-memory access token in the auth store.
 */
export function useApi(): AxiosInstance {
  if (instance) return instance

  const config = useRuntimeConfig()

  instance = axios.create({
    baseURL: config.public.apiBase,
    withCredentials: true,
  })

  instance.interceptors.request.use((request: InternalAxiosRequestConfig) => {
    const auth = useAuthStore()
    if (auth.accessToken && !request.headers.Authorization) {
      request.headers.Authorization = `Bearer ${auth.accessToken}`
    }
    return request
  })

  instance.interceptors.response.use(
    (response) => response,
    async (error: AxiosError<ApiError>) => {
      const auth = useAuthStore()
      const original = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined
      const isAuthRoute = original?.url?.includes('/auth/')

      if (error.response?.status === 401 && original && !original._retried && !isAuthRoute) {
        original._retried = true
        const refreshed = await auth.tryRefresh()
        if (refreshed) {
          original.headers.Authorization = `Bearer ${auth.accessToken}`
          return instance!.request(original)
        }
        await auth.clearSession()
        await navigateTo('/login')
      }

      return Promise.reject(error)
    },
  )

  return instance
}

/** Flattens the backend's error shape into one display string. */
export function extractApiError(error: unknown): string {
  if (axios.isAxiosError<ApiError>(error) && error.response?.data?.message) {
    const message = error.response.data.message
    return Array.isArray(message) ? message.join('; ') : message
  }
  return 'Something went wrong - please try again'
}
