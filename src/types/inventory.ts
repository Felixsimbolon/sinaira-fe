import type { InventoryKategori, InventoryLokasi } from '@/constants/inventoryChoices'

export interface InventoryItem {
  id: number
  nama_barang: string
  kategori: InventoryKategori | string
  lokasi: InventoryLokasi | string
  jumlah_stok: number
  threshold_minimum: number
  status_stok: 'Low Stock' | 'Normal'
  keterangan: string
}

export interface InventoryPayload {
  nama_barang: string
  kategori: string
  lokasi: string
  jumlah_stok: number
  threshold_minimum: number
  keterangan: string
}

export interface InventoryDuplicateError {
  detail?: string
  code?: 'duplicate_inventory'
  existing_item?: InventoryItem
}

export interface InventoryAssignmentInactiveThresholdResponse {
  item_id: number
  assignment_inactive_after_days: number
}

export interface InventoryAssignmentInactiveThresholdPayload {
  assignment_inactive_after_days: number
}
