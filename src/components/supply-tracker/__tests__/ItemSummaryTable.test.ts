// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ItemSummaryTable from '../ItemSummaryTable.vue'

describe('ItemSummaryTable', () => {
  it('shows fallback label when estimasiHabis is null', () => {
    const wrapper = mount(ItemSummaryTable, {
      props: {
        isLoading: false,
        items: [
          {
            itemId: 1,
            totalTerpakai: 30,
            rataRataPemakaianHarian: 3,
            stokSaatIni: 20,
            estimasiHabis: null,
          },
        ],
      },
    })

    expect(wrapper.text()).toContain('Belum dapat diestimasi')
  })
})
