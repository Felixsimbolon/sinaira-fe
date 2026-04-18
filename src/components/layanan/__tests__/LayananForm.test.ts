import { mount, flushPromises } from '@vue/test-utils'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import LayananForm from '../LayananForm.vue'
import { getLayananKategoriList } from '@/api/layanan'
import { getInventoryList } from '@/api/inventory'

vi.mock('@/api/layanan', () => ({
  getLayananKategoriList: vi.fn(),
  createLayananKategori: vi.fn()
}))

vi.mock('@/api/inventory', () => ({
  getInventoryList: vi.fn()
}))

const mockKategoriList = {
  data: [
    { id: 'cat-1', nama: 'Category 1' }
  ]
}

const mockInventoryList = {
  data: [
    { id: 1, nama_barang: 'Towel', jumlah_stok: 10 },
    { id: 2, nama_barang: 'Massage Oil', jumlah_stok: 5 }
  ]
}

describe('LayananForm.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getLayananKategoriList).mockResolvedValue(mockKategoriList as any)
    vi.mocked(getInventoryList).mockResolvedValue(mockInventoryList as any)
  })

  it('renders correctly and fetches dependencies', async () => {
    const wrapper = mount(LayananForm)
    await flushPromises()
    expect(getLayananKategoriList).toHaveBeenCalled()
    expect(getInventoryList).toHaveBeenCalled()
    expect(wrapper.text()).toContain('Kebutuhan Bahan')
  })

  it('renders initial kebutuhan_bahan when provided in edit mode', async () => {
    const wrapper = mount(LayananForm, {
      props: {
        mode: 'edit',
        initial: {
          kategori_id: 'cat-1',
          nama: 'Test Layanan',
          durasi_menit: 60,
          deskripsi: '',
          harga: 100000,
          is_active: true,
          kebutuhan_bahan: [
            { item_id: 1, jumlah_per_use: 2 }
          ]
        }
      }
    })
    await flushPromises()
    const select = wrapper.findComponent({ name: 'Select' })
    const input = wrapper.find('input[type="number"][placeholder="Jml per sesi"]')
    
    expect(select.exists()).toBe(true)
    expect((input.element as HTMLInputElement).value).toBe('2')
  })

  it('can ad and remove kebutuhan_bahan row', async () => {
    const wrapper = mount(LayananForm)
    await flushPromises()
    
    const addButton = wrapper.findAll('button').find(b => b.text().includes('Tambah Bahan'))
    expect(addButton).toBeDefined()
    
    await addButton!.trigger('click')
    expect(wrapper.findAll('input[placeholder="Jml per sesi"]')).toHaveLength(1)
    
    const deleteButton = wrapper.findAll('.text-red-500.hover\\:text-red-700')
    await deleteButton[0].trigger('click')
    
    expect(wrapper.findAll('input[placeholder="Jml per sesi"]')).toHaveLength(0)
  })

  it('emits formatted payload when complete data is inputted', async () => {
    const wrapper = mount(LayananForm)
    await flushPromises()
    
    const formInputs = wrapper.findAll('input, textarea')
    // simulate setting valid main fields
    // Because Select is a custom component, we interact via internal state or emit
    wrapper.vm.form.kategori_id = 'cat-1'
    wrapper.vm.form.nama = 'Layanan Valid'
    wrapper.vm.form.durasi_menit = 30
    wrapper.vm.form.harga = 50000

    // Add Bahan
    await wrapper.vm.addBahan()
    wrapper.vm.kebutuhanBahan[0].item_id = '1'
    wrapper.vm.kebutuhanBahan[0].jumlah_per_use = 2
    
    await wrapper.vm.handleSubmit()
    
    const emits = wrapper.emitted('submit')
    expect(emits).toBeTruthy()
    expect(emits![0][0]).toEqual({
      kategori_id: 'cat-1',
      nama: 'Layanan Valid',
      durasi_menit: 30,
      deskripsi: null,
      harga: 50000,
      is_active: true,
      kebutuhan_bahan: [
        { item_id: 1, jumlah_per_use: 2 }
      ]
    })
  })

  it('shows duplicate error if duplicate items selected', async () => {
    const wrapper = mount(LayananForm)
    await flushPromises()
    
    wrapper.vm.form.kategori_id = 'cat-1'
    wrapper.vm.form.nama = 'Layanan Valid'
    wrapper.vm.form.durasi_menit = 30
    wrapper.vm.form.harga = 50000

    await wrapper.vm.addBahan()
    await wrapper.vm.addBahan()
    
    wrapper.vm.kebutuhanBahan[0].item_id = '1'
    wrapper.vm.kebutuhanBahan[0].jumlah_per_use = 2
    wrapper.vm.kebutuhanBahan[1].item_id = '1'
    wrapper.vm.kebutuhanBahan[1].jumlah_per_use = 3
    
    await wrapper.vm.handleSubmit()
    
    expect(wrapper.emitted('submit')).toBeFalsy()
    expect(wrapper.text()).toContain('Terdapat barang yang sama, tidak boleh ada duplikat.')
  })

  it('displays server errors correctly', async () => {
    const wrapper = mount(LayananForm, {
      props: {
        serverErrors: {
          kebutuhan_bahan: ['Stok tidak mencukupi untuk item 1.']
        }
      }
    })
    await flushPromises()
    
    expect(wrapper.text()).toContain('Stok tidak mencukupi untuk item 1.')
  })
})
