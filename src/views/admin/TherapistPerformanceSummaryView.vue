<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableEmpty,
} from '@/components/ui/table'
import { getTherapistPerformanceSummary } from '@/api/dashboard'
import { useAuthStore } from '@/stores/auth'
import type { TherapistPerformanceSummary } from '@/types/dashboard'

const authStore = useAuthStore()

const now = new Date()
const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

function toDateInputValue(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const filters = reactive({
  startDate: toDateInputValue(startOfMonth),
  endDate: toDateInputValue(now),
})

const isLoading = ref(false)
const errorMessage = ref('')
const data = ref<TherapistPerformanceSummary | null>(null)

const canAccess = computed(() => {
  const role = authStore.currentRole
  return role === 'OWNER' || role === 'SUPERVISOR'
})

function normalizeApiError(error: any, fallback: string) {
  const apiError = error?.response?.data

  if (typeof apiError === 'string') {
    return apiError
  }

  if (typeof apiError?.error === 'string') {
    return apiError.error
  }

  if (apiError?.startDate?.[0]) {
    return apiError.startDate[0]
  }

  if (apiError?.endDate?.[0]) {
    return apiError.endDate[0]
  }

  if (apiError?.dateRange?.[0]) {
    return apiError.dateRange[0]
  }

  return fallback
}

function displayRating(value: number | null) {
  return value === null ? '-' : value.toFixed(2)
}

async function fetchSummary() {
  if (!canAccess.value) {
    errorMessage.value = 'Tidak memiliki akses.'
    data.value = null
    return
  }

  isLoading.value = true
  errorMessage.value = ''

  try {
    const response = await getTherapistPerformanceSummary({
      startDate: filters.startDate,
      endDate: filters.endDate,
    })
    data.value = response.data
  } catch (error: any) {
    const status = error?.response?.status

    if (status === 401 || status === 403) {
      errorMessage.value = 'Tidak memiliki akses.'
    } else if (status === 400) {
      errorMessage.value = normalizeApiError(error, 'Parameter filter tidak valid.')
    } else {
      errorMessage.value = normalizeApiError(error, 'Gagal memuat performance summary.')
    }

    data.value = null
  } finally {
    isLoading.value = false
  }
}

onMounted(fetchSummary)
</script>

<template>
  <div class="space-y-6 p-8">
    <div>
      <Typography variant="h4">Therapist Performance Summary</Typography>
      <Typography variant="b3" color="text-grey-500" class="mt-1">
        Ringkasan performa therapist berdasarkan periode tanggal.
      </Typography>
    </div>

    <div class="grid grid-cols-1 gap-3 rounded-lg border bg-white p-4 md:grid-cols-4">
      <Input v-model="filters.startDate" type="date" />
      <Input v-model="filters.endDate" type="date" />
      <Button class="md:col-span-2" @click="fetchSummary">Terapkan Filter</Button>
    </div>

    <div v-if="isLoading" class="py-12 text-center">
      <Typography variant="b1" color="text-grey-400">Memuat performance summary...</Typography>
    </div>

    <div v-else-if="errorMessage" class="py-12 text-center">
      <Typography variant="b1" color="text-red-500">{{ errorMessage }}</Typography>
    </div>

    <template v-else-if="data">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div class="rounded-lg border bg-white p-4">
          <Typography variant="label" color="text-grey-500">Total Booking</Typography>
          <Typography variant="h4" class="mt-2">{{ data.summary.totalBookings }}</Typography>
        </div>

        <div class="rounded-lg border bg-white p-4">
          <Typography variant="label" color="text-grey-500">Completed</Typography>
          <Typography variant="h4" class="mt-2">{{ data.summary.completedBookings }}</Typography>
        </div>

        <div class="rounded-lg border bg-white p-4">
          <Typography variant="label" color="text-grey-500">Cancelled</Typography>
          <Typography variant="h4" class="mt-2">{{ data.summary.cancelledBookings }}</Typography>
        </div>

        <div class="rounded-lg border bg-white p-4">
          <Typography variant="label" color="text-grey-500">Rata-rata Rating</Typography>
          <Typography variant="h4" class="mt-2">{{ displayRating(data.summary.averageRating) }}</Typography>
        </div>
      </div>

      <div class="rounded-lg border bg-white p-4">
        <Typography variant="b3" color="text-grey-500">
          Periode: {{ data.period.startDate }} s/d {{ data.period.endDate }}
        </Typography>
      </div>

      <div class="rounded-lg border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Therapist</TableHead>
              <TableHead>Total Booking</TableHead>
              <TableHead>Completed</TableHead>
              <TableHead>Cancelled</TableHead>
              <TableHead>Rata-rata Rating</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            <template v-if="data.byTherapist.length">
              <TableRow v-for="row in data.byTherapist" :key="row.therapistId">
                <TableCell>{{ row.therapistName }}</TableCell>
                <TableCell>{{ row.totalBookings }}</TableCell>
                <TableCell>{{ row.completedBookings }}</TableCell>
                <TableCell>{{ row.cancelledBookings }}</TableCell>
                <TableCell>{{ displayRating(row.averageRating) }}</TableCell>
              </TableRow>
            </template>
            <TableEmpty v-else :colspan="5">Tidak ada data untuk periode ini.</TableEmpty>
          </TableBody>
        </Table>
      </div>
    </template>
  </div>
</template>
