<script setup lang="ts">
import { ref, watch } from 'vue'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { SupplyTrackerFilters } from '@/types/supplyTracker'

const props = defineProps<{
  filters: SupplyTrackerFilters
  dateError: string
  isSubmitting?: boolean
}>()

const emit = defineEmits<{
  apply: [filters: SupplyTrackerFilters]
  reset: []
}>()

const localFilters = ref<SupplyTrackerFilters>({
  itemId: props.filters.itemId ?? '',
  therapistId: props.filters.therapistId ?? '',
  startDate: props.filters.startDate ?? '',
  endDate: props.filters.endDate ?? '',
})

watch(
  () => props.filters,
  (next) => {
    localFilters.value = {
      itemId: next.itemId ?? '',
      therapistId: next.therapistId ?? '',
      startDate: next.startDate ?? '',
      endDate: next.endDate ?? '',
    }
  },
  { deep: true },
)

function onApply() {
  emit('apply', {
    itemId: localFilters.value.itemId?.trim() ?? '',
    therapistId: localFilters.value.therapistId?.trim() ?? '',
    startDate: localFilters.value.startDate?.trim() ?? '',
    endDate: localFilters.value.endDate?.trim() ?? '',
  })
}

function onReset() {
  localFilters.value = {
    itemId: '',
    therapistId: '',
    startDate: '',
    endDate: '',
  }
  emit('reset')
}
</script>

<template>
  <section class="rounded-2xl border bg-white p-4 shadow-sm">
    <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <div class="space-y-1">
        <label for="filter-item-id" class="text-sm font-medium text-grey-700">Item ID</label>
        <Input id="filter-item-id" v-model="localFilters.itemId" placeholder="Contoh: 10" />
      </div>

      <div class="space-y-1">
        <label for="filter-therapist-id" class="text-sm font-medium text-grey-700">Therapist ID</label>
        <Input id="filter-therapist-id" v-model="localFilters.therapistId" placeholder="Contoh: 3" />
      </div>

      <div class="space-y-1">
        <label for="filter-start-date" class="text-sm font-medium text-grey-700">Tanggal mulai</label>
        <Input id="filter-start-date" v-model="localFilters.startDate" type="date" />
      </div>

      <div class="space-y-1">
        <label for="filter-end-date" class="text-sm font-medium text-grey-700">Tanggal akhir</label>
        <Input id="filter-end-date" v-model="localFilters.endDate" type="date" />
      </div>
    </div>

    <Typography v-if="dateError" variant="b3" color="text-red-600" class="mt-3" data-testid="filter-date-error">
      {{ dateError }}
    </Typography>

    <div class="mt-4 flex flex-wrap items-center gap-3">
      <Button :disabled="isSubmitting" @click="onApply" data-testid="apply-filter-button">Apply Filter</Button>
      <Button :disabled="isSubmitting" variant="outline" @click="onReset" data-testid="reset-filter-button">
        Reset
      </Button>
    </div>
  </section>
</template>
