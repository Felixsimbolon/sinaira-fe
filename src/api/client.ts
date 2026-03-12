import axios from 'axios'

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

// ── Request interceptor: attach Bearer token ─────────────────────────
apiClient.interceptors.request.use((config) => {
  const requestUrl = `${config.baseURL ?? ''}${config.url ?? ''}`
  const isPublicBookingEndpoint = /\/api\/bookings(\/|\?|$)/i.test(requestUrl)

  if (isPublicBookingEndpoint) {
    return config
  }

  const token = localStorage.getItem('access_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export default apiClient
