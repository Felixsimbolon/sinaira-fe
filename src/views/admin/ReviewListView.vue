<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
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
import { getReviews } from '@/api/reviews'
import { getTherapists } from '@/api/therapists'
import type { ReviewItem } from '@/types/review'
import type { Therapist } from '@/types/therapist'

const isLoading = ref(false)
const errorMessage = ref('')
const reviews = ref<ReviewItem[]>([])
const therapists = ref<Therapist[]>([])

const filters = reactive({
  therapistId: '',
  startDate: '',
  endDate: '',
})

function normalizeApiError(error: any, fallback: string) {
  const apiError = error?.response?.data

  if (typeof apiError === 'string') {
    return apiError
  }

  if (typeof apiError?.error === 'string') {
    return apiError.error
  }

  if (typeof apiError?.detail === 'string') {
    return apiError.detail
  }

  if (apiError && typeof apiError === 'object') {
    const firstField = Object.keys(apiError)[0]
    const firstMessage = firstField ? apiError[firstField]?.[0] : undefined
    if (typeof firstMessage === 'string') {
      return firstMessage
    }
  }

  return fallback
}

function formatDate(dateTimeString: string) {
  const date = new Date(dateTimeString)
  return Number.isNaN(date.getTime())
    ? '-'
    : date.toLocaleString('id-ID', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
}

async function fetchTherapists() {
  try {
    const { data } = await getTherapists()
    therapists.value = data
  } catch {
    therapists.value = []
  }
}

async function fetchReviews() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const { data } = await getReviews({
      therapistId: filters.therapistId ? Number(filters.therapistId) : undefined,
      startDate: filters.startDate || undefined,
      endDate: filters.endDate || undefined,
    })
    reviews.value = data as ReviewItem[]
  } catch (error: any) {
    if (error?.response?.status === 401 || error?.response?.status === 403) {
      errorMessage.value = 'Tidak memiliki akses.'
    } else if (error?.response?.status === 400) {
      errorMessage.value = normalizeApiError(error, 'Parameter filter tidak valid.')
    } else {
      errorMessage.value = normalizeApiError(error, 'Gagal memuat data review.')
    }
  } finally {
    isLoading.value = false
  }
}

function applyFilters() {
  fetchReviews()
}

function resetFilters() {
  filters.therapistId = ''
  filters.startDate = ''
  filters.endDate = ''
  fetchReviews()
}

onMounted(async () => {
  await fetchTherapists()
  await fetchReviews()
})
</script>

<template>
  <div class="space-y-6 p-8">
    <div>
      <Typography variant="h4">Daftar Review Terapis</Typography>
      <Typography variant="b3" color="text-grey-500" class="mt-1">
        Menampilkan ulasan customer untuk monitoring kualitas layanan.
      </Typography>
    </div>

    <div class="grid grid-cols-1 gap-3 rounded-lg border bg-white p-4 md:grid-cols-5">
      <select
        v-model="filters.therapistId"
        class="h-10 rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none md:col-span-2"
      >
        <option value="">Semua Terapis</option>
        <option v-for="therapist in therapists" :key="therapist.id" :value="String(therapist.id)">
          {{ therapist.name }}
        </option>
      </select>

      <Input v-model="filters.startDate" type="date" placeholder="Tanggal mulai" />
      <Input v-model="filters.endDate" type="date" placeholder="Tanggal akhir" />

      <div class="flex gap-2">
        <Button class="flex-1" @click="applyFilters">Terapkan</Button>
        <Button variant="outline" class="flex-1" @click="resetFilters">Reset</Button>
      </div>
    </div>

    <div v-if="isLoading" class="py-12 text-center">
      <Typography variant="b1" color="text-grey-400">Memuat data review...</Typography>
    </div>

    <div v-else-if="errorMessage" class="py-12 text-center">
      <Typography variant="b1" color="text-red-500">{{ errorMessage }}</Typography>
    </div>

    <div v-else class="rounded-lg border bg-white">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Tanggal Review</TableHead>
            <TableHead>Therapist</TableHead>
            <TableHead>Rating</TableHead>
            <TableHead>Komentar</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          <template v-if="reviews.length">
            <TableRow v-for="review in reviews" :key="review.id">
              <TableCell>{{ formatDate(review.created_at) }}</TableCell>
              <TableCell>{{ review.therapist_name }}</TableCell>
              <TableCell>{{ review.rating }}/5</TableCell>
              <TableCell>{{ review.comment || '-' }}</TableCell>
            </TableRow>
          </template>
          <TableEmpty v-else :colspan="4">Belum ada review.</TableEmpty>
        </TableBody>
      </Table>
    </div>
  </div>
</template>
