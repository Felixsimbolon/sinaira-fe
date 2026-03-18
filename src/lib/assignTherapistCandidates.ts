import type { TherapistDistanceItem } from '@/types/booking'

export function prepareAssignCandidates(candidates: TherapistDistanceItem[]) {
  // Keep backend ordering and keep all candidates as-is.
  return [...candidates]
}

export function formatTherapistDistance(distanceKm: number | null | undefined) {
  if (typeof distanceKm !== 'number' || !Number.isFinite(distanceKm)) {
    return 'Jarak tidak tersedia'
  }
  return `${distanceKm.toFixed(2)} km`
}

export function getTherapistAvailabilityLabel(candidate: TherapistDistanceItem) {
  if (candidate.availability_label?.trim()) return candidate.availability_label
  return candidate.is_available ? 'Tersedia' : 'Jadwal tidak tersedia'
}

export function getTherapistCardClass(candidate: TherapistDistanceItem) {
  if (candidate.is_available) {
    return 'border-grey-200 hover:border-primary-300'
  }
  return 'border-red-200 bg-red-50/40 hover:border-red-300'
}

export function getTherapistBadgeClass(candidate: TherapistDistanceItem) {
  if (candidate.is_available) {
    return 'border-emerald-200 bg-emerald-50 text-emerald-700'
  }
  return 'border-red-200 bg-red-50 text-red-700'
}
