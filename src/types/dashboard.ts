export interface TherapistPerformanceSummary {
  period: {
    startDate: string
    endDate: string
  }
  summary: {
    totalBookings: number
    completedBookings: number
    cancelledBookings: number
    averageRating: number | null
  }
  byTherapist: Array<{
    therapistId: number
    therapistName: string
    totalBookings: number
    completedBookings: number
    cancelledBookings: number
    averageRating: number | null
  }>
}
