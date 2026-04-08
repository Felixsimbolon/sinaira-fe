import apiClient from './client'
import type {
  CreateSupplyRequestPayload,
  InventoryItemOption,
  SupplyRequest,
} from '@/types/supplyRequest'

const USE_MOCK = import.meta.env.VITE_USE_SUPPLY_REQUEST_MOCK !== 'false'
const STORAGE_KEY = 'supply_requests_mock_v1'

const mockInventoryItems: InventoryItemOption[] = [
  { id: 1, name: 'Minyak Lavender', is_active: true },
  { id: 2, name: 'Handuk Spa', is_active: true },
  { id: 3, name: 'Lotion Body', is_active: true },
  { id: 4, name: 'Masker Wajah', is_active: false },
]

function readMockSupplyRequests(): SupplyRequest[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeMockSupplyRequests(data: SupplyRequest[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

export async function getActiveInventoryItems() {
  if (USE_MOCK) {
    return {
      data: mockInventoryItems.filter((item) => item.is_active),
    }
  }

  const response = await apiClient.get<InventoryItemOption[]>('/api/inventory/', {
    params: { is_active: true },
  })

  return {
    ...response,
    data: Array.isArray(response.data)
      ? response.data.filter((item) => item.is_active)
      : [],
  }
}

export async function createSupplyRequest(payload: CreateSupplyRequestPayload) {
  if (USE_MOCK) {
    const targetItem = mockInventoryItems.find((item) => item.id === payload.item_id)
    if (!targetItem) {
      throw new Error('Item inventori tidak ditemukan.')
    }

    const existing = readMockSupplyRequests()
    const nextId = existing.length ? Math.max(...existing.map((r) => r.id)) + 1 : 1

    const created: SupplyRequest = {
      id: nextId,
      item_id: payload.item_id,
      item_name: targetItem.name,
      quantity: payload.quantity,
      reason: payload.reason,
      status: 'PENDING',
      requested_at: new Date().toISOString(),
    }

    writeMockSupplyRequests([created, ...existing])

    return {
      data: created,
    }
  }

  return apiClient.post<SupplyRequest>('/api/supply-requests/', payload)
}

export async function getMySupplyRequests() {
  if (USE_MOCK) {
    const rows = readMockSupplyRequests().sort((a, b) =>
      new Date(b.requested_at).getTime() - new Date(a.requested_at).getTime(),
    )

    return {
      data: rows,
    }
  }

  return apiClient.get<SupplyRequest[]>('/api/supply-requests/me/')
}
