import apiClient from './client'
import type {
  CohortRetentionResponse,
  AtRiskResponse,
  PromoImpactItem,
  RepeatRateKPI,
} from '@/types/loyalty'

// ── 1. Cohort Retention Matrix ────────────────────────────────────────────
export interface CohortQuery {
  endDate: string
  monthsBack?: number
}

export function getCohortRetention(params: CohortQuery) {
  return apiClient.get<CohortRetentionResponse>('/api/dashboard/membership/cohort', { params })
}

// ── 2. At-Risk Customers ──────────────────────────────────────────────────
export function getAtRiskCustomers() {
  return apiClient.get<AtRiskResponse>('/api/dashboard/membership/at-risk')
}

// ── 3. Promo Effectiveness ────────────────────────────────────────────────
export interface PromoImpactQuery {
  startDate: string
  endDate: string
  compareWith?: 'previous_period' | 'previous_year'
}

export function getPromoImpact(params: PromoImpactQuery) {
  return apiClient.get<PromoImpactItem[]>('/api/dashboard/membership/promo-impact', { params })
}

// ── 4. Repeat Booking Rate KPI ────────────────────────────────────────────
export interface RepeatRateQuery {
  startDate: string
  endDate: string
}

export function getRepeatBookingRate(params: RepeatRateQuery) {
  return apiClient.get<RepeatRateKPI>('/api/dashboard/membership/repeat-rate', { params })
}
