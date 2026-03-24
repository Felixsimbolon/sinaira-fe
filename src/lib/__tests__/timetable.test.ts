import { describe, expect, it } from 'vitest'
import {
  buildTimeRows,
  computeSlotGridPosition,
  getStatusColorClass,
  getSlotSpanCellCount,
  getCellStyleForTime,
  resolveTimeWindow,
  validateTimetableSlotTime,
} from '../timetable'
import type { ResolvedTimetableItem } from '@/types/therapistTimetable'

describe('timetable helpers', () => {
  it('maps unavailable partial slot correctly on grid cell', () => {
    const item: ResolvedTimetableItem = {
      date: '2026-03-16',
      source: 'override',
      off: false,
      slots: [
        {
          start_time: '13:00:00',
          end_time: '15:00:00',
          status: 'unavailable',
          source: 'override',
        },
      ],
    }

    expect(getCellStyleForTime(item, '13:30')).toEqual({ status: 'unavailable', source: 'override' })
    expect(getCellStyleForTime(item, '15:00')).toBeNull()
  })

  it('falls back to default 09:00-19:00 if backend time_window is missing', () => {
    const window = resolveTimeWindow({
      therapist_id: 1,
      start_date: '2026-03-16',
      end_date: '2026-03-20',
      results: [],
    })

    expect(window.default_available_start).toBe('09:00')
    expect(window.default_available_end).toBe('19:00')
  })

  it('builds 30-minute rows based on grid', () => {
    const rows = buildTimeRows('07:00', '08:30', 30)
    expect(rows).toEqual(['07:00', '07:30', '08:00'])
  })

  it('maps 13:00-15:00 slot to 4 cells without clipping 14:30', () => {
    expect(getSlotSpanCellCount('13:00', '15:00', 30)).toBe(4)

    const position = computeSlotGridPosition('13:00', '15:00', '07:00', 30)
    expect(position).toEqual({
      startIndex: 12,
      endIndex: 16,
      span: 4,
    })
  })

  it('maps status to color classes using status only', () => {
    expect(getStatusColorClass('available')).toBe('bg-green-100/80 border-green-200')
    expect(getStatusColorClass('unavailable')).toBe('bg-red-100/80 border-red-200')
  })

  it('validates slot time rule start < end and inside 07:00-20:00', () => {
    expect(validateTimetableSlotTime('10:00', '09:30')).toBe('Jam mulai harus lebih kecil dari jam selesai.')
    expect(validateTimetableSlotTime('06:30', '08:00')).toBe('Slot harus berada dalam rentang 07:00-20:00.')
    expect(validateTimetableSlotTime('08:00', '09:00')).toBe('')
  })

  it('rejects non-30-minute slots', () => {
    expect(validateTimetableSlotTime('10:15', '11:00')).toBe('Jam hanya boleh menggunakan menit 00 atau 30.')
    expect(validateTimetableSlotTime('10:00', '11:45')).toBe('Jam hanya boleh menggunakan menit 00 atau 30.')
  })
})
