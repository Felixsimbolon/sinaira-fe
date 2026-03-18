<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  getAdminBookings,
  updateAdminBookingStatus,
} from '@/api/booking'
import { useAuthStore } from '@/stores/auth'
import { extractApiErrorMessage } from '@/lib/apiError'
import { getAllowedStatusTransitions, isAdminLikeRole } from '@/lib/bookingTransitions'
import type { BookingListItem, BookingStatus } from '@/types/booking'
import BookingFormModal from '@/components/booking/BookingFormModal.vue'

const router = useRouter()
const authStore = useAuthStore()
const isLoading = ref(false)
const errorMessage = ref('')
const bookings = ref<BookingListItem[]>([])
const showModal = ref(false)
const actionErrorMessage = ref('')
const actionSuccessMessage = ref('')

const selectedStatusByBookingId = reactive<Record<string, BookingStatus | ''>>({})
const updatingStatusByBookingId = reactive<Record<string, boolean>>({})

const currentRole = computed(() => authStore.currentRole)

const filters = reactive({
  search: '',
  status: '',
  ordering: '-tgl_treatment',
})

const pageSizeOptions = [10, 20, 50] as const
const pageSize = ref<number>(10)
const showAll = ref(false)
const currentPage = ref(0)

function handlePageSizeChange(val: string) {
  if (val === 'all') {
    showAll.value = true
  } else {
    showAll.value = false
    pageSize.value = Number(val)
  }
  currentPage.value = 0
}

const totalPages = computed(() => showAll.value ? 1 : Math.max(1, Math.ceil(bookings.value.length / pageSize.value)))
const paginatedBookings = computed(() => {
  if (showAll.value) return bookings.value
  const start = currentPage.value * pageSize.value
  return bookings.value.slice(start, start + pageSize.value)
})

function formatCurrency(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return 'Rp 0'
  const numberValue = typeof value === 'number' ? value : Number(value)
  if (Number.isNaN(numberValue)) return 'Rp 0'
  return numberValue.toLocaleString('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
}

async function fetchBookings() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const { data } = await getAdminBookings({
      search: filters.search || undefined,
      status: filters.status || undefined,
      ordering: filters.ordering || undefined,
    })
    bookings.value = data.results
  } catch (error: any) {
    if (error?.response?.status === 403) {
      errorMessage.value = 'Tidak memiliki akses.'
    } else {
      errorMessage.value = 'Gagal memuat data booking.'
    }
  } finally {
    isLoading.value = false
  }
}

function getStatusOptions(currentStatus: BookingStatus, hasAssignedTherapist = false) {
  if (!isAdminLikeRole(currentRole.value)) return []
  return getAllowedStatusTransitions(currentRole.value, currentStatus, { hasAssignedTherapist })
}

function formatStatusLabel(status: BookingStatus) {
  return status.replace(/_/g, ' ')
}

async function handleQuickStatusUpdate(booking: BookingListItem) {
  const nextStatus = selectedStatusByBookingId[booking.booking_id]
  if (!nextStatus) return

  actionErrorMessage.value = ''
  actionSuccessMessage.value = ''
  updatingStatusByBookingId[booking.booking_id] = true

  try {
    const { data } = await updateAdminBookingStatus(booking.booking_id, nextStatus)
    booking.status = data.data.status
    actionSuccessMessage.value = data.message || 'Status booking berhasil diperbarui.'

    selectedStatusByBookingId[booking.booking_id] = ''
  } catch (error: any) {
    actionErrorMessage.value = extractApiErrorMessage(error, 'Gagal memperbarui status booking.')
  } finally {
    updatingStatusByBookingId[booking.booking_id] = false
  }
}

function goToDetail(bookingId: string) {
  router.push(`/admin/bookings/${bookingId}`)
}

onMounted(fetchBookings)
</script>

