export function formatChangeValue(value: string | null, _fieldName?: string) {
  if (value === null || value === '') return '-'
  return value
}

const FIELD_LABELS: Record<string, string> = {
  status: 'Status',
  therapist: 'Terapis',
  nama: 'Nama',
  alamat: 'Alamat',
  kelurahan: 'Kelurahan',
  kecamatan: 'Kecamatan',
  kota: 'Kota',
  no_hp: 'No. HP',
  tgl_treatment: 'Tgl Treatment',
  jam_treatment: 'Jam Treatment',
  perawatan_pilihan: 'Perawatan',
  aromatherapy_oil: 'Aromatherapy',
  kondisi_khusus: 'Kondisi Khusus',
  tahu_dari: 'Tahu Dari',
  notes: 'Catatan',
  voucher_code: 'Voucher',
  harga: 'Harga',
  latitude: 'Latitude',
  longitude: 'Longitude',
}

export function formatFieldName(name: string) {
  return FIELD_LABELS[name] || name
}

export function formatChangeDateTime(value: string) {
  if (!value) return '-'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}
