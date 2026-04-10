/** Harus sama persis dengan `Inventory.Kategori` di backend Django. */
export const INVENTORY_KATEGORI_OPTIONS = [
  'Sticker',
  'Bahan Body Massage',
  'Bahan Scrub',
  'Bahan Masker',
  'Bahan Creambath',
  'Bahan Totok Wajah & Natural Facial',
  'Bahan Foot Reflexy',
  'Bahan Lainnya',
  'Alat-Alat Perawatan',
  'Seragam Batik',
  'Keterangan Tambahan',
] as const

export type InventoryKategori = (typeof INVENTORY_KATEGORI_OPTIONS)[number]

/** Harus sama dengan `Inventory.Lokasi` di backend. */
export const INVENTORY_LOKASI_OPTIONS = ['CILEGON', 'SERANG', 'BATAM'] as const

export type InventoryLokasi = (typeof INVENTORY_LOKASI_OPTIONS)[number]
