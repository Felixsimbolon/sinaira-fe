import type { BookingCreatePayload } from '@/types/booking'

export function buildCreateBookingPayload(payload: BookingCreatePayload): BookingCreatePayload {
  const { latitude: _latitude, longitude: _longitude, ...rest } = payload
  return rest
}
