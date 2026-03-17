import apiClient from './client'
import type {
  Layanan,
  LayananKategori,
  LayananCreatePayload,
  LayananKategoriCreatePayload,
  LayananListParams,
} from '@/types/layanan'

// ── Layanan Kategori ──────────────────────────────────────────────
export function getLayananKategoriList() {
  return apiClient.get<LayananKategori[]>('/api/layanan-kategori/')
}

export function createLayananKategori(payload: LayananKategoriCreatePayload) {
  return apiClient.post<LayananKategori>('/api/layanan-kategori/', payload)
}

// ── Layanan ───────────────────────────────────────────────────────
export function getLayananList(params: LayananListParams = {}) {
  return apiClient.get<Layanan[]>('/api/layanan/', { params })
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
