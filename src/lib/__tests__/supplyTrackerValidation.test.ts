import { describe, expect, it } from 'vitest'
import { validateSupplyTrackerDateRange } from '../supplyTrackerValidation'

describe('validateSupplyTrackerDateRange', () => {
  it('returns empty message when range is valid', () => {
    expect(validateSupplyTrackerDateRange('2026-04-01', '2026-04-30')).toBe('')
  })

  it('returns error when startDate is greater than endDate', () => {
    expect(validateSupplyTrackerDateRange('2026-05-01', '2026-04-30')).toBe(
      'Tanggal mulai tidak boleh lebih besar dari tanggal akhir.',
    )
  })

  it('returns empty message when one date is empty', () => {
    expect(validateSupplyTrackerDateRange('', '2026-04-30')).toBe('')
    expect(validateSupplyTrackerDateRange('2026-04-01', '')).toBe('')
  })
})
