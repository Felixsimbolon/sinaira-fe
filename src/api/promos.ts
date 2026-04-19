import apiClient from './client'
import type { Promo, PromoCreatePayload, PromoListParams } from '@/types/promo'

interface PaginatedListResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

function normalizeListData<T>(data: T[] | PaginatedListResponse<T>): T[] {
  if (Array.isArray(data)) {
    return data
  }
  return Array.isArray(data?.results) ? data.results : []
}

function normalizeParams(params: PromoListParams = {}) {
  const normalized: Record<string, string> = {}

  if (params.search) normalized.search = params.search
  if (params.content_type && params.content_type !== 'all') normalized.content_type = params.content_type
  if (params.posting_state && params.posting_state !== 'all') normalized.posting_state = params.posting_state

  return normalized
}

async function fetchAllPages<T>(url: string, params: Record<string, string> = {}) {
  const collected: T[] = []
  let nextUrl: string | null = url
  let firstRequest = true

  while (nextUrl) {
    const response: { data: T[] | PaginatedListResponse<T> } = await apiClient.get(nextUrl, {
      params: firstRequest ? params : undefined,
    })

    if (Array.isArray(response.data)) {
      collected.push(...response.data)
      return collected
    }

    collected.push(...(response.data.results ?? []))
    nextUrl = response.data.next
    firstRequest = false
  }

  return collected
}

export async function getAdminPromos(params: PromoListParams = {}) {
  const data = await fetchAllPages<Promo>('/api/admin/promos', normalizeParams(params))
  return { data }
}

export function getAdminPromoById(id: number) {
  return apiClient.get<Promo>(`/api/admin/promos/${id}`)
}

export function createAdminPromo(payload: PromoCreatePayload) {
  return apiClient.post<Promo>('/api/admin/promos', payload)
}

export function updateAdminPromo(id: number, payload: PromoCreatePayload) {
  return apiClient.put<Promo>(`/api/admin/promos/${id}`, payload)
}

export function deleteAdminPromo(id: number) {
  return apiClient.delete(`/api/admin/promos/${id}`)
}

export function archiveAdminPromo(id: number) {
  return apiClient.patch<Promo>(`/api/admin/promos/${id}/archive`, {})
}

export function unarchiveAdminPromo(id: number) {
  return apiClient.patch<Promo>(`/api/admin/promos/${id}/unarchive`, {})
}

export async function getPublicPromos(params: PromoListParams = {}) {
  const data = await fetchAllPages<Promo>('/api/promos', normalizeParams(params))
  return { data }
}

export async function getActivePromos(params: PromoListParams = {}) {
  const { data } = await getPublicPromos(params)
  return {
    data: data.filter((promo) => promo.computed_status === 'active'),
  }
}

export function getPublicPromoById(id: number) {
  return apiClient.get<Promo>(`/api/promos/${id}`)
}

export async function getBookingPromos() {
  const response = await apiClient.get<Promo[] | PaginatedListResponse<Promo>>('/api/promos/booking-promos/')
  return {
    ...response,
    data: normalizeListData(response.data),
  }
}
