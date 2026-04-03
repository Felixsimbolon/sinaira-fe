import apiClient from './client'
import type { Therapist } from '@/types/therapist'
import type {
  DateOverrideItem,
  ResolvedTimetableData,
  WeeklyScheduleSlot,
} from '@/types/therapistTimetable'

interface ListResponse<T> {
  count: number
  results: T[]
}

interface MutationResponse<T> {
  message: string
  data: T
}

interface MessageResponse {
  message: string
}

interface ResolvedTimetableResponse {
  message: string
  data: ResolvedTimetableData
}

function normalizeListData<T>(data: T[] | ListResponse<T>): T[] {
  if (Array.isArray(data)) {
    return data
  }
  return Array.isArray(data?.results) ? data.results : []
}

export async function getTherapists() {
  const response = await apiClient.get<Therapist[] | ListResponse<Therapist>>('/api/therapists/')

  return {
    ...response,
    data: normalizeListData(response.data),
  }
}

export function createTherapist(payload: {
  username?: string
  name: string
  email: string
  no_hp?: string
  alamat?: string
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
    alamat: string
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
  // Use PATCH so we only send and update changed fields.
  return apiClient.patch<Therapist>(`/api/therapists/${id}/`, payload)
}

export function deleteTherapist(id: number) {
  return apiClient.delete<void>(`/api/therapists/${id}/`)
}

export function geocodeTherapistById(id: number) {
  return apiClient.post<MutationResponse<Therapist>>(`/api/admin/therapists/${id}/geocode/`)
}

export function getTherapistWeeklySchedule(id: number) {
  return apiClient.get<ListResponse<WeeklyScheduleSlot>>(`/api/admin/therapists/${id}/weekly-schedule/`)
}

export function createTherapistWeeklySchedule(
  id: number,
  payload: {
    day_of_week: number
    start_time: string
    end_time: string
    is_active: boolean
  },
) {
  return apiClient.post<MutationResponse<WeeklyScheduleSlot>>(`/api/admin/therapists/${id}/weekly-schedule/`, payload)
}

export function updateTherapistWeeklySchedule(
  id: number,
  slotId: number,
  payload: Partial<{
    day_of_week: number
    start_time: string
    end_time: string
    is_active: boolean
  }>,
) {
  return apiClient.patch<MutationResponse<WeeklyScheduleSlot>>(
    `/api/admin/therapists/${id}/weekly-schedule/${slotId}/`,
    payload,
  )
}

export function deleteTherapistWeeklySchedule(id: number, slotId: number) {
  return apiClient.delete<MessageResponse>(`/api/admin/therapists/${id}/weekly-schedule/${slotId}/`)
}

export function getTherapistDateOverrides(id: number, params: { start_date: string; end_date: string }) {
  return apiClient.get<ListResponse<DateOverrideItem>>(`/api/admin/therapists/${id}/date-overrides/`, { params })
}

export function createTherapistDateOverride(
  id: number,
  payload: {
    date: string
    is_available: boolean
    start_time?: string
    end_time?: string
    note?: string
  },
) {
  return apiClient.post<MutationResponse<DateOverrideItem>>(`/api/admin/therapists/${id}/date-overrides/`, payload)
}

export function updateTherapistDateOverride(
  id: number,
  overrideId: number,
  payload: Partial<{
    date: string
    is_available: boolean
    start_time: string
    end_time: string
    note: string
  }>,
) {
  return apiClient.patch<MutationResponse<DateOverrideItem>>(
    `/api/admin/therapists/${id}/date-overrides/${overrideId}/`,
    payload,
  )
}

export function deleteTherapistDateOverride(id: number, overrideId: number) {
  return apiClient.delete<MessageResponse>(`/api/admin/therapists/${id}/date-overrides/${overrideId}/`)
}

export function getTherapistResolvedTimetable(id: number, params: { start_date: string; end_date: string }) {
  return apiClient.get<ResolvedTimetableResponse>(`/api/admin/therapists/${id}/timetable/`, { params })
}

