const ADMIN_WHATSAPP_NUMBER = '6282128322380'

export interface BookingConfirmationPayload {
  bookingId: string
  nama: string
  noHp: string
  layanan: string
  jadwal: string
  voucherCode?: string
}

export function buildInitialBookingWhatsappMessage() {
  return [
    'Terima kasih sudah menghubungi Sènaira! 😊',
    '',
    'Untuk reservasi bisa mengisi detil berikut :',
    '',
    'Nama   : ',
    'Alamat  : ',
    'Kota   : ',
    'No. Hp   : ',
    'Tgl Treatment   : ',
    'Jam Treatment : ',
    'Perawatan Pilihan  : ',
    'Aromatherapy Oil Pilihan : Jasmine/Lavender/Rose/Sandalwood',
    'Hamil/Pasca Lahiran/Haid/Kondisi Medis :',
    'Tahu Sènaira dari :',
    '',
    'Note:',
    '1. Min. Reservasi 180K',
    '2. Blm termasuk biaya transport',
    '3. Reservasi H-1 s/d 4 jam sebelum perawatan',
    '4. Jam operasional 09.00-19.00 (selesai perawatan)',
    '',
    '#SènairaHomeSpa🍃',
  ].join('\n')
}

export function buildConfirmationWhatsappMessage(payload: BookingConfirmationPayload) {
  return [
    'Halo admin, saya sudah booking di website Sènaira.',
    '',
    `ID Booking: ${payload.bookingId}`,
    `Nama: ${payload.nama}`,
    `No. HP: ${payload.noHp}`,
    `Layanan: ${payload.layanan}`,
    `Jadwal: ${payload.jadwal}`,
    payload.voucherCode ? `Voucher: ${payload.voucherCode}` : null,
    '',
    'Mohon konfirmasi booking saya ya admin. Terima kasih 😊',
  ]
    .filter(Boolean)
    .join('\n')
}

export function buildWhatsappUrl(message: string) {
  return `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}
