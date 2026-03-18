import { describe, expect, it } from 'vitest'
import {
  formatTherapistDistance,
  getTherapistAvailabilityLabel,
  getTherapistBadgeClass,
  getTherapistCardClass,
  prepareAssignCandidates,
} from '../assignTherapistCandidates'
import type { TherapistDistanceItem } from '@/types/booking'

const availableCandidate: TherapistDistanceItem = {
  id: 2,
  name: 'Therapist B',
  username: 'therapist_b',
  kota: 'Bandung',
  kelurahan: 'Sukamaju',
  kecamatan: 'Sukasari',
  distance_km: 8.5,
  is_available: true,
  availability_label: 'Tersedia',
  availability_reason: null,
}

const unavailableCandidate: TherapistDistanceItem = {
  id: 12,
  name: 'Therapist A',
  username: 'therapist_a',
  kota: 'Bandung',
  kelurahan: 'Pasteur',
  kecamatan: 'Sukajadi',
  distance_km: null,
  is_available: false,
  availability_label: 'Jadwal tidak tersedia',
  availability_reason: 'Therapist tidak tersedia pada jam booking.',
}

describe('assign therapist candidate helpers', () => {
  it('renders available vs unavailable badge and border styles', () => {
    expect(getTherapistAvailabilityLabel(availableCandidate)).toBe('Tersedia')
    expect(getTherapistAvailabilityLabel(unavailableCandidate)).toBe('Jadwal tidak tersedia')

    expect(getTherapistCardClass(availableCandidate)).toContain('border-grey-200')
    expect(getTherapistCardClass(unavailableCandidate)).toContain('border-red-200')

    expect(getTherapistBadgeClass(availableCandidate)).toContain('text-emerald-700')
    expect(getTherapistBadgeClass(unavailableCandidate)).toContain('text-red-700')
  })

  it('renders null distance as Jarak tidak tersedia', () => {
    expect(formatTherapistDistance(null)).toBe('Jarak tidak tersedia')
    expect(formatTherapistDistance(12.4)).toBe('12.40 km')
  })

  it('does not filter out unavailable candidates', () => {
    const prepared = prepareAssignCandidates([availableCandidate, unavailableCandidate])
    expect(prepared).toHaveLength(2)
    expect(prepared.some((item) => item.id === unavailableCandidate.id)).toBe(true)
  })

  it('keeps backend order untouched', () => {
    const backendOrdered = [unavailableCandidate, availableCandidate]
    const prepared = prepareAssignCandidates(backendOrdered)
    expect(prepared.map((item) => item.id)).toEqual([12, 2])
  })
})
