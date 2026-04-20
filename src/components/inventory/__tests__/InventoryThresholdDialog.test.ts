// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import InventoryThresholdDialog from '../InventoryThresholdDialog.vue'

function mountDialog(overrides: Record<string, unknown> = {}) {
  return mount(InventoryThresholdDialog, {
    props: {
      open: true,
      itemName: 'Minyak Aromaterapi',
      initialValue: 30,
      isFetching: false,
      isSaving: false,
      fetchError: '',
      serverErrors: {},
      ...overrides,
    },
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

describe('InventoryThresholdDialog', () => {
  it('render form dengan initial value dari parent', async () => {
    const wrapper = mountDialog({ initialValue: 30 })

    const input = wrapper.get('[data-testid="threshold-input"]')
    expect((input.element as HTMLInputElement).value).toBe('30')
  })

  it('validasi min 1 mencegah submit', async () => {
    const wrapper = mountDialog()

    const input = wrapper.get('[data-testid="threshold-input"]')
    await input.setValue('0')

    const saveButton = wrapper.get('[data-testid="threshold-save"]')
    expect((saveButton.element as HTMLButtonElement).disabled).toBe(true)
    expect(wrapper.text()).toContain('Threshold minimal 1 hari.')
    expect(wrapper.emitted('submit')).toBeFalsy()
  })

  it('submit sukses emit value integer', async () => {
    const wrapper = mountDialog()

    const input = wrapper.get('[data-testid="threshold-input"]')
    await input.setValue('45')

    const saveButton = wrapper.get('[data-testid="threshold-save"]')
    await saveButton.trigger('click')

    expect(wrapper.emitted('submit')).toEqual([[45]])
  })

  it('menampilkan error response backend pada field', async () => {
    const wrapper = mountDialog({
      serverErrors: {
        assignment_inactive_after_days: ['Pastikan nilainya integer >= 1.'],
      },
    })

    expect(wrapper.text()).toContain('Pastikan nilainya integer >= 1.')
  })
})
