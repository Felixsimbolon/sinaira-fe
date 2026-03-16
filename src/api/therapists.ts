import apiClient from './client'
import type { Therapist } from '@/types/therapist'

export function getTherapists() {
  return apiClient.get<Therapist[]>('/api/therapists/')
}

export function createTherapist(payload: {
  username?: string
  name: string
  email: string
  no_hp?: string
  kelurahan?: string
  kecamatan?: string
  kota?: string
  latitude?: number | string
  longitude?: number | string
  license_number?: string
  specialization?: string
  years_experience?: number
  consultation_rate?: number
  is_active?: boolean
  bio?: string
}) {
  return apiClient.post<Therapist>('/api/therapists/', payload)
}

export function getTherapistById(id: number) {
  return apiClient.get<Therapist>(`/api/therapists/${id}/`)
}

export function updateTherapist(
  id: number,
  payload: Partial<{
    username: string
    name: string
    email: string
    no_hp: string
    kelurahan: string
    kecamatan: string
    kota: string
    latitude: number | string
    longitude: number | string
    license_number: string
    specialization: string
    years_experience: number
    consultation_rate: number
    is_active: boolean
    bio: string
  }>,
) {
  return apiClient.put<Therapist>(`/api/therapists/${id}/`, payload)
}

export function deleteTherapist(id: number) {
  return apiClient.delete<void>(`/api/therapists/${id}/`)
}

export function geocodeTherapistById(id: number) {
  return apiClient.post<Therapist>(`/api/admin/therapists/${id}/geocode/`)
}

