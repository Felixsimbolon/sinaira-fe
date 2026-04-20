import apiClient from '@/api/client'
import type {
  InventoryAssignmentInactiveThresholdPayload,
  InventoryAssignmentInactiveThresholdResponse,
} from '@/types/inventory'

export function getInventoryAssignmentInactiveThreshold(itemId: number) {
  return apiClient.get<InventoryAssignmentInactiveThresholdResponse>(
    `/api/inventory/${itemId}/assignment-inactive-threshold/`,
  )
}

export function updateInventoryAssignmentInactiveThreshold(
  itemId: number,
  payload: InventoryAssignmentInactiveThresholdPayload,
) {
  return apiClient.patch<InventoryAssignmentInactiveThresholdResponse>(
    `/api/inventory/${itemId}/assignment-inactive-threshold/`,
    payload,
  )
}