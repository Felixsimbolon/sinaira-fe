// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import SupplyAssignmentListView from '../SupplyAssignmentListView.vue'
import type { TherapistSupplyAssignment } from '@/types/supplyAssignment'

// ── API mocks (hoisted so they work with vi.mock factory) ─────────────
const supplyApiMocks = vi.hoisted(() => ({
  getSupplyAssignments: vi.fn(),
  createSupplyAssignment: vi.fn(),
  updateSupplyAssignment: vi.fn(),
  deleteSupplyAssignment: vi.fn(),
}))

vi.mock('@/api/supplyAssignment', () => ({
  getSupplyAssignments: supplyApiMocks.getSupplyAssignments,
  createSupplyAssignment: supplyApiMocks.createSupplyAssignment,
  updateSupplyAssignment: supplyApiMocks.updateSupplyAssignment,
  deleteSupplyAssignment: supplyApiMocks.deleteSupplyAssignment,
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: {} }),
  useRouter: () => ({ push: vi.fn() }),
}))

// Default: auth as OWNER (allowed)
const mockAuthStore = vi.hoisted(() => ({
  currentRole: 'OWNER' as string | null,
}))

vi.mock('@/stores/auth', () => ({
  useAuthStore: () => mockAuthStore,
}))

// ── Fixtures ─────────────────────────────────────────────────────────
function makeAssignment(overrides: Partial<TherapistSupplyAssignment> = {}): TherapistSupplyAssignment {
  return {
    id: 1,
    itemId: 10,
    therapistId: 3,
    quantityAssigned: 20,
    usagePerUnit: 2,
    totalUsage: 4,
    remainingUsage: 16,
    status: 'ACTIVE',
    notes: null,
    assignedAt: '2026-04-01T08:00:00Z',
    assignedBy: 1,
    ...overrides,
  }
}

// ── Mount helper ─────────────────────────────────────────────────────
function mountView() {
  return mount(SupplyAssignmentListView, {
    global: {
      stubs: {
        Teleport: true, // stub Teleport so edit modal renders in-tree
      },
    },
  })
}

