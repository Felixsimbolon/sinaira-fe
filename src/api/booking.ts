import apiClient from './client'
import type {
  BookingCreatePayload,
  BookingDetail,
  BookingListItem,
  BookingStatus,
  BookingChangeLogResponse,
  PhoneBookingCheck,
} from '@/types/booking'

interface BookingCreateResponse {
  message: string
  data: {
    booking_id: string
  }
}

interface AdminBookingListResponse {
  count: number
  results: BookingListItem[]
}

export interface BookingQueryParams {
  search?: string
  status?: string
  kota?: string
  tgl_treatment?: string
  tgl_treatment_from?: string
  tgl_treatment_to?: string
  ordering?: string
}

export function createBooking(payload: BookingCreatePayload) {
  return apiClient.post<BookingCreateResponse>('/api/bookings/', payload)
}

export function checkPhoneBooking(noHp: string) {
  return apiClient.get<PhoneBookingCheck>('/api/bookings/check-phone/', {
    params: { no_hp: noHp },
  })
}

export function getAdminBookings(params: BookingQueryParams = {}) {
  return apiClient.get<AdminBookingListResponse>('/api/admin/bookings/', { params })
}

export function getAdminBookingDetail(bookingId: string) {
  return apiClient.get<BookingDetail>(`/api/admin/bookings/${bookingId}/`)
}

interface UpdateAdminBookingStatusPayload {
  status?: BookingStatus
  harga?: number
  total_pembayaran?: number
}

export function updateAdminBookingStatus(
  bookingId: string,
  payload: UpdateAdminBookingStatusPayload,
) {
  return apiClient.patch<{ status: BookingStatus }>(`/api/admin/bookings/${bookingId}/status/`, payload)
}

export function getBookingChangeLogs(bookingId: string) {
  return apiClient.get<BookingChangeLogResponse>(`/api/admin/bookings/${bookingId}/change-logs/`)
}
