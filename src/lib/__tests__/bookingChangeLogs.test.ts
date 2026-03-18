import { describe, expect, it } from 'vitest'
import { formatChangeDateTime, formatChangeValue } from '../bookingChangeLogs'

describe('bookingChangeLogs helpers', () => {
  it('formats null or empty values as dash', () => {
    expect(formatChangeValue(null)).toBe('-')
    expect(formatChangeValue('')).toBe('-')
    expect(formatChangeValue('CHECKED_IN')).toBe('CHECKED_IN')
  })

  it('returns fallback for empty date and keeps invalid date input', () => {
    expect(formatChangeDateTime('')).toBe('-')
    expect(formatChangeDateTime('not-a-date')).toBe('not-a-date')
  })
})