<template>
  <div class="p-8 space-y-6">
    <div class="flex items-center justify-between gap-4">
      <div>
        <Typography variant="h4">Semua Booking</Typography>
        <Typography variant="b3" color="text-grey-500" class="mt-1">
          Kelola dan pantau semua booking pelanggan.
        </Typography>
      </div>
      <Button class="shrink-0" @click="showModal = true">
        + Booking Baru
      </Button>
    </div>

    <div class="rounded-xl border bg-white px-4 py-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <Input
        v-model="filters.search"
        placeholder="Cari berdasarkan ID, nama, atau telepon..."
        class="md:max-w-lg"
      />
      <select
        v-model="filters.status"
        class="h-10 rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none md:w-48"
      >
        <option value="">Semua Status</option>
        <option value="PENDING">Menunggu</option>
        <option value="CONFIRMED">Dikonfirmasi</option>
        <option value="PAID">Sudah Dibayar</option>
        <option value="ASSIGNED">Terapis Ditugaskan</option>
        <option value="CHECKED_IN">Sedang Berjalan</option>
        <option value="CHECKED_OUT">Selesai (Belum Review)</option>
        <option value="COMPLETED">Selesai</option>
        <option value="CANCELLED">Dibatalkan</option>
      </select>
      <Button class="md:w-auto w-full" @click="fetchBookings">Terapkan</Button>
    </div>

    <BookingFormModal v-model:open="showModal" @created="fetchBookings" />

    <div
      v-if="actionSuccessMessage"
      class="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
    >
      {{ actionSuccessMessage }}
    </div>

    <div
      v-if="actionErrorMessage"
      class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ actionErrorMessage }}
    </div>

    <div v-if="isLoading" class="py-12 text-center">
      <Typography variant="b1" color="text-grey-400">Memuat data booking...</Typography>
    </div>

    <div v-else-if="errorMessage" class="py-12 text-center">
      <Typography variant="b1" color="text-red-500">{{ errorMessage }}</Typography>
    </div>

    <div v-else class="rounded-xl border bg-white">
      <table class="min-w-full divide-y divide-grey-200 text-sm">
        <thead class="bg-grey-50">
          <tr>
            <th class="px-4 py-3 text-left font-medium text-grey-600">ID Booking</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Pelanggan</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Layanan</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Jadwal</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Status</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Total</th>
            <th class="px-4 py-3 text-left font-medium text-grey-600">Update Status</th>
            <th class="px-4 py-3 text-center font-medium text-grey-600">Aksi</th>
          </tr>
        </thead>
        <tbody v-if="paginatedBookings.length" class="divide-y divide-grey-100">
          <tr
            v-for="booking in paginatedBookings"
            :key="booking.booking_id"
            class="hover:bg-grey-50 transition-colors"
          >
            <td class="px-4 py-3 font-medium text-grey-900">
              {{ booking.booking_id }}
            </td>
            <td class="px-4 py-3">
              <div class="flex flex-col">
                <span class="font-medium text-grey-900">{{ booking.nama }}</span>
                <span class="text-xs text-grey-500">{{ booking.no_hp }}</span>
              </div>
            </td>
            <td class="px-4 py-3 text-grey-800">
              {{ booking.perawatan_pilihan }}
            </td>
            <td class="px-4 py-3 text-grey-800">
              {{ booking.jadwal }}
            </td>
            <td class="px-4 py-3">
              <span
                class="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                :class="{
                  'bg-amber-50 text-amber-700': booking.status === 'PENDING',
                  'bg-emerald-50 text-emerald-700': booking.status === 'CONFIRMED' || booking.status === 'PAID',
                  'bg-sky-50 text-sky-700': booking.status === 'ASSIGNED' || booking.status === 'CHECKED_IN',
                  'bg-purple-50 text-purple-700': booking.status === 'COMPLETED',
                  'bg-rose-50 text-rose-700': booking.status === 'CANCELLED',
                }"
              >
                {{ formatStatusLabel(booking.status) }}
              </span>
            </td>
            <td class="px-4 py-3 text-left font-medium text-grey-900">
              {{ formatCurrency(booking.harga ?? null) }}
            </td>
            <td class="px-4 py-3">
              <div
                v-if="getStatusOptions(booking.status, Boolean(booking.therapist)).length"
                class="flex items-center gap-2"
              >
                <select
                  v-model="selectedStatusByBookingId[booking.booking_id]"
                  class="h-7 w-20 rounded border border-grey-300 bg-white px-1 text-[11px] outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                >
                  <option value="">Pilih status</option>
                  <option
                    v-for="s in getStatusOptions(booking.status, Boolean(booking.therapist))"
                    :key="s"
                    :value="s"
                  >
                    {{ formatStatusLabel(s) }}
                  </option>
                </select>
                <button
                  class="inline-flex h-7 items-center justify-center rounded-full bg-emerald-600 px-3 text-[11px] font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  :disabled="!selectedStatusByBookingId[booking.booking_id] || updatingStatusByBookingId[booking.booking_id]"
                  @click="handleQuickStatusUpdate(booking)"
                >
                  {{ updatingStatusByBookingId[booking.booking_id] ? '...' : 'Simpan' }}
                </button>
              </div>
              <span v-else class="text-xs text-grey-400">—</span>
            </td>
            <td class="px-4 py-3 text-center">
              <button
                class="inline-flex h-8 w-8 items-center justify-center rounded-full text-grey-500 transition-colors hover:bg-primary-200 hover:text-primary-700"
                @click="goToDetail(booking.booking_id)"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M10 12a2 2 0 100-4 2 2 0 000 4z" /><path fill-rule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clip-rule="evenodd" /></svg>
              </button>
            </td>
          </tr>
        </tbody>
        <tbody v-else>
          <tr>
            <td colspan="8" class="px-4 py-6 text-center text-sm text-grey-500">
              Belum ada data booking.
            </td>
          </tr>
        </tbody>
      </table>
      <div v-if="bookings.length" class="flex items-center justify-between border-t border-grey-200 px-4 py-3">
        <div class="flex items-center gap-3">
          <span class="text-xs text-grey-500">
            Menampilkan {{ paginatedBookings.length }} dari {{ bookings.length }} booking
          </span>
          <select
            class="h-7 rounded border border-grey-300 bg-white px-1.5 text-xs outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
            :value="showAll ? 'all' : pageSize"
            @change="handlePageSizeChange(($event.target as HTMLSelectElement).value)"
          >
            <option v-for="s in pageSizeOptions" :key="s" :value="s">{{ s }} / halaman</option>
            <option value="all">Semua</option>
          </select>
        </div>
        <div v-if="!showAll" class="flex items-center gap-1.5">
          <button
            class="inline-flex h-8 w-8 items-center justify-center rounded-full text-grey-500 transition-colors hover:bg-primary-200 hover:text-primary-700 disabled:opacity-30 disabled:pointer-events-none"
            :disabled="currentPage === 0"
            @click="currentPage--"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clip-rule="evenodd" /></svg>
          </button>
          <span class="text-xs text-grey-600 min-w-[60px] text-center">
            {{ currentPage + 1 }} / {{ totalPages }}
          </span>
          <button
            class="inline-flex h-8 w-8 items-center justify-center rounded-full text-grey-500 transition-colors hover:bg-primary-200 hover:text-primary-700 disabled:opacity-30 disabled:pointer-events-none"
            :disabled="currentPage >= totalPages - 1"
            @click="currentPage++"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clip-rule="evenodd" /></svg>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
