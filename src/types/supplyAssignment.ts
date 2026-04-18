/**
 * Types for Therapist Supply Assignment (Supply Usage Tracker Tahap 1)
 */

export type AssignmentStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED' | 'DELETED'

export interface TherapistSupplyAssignment {
  id: number
  itemId: number
  therapistId: number
  quantityAssigned: number
  usagePerUnit: number
  totalUsage: number
  remainingUsage: number
  status: AssignmentStatus
  notes: string | null
  assignedAt: string
  assignedBy: number
}

// ── Raw shape from BE (snake_case) that may be returned ──────────────
export interface RawTherapistSupplyAssignment {
  id: number
  item_id: number
  therapist_id: number
  quantity_assigned: number
  usage_per_unit: number
  total_usage: number
  remaining_usage: number
  status: AssignmentStatus
  notes: string | null
  assigned_at: string
  assigned_by: number
  // Optional enriched fields from BE
  item_name?: string
  therapist_name?: string
}

// ── Request payloads ─────────────────────────────────────────────────
export interface CreateSupplyAssignmentPayload {
  item_id: number
  therapist_id: number
  quantity_assigned: number
  notes?: string | null
}

export interface UpdateSupplyAssignmentPayload {
  quantity_assigned?: number
  notes?: string | null
}

// ── Filter / query params ────────────────────────────────────────────
export interface SupplyAssignmentFilterParams {
  item_id?: number | null
  therapist_id?: number | null
  status?: AssignmentStatus | 'all'
}
