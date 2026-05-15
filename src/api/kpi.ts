import apiClient from './client'
import type { KpiSummaryResponse, KpiSeriesResponse } from '@/types/kpi'

export interface KpiSummaryQuery {
  startDate: string
  endDate: string
  compareWith?: 'previous_period' | 'previous_year'
}

export interface KpiSeriesQuery {
  startDate: string
  endDate: string
  groupBy?: 'day' | 'week' | 'month'
  compareWith?: 'previous_period' | 'previous_year'
  viewMode?: 'total' | 'byService'
  movingAverageWindow?: number
}

export function getKpiSummary(params: KpiSummaryQuery) {
  return apiClient.get<KpiSummaryResponse>('/api/dashboard/kpi-summary', { params })
}

export function getKpiSeries(params: KpiSeriesQuery) {
  return apiClient.get<KpiSeriesResponse>('/api/dashboard/kpi', { params })
}
