export type BookingStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PAID'
  | 'ASSIGNED'
  | 'CHECKED_IN'
  | 'CHECKED_OUT'
  | 'CANCELLED'
  | 'COMPLETED'

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  PENDING: 'Pending',
  CONFIRMED: 'Dikonfirmasi',
  PAID: 'Sudah Dibayar',
  ASSIGNED: 'Terapis Ditugaskan',
  CHECKED_IN: 'Checked-in',
  CHECKED_OUT: 'Checked-out',
  CANCELLED: 'Dibatalkan',
  COMPLETED: 'Selesai',
}

export const BOOKING_STATUS_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PAID', 'CANCELLED'],
  PAID: ['CANCELLED'],
  ASSIGNED: ['CHECKED_IN', 'CANCELLED'],
  CHECKED_IN: ['CHECKED_OUT'],
  CHECKED_OUT: ['COMPLETED'],
  CANCELLED: [],
  COMPLETED: [],
}

// test satudua tiga

export interface BookingCreatePayload {
  nama: string
  alamat: string
  kelurahan?: string
  kecamatan?: string
  kota: string
  kode_pos?: string
  latitude?: number | string
  longitude?: number | string
  no_hp: string
  tgl_treatment: string
  jam_treatment: string
  perawatan_pilihan: string
  aromatherapy_oil: 'JASMINE' | 'LAVENDER' | 'ROSE' | 'SANDALWOOD'
  kondisi_khusus?: string
  tahu_dari?: string
  notes?: string
  voucher_code?: string
  promo_id?: number | null
}

export interface PhoneBookingCheck {
  no_hp: string
  has_bookings: boolean
  bookings_count: number
  customer_name?: string | null
  completed_bookings_count: number
}

export interface TherapistInfo {
  id: number
  username: string
  name: string
}

export interface BookingListItem {
  booking_id: string
  nama: string
  no_hp: string
  jadwal: string
  perawatan_pilihan: string
  status: BookingStatus
  has_review: boolean
  harga?: string | number | null
  total_pembayaran?: string | number | null
  therapist?: TherapistInfo | null
}

export interface TherapistBookingListItem {
  booking_id: string
  nama: string
  no_hp: string
  jadwal: string
  tgl_treatment: string
  jam_treatment: string
  perawatan_pilihan: string
  alamat: string
  kondisi_khusus: string
  status: BookingStatus
}

export interface BookingDetail {
  booking_id: string
  nama: string
  alamat: string
  kelurahan?: string
  kecamatan?: string
  kota: string
  kode_pos?: string
  latitude?: number | string | null
  longitude?: number | string | null
  no_hp: string
  tgl_treatment: string
  jam_treatment: string
  perawatan_pilihan: string
  harga?: string | number | null
  total_pembayaran?: string | number | null
  aromatherapy_oil: string
  kondisi_khusus: string
  tahu_dari: string
  status: BookingStatus
  therapist: TherapistInfo | null
  notes: string
  cancellation_reason?: string | null
  voucher_code?: string
  created_at: string
  updated_at: string
}

export interface TherapistDistanceItem {
  id: number
  name: string
  username: string
  kota: string
  kelurahan?: string
  kecamatan?: string
  distance_km: number | null
  is_available: boolean
  availability_label: string
  availability_reason: string | null
}

export interface BookingChangeLogActor {
  id: number
  username: string
  name: string
}

export interface BookingChangeLogItem {
  id: number
  field_name: string
  old_value: string | null
  new_value: string | null
  changed_by: BookingChangeLogActor | null
  changed_at: string
}

export type BookingChangeLogEntry = BookingChangeLogItem

export interface BookingChangeLogResponse {
  count: number
  results: BookingChangeLogItem[]
}
