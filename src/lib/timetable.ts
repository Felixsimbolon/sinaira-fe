import type { ResolvedTimetableData, ResolvedTimetableItem, TimetableTimeWindow } from '@/types/therapistTimetable'

const FALLBACK_GRID_START = '07:00'
const FALLBACK_GRID_END = '20:00'
const FALLBACK_DEFAULT_START = '09:00'
const FALLBACK_DEFAULT_END = '19:00'

export function normalizeTime(value: string) {
  if (!value) return ''
  return value.slice(0, 5)
}

export function parseTimeToMinutes(value: string) {
  const normalized = normalizeTime(value)
  if (!/^\d{2}:\d{2}$/.test(normalized)) return -1
  const [h = -1, m = -1] = normalized.split(':').map(Number)
  if (h < 0 || h > 23 || m < 0 || m > 59) return -1
  return h * 60 + m
}

export function isHalfHourAligned(value: string) {
  const minute = parseTimeToMinutes(value)
  if (minute < 0) return false
  return minute % 30 === 0
}

export function getStatusColorClass(status: 'available' | 'unavailable') {
  if (status === 'unavailable') return 'bg-red-100/80 border-red-200'
  return 'bg-green-100/80 border-green-200'
}

export function computeSlotGridPosition(
  startTime: string,
  endTime: string,
  gridStart: string,
  stepMinutes = 30,
) {
  const startMinute = parseTimeToMinutes(startTime)
  const endMinute = parseTimeToMinutes(endTime)
  const gridStartMinute = parseTimeToMinutes(gridStart)

  if (startMinute < 0 || endMinute < 0 || gridStartMinute < 0 || stepMinutes <= 0) return null

  // Explicitly compute the block with absolute minutes to avoid off-by-one clipping.
  const startIndex = (startMinute - gridStartMinute) / stepMinutes
  const endIndex = (endMinute - gridStartMinute) / stepMinutes
  const span = endIndex - startIndex

  if (!Number.isInteger(startIndex) || !Number.isInteger(endIndex) || span <= 0) return null

  return {
    startIndex,
    endIndex,
    span,
  }
}

export function getSlotSpanCellCount(startTime: string, endTime: string, stepMinutes = 30) {
  const startMinute = parseTimeToMinutes(startTime)
  const endMinute = parseTimeToMinutes(endTime)
  if (startMinute < 0 || endMinute < 0 || stepMinutes <= 0) return 0
  if (endMinute <= startMinute) return 0
  const span = (endMinute - startMinute) / stepMinutes
  if (!Number.isInteger(span)) return 0
  return span
}

export function resolveTimeWindow(data: Partial<ResolvedTimetableData> | null | undefined): TimetableTimeWindow {
  const backend = data?.time_window
  return {
    grid_start: normalizeTime(backend?.grid_start || FALLBACK_GRID_START),
    grid_end: normalizeTime(backend?.grid_end || FALLBACK_GRID_END),
    default_available_start: normalizeTime(backend?.default_available_start || FALLBACK_DEFAULT_START),
    default_available_end: normalizeTime(backend?.default_available_end || FALLBACK_DEFAULT_END),
  }
}

export function buildTimeRows(start: string, end: string, stepMinutes = 30) {
  const rows: string[] = []
  const startMinutes = parseTimeToMinutes(start)
  const endMinutes = parseTimeToMinutes(end)
  if (startMinutes < 0 || endMinutes < 0 || startMinutes >= endMinutes) return rows

  for (let current = startMinutes; current < endMinutes; current += stepMinutes) {
    const h = Math.floor(current / 60)
    const m = current % 60
    rows.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`)
  }

  return rows
}

export function getCellStyleForTime(item: ResolvedTimetableItem, time: string) {
  if (item.off) {
    return { status: 'unavailable' as const, source: 'override' as const }
  }

  const minute = parseTimeToMinutes(time)
  if (minute < 0 || minute % 30 !== 0) return null
  const currentIndex = minute / 30

  const slot = item.slots.find((s) => {
    const position = computeSlotGridPosition(s.start_time, s.end_time, '00:00', 30)
    if (!position) return false
    return currentIndex >= position.startIndex && currentIndex < position.endIndex
  })

  if (!slot) return null

  return {
    status: slot.status,
    source: slot.source,
  }
}

export function validateTimetableRange(startDate: string, endDate: string) {
  if (!startDate || !endDate) return 'Tanggal awal dan akhir wajib diisi.'
  if (endDate < startDate) return 'Tanggal akhir tidak boleh lebih kecil dari tanggal awal.'
  return ''
}

export function validateTimetableSlotTime(startTime: string, endTime: string, gridStart = '07:00', gridEnd = '20:00') {
  const start = parseTimeToMinutes(startTime)
  const end = parseTimeToMinutes(endTime)
  const gridMin = parseTimeToMinutes(gridStart)
  const gridMax = parseTimeToMinutes(gridEnd)

  if (start < 0 || end < 0) return 'Format jam tidak valid.'
  if (!isHalfHourAligned(startTime) || !isHalfHourAligned(endTime)) {
    return 'Jam hanya boleh menggunakan menit 00 atau 30.'
  }
  if (start >= end) return 'Jam mulai harus lebih kecil dari jam selesai.'
  if (start < gridMin || end > gridMax) return `Slot harus berada dalam rentang ${normalizeTime(gridStart)}-${normalizeTime(gridEnd)}.`
  return ''
}
