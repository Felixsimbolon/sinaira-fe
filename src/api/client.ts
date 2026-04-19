import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { getAccessToken, getRefreshToken, setAccessToken, useAuthStore } from '@/stores/auth'

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean
}

function normalizeApiBaseUrl(rawBaseUrl?: string) {
  const fallback = 'http://localhost:8000'
  const value = (rawBaseUrl ?? fallback).trim()

  const withoutTrailingSlash = value.replace(/\/+$/, '')
  return withoutTrailingSlash.replace(/\/api$/i, '')
}

/**
 * Axios instance pre-configured with the API base URL.
 * A request interceptor automatically attaches the JWT access token
 * from localStorage to every outgoing request.
 */
const apiClient = axios.create({
  baseURL: normalizeApiBaseUrl(import.meta.env.VITE_API_URL),
  headers: {
    'Content-Type': 'application/json',
  },
})

function isPublicEndpoint(url: string, method: string) {
  const normalizedMethod = method.toLowerCase()
  const normalizedUrl = (url.split('?')[0] ?? '').trim()

  if (normalizedUrl === '/api/auth/login/' && normalizedMethod === 'post') return true
  if (normalizedUrl === '/api/auth/token/refresh/' && normalizedMethod === 'post') return true

  if (normalizedUrl === '/api/reviews/context/' && normalizedMethod === 'get') return true
  if (normalizedUrl === '/api/reviews/' && normalizedMethod === 'post') return true
  if (normalizedUrl === '/api/membership/check' && normalizedMethod === 'get') return true
  if (normalizedUrl.startsWith('/api/promos') && normalizedMethod === 'get') return true

  return false
}

// ── Request interceptor: attach Bearer token ─────────────────────────
apiClient.interceptors.request.use((config) => {
  const url = config.url ?? ''
  const method = config.method ?? 'get'

  if (isPublicEndpoint(url, method)) {
    if (config.headers?.Authorization) {
      delete config.headers.Authorization
    }
    return config
  }
  const requestUrl = `${config.baseURL ?? ''}${config.url ?? ''}`
  const isPublicBookingEndpoint = /\/api\/bookings(\/|\?|$)/i.test(requestUrl)

  if (isPublicBookingEndpoint) {
    return config
  }

  const token = getAccessToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const status = error.response?.status
    const originalRequest = error.config as RetriableRequestConfig | undefined

    if (!originalRequest || status !== 401) {
      return Promise.reject(error)
    }

    const requestUrl = originalRequest.url ?? ''
    if (requestUrl === '/api/auth/token/refresh/' || originalRequest._retry) {
      const authStore = useAuthStore()
      await authStore.logout()
      return Promise.reject(error)
    }

    const refresh = getRefreshToken()
    if (!refresh) {
      const authStore = useAuthStore()
      await authStore.logout()
      return Promise.reject(error)
    }

    originalRequest._retry = true

    try {
      const { data } = await axios.post<{ access: string }>(
        `${apiClient.defaults.baseURL}/api/auth/token/refresh/`,
        { refresh },
        { headers: { 'Content-Type': 'application/json' } },
      )

      setAccessToken(data.access)
      originalRequest.headers.Authorization = `Bearer ${data.access}`

      return apiClient(originalRequest)
    } catch (refreshError) {
      const authStore = useAuthStore()
      await authStore.logout()
      return Promise.reject(refreshError)
    }
  },
)

export default apiClient
