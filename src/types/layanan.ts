export interface LayananKategori {
  id: string
  nama: string
  created_at: string
  updated_at: string
}

export interface KebutuhanBahanPayload {
  item_id: number;
  jumlah_per_use: number;
}

export interface KebutuhanBahanResponse {
  id?: number;
  item_id: number;
  item_nama?: string;
  jumlah_per_use: number;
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
  kebutuhan_bahan?: KebutuhanBahanResponse[]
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
  kebutuhan_bahan?: KebutuhanBahanPayload[]
}

export interface LayananKategoriCreatePayload {
  nama: string
}

export interface LayananListParams {
  kategori_id?: string
  is_active?: boolean
}
