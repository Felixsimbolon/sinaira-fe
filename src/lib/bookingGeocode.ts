import { extractApiErrorMessage } from './apiError'

export interface ManualGeocodeResponse {
  message?: string
  data?: {
    booking_id?: string
    latitude?: number | null
    longitude?: number | null
  }
}

export async function runManualBookingGeocode(options: {
  bookingId: string
  geocodeRequest: (bookingId: string) => Promise<{ data: ManualGeocodeResponse }>
  refreshDetail: () => Promise<void>
  updateCoordinates: (coords: { latitude: number | null; longitude: number | null }) => void
}) {
  const { bookingId, geocodeRequest, refreshDetail, updateCoordinates } = options

  const response = await geocodeRequest(bookingId)
  const payload = response.data

  updateCoordinates({
    latitude: payload?.data?.latitude ?? null,
    longitude: payload?.data?.longitude ?? null,
  })

  await refreshDetail()

  return payload?.message || 'Koordinat booking berhasil diperbarui.'
}

export function getManualGeocodeErrorMessage(error: unknown) {
  return extractApiErrorMessage(error, 'Gagal melakukan geocode manual booking.')
}
