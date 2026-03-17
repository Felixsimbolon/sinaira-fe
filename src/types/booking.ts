export type BookingStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'ASSIGNED'
  | 'CHECKED_IN'
  | 'CHECKED_OUT'
  | 'CANCELLED'
  | 'COMPLETED'

export interface BookingCreatePayload {
  nama: string
  alamat: string
  kota: string
  no_hp: string
  tgl_treatment: string
  jam_treatment: string
  perawatan_pilihan: string
  aromatherapy_oil: 'JASMINE' | 'LAVENDER' | 'ROSE' | 'SANDALWOOD'
  kondisi_khusus?: string
  tahu_dari?: string
  notes?: string
  voucher_code?: string
}

export interface PhoneBookingCheck {
  no_hp: string
  has_bookings: boolean
  bookings_count: number
}

export interface BookingListItem {
  booking_id: string
  nama: string
  no_hp: string
  jadwal: string
  perawatan_pilihan: string
  status: BookingStatus
  therapist?: TherapistInfo | null
}

/** Assigned booking list item for therapist Sesi Saya */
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

export interface TherapistInfo {
  id: number
  username: string
  name: string
}

export interface BookingDetail {
  booking_id: string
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
  status: BookingStatus
  therapist: TherapistInfo | null
  notes: string
  voucher_code?: string
  created_at: string
  updated_at: string
}
