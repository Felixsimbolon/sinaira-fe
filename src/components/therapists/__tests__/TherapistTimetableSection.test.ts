// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import TherapistTimetableSection from '../TherapistTimetableSection.vue'

const therapistApiMocks = vi.hoisted(() => ({
  getTherapistWeeklySchedule: vi.fn(),
  createTherapistWeeklySchedule: vi.fn(),
  updateTherapistWeeklySchedule: vi.fn(),
  deleteTherapistWeeklySchedule: vi.fn(),
  getTherapistDateOverrides: vi.fn(),
  createTherapistDateOverride: vi.fn(),
  updateTherapistDateOverride: vi.fn(),
  deleteTherapistDateOverride: vi.fn(),
  getTherapistResolvedTimetable: vi.fn(),
}))

vi.mock('@/api/therapists', () => ({
  getTherapistWeeklySchedule: therapistApiMocks.getTherapistWeeklySchedule,
  createTherapistWeeklySchedule: therapistApiMocks.createTherapistWeeklySchedule,
  updateTherapistWeeklySchedule: therapistApiMocks.updateTherapistWeeklySchedule,
  deleteTherapistWeeklySchedule: therapistApiMocks.deleteTherapistWeeklySchedule,
  getTherapistDateOverrides: therapistApiMocks.getTherapistDateOverrides,
  createTherapistDateOverride: therapistApiMocks.createTherapistDateOverride,
  updateTherapistDateOverride: therapistApiMocks.updateTherapistDateOverride,
  deleteTherapistDateOverride: therapistApiMocks.deleteTherapistDateOverride,
  getTherapistResolvedTimetable: therapistApiMocks.getTherapistResolvedTimetable,
}))

function mountSection() {
  return mount(TherapistTimetableSection, {
    props: { therapistId: 1 },
  })
}

function seedDefaultMocks() {
  therapistApiMocks.getTherapistWeeklySchedule.mockResolvedValue({
    data: {
      count: 1,
      results: [
        {
          id: 1,
          therapist_id: 1,
          day_of_week: 0,
          start_time: '09:00:00',
          end_time: '11:00:00',
          is_active: true,
        },
      ],
    },
  })

  therapistApiMocks.getTherapistDateOverrides.mockResolvedValue({
    data: { count: 0, results: [] },
  })

  therapistApiMocks.getTherapistResolvedTimetable.mockResolvedValue({
    data: {
      message: 'ok',
      data: {
        therapist_id: 1,
        start_date: '2026-03-16',
        end_date: '2026-03-20',
        results: [
          {
            date: '2026-03-16',
            source: 'weekly',
            off: false,
            slots: [{ start_time: '09:00:00', end_time: '11:00:00' }],
          },
          {
            date: '2026-03-17',
            source: 'override',
            off: true,
            slots: [],
          },
        ],
      },
    },
  })
}

describe('TherapistTimetableSection', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    localStorage.setItem(
      'auth_user',
      JSON.stringify({ id: 100, name: 'Admin', username: 'admin', role: 'ADMIN' }),
    )
    seedDefaultMocks()
  })

  it('renders weekly slot list from weekly schedule API', async () => {
    const wrapper = mountSection()
    await flushPromises()

    expect(therapistApiMocks.getTherapistWeeklySchedule).toHaveBeenCalledWith(1)
    expect(wrapper.get('[data-testid="weekly-list"]').text()).toContain('09:00 - 11:00')
  })

  it('submits create weekly slot success and handles overlap error', async () => {
    therapistApiMocks.createTherapistWeeklySchedule.mockResolvedValueOnce({ data: { message: 'created', data: {} } })
    const wrapper = mountSection()
    await flushPromises()

    await wrapper.get('[data-testid="weekly-start-time"]').setValue('12:00')
    await wrapper.get('[data-testid="weekly-end-time"]').setValue('13:00')
    await wrapper.get('[data-testid="weekly-save-btn"]').trigger('click')
    await flushPromises()

    expect(therapistApiMocks.createTherapistWeeklySchedule).toHaveBeenCalled()
    expect(therapistApiMocks.createTherapistWeeklySchedule).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ start_time: '12:00', end_time: '13:00' }),
    )

    therapistApiMocks.createTherapistWeeklySchedule.mockRejectedValueOnce({
      response: { data: { non_field_errors: ['Weekly slot overlap.'] } },
    })

    await wrapper.get('[data-testid="weekly-start-time"]').setValue('09:30')
    await wrapper.get('[data-testid="weekly-end-time"]').setValue('10:30')
    await wrapper.get('[data-testid="weekly-save-btn"]').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('Weekly slot overlap.')
  })

  it('submits off-day date override success', async () => {
    therapistApiMocks.createTherapistDateOverride.mockResolvedValueOnce({ data: { message: 'override created', data: {} } })
    const wrapper = mountSection()
    await flushPromises()

    await wrapper.get('[data-testid="tab-overrides"]').trigger('click')
    await wrapper.get('[data-testid="override-mode"]').setValue('off')
    await wrapper.get('[data-testid="override-date"]').setValue('2026-03-19')
    await wrapper.get('[data-testid="override-save-btn"]').trigger('click')
    await flushPromises()

    expect(therapistApiMocks.createTherapistDateOverride).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ date: '2026-03-19', is_available: false }),
    )
  })

  it('renders resolved timetable with source, OFF, and slots', async () => {
    const wrapper = mountSection()
    await flushPromises()

    await wrapper.get('[data-testid="tab-resolved"]').trigger('click')
    expect(wrapper.get('[data-testid="resolved-list"]').text()).toContain('weekly')
    expect(wrapper.get('[data-testid="resolved-list"]').text()).toContain('override')
    expect(wrapper.get('[data-testid="resolved-list"]').text()).toContain('OFF')
    expect(wrapper.get('[data-testid="resolved-list"]').text()).toContain('09:00 - 11:00')
  })

  it('handles 403 error on resolved timetable endpoint', async () => {
    const wrapper = mountSection()
    await flushPromises()

    await wrapper.get('[data-testid="tab-resolved"]').trigger('click')
    therapistApiMocks.getTherapistResolvedTimetable.mockRejectedValueOnce({ response: { status: 403, data: {} } })
    await wrapper.get('[data-testid="resolved-load-btn"]').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('Tidak memiliki akses untuk fitur timetable terapis.')
  })

  it('validates end_date < start_date on client guard before resolved request', async () => {
    const wrapper = mountSection()
    await flushPromises()

    await wrapper.get('[data-testid="tab-resolved"]').trigger('click')
    await wrapper.get('[data-testid="resolved-start-date"]').setValue('2026-03-20')
    await wrapper.get('[data-testid="resolved-end-date"]').setValue('2026-03-10')

    const beforeCallCount = therapistApiMocks.getTherapistResolvedTimetable.mock.calls.length
    await wrapper.get('[data-testid="resolved-load-btn"]').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('Tanggal akhir tidak boleh lebih kecil dari tanggal awal.')
    expect(therapistApiMocks.getTherapistResolvedTimetable.mock.calls.length).toBe(beforeCallCount)
  })
})
