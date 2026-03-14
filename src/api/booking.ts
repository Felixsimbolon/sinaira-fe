import apiClient from './client'
import type {
  BookingCreatePayload,
  BookingDetail,
  BookingListItem,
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

export function generateAdminBookingReviewLink(bookingId: string) {
  return apiClient.post<AdminBookingReviewLinkResponse>(`/api/admin/bookings/${bookingId}/review-link/`)
}
