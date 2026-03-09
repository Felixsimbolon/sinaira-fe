import apiClient from './client'

/**
 * Authenticate using username + password.
 *
 * POST /api/auth/login/
 *
 * Returns: { access, refresh, user: { id, name, username, role } }
 */
export function login(data: { username: string; password: string }) {
  return apiClient.post('/api/auth/login/', data)
}
