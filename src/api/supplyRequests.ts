import apiClient from './client'
import type {
  CreateSupplyRequestPayload,
  InventoryItemOption,
  SupplyRequestStatus,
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

const mockInventoryStock: Record<number, number> = {
  1: 10,
  2: 4,
  3: 2,
  4: 0,
}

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

function getCurrentAuthUser(): { username: string; name: string; role: string } {
  try {
    const raw = localStorage.getItem('user') ?? localStorage.getItem('auth_user')
    const parsed = raw ? JSON.parse(raw) : null
    return {
      username: parsed?.username ?? 'therapist.demo',
      name: parsed?.name ?? 'Therapist Demo',
      role: parsed?.role ?? 'THERAPIST',
    }
  } catch {
    return {
      username: 'therapist.demo',
      name: 'Therapist Demo',
      role: 'THERAPIST',
    }
  }
}

function seedMockSupplyRequestsIfEmpty() {
  const existing = readMockSupplyRequests()
  if (existing.length > 0) return

  const seeded: SupplyRequest[] = [
    {
      id: 1,
      item_id: 1,
      item_name: 'Minyak Lavender',
      quantity: 2,
      reason: 'Kebutuhan treatment minggu ini.',
      status: 'PENDING',
      created_by_username: 'therapist.ayu',
      created_by_name: 'Ayu',
      created_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
      requested_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 2,
      item_id: 2,
      item_name: 'Handuk Spa',
      quantity: 5,
      reason: 'Penggantian handuk rusak.',
      status: 'APPROVED',
      created_by_username: 'therapist.bella',
      created_by_name: 'Bella',
      created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      requested_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 3,
      item_id: 3,
      item_name: 'Lotion Body',
      quantity: 1,
      reason: 'Stok menipis untuk sesi sore.',
      status: 'REJECTED',
      created_by_username: 'therapist.citra',
      created_by_name: 'Citra',
      created_at: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
      requested_at: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
    },
  ]

  writeMockSupplyRequests(seeded)
}

export async function getActiveInventoryItems(): Promise<{ data: InventoryItemOption[] }> {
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

export async function createSupplyRequest(
  payload: CreateSupplyRequestPayload,
): Promise<{ data: SupplyRequest }> {
  if (USE_MOCK) {
    const targetItem = mockInventoryItems.find((item) => item.id === payload.item_id)
    if (!targetItem) {
      throw new Error('Item inventori tidak ditemukan.')
    }

    const existing = readMockSupplyRequests()
    const nextId = existing.length ? Math.max(...existing.map((r) => r.id)) + 1 : 1

    const user = getCurrentAuthUser()
    const created: SupplyRequest = {
      id: nextId,
      item_id: payload.item_id,
      item_name: targetItem.name,
      quantity: payload.quantity,
      reason: payload.reason,
      status: 'PENDING',
      created_by_username: user.username,
      created_by_name: user.name,
      created_at: new Date().toISOString(),
      requested_at: new Date().toISOString(),
    }

    writeMockSupplyRequests([created, ...existing])

    return {
      data: created,
    }
  }

  return apiClient.post<SupplyRequest>('/api/supply-requests/', payload)
}

export async function getMySupplyRequests(): Promise<{ data: SupplyRequest[] }> {
  if (USE_MOCK) {
    seedMockSupplyRequestsIfEmpty()
    const user = getCurrentAuthUser()
    const rows = readMockSupplyRequests().sort((a, b) =>
      new Date(b.requested_at).getTime() - new Date(a.requested_at).getTime(),
    )

    return {
      data: rows.filter((row) => row.created_by_username === user.username),
    }
  }

  return apiClient.get<SupplyRequest[]>('/api/supply-requests/me/')
}

export async function getSupplyRequestsForSupervisor(): Promise<{ data: SupplyRequest[] }> {
  if (USE_MOCK) {
    seedMockSupplyRequestsIfEmpty()
    const rows = readMockSupplyRequests().sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    )

    return {
      data: rows,
    }
  }

  return apiClient.get<SupplyRequest[]>('/api/supply-requests/')
}

export async function getSupplyRequestById(id: number): Promise<{ data: SupplyRequest }> {
  if (USE_MOCK) {
    seedMockSupplyRequestsIfEmpty()
    const row = readMockSupplyRequests().find((item) => item.id === id)

    if (!row) {
      throw new Error('Supply request tidak ditemukan.')
    }

    return {
      data: row,
    }
  }

  return apiClient.get<SupplyRequest>(`/api/supply-requests/${id}/`)
}

export async function updateSupplyRequestStatus(
  id: number,
  status: SupplyRequestStatus,
): Promise<{ data: SupplyRequest }> {
  if (USE_MOCK) {
    const rows = readMockSupplyRequests()
    const idx = rows.findIndex((row) => row.id === id)

    if (idx < 0) {
      throw new Error('Supply request tidak ditemukan.')
    }

    const current = rows[idx]
    if (!current) {
      throw new Error('Supply request tidak ditemukan.')
    }

    if (current.status !== 'PENDING') {
      throw new Error('Status request ini sudah diproses.')
    }

    if (status === 'APPROVED') {
      const currentStock = mockInventoryStock[current.item_id] ?? 0
      if (current.quantity > currentStock) {
        throw new Error(
          `Stok tidak cukup untuk menyetujui request ini. Stok tersedia: ${currentStock}.`,
        )
      }
      mockInventoryStock[current.item_id] = currentStock - current.quantity
    }

    const updated: SupplyRequest = {
      ...current,
      status,
    }
    rows[idx] = updated
    writeMockSupplyRequests(rows)

    return {
      data: updated,
    }
  }

  return apiClient.patch<SupplyRequest>(`/api/supply-requests/${id}/`, { status })
}
