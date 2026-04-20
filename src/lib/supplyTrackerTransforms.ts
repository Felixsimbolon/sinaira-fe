import type {
  SupplyItemSummary,
  SupplyTrackerResponse,
  SupplyUsageHistoryItem,
} from '@/types/supplyTracker'

export function sortUsageHistoryByLatest(items: SupplyUsageHistoryItem[]) {
  return [...items].sort((a, b) => {
    const aTime = new Date(a.tanggal).getTime()
    const bTime = new Date(b.tanggal).getTime()
    return bTime - aTime
  })
}

export function transformSummaryPerItem(items: SupplyItemSummary[]) {
  return items.map((item) => ({
    ...item,
    estimasiHabisLabel: item.estimasiHabis ?? 'Belum dapat diestimasi',
  }))
}

export function isSupplyTrackerEmpty(data: SupplyTrackerResponse) {
  return (
    data.riwayatPemakaian.length === 0 &&
    data.summaryPerItem.length === 0 &&
    data.rankingPenggunaanPerTherapist.length === 0 &&
    data.assignmentSummary.length === 0
  )
}
