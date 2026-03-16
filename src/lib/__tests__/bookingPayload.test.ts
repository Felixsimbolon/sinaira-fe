import { describe, expect, it } from 'vitest'
import { buildCreateBookingPayload } from '../bookingPayload'

describe('buildCreateBookingPayload', () => {
  it('strips latitude and longitude from create payload', () => {
    const payload = buildCreateBookingPayload({
      nama: 'A',
      alamat: 'Jl. Mawar',
      kelurahan: 'Kel',
      kecamatan: 'Kec',
      kota: 'Jakarta',
      latitude: -6.2,
      longitude: 106.8,
      no_hp: '081234567890',
      tgl_treatment: '2026-01-01',
      jam_treatment: '10:00',
      perawatan_pilihan: 'Relax',
      aromatherapy_oil: 'JASMINE',
      kondisi_khusus: '',
      tahu_dari: 'IG',
      notes: '',
      voucher_code: '',
    })

    expect(payload).not.toHaveProperty('latitude')
    expect(payload).not.toHaveProperty('longitude')
    expect(payload.nama).toBe('A')
  })
})
