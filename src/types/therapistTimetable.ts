export interface WeeklyScheduleSlot {
  id: number
  therapist_id: number
  day_of_week: number
  start_time: string
  end_time: string
  is_active: boolean
}

export interface WeeklyAvailabilityPayload {
  day_of_week: number
  start_time: string
  end_time: string
  is_active: boolean
}

export interface DateOverrideItem {
  id: number
  therapist_id: number
  date: string
  override_type: 'AVAILABLE' | 'UNAVAILABLE'
  start_time: string | null
  end_time: string | null
  is_active: boolean
  note?: string | null
}

export interface DateOverridePayload {
  date: string
  override_type: 'AVAILABLE' | 'UNAVAILABLE'
  start_time: string
  end_time: string
  is_active: boolean
  note?: string
}

export interface ResolvedTimetableSlot {
  start_time: string
  end_time: string
  status: 'available' | 'unavailable'
  source: 'default' | 'weekly' | 'override'
}

export interface ResolvedTimetableItem {
  date: string
  source: 'default' | 'weekly' | 'override'
  off: boolean
  slots: ResolvedTimetableSlot[]
}

export interface TimetableTimeWindow {
  grid_start: string
  grid_end: string
  default_available_start: string
  default_available_end: string
}

export interface ResolvedTimetableData {
  therapist_id: number
  start_date: string
  end_date: string
  time_window?: TimetableTimeWindow
  results: ResolvedTimetableItem[]
}
