export interface SupplyTrackerFilters {
  itemId?: string
  therapistId?: string
  startDate?: string
  endDate?: string
}

export interface SupplyUsageHistoryItem {
  itemId: number
  therapistId: number
  jumlah: number
  tanggal: string
}

export interface SupplyItemSummary {
  itemId: number
  totalTerpakai: number
  rataRataPemakaianHarian: number
  stokSaatIni: number
  estimasiHabis: string | null
}

export interface SupplyTherapistRanking {
  therapistId: number
  totalPemakaian: number
  rank: number
}

export type SupplyAssignmentStatus = 'ACTIVE' | 'EXHAUSTED' | 'INACTIVE'

export interface SupplyAssignmentSummaryItem {
  assignmentId: number
  itemId: number
  therapistId: number
  quantityAssigned: number
  usagePerUnit: number
  totalUsage: number
  remainingUsage: number
  status: SupplyAssignmentStatus
}

export interface SupplyTrackerResponse {
  riwayatPemakaian: SupplyUsageHistoryItem[]
  summaryPerItem: SupplyItemSummary[]
  rankingPenggunaanPerTherapist: SupplyTherapistRanking[]
  assignmentSummary: SupplyAssignmentSummaryItem[]
}
