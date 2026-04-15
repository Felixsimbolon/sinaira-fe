import apiClient from './client'
import type {
  CreateSupplyRequestPayload,
  InventoryItemOption,
  SupplyRequestStatus,
  SupplyRequest,
} from '@/types/supplyRequest'

type PaginatedListResponse<T> = {
  count?: number
  results?: T[]
}

function normalizeArrayResponse<T>(data: T[] | PaginatedListResponse<T> | null | undefined): T[] {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.results)) return data.results
  return []
}

export async function getActiveInventoryItems(): Promise<{ data: InventoryItemOption[] }> {
  const response = await apiClient.get<InventoryItemOption[] | PaginatedListResponse<InventoryItemOption>>(
    '/api/supply-request/items',
  )

  return {
    ...response,
    data: normalizeArrayResponse(response.data),
  }
}

export async function createSupplyRequest(
  payload: CreateSupplyRequestPayload,
): Promise<{ data: SupplyRequest }> {
  return apiClient.post<SupplyRequest>('/api/supply-request', payload)
}

export async function getMySupplyRequests(): Promise<{ data: SupplyRequest[] }> {
  const response = await apiClient.get<SupplyRequest[] | PaginatedListResponse<SupplyRequest>>(
    '/api/supply-request/me',
  )

  return {
    ...response,
    data: normalizeArrayResponse(response.data),
  }
}

export async function getSupplyRequestsForSupervisor(): Promise<{ data: SupplyRequest[] }> {
  const response = await apiClient.get<SupplyRequest[] | PaginatedListResponse<SupplyRequest>>(
    '/api/supply-request',
  )

  return {
    ...response,
    data: normalizeArrayResponse(response.data),
  }
}

export async function getSupplyRequestById(id: number): Promise<{ data: SupplyRequest }> {
  return apiClient.get<SupplyRequest>(`/api/supply-request/${id}`)
}

export async function updateSupplyRequestStatus(
  id: number,
  status: SupplyRequestStatus,
): Promise<{ data: SupplyRequest }> {
  return apiClient.patch<SupplyRequest>(`/api/supply-request/${id}`, { status })
}
