import apiClient from './client'
import type { Account } from '@/types/account'

export function getAccounts() {
  return apiClient.get<Account[]>('/api/accounts/')
}

export async function getAccountById(id: number) {
  const { data } = await apiClient.get<Account[]>('/api/accounts/')
  const account = data.find((a) => a.id === id)
  if (!account) throw new Error('Akun tidak ditemukan.')
  return { data: account }
}

export function getCurrentAccount() {
  return apiClient.get<Account>('/api/accounts/me/')
}

export function createAccount(data: {
  name: string
  username: string
  email: string
  password: string
  role: string
}) {
  return apiClient.post('/api/accounts/', data)
}

export function updateAccount(
  id: number,
  data: {
    name?: string
    username?: string
    email?: string
    password?: string
    role?: string
  },
) {
  return apiClient.put(`/api/accounts/${id}/`, data)
}
