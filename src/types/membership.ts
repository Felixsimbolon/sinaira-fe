export interface BookingHistory {
  idBooking: string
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
}
