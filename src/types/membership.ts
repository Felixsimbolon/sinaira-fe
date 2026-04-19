export interface BookingHistory {
  bookingId: string
  tanggal: string
  layanan: string
  status: string
}

export interface MembershipStatusResponse {
  namaCustomer: string
  phoneNumber: string
  totalBookingCompleted: number
  milestoneTercapai: number[]
  progressKeMilestoneBerikutnya: {
    target: number
    remaining: number
  } | null
  riwayatBookingRingkas: BookingHistory[]
  bookingHistory?: BookingHistory[]
}

export interface MembershipAdminSummaryItem {
  idCustomer: string
  namaCustomer: string
  nomorTelepon: string
  totalBooking: number
  totalPembayaran: number
  layananTerbanyak: string
}

export interface MembershipAdminSummaryResponse {
  count: number
  results: MembershipAdminSummaryItem[]
}
