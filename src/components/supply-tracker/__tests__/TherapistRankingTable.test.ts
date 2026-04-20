// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import TherapistRankingTable from '../TherapistRankingTable.vue'

describe('TherapistRankingTable', () => {
  it('highlights rank 1 row', () => {
    const wrapper = mount(TherapistRankingTable, {
      props: {
        isLoading: false,
        items: [
          { rank: 1, therapistId: 10, totalPemakaian: 70 },
          { rank: 2, therapistId: 11, totalPemakaian: 40 },
        ],
      },
    })

    expect(wrapper.find('[data-testid="rank-1-row"]').exists()).toBe(true)
  })
})
