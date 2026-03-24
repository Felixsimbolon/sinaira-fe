import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Account } from '@/types/account'

interface AuthUser {
  id: number
  name: string
  username: string
  role: Account['role']
}

const ACCESS_TOKEN_KEY = 'access_token'
const REFRESH_TOKEN_KEY = 'refresh_token'
const USER_KEY = 'user'

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY)
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY)
}

export function setAccessToken(token: string) {
  localStorage.setItem(ACCESS_TOKEN_KEY, token)
}

function setRefreshToken(token: string) {
  localStorage.setItem(REFRESH_TOKEN_KEY, token)
}

function setStoredUser(data: AuthUser) {
  localStorage.setItem(USER_KEY, JSON.stringify(data))
}

export function clearAuthStorage() {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
  localStorage.removeItem('auth_user')
}

export const useAuthStore = defineStore('auth', () => {
  // ── State ────────────────────────────────────────────────────────────
  const user = ref<AuthUser | null>(loadUser())
  const isAuthenticated = ref(!!getAccessToken())

  // ── Getters ──────────────────────────────────────────────────────────
  const currentRole = computed(() => user.value?.role ?? null)

  // ── Actions ──────────────────────────────────────────────────────────
  function setUser(data: AuthUser) {
    user.value = data
    setStoredUser(data)
    isAuthenticated.value = !!getAccessToken()
  }

  function setAuth(data: { access: string; refresh: string; user: AuthUser }) {
    setAccessToken(data.access)
    setRefreshToken(data.refresh)
    user.value = data.user
    setStoredUser(data.user)
    isAuthenticated.value = true
  }

  function clearAuth() {
    user.value = null
    clearAuthStorage()
    isAuthenticated.value = false
  }

  async function logout() {
    clearAuth()
    const { default: router } = await import('@/router')
    if (router.currentRoute.value.path !== '/admin/login') {
      await router.push('/admin/login')
    }
  }

  // ── Helpers ──────────────────────────────────────────────────────────
  function loadUser(): AuthUser | null {
    try {
      const raw = localStorage.getItem(USER_KEY) ?? localStorage.getItem('auth_user')
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  }

  return { user, isAuthenticated, currentRole, setUser, setAuth, clearAuth, logout }
})
