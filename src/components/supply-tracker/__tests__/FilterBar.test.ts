// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import FilterBar from '../FilterBar.vue'

describe('FilterBar', () => {
  it('emits apply with current filters', async () => {
    const wrapper = mount(FilterBar, {
      props: {
        filters: {
          itemId: '',
          therapistId: '',
          startDate: '',
          endDate: '',
        },
        dateError: '',
      },
    })

    await wrapper.get('#filter-item-id').setValue('12')
    await wrapper.get('#filter-therapist-id').setValue('7')
    await wrapper.get('#filter-start-date').setValue('2026-04-01')
    await wrapper.get('#filter-end-date').setValue('2026-04-09')

    await wrapper.get('[data-testid="apply-filter-button"]').trigger('click')

    expect(wrapper.emitted('apply')).toHaveLength(1)
    expect(wrapper.emitted('apply')?.[0]?.[0]).toEqual({
      itemId: '12',
      therapistId: '7',
      startDate: '2026-04-01',
      endDate: '2026-04-09',
    })
  })

  it('emits reset when reset button is clicked', async () => {
    const wrapper = mount(FilterBar, {
      props: {
        filters: {
          itemId: '10',
          therapistId: '3',
          startDate: '2026-04-01',
          endDate: '2026-04-09',
        },
        dateError: '',
      },
    })

    await wrapper.get('[data-testid="reset-filter-button"]').trigger('click')

    expect(wrapper.emitted('reset')).toHaveLength(1)
  })
})
