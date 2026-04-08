export interface InventoryItemOption {
  id: number
  name: string
  is_active: boolean
}

export type SupplyRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export interface SupplyRequest {
  id: number
  item_id: number
  item_name: string
  quantity: number
  reason: string
  status: SupplyRequestStatus
  requested_at: string
}

export interface CreateSupplyRequestPayload {
  item_id: number
  quantity: number
  reason: string
}
