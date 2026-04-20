export function validateSupplyTrackerDateRange(startDate: string, endDate: string) {
  if (!startDate || !endDate) return ''

  const start = new Date(startDate)
  const end = new Date(endDate)

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 'Format tanggal tidak valid.'
  }

  if (start.getTime() > end.getTime()) {
    return 'Tanggal mulai tidak boleh lebih besar dari tanggal akhir.'
  }

  return ''
}
