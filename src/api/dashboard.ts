import apiClient from './client'
import type { TherapistPerformanceSummary } from '@/types/dashboard'

export interface TherapistPerformanceSummaryQuery {
  startDate: string
  endDate: string
}

export function getTherapistPerformanceSummary(params: TherapistPerformanceSummaryQuery) {
  return apiClient.get<TherapistPerformanceSummary>('/api/dashboard/therapist/performance-summary', {
    params,
  })
}
