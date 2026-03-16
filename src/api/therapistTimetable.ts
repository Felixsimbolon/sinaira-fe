import apiClient from './client'
import type {
  DateOverrideItem,
  DateOverridePayload,
  ResolvedTimetableData,
  WeeklyAvailabilityPayload,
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

export function getResolvedTimetable(therapistId: number, params: { start_date: string; end_date: string }) {
  return apiClient.get<ResolvedTimetableResponse>(`/api/admin/therapists/${therapistId}/timetable/`, { params })
}

export function getWeeklyAvailability(therapistId: number) {
  return apiClient.get<ListResponse<WeeklyScheduleSlot>>(`/api/admin/therapists/${therapistId}/weekly-availability/`)
}

export function createWeeklyAvailability(therapistId: number, payload: WeeklyAvailabilityPayload) {
  return apiClient.post<MutationResponse<WeeklyScheduleSlot>>(
    `/api/admin/therapists/${therapistId}/weekly-availability/`,
    payload,
  )
}

export function updateWeeklyAvailability(
  therapistId: number,
  slotId: number,
  payload: Partial<WeeklyAvailabilityPayload>,
) {
  return apiClient.patch<MutationResponse<WeeklyScheduleSlot>>(
    `/api/admin/therapists/${therapistId}/weekly-availability/${slotId}/`,
    payload,
  )
}

export function deleteWeeklyAvailability(therapistId: number, slotId: number) {
  return apiClient.delete<MessageResponse>(`/api/admin/therapists/${therapistId}/weekly-availability/${slotId}/`)
}

export function getDateOverrides(therapistId: number, params: { start_date: string; end_date: string }) {
  return apiClient.get<ListResponse<DateOverrideItem>>(`/api/admin/therapists/${therapistId}/date-overrides/`, { params })
}

export function createDateOverride(therapistId: number, payload: DateOverridePayload) {
  return apiClient.post<MutationResponse<DateOverrideItem>>(`/api/admin/therapists/${therapistId}/date-overrides/`, payload)
}

export function updateDateOverride(
  therapistId: number,
  overrideId: number,
  payload: Partial<DateOverridePayload>,
) {
  return apiClient.patch<MutationResponse<DateOverrideItem>>(
    `/api/admin/therapists/${therapistId}/date-overrides/${overrideId}/`,
    payload,
  )
}

export function deleteDateOverride(therapistId: number, overrideId: number) {
  return apiClient.delete<MessageResponse>(`/api/admin/therapists/${therapistId}/date-overrides/${overrideId}/`)
}
