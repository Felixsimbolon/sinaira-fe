import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import type { Account } from '@/types/account'

interface AuthUser {
  id: number
  name: string
  username: string
  role: Account['role']
}

export const useAuthStore = defineStore('auth', () => {
  // ── State ────────────────────────────────────────────────────────────
  const user = ref<AuthUser | null>(loadUser())

  // ── Getters ──────────────────────────────────────────────────────────
  const isAuthenticated = computed(() => !!localStorage.getItem('access_token'))
  const currentRole = computed(() => user.value?.role ?? null)

  // ── Actions ──────────────────────────────────────────────────────────
  function setUser(data: AuthUser) {
    user.value = data
    localStorage.setItem('auth_user', JSON.stringify(data))
  }

  function clearAuth() {
    user.value = null
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    localStorage.removeItem('auth_user')
  }

  // ── Helpers ──────────────────────────────────────────────────────────
  function loadUser(): AuthUser | null {
    try {
      const raw = localStorage.getItem('auth_user')
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  }

  return { user, isAuthenticated, currentRole, setUser, clearAuth }
})
