import apiClient from './client'
import type { SupplyTrackerFilters, SupplyTrackerResponse } from '@/types/supplyTracker'
import { sortUsageHistoryByLatest } from '@/lib/supplyTrackerTransforms'

function sanitizeFilters(filters: SupplyTrackerFilters) {
  const params: Record<string, string> = {}

  if (filters.itemId?.trim()) params.itemId = filters.itemId.trim()
  if (filters.therapistId?.trim()) params.therapistId = filters.therapistId.trim()
  if (filters.startDate?.trim()) params.startDate = filters.startDate.trim()
  if (filters.endDate?.trim()) params.endDate = filters.endDate.trim()

  return params
}

export async function getSupplyTracker(filters: SupplyTrackerFilters = {}) {
  const response = await apiClient.get<SupplyTrackerResponse>('/api/supply-tracker', {
    params: sanitizeFilters(filters),
  })

  return {
    ...response,
    data: {
      ...response.data,
      riwayatPemakaian: sortUsageHistoryByLatest(response.data.riwayatPemakaian),
    },
  }
}
