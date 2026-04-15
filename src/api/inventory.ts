import apiClient from '@/api/client'
import type { InventoryItem, InventoryPayload } from '@/types/inventory'

export function getInventoryList() {
  return apiClient.get<InventoryItem[]>('/api/inventory/')
}

export function createInventoryItem(payload: InventoryPayload) {
  return apiClient.post<InventoryItem>('/api/inventory/', payload)
}

export function updateInventoryItem(id: number, payload: InventoryPayload) {
  return apiClient.put<InventoryItem>(`/api/inventory/${id}/`, payload)
}

export function deleteInventoryItem(id: number) {
  return apiClient.delete(`/api/inventory/${id}/`)
}
