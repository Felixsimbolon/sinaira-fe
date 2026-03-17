import apiClient from './client'
import type {
  BookingCreatePayload,
  BookingDetail,
  BookingListItem,
  BookingStatus,
  PhoneBookingCheck,
  TherapistBookingListItem,
  TherapistInfo,
} from '@/types/booking'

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

export interface BookingQueryParams {
  search?: string
  status?: string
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

export function updateAdminBookingStatus(bookingId: string, status: BookingStatus) {
  return apiClient.patch<BookingStatusUpdateResponse>(`/api/admin/bookings/${bookingId}/status/`, {
    status,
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

export function getTherapistBookingDetail(bookingId: string) {
  return apiClient.get<BookingDetail>(`/api/therapist/bookings/${bookingId}/`)
}

export function updateTherapistBookingStatus(bookingId: string, status: 'CHECKED_IN' | 'CHECKED_OUT') {
  return apiClient.patch<BookingStatusUpdateResponse>(`/api/therapist/bookings/${bookingId}/status/`, {
    status,
  })
}
