export interface InventoryItemOption {
  id: number
  name: string
}

export type SupplyRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export interface SupplyRequest {
  id: number
  itemId: number
  itemName: string
  quantity: number
  reason: string
  status: SupplyRequestStatus
  createdBy: string
  createdAt: string
}

export interface CreateSupplyRequestPayload {
  itemId: number
  quantity: number
  reason: string
}
