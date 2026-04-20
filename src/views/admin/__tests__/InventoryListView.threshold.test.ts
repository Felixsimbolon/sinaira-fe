// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import InventoryListView from '../InventoryListView.vue'
import type { InventoryItem } from '@/types/inventory'

const inventoryApiMocks = vi.hoisted(() => ({
  getInventoryList: vi.fn(),
  updateInventoryItem: vi.fn(),
  deleteInventoryItem: vi.fn(),
}))

const thresholdApiMocks = vi.hoisted(() => ({
  getInventoryAssignmentInactiveThreshold: vi.fn(),
  updateInventoryAssignmentInactiveThreshold: vi.fn(),
}))

const supplyApiMocks = vi.hoisted(() => ({
  createSupplyAssignment: vi.fn(),
}))

const therapistApiMocks = vi.hoisted(() => ({
  getTherapists: vi.fn(),
}))

const mockAuthStore = vi.hoisted(() => ({
  currentRole: 'OWNER' as string | null,
}))

vi.mock('@/api/inventory', () => ({
  getInventoryList: inventoryApiMocks.getInventoryList,
  updateInventoryItem: inventoryApiMocks.updateInventoryItem,
  deleteInventoryItem: inventoryApiMocks.deleteInventoryItem,
}))

vi.mock('@/api/inventoryThreshold', () => ({
  getInventoryAssignmentInactiveThreshold: thresholdApiMocks.getInventoryAssignmentInactiveThreshold,
  updateInventoryAssignmentInactiveThreshold: thresholdApiMocks.updateInventoryAssignmentInactiveThreshold,
}))

vi.mock('@/api/supplyAssignment', () => ({
  createSupplyAssignment: supplyApiMocks.createSupplyAssignment,
}))

vi.mock('@/api/therapists', () => ({
  getTherapists: therapistApiMocks.getTherapists,
}))

vi.mock('@/stores/auth', () => ({
  useAuthStore: () => mockAuthStore,
}))

function makeInventoryItem(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: 1,
    nama_barang: 'Minyak Aromaterapi',
    kategori: 'Consumables',
    lokasi: 'Serang',
    jumlah_stok: 18,
    threshold_minimum: 5,
    status_stok: 'Normal',
    keterangan: 'Botol 100ml',
    ...overrides,
  }
}

function mountView() {
  return mount(InventoryListView, {
    global: {
      stubs: {
        Teleport: true,
        Dialog: { template: '<div><slot /></div>' },
        DialogContent: { template: '<div><slot /></div>' },
        DialogHeader: { template: '<div><slot /></div>' },
        DialogTitle: { template: '<div><slot /></div>' },
        DialogDescription: { template: '<div><slot /></div>' },
        DialogFooter: { template: '<div><slot /></div>' },
      },
    },
  })
}

describe('InventoryListView threshold flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockAuthStore.currentRole = 'OWNER'

    inventoryApiMocks.getInventoryList
      .mockResolvedValueOnce({ data: [makeInventoryItem()] })
      .mockResolvedValue({ data: [makeInventoryItem()] })

    thresholdApiMocks.getInventoryAssignmentInactiveThreshold.mockResolvedValue({
      data: {
        item_id: 1,
        assignment_inactive_after_days: 30,
      },
    })

    thresholdApiMocks.updateInventoryAssignmentInactiveThreshold.mockResolvedValue({
      data: {
        item_id: 1,
        assignment_inactive_after_days: 45,
      },
    })

    supplyApiMocks.createSupplyAssignment.mockResolvedValue({ data: {} })
    therapistApiMocks.getTherapists.mockResolvedValue({ data: [] })
  })

  it('flow buka modal -> edit -> save -> list terupdate', async () => {
    const wrapper = mountView()
    await flushPromises()

    const thresholdAction = wrapper.get('[data-testid="threshold-action"]')
    await thresholdAction.trigger('click')
    await flushPromises()

    const input = wrapper.get('[data-testid="threshold-input"]')
    await input.setValue('45')

    const saveButton = wrapper.get('[data-testid="threshold-save"]')
    await saveButton.trigger('click')
    await flushPromises()

    expect(thresholdApiMocks.getInventoryAssignmentInactiveThreshold).toHaveBeenCalledWith(1)
    expect(thresholdApiMocks.updateInventoryAssignmentInactiveThreshold).toHaveBeenCalledWith(1, {
      assignment_inactive_after_days: 45,
    })
    expect(inventoryApiMocks.getInventoryList).toHaveBeenCalledTimes(2)
    expect(wrapper.text()).toContain('Threshold inactive assignment berhasil diperbarui.')
    expect(wrapper.text()).toContain('45')
  })

  it('role selain OWNER/SUPERVISOR menampilkan forbidden state dan tidak memuat list', async () => {
    mockAuthStore.currentRole = 'ADMIN'

    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.text()).toContain('403')
    expect(wrapper.text()).toContain('Akses Ditolak')
    expect(wrapper.find('[data-testid="threshold-action"]').exists()).toBe(false)
    expect(inventoryApiMocks.getInventoryList).not.toHaveBeenCalled()
  })
})
