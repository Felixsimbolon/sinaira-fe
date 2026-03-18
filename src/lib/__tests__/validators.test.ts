import { describe, expect, it } from 'vitest'
import { isValidPhoneDigits } from '../validators'

describe('isValidPhoneDigits', () => {
  it('returns true for valid 10-15 digit phone numbers', () => {
    expect(isValidPhoneDigits('0812345678')).toBe(true)
    expect(isValidPhoneDigits('081234567890123')).toBe(true)
  })

  it('returns false for non-digit, too short, or too long inputs', () => {
    expect(isValidPhoneDigits('08123')).toBe(false)
    expect(isValidPhoneDigits('0812345678901234')).toBe(false)
    expect(isValidPhoneDigits('08123abcd9')).toBe(false)
  })
})