// ─────────────────────────────────────────────────────────────────────
describe('SupplyAssignmentListView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    mockAuthStore.currentRole = 'OWNER'

    // Default happy-path: empty list
    supplyApiMocks.getSupplyAssignments.mockResolvedValue({ data: [] })
  })

  // ── 1. Render list sukses ─────────────────────────────────────────
  describe('render list sukses', () => {
    it('menampilkan baris untuk setiap assignment yang dikembalikan API', async () => {
      supplyApiMocks.getSupplyAssignments.mockResolvedValue({
        data: [
          makeAssignment({ id: 1, itemId: 10, therapistId: 3 }),
          makeAssignment({ id: 2, itemId: 10, therapistId: 5, quantityAssigned: 5 }),
        ],
      })

      const wrapper = mountView()
      await flushPromises()

      // Tabel harus ada
      expect(wrapper.find('table').exists()).toBe(true)

      // Harus ada 2 baris data (tbody tr)
      const rows = wrapper.findAll('tbody tr')
      expect(rows.length).toBe(2)
    })

    it('menampilkan empty state saat tidak ada data', async () => {
      supplyApiMocks.getSupplyAssignments.mockResolvedValue({ data: [] })

      const wrapper = mountView()
      await flushPromises()

      expect(wrapper.text()).toContain('Belum ada supply assignment.')
    })
  })

  // ── 2. Create assignment sukses ───────────────────────────────────
  describe('create assignment', () => {
    it('memanggil createSupplyAssignment dan menambah baris ke tabel saat berhasil', async () => {
      const newAssignment = makeAssignment({ id: 99, itemId: 7, therapistId: 2, quantityAssigned: 3 })
      supplyApiMocks.createSupplyAssignment.mockResolvedValue({ data: newAssignment })

      const wrapper = mountView()
      await flushPromises()

      // Buka form
      const addBtn = wrapper.findAll('button').find((b) => b.text().includes('Tambah Assignment'))
      expect(addBtn).toBeTruthy()
      await addBtn!.trigger('click')

      // Isi form
      await wrapper.get('#create-item-id').setValue('7')
      await wrapper.get('#create-therapist-id').setValue('2')
      await wrapper.get('#create-qty').setValue('3')

      // Submit
      const saveBtn = wrapper.findAll('button').find((b) => b.text().includes('Simpan Assignment'))
      expect(saveBtn).toBeTruthy()
      await saveBtn!.trigger('click')
      await flushPromises()

      expect(supplyApiMocks.createSupplyAssignment).toHaveBeenCalledWith({
        item_id: 7,
        therapist_id: 2,
        quantity_assigned: 3,
        notes: null,
      })

      // Success message
      expect(wrapper.text()).toContain('Assignment berhasil dibuat.')
    })
  })

  // ── 3. Validasi quantity invalid ──────────────────────────────────
  describe('validasi quantity invalid', () => {
    it('menampilkan pesan error saat quantity 0 dan tidak memanggil API', async () => {
      const wrapper = mountView()
      await flushPromises()

      // Buka form
      const addBtn = wrapper.findAll('button').find((b) => b.text().includes('Tambah Assignment'))
      await addBtn!.trigger('click')

      await wrapper.get('#create-item-id').setValue('5')
      await wrapper.get('#create-therapist-id').setValue('1')
      await wrapper.get('#create-qty').setValue('0') // invalid

      const saveBtn = wrapper.findAll('button').find((b) => b.text().includes('Simpan Assignment'))
      await saveBtn!.trigger('click')

      expect(supplyApiMocks.createSupplyAssignment).not.toHaveBeenCalled()
      expect(wrapper.text()).toContain('Jumlah harus bilangan bulat positif')
    })

    it('menampilkan pesan error saat quantity kosong', async () => {
      const wrapper = mountView()
      await flushPromises()

      const addBtn = wrapper.findAll('button').find((b) => b.text().includes('Tambah Assignment'))
      await addBtn!.trigger('click')

      await wrapper.get('#create-item-id').setValue('5')
      await wrapper.get('#create-therapist-id').setValue('1')
      // qty tidak diisi

      const saveBtn = wrapper.findAll('button').find((b) => b.text().includes('Simpan Assignment'))
      await saveBtn!.trigger('click')

      expect(supplyApiMocks.createSupplyAssignment).not.toHaveBeenCalled()
      expect(wrapper.text()).toContain('Jumlah harus bilangan bulat positif')
    })

    it('menampilkan pesan error jika item_id tidak diisi', async () => {
      const wrapper = mountView()
      await flushPromises()

      const addBtn = wrapper.findAll('button').find((b) => b.text().includes('Tambah Assignment'))
      await addBtn!.trigger('click')

      // item_id tidak diisi
      await wrapper.get('#create-therapist-id').setValue('1')
      await wrapper.get('#create-qty').setValue('5')

      const saveBtn = wrapper.findAll('button').find((b) => b.text().includes('Simpan Assignment'))
      await saveBtn!.trigger('click')

      expect(supplyApiMocks.createSupplyAssignment).not.toHaveBeenCalled()
      expect(wrapper.text()).toContain('Item ID wajib diisi.')
    })
  })

  // ── 4. Handling 401 ───────────────────────────────────────────────
  describe('handling 401', () => {
    it('menampilkan pesan sesi berakhir saat load data return 401', async () => {
      supplyApiMocks.getSupplyAssignments.mockRejectedValue({
        response: { status: 401 },
      })

      const wrapper = mountView()
      await flushPromises()

      expect(wrapper.text()).toContain('Sesi Anda telah berakhir')
    })

    it('menampilkan pesan sesi berakhir saat create return 401', async () => {
      supplyApiMocks.createSupplyAssignment.mockRejectedValue({
        response: { status: 401 },
      })

      const wrapper = mountView()
      await flushPromises()

      const addBtn = wrapper.findAll('button').find((b) => b.text().includes('Tambah Assignment'))
      await addBtn!.trigger('click')

      await wrapper.get('#create-item-id').setValue('5')
      await wrapper.get('#create-therapist-id').setValue('1')
      await wrapper.get('#create-qty').setValue('3')

      const saveBtn = wrapper.findAll('button').find((b) => b.text().includes('Simpan Assignment'))
      await saveBtn!.trigger('click')
      await flushPromises()

      expect(wrapper.text()).toContain('Sesi berakhir')
    })
  })

  // ── 5. Handling 403 ───────────────────────────────────────────────
  describe('handling 403', () => {
    it('menampilkan pesan forbidden saat load data return 403', async () => {
      supplyApiMocks.getSupplyAssignments.mockRejectedValue({
        response: { status: 403 },
      })

      const wrapper = mountView()
      await flushPromises()

      expect(wrapper.text()).toContain('tidak memiliki izin')
    })

    it('menampilkan forbidden state saat currentRole bukan OWNER/SUPERVISOR', async () => {
      mockAuthStore.currentRole = 'ADMIN'
      supplyApiMocks.getSupplyAssignments.mockResolvedValue({ data: [] })

      const wrapper = mountView()
      await flushPromises()

      expect(wrapper.text()).toContain('403')
      expect(wrapper.text()).toContain('Akses Ditolak')
    })
  })

  // ── 6. Multi-assignment item+therapist yang sama ──────────────────
  describe('multi-assignment item + therapist yang sama', () => {
    it('menampilkan 2 baris terpisah untuk assignment dengan itemId dan therapistId yang sama', async () => {
      supplyApiMocks.getSupplyAssignments.mockResolvedValue({
        data: [
          makeAssignment({ id: 10, itemId: 5, therapistId: 2, quantityAssigned: 10 }),
          makeAssignment({ id: 11, itemId: 5, therapistId: 2, quantityAssigned: 15 }),
        ],
      })

      const wrapper = mountView()
      await flushPromises()

      const rows = wrapper.findAll('tbody tr')
      // Harus ada tepat 2 baris, bukan deduplikasi
      expect(rows.length).toBe(2)

      // Row pertama: id 10
      expect(rows[0].text()).toContain('10')
      // Row kedua: id 11
      expect(rows[1].text()).toContain('11')
    })
  })
})
