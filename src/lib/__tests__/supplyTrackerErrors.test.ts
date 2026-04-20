import { describe, expect, it } from 'vitest'
import { mapSupplyTrackerError } from '../supplyTrackerErrors'

describe('mapSupplyTrackerError', () => {
  it('maps 401 to session expired message', () => {
    expect(mapSupplyTrackerError(401)).toContain('Sesi Anda habis')
  })

  it('maps 403 to forbidden role message', () => {
    expect(mapSupplyTrackerError(403)).toContain('tidak berwenang')
  })

  it('maps unknown status to generic server error message', () => {
    expect(mapSupplyTrackerError(500)).toBe('Gagal memuat data supply tracker. Silakan coba lagi.')
  })
})
