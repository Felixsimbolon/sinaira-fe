import { describe, expect, it } from 'vitest'
import { formatEstimasiHabis } from '../supplyTrackerFormatters'
import { sortUsageHistoryByLatest, transformSummaryPerItem } from '../supplyTrackerTransforms'

describe('sortUsageHistoryByLatest', () => {
  it('sorts usage history by latest date first', () => {
    const sorted = sortUsageHistoryByLatest([
      { itemId: 2, therapistId: 3, jumlah: 1, tanggal: '2026-04-05T10:00:00Z' },
      { itemId: 2, therapistId: 3, jumlah: 1, tanggal: '2026-04-07T10:00:00Z' },
      { itemId: 2, therapistId: 3, jumlah: 1, tanggal: '2026-04-06T10:00:00Z' },
    ])

    expect(sorted.map((item) => item.tanggal)).toEqual([
      '2026-04-07T10:00:00Z',
      '2026-04-06T10:00:00Z',
      '2026-04-05T10:00:00Z',
    ])
  })
})

describe('transformSummaryPerItem', () => {
  it('maps null estimasiHabis to fallback label', () => {
    const transformed = transformSummaryPerItem([
      {
        itemId: 11,
        totalTerpakai: 20,
        rataRataPemakaianHarian: 2,
        stokSaatIni: 10,
        estimasiHabis: null,
      },
    ])

    expect(transformed[0].estimasiHabisLabel).toBe('Belum dapat diestimasi')
  })

  it('keeps estimasiHabis formatter behavior for null', () => {
    expect(formatEstimasiHabis(null)).toBe('Belum dapat diestimasi')
  })
})
