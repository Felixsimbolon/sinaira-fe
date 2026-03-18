// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import BookingDetailView from '../BookingDetailView.vue'

const bookingApiMocks = vi.hoisted(() => ({
  assignTherapistToBooking: vi.fn(),
  geocodeAdminBookingDetail: vi.fn(),
  getAdminBookingDetail: vi.fn(),
  getBookingChangeLogs: vi.fn(),
  getTherapistsByDistance: vi.fn(),
  updateAdminBookingFull: vi.fn(),
  updateAdminBookingStatus: vi.fn(),
  updateTherapistBookingStatus: vi.fn(),
}))

vi.mock('@/api/booking', () => ({
  assignTherapistToBooking: bookingApiMocks.assignTherapistToBooking,
  geocodeAdminBookingDetail: bookingApiMocks.geocodeAdminBookingDetail,
  getAdminBookingDetail: bookingApiMocks.getAdminBookingDetail,
  getBookingChangeLogs: bookingApiMocks.getBookingChangeLogs,
  getTherapistsByDistance: bookingApiMocks.getTherapistsByDistance,
  updateAdminBookingFull: bookingApiMocks.updateAdminBookingFull,
  updateAdminBookingStatus: bookingApiMocks.updateAdminBookingStatus,
  updateTherapistBookingStatus: bookingApiMocks.updateTherapistBookingStatus,
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { bookingId: 'BK-1' } }),
  useRouter: () => ({ push: vi.fn() }),
}))

vi.mock('@/stores/auth', () => ({
  useAuthStore: () => ({
    currentRole: 'ADMIN',
    user: { id: 1 },
  }),
}))

vi.mock('@/lib/bookingTransitions', () => ({
  canAssignTherapist: () => true,
  getAllowedStatusTransitions: () => ['CANCELLED', 'CONFIRMED'],
  isAdminLikeRole: () => true,
}))

function makeBookingDetail(overrides: Record<string, unknown> = {}) {
  return {
    booking_id: 'BK-1',
    nama: 'Jane Doe',
    alamat: 'Jl. Mawar No. 1',
    kota: 'Bandung',
    kelurahan: 'Pasteur',
    kecamatan: 'Sukajadi',
    no_hp: '081234567890',
    tgl_treatment: '2026-03-20',
    jam_treatment: '13:00',
    perawatan_pilihan: 'Massage',
    aromatherapy_oil: 'JASMINE',
    kondisi_khusus: '',
    tahu_dari: 'Instagram',
    status: 'PENDING',
    therapist: null,
    notes: '',
    cancellation_reason: null,
    created_at: '2026-03-18T00:00:00Z',
    updated_at: '2026-03-18T00:00:00Z',
    ...overrides,
  }
}

function mountView() {
  return mount(BookingDetailView, {
    global: {
      stubs: {
        Dialog: { template: '<div><slot /></div>' },
        DialogContent: { template: '<div><slot /></div>' },
        DialogDescription: { template: '<div><slot /></div>' },
        DialogFooter: { template: '<div><slot /></div>' },
        DialogHeader: { template: '<div><slot /></div>' },
        DialogTitle: { template: '<div><slot /></div>' },
      },
    },
  })
}

describe('BookingDetailView cancellation reason flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(window, 'confirm').mockReturnValue(true)

    bookingApiMocks.getAdminBookingDetail.mockResolvedValue({ data: makeBookingDetail() })
    bookingApiMocks.getBookingChangeLogs.mockResolvedValue({ data: { results: [] } })
    bookingApiMocks.updateAdminBookingStatus.mockResolvedValue({
      data: { message: 'Status diperbarui', data: { booking_id: 'BK-1', status: 'CANCELLED' } },
    })
  })

  it('shows cancellation reason field when status CANCELLED is selected', async () => {
    const wrapper = mountView()
    await flushPromises()

    await wrapper.get('select').setValue('CANCELLED')

    expect(wrapper.find('#cancellation_reason').exists()).toBe(true)
    expect(wrapper.text()).toContain('Alasan Pembatalan')
  })

  it('blocks submit when CANCELLED reason is empty', async () => {
    const wrapper = mountView()
    await flushPromises()

    await wrapper.get('select').setValue('CANCELLED')
    const updateButton = wrapper.findAll('button').find((button) => button.text().includes('Update Status'))
    expect(updateButton).toBeTruthy()
    await updateButton!.trigger('click')
    await flushPromises()

    expect(bookingApiMocks.updateAdminBookingStatus).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Alasan pembatalan wajib diisi saat status CANCELLED.')
  })

  it('sends cancellation_reason in payload when submitting CANCELLED', async () => {
    const wrapper = mountView()
    await flushPromises()

    await wrapper.get('select').setValue('CANCELLED')
    await wrapper.get('#cancellation_reason').setValue('  Customer meminta pembatalan.  ')

    const updateButton = wrapper.findAll('button').find((button) => button.text().includes('Update Status'))
    expect(updateButton).toBeTruthy()
    await updateButton!.trigger('click')
    await flushPromises()

    expect(bookingApiMocks.updateAdminBookingStatus).toHaveBeenCalledWith('BK-1', {
      status: 'CANCELLED',
      cancellation_reason: 'Customer meminta pembatalan.',
    })
  })

  it('renders cancellation_reason in booking detail when status is CANCELLED', async () => {
    bookingApiMocks.getAdminBookingDetail.mockResolvedValueOnce({
      data: makeBookingDetail({
        status: 'CANCELLED',
        cancellation_reason: 'Customer meminta pembatalan karena bentrok jadwal.',
      }),
    })

    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.text()).toContain('Alasan Pembatalan')
    expect(wrapper.text()).toContain('Customer meminta pembatalan karena bentrok jadwal.')
  })

  it('does not submit status update when confirmation is cancelled', async () => {
    const wrapper = mountView()
    await flushPromises()

    vi.mocked(window.confirm).mockReturnValueOnce(false)
    await wrapper.get('select').setValue('CONFIRMED')

    const updateButton = wrapper.findAll('button').find((button) => button.text().includes('Update Status'))
    expect(updateButton).toBeTruthy()
    await updateButton!.trigger('click')
    await flushPromises()

    expect(window.confirm).toHaveBeenCalled()
    expect(bookingApiMocks.updateAdminBookingStatus).not.toHaveBeenCalled()
  })
})
