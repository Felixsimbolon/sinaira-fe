import apiClient from './client'
import type {
  TherapistSupplyAssignment,
  RawTherapistSupplyAssignment,
  CreateSupplyAssignmentPayload,
  UpdateSupplyAssignmentPayload,
} from '@/types/supplyAssignment'

// ── Response shape variants ──────────────────────────────────────────
interface PaginatedListResponse<T> {
  count: number
  results: T[]
}

// ── Adapter: map snake_case BE fields → camelCase FE interface ────────
function adaptAssignment(raw: RawTherapistSupplyAssignment): TherapistSupplyAssignment {
  return {
    id: raw.id,
    itemId: raw.item_id,
    therapistId: raw.therapist_id,
    quantityAssigned: raw.quantity_assigned,
    usagePerUnit: raw.usage_per_unit,
    totalUsage: raw.total_usage,
    remainingUsage: raw.remaining_usage,
    status: raw.status,
    notes: raw.notes,
    assignedAt: raw.assigned_at,
    assignedBy: raw.assigned_by,
    // Pass-through optional enriched fields
    ...(raw.item_name !== undefined && { itemName: raw.item_name }),
    ...(raw.therapist_name !== undefined && { therapistName: raw.therapist_name }),
  } as TherapistSupplyAssignment & { itemName?: string; therapistName?: string }
}

// ── List normalizer: support raw array OR paginated { count, results } ─
function normalizeListData(
  data: RawTherapistSupplyAssignment[] | PaginatedListResponse<RawTherapistSupplyAssignment>,
): TherapistSupplyAssignment[] {
  if (Array.isArray(data)) {
    return data.map(adaptAssignment)
  }
  return Array.isArray(data?.results) ? data.results.map(adaptAssignment) : []
}

// ── API functions ────────────────────────────────────────────────────

/**
 * Fetch all therapist supply assignments.
 * Supports optional query params (item_id, therapist_id, status) if backend honors them.
 */
export async function getSupplyAssignments(
  params: Record<string, string | number | undefined> = {},
) {
  const response = await apiClient.get<
    RawTherapistSupplyAssignment[] | PaginatedListResponse<RawTherapistSupplyAssignment>
  >('/api/therapist-supply-assignments/', { params })

  return {
    ...response,
    data: normalizeListData(response.data),
  }
}

/**
 * Create a new therapist supply assignment.
 */
export async function createSupplyAssignment(payload: CreateSupplyAssignmentPayload) {
  const response = await apiClient.post<RawTherapistSupplyAssignment>(
    '/api/therapist-supply-assignments/',
    payload,
  )
  return {
    ...response,
    data: adaptAssignment(response.data),
  }
}

/**
 * Partially update an existing assignment (quantity_assigned, notes).
 */
export async function updateSupplyAssignment(id: number, payload: UpdateSupplyAssignmentPayload) {
  const response = await apiClient.patch<RawTherapistSupplyAssignment>(
    `/api/therapist-supply-assignments/${id}/`,
    payload,
  )
  return {
    ...response,
    data: adaptAssignment(response.data),
  }
}

/**
 * Soft-delete an assignment.
 */
export function deleteSupplyAssignment(id: number) {
  return apiClient.delete<void>(`/api/therapist-supply-assignments/${id}/`)
}
