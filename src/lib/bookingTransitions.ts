import type { Account } from '@/types/account'
import type { BookingStatus } from '../types/booking'

export type AuthRole = Account['role'] | null

const ADMIN_ROLES: Account['role'][] = ['OWNER', 'SUPERVISOR', 'ADMIN']

const ADMIN_STATUS_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PAID', 'CANCELLED'],
  // ASSIGNED must be reached via assign-therapist action, not direct status change.
  PAID: ['CANCELLED'],
  ASSIGNED: ['CHECKED_IN', 'CANCELLED'],
  CHECKED_IN: ['CHECKED_OUT'],
  CHECKED_OUT: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
}

const THERAPIST_STATUS_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  PENDING: [],
  CONFIRMED: [],
  PAID: [],
  ASSIGNED: ['CHECKED_IN'],
  CHECKED_IN: ['CHECKED_OUT'],
  CHECKED_OUT: [],
  COMPLETED: [],
  CANCELLED: [],
}

export function isAdminLikeRole(role: AuthRole) {
  return role ? ADMIN_ROLES.includes(role) : false
}

// Centralized map to keep all booking action guards in one place.
export function getAllowedStatusTransitions(
  role: AuthRole,
  currentStatus: BookingStatus,
  options?: { hasAssignedTherapist?: boolean },
): BookingStatus[] {
  const hasAssignedTherapist = options?.hasAssignedTherapist ?? true

  if (isAdminLikeRole(role)) {
    const transitions = ADMIN_STATUS_TRANSITIONS[currentStatus] ?? []

    // CHECKED_IN requires an assigned therapist.
    if (!hasAssignedTherapist) {
      return transitions.filter((status) => status !== 'CHECKED_IN')
    }

    return transitions
  }

  if (role === 'THERAPIST') {
    return THERAPIST_STATUS_TRANSITIONS[currentStatus] ?? []
  }

  return []
}

export function canAssignTherapist(role: AuthRole, currentStatus: BookingStatus) {
  if (!isAdminLikeRole(role)) return false
  // Admin can assign or reassign when booking is already paid or assigned
  return currentStatus === 'PAID' || currentStatus === 'ASSIGNED'
}
