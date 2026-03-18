import apiClient from './client'
import type {
  Layanan,
  LayananKategori,
  LayananCreatePayload,
  LayananKategoriCreatePayload,
  LayananListParams,
} from '@/types/layanan'

interface PaginatedListResponse<T> {
  count: number
  results: T[]
}

function normalizeListData<T>(data: T[] | PaginatedListResponse<T>): T[] {
  if (Array.isArray(data)) {
    return data
  }
  return Array.isArray(data?.results) ? data.results : []
}

// ── Layanan Kategori ──────────────────────────────────────────────
export async function getLayananKategoriList() {
  const response = await apiClient.get<LayananKategori[] | PaginatedListResponse<LayananKategori>>(
    '/api/layanan-kategori/',
  )

  return {
    ...response,
    data: normalizeListData(response.data),
  }
}

export function createLayananKategori(payload: LayananKategoriCreatePayload) {
  return apiClient.post<LayananKategori>('/api/layanan-kategori/', payload)
}

// ── Layanan ───────────────────────────────────────────────────────
export async function getLayananList(params: LayananListParams = {}) {
  const response = await apiClient.get<Layanan[] | PaginatedListResponse<Layanan>>('/api/layanan/', { params })

  return {
    ...response,
    data: normalizeListData(response.data),
  }
}

export function getLayananDetail(layananId: string) {
  return apiClient.get<Layanan>(`/api/layanan/${layananId}/`)
}

export function createLayanan(payload: LayananCreatePayload) {
  return apiClient.post<Layanan>('/api/layanan/', payload)
}

export function updateLayanan(layananId: string, payload: Partial<LayananCreatePayload>) {
  return apiClient.patch<Layanan>(`/api/layanan/${layananId}/`, payload)
}

export function deleteLayanan(layananId: string) {
  return apiClient.delete(`/api/layanan/${layananId}/`)
}
