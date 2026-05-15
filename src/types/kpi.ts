// ── KPI Summary (card values) ─────────────────────────────────────────────
export interface KpiPeriodSummary {
  totalRevenue: number
  totalBookings: number
  completedBookings: number
  cancelledBookings: number
  noShowBookings: number
  cancellationRate: number
  noShowRate: number
  averageBookingValue: number | null
  customerMix: {
    new: number
    returning: number
    total: number
  }
}

export interface KpiSummaryResponse {
  period: { startDate: string; endDate: string }
  current: KpiPeriodSummary
  comparison: ({ period: { startDate: string; endDate: string } } & KpiPeriodSummary) | null
}

// ── KPI Series (chart data) ───────────────────────────────────────────────
export interface SeriesPoint {
  periode: string
  revenue?: number
  count?: number
}

export interface PromoAnnotation {
  promoId: number
  title: string
  startDate: string
  endDate: string
}

export interface KpiSeriesResponse {
  period: { startDate: string; endDate: string; groupBy: string }
  revenueSeries: SeriesPoint[]
  bookingCountSeries: SeriesPoint[]
  comparisonSeries?: {
    period: { startDate: string; endDate: string }
    revenueSeries: SeriesPoint[]
    bookingCountSeries: SeriesPoint[]
  }
  promoAnnotations: PromoAnnotation[]
  movingAverageSeries?: { periode: string; value: number | null }[] | null
}

// ── Delta helpers ─────────────────────────────────────────────────────────
export interface KpiDelta {
  absolute: number
  percent: number | null
}

export function computeDelta(current: number | null, previous: number | null): KpiDelta | null {
  if (current === null || previous === null) return null
  const absolute = current - previous
  const percent = previous !== 0 ? Math.round((absolute / previous) * 1000) / 10 : null
  return { absolute, percent }
}

export function formatIDR(value: number | null): string {
  if (value === null) return 'Rp -'
  return value.toLocaleString('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
}
