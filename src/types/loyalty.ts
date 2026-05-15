// ── 1. Cohort Retention ───────────────────────────────────────────────────
export interface CohortRetentionResponse {
  cohortLabels: string[]   // ['2026-01', '2026-02', ...]
  cohortSizes: number[]    // [45, 38, ...]
  periodLabels: string[]   // ['Month 0', 'Month 1', ...]
  matrix: (number | null)[][]
}

// ── 2. At-Risk Customers ──────────────────────────────────────────────────
export type RiskLevel = 'high' | 'medium' | 'low'

export interface AtRiskCustomer {
  customerId: string
  name: string
  phone: string
  totalBookings: number
  lastBookingDate: string    // ISO date string
  daysSinceLastBooking: number
  riskLevel: RiskLevel
}

export interface AtRiskResponse {
  count: number
  results: AtRiskCustomer[]
}

// ── 3. Promo Effectiveness ────────────────────────────────────────────────
export interface PromoImpactItem {
  promoId: number
  title: string
  periode: {
    startDate: string
    endDate: string
  }
  baselineRepeatRate: number
  duringPromoRepeatRate: number
  lift: number | null
  previousPeriodRepeatRate: number | null
  deltaRepeatRate: number | null
}

// ── 4. Repeat Booking Rate KPI ────────────────────────────────────────────
export interface RepeatRateTrendPoint {
  month: string   // 'YYYY-MM'
  rate: number
}

export interface RepeatRateKPI {
  currentRate: number
  previousRate: number
  delta: number
  trend: RepeatRateTrendPoint[]
}
