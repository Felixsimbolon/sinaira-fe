import { describe, expect, it, vi } from 'vitest'
import { getManualGeocodeErrorMessage, runManualBookingGeocode } from '../bookingGeocode'

describe('booking geocode manual', () => {
  it('updates coordinates and refreshes detail on success', async () => {
    const geocodeRequest = vi.fn().mockResolvedValue({
      data: {
        message: 'Geocode sukses',
        data: {
          booking_id: 'BK001',
          latitude: -6.2,
          longitude: 106.8,
        },
      },
    })
    const refreshDetail = vi.fn().mockResolvedValue(undefined)
    const updateCoordinates = vi.fn()

    const message = await runManualBookingGeocode({
      bookingId: 'BK001',
      geocodeRequest,
      refreshDetail,
      updateCoordinates,
    })

    expect(geocodeRequest).toHaveBeenCalledWith('BK001')
    expect(updateCoordinates).toHaveBeenCalledWith({ latitude: -6.2, longitude: 106.8 })
    expect(refreshDetail).toHaveBeenCalled()
    expect(message).toBe('Geocode sukses')
  })

  it('returns backend error message on failure', () => {
    const error = {
      response: {
        data: {
          error: 'Alamat tidak valid untuk geocode.',
        },
      },
    }

    const message = getManualGeocodeErrorMessage(error)
    expect(message).toBe('Alamat tidak valid untuk geocode.')
  })
})
