export interface LayananKategori {
  id: string
  nama: string
  created_at: string
  updated_at: string
}

export interface Layanan {
  id: string
  kategori_id: string
  kategori: LayananKategori | null
  nama: string
  durasi_menit: number
  deskripsi: string | null
  harga: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface LayananCreatePayload {
  kategori_id: string
  nama: string
  durasi_menit: number
  deskripsi?: string | null
  harga: number
  is_active?: boolean
}

export interface LayananKategoriCreatePayload {
  nama: string
}

export interface LayananListParams {
  kategori_id?: string
  is_active?: boolean
}
