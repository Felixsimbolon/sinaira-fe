<script setup lang="ts">
import { onMounted, ref } from 'vue'
import Typography from '@/components/common/Typography.vue'
import { getSupplyTracker } from '@/api/supplyTracker'
import { mapSupplyTrackerError } from '@/lib/supplyTrackerErrors'
import { isSupplyTrackerEmpty } from '@/lib/supplyTrackerTransforms'
import { validateSupplyTrackerDateRange } from '@/lib/supplyTrackerValidation'
import type { SupplyTrackerFilters, SupplyTrackerResponse } from '@/types/supplyTracker'
import AssignmentSummaryTable from './AssignmentSummaryTable.vue'
import EmptyState from './EmptyState.vue'
import ErrorState from './ErrorState.vue'
import FilterBar from './FilterBar.vue'
import ItemSummaryTable from './ItemSummaryTable.vue'
import TherapistRankingTable from './TherapistRankingTable.vue'
import UsageHistoryTable from './UsageHistoryTable.vue'

const isLoading = ref(false)
const errorMessage = ref('')
const dateError = ref('')

const filters = ref<SupplyTrackerFilters>({
  itemId: '',
  therapistId: '',
  startDate: '',
  endDate: '',
})

const trackerData = ref<SupplyTrackerResponse>({
  riwayatPemakaian: [],
  summaryPerItem: [],
  rankingPenggunaanPerTherapist: [],
  assignmentSummary: [],
})

async function fetchData(nextFilters: SupplyTrackerFilters = filters.value) {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const { data } = await getSupplyTracker(nextFilters)
    trackerData.value = data
  } catch (error: any) {
    errorMessage.value = mapSupplyTrackerError(error?.response?.status)
  } finally {
    isLoading.value = false
  }
}

function applyFilters(nextFilters: SupplyTrackerFilters) {
  dateError.value = validateSupplyTrackerDateRange(nextFilters.startDate ?? '', nextFilters.endDate ?? '')
  if (dateError.value) return

  filters.value = { ...nextFilters }
  fetchData(filters.value)
}

function resetFilters() {
  dateError.value = ''
  filters.value = {
    itemId: '',
    therapistId: '',
    startDate: '',
    endDate: '',
  }
  fetchData(filters.value)
}

onMounted(() => {
  fetchData(filters.value)
})
</script>

<template>
  <div class="space-y-6 p-6 md:p-8">
    <header class="rounded-2xl border bg-gradient-to-r from-primary-900 to-primary-700 p-6 text-white shadow-sm">
      <Typography variant="h4" color="text-white">Supply Usage Tracker</Typography>
      <Typography variant="b3" color="text-secondary-100" class="mt-2 max-w-3xl">
        Dashboard read-only untuk memantau riwayat pemakaian supply, ringkasan per item,
        estimasi stok habis, dan ranking penggunaan per therapist.
      </Typography>
    </header>

    <FilterBar
      :filters="filters"
      :date-error="dateError"
      :is-submitting="isLoading"
      @apply="applyFilters"
      @reset="resetFilters"
    />

    <ErrorState v-if="errorMessage" :message="errorMessage" @retry="fetchData(filters)" />

    <EmptyState v-else-if="!isLoading && isSupplyTrackerEmpty(trackerData)" />

    <div v-else class="space-y-6">
      <UsageHistoryTable :items="trackerData.riwayatPemakaian" :is-loading="isLoading" />

      <section class="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <ItemSummaryTable :items="trackerData.summaryPerItem" :is-loading="isLoading" />
        <TherapistRankingTable
          :items="trackerData.rankingPenggunaanPerTherapist"
          :is-loading="isLoading"
        />
      </section>

      <AssignmentSummaryTable :items="trackerData.assignmentSummary" :is-loading="isLoading" />
    </div>
  </div>
</template>
