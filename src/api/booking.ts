import apiClient from './client'
import type {
  BookingChangeLogResponse,
  BookingCreatePayload,
  BookingDetail,
  BookingListItem,
  BookingStatus,
  PhoneBookingCheck,
  TherapistBookingListItem,
  TherapistDistanceItem,
  TherapistInfo,
} from '../types/booking'

interface BookingCreateResponse {
  message: string
  data: {
    booking_id: string
  }
}

interface BookingStatusUpdateResponse {
  message: string
  data: {
    booking_id: string
    status: BookingStatus
  }
}

interface AssignTherapistResponse {
  message: string
  data: {
    booking_id: string
    status: BookingStatus
    therapist: TherapistInfo
  }
}

interface AdminBookingListResponse {
  count: number
  results: BookingListItem[]
}

export interface AdminBookingReviewLinkResponse {
  booking_id: string
  customer_name: string
  customer_phone: string
  therapist_name: string
  status: string
  has_review: boolean
  review_token: string
  review_url: string
}

interface GeocodeBookingResponse {
  message: string
  data: {
    latitude: number
    longitude: number
  }
}

interface TherapistsByDistanceResponse {
  message: string
  data: {
    booking_id: string
    results: TherapistDistanceItem[]
  }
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

export function generateAdminBookingReviewLink(bookingId: string) {
  return apiClient.post<AdminBookingReviewLinkResponse>(`/api/admin/bookings/${bookingId}/review-link/`)
}

  type UpdateAdminBookingStatusPayload = {
  status?: BookingStatus
  harga?: number
  total_pembayaran?: number
  cancellation_reason?: string
}

export function updateAdminBookingStatus(
  bookingId: string,
  statusOrPayload: BookingStatus | UpdateAdminBookingStatusPayload,
) {
  const payload = typeof statusOrPayload === 'string' ? { status: statusOrPayload } : statusOrPayload
  return apiClient.patch<BookingStatusUpdateResponse>(`/api/admin/bookings/${bookingId}/status/`, payload)
}

export function updateAdminBookingFull(bookingId: string, payload: BookingCreatePayload) {
  return apiClient.put<BookingDetail>(`/api/admin/bookings/${bookingId}/`, payload)
}

export interface ParseWhatsappResponse {
  nama: string
  alamat: string
  kota: string
  no_hp: string
  tgl_treatment: string
  jam_treatment: string
  perawatan_pilihan: string
  aromatherapy_oil: string
  kondisi_khusus: string
  tahu_dari: string
}

export function parseWhatsappMessage(message: string) {
  return apiClient.post<ParseWhatsappResponse>('/api/bookings/parse-whatsapp/', { message })
}

export function adminCreateBooking(payload: BookingCreatePayload) {
  const token = localStorage.getItem('access_token')
  return apiClient.post<BookingCreateResponse>('/api/bookings/', payload, {
    headers: { Authorization: `Bearer ${token}` },
  })
}

export function assignTherapistToBooking(bookingId: string, therapistId: number) {
  return apiClient.patch<AssignTherapistResponse>(`/api/admin/bookings/${bookingId}/assign-therapist/`, {
    therapist_id: therapistId,
  })
}

export function getTherapistBookings() {
  return apiClient.get<TherapistBookingListItem[]>('/api/therapist/bookings/')
}

export function getAdminTherapistBookings(therapistId: number) {
  return apiClient.get<TherapistBookingListItem[]>(`/api/admin/therapists/${therapistId}/bookings/`)
}

export function getTherapistBookingDetail(bookingId: string) {
  return apiClient.get<BookingDetail>(`/api/therapist/bookings/${bookingId}/`)
}

export function updateTherapistBookingStatus(bookingId: string, status: 'CHECKED_IN' | 'CHECKED_OUT') {
  return apiClient.patch<BookingStatusUpdateResponse>(`/api/therapist/bookings/${bookingId}/status/`, {
    status,
  })
}

export function geocodeBookingAddress(payload: {
  alamat: string
  kelurahan?: string
  kecamatan?: string
  kota: string
}) {
  return apiClient.post<GeocodeBookingResponse>('/api/admin/bookings/geocode/', payload)
}

export function getTherapistsByDistance(bookingId: string) {
  return apiClient.get<TherapistsByDistanceResponse>(`/api/admin/bookings/${bookingId}/therapists-by-distance/`)
}

export function geocodeBookingById(bookingId: string) {
  return apiClient.post<GeocodeBookingResponse>(`/api/admin/bookings/${bookingId}/geocode/`)
}

export function geocodeAdminBookingDetail(bookingId: string) {
  return geocodeBookingById(bookingId)
}

export function getBookingChangeLogs(bookingId: string) {
  return apiClient.get<BookingChangeLogResponse>(`/api/admin/bookings/${bookingId}/change-logs/`)
}
