export interface WeeklyScheduleSlot {
  id: number
  therapist_id: number
  day_of_week: number
  start_time: string
  end_time: string
  is_active: boolean
}

export interface DateOverrideItem {
  id: number
  therapist_id: number
  date: string
  is_available: boolean
  start_time: string | null
  end_time: string | null
  note?: string | null
}

export interface ResolvedTimetableSlot {
  start_time: string
  end_time: string
}

export interface ResolvedTimetableItem {
  date: string
  source: 'weekly' | 'override'
  off: boolean
  slots: ResolvedTimetableSlot[]
}

export interface ResolvedTimetableData {
  therapist_id: number
  start_date: string
  end_date: string
  results: ResolvedTimetableItem[]
}
