<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { generateAdminBookingReviewLink, getAdminBookings, updateAdminBookingStatus } from '@/api/booking'
import type { AdminBookingReviewLinkResponse } from '@/api/booking'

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
const qrActionError = ref('')
const qrActionSuccess = ref('')
const loadingQrBookingId = ref<string | null>(null)
const selectedReviewLink = ref<AdminBookingReviewLinkResponse | null>(null)

const REVIEW_FORM_BASE_URL = (
  import.meta.env.VITE_REVIEW_FORM_BASE_URL ??
  'https://sinaira-fe-staging.vercel.app/review/create'
).replace(/\/+$/, '')

function normalizeReviewUrl(reviewUrl: string) {
  if (!reviewUrl) return ''

  try {
    const parsedUrl = new URL(reviewUrl)
    const isLocalUrl = parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1'

    if (!isLocalUrl) {
      return parsedUrl.toString()
    }

    const targetUrl = new URL(REVIEW_FORM_BASE_URL)
    const token = parsedUrl.searchParams.get('token')
    if (token) {
      targetUrl.searchParams.set('token', token)
    }
    return targetUrl.toString()
  } catch {
    if (!/localhost|127\.0\.0\.1/i.test(reviewUrl)) {
      return reviewUrl
    }

    const tokenMatch = reviewUrl.match(/[?&]token=([^&]+)/)
    return tokenMatch ? `${REVIEW_FORM_BASE_URL}?token=${tokenMatch[1]}` : REVIEW_FORM_BASE_URL
  }
}

const normalizedReviewUrl = computed(() => normalizeReviewUrl(selectedReviewLink.value?.review_url ?? ''))

const qrImageUrl = computed(() => {
  if (!normalizedReviewUrl.value) return ''
  const data = encodeURIComponent(normalizedReviewUrl.value)
  return `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${data}`
})
const showModal = ref(false)
const actionErrorMessage = ref('')
const actionSuccessMessage = ref('')

const selectedStatusByBookingId = reactive<Record<string, BookingStatus | ''>>({})
const updatingStatusByBookingId = reactive<Record<string, boolean>>({})

const currentRole = computed(() => authStore.currentRole)

const filters = reactive({
  search: '',
  status: '',
  ordering: '-created_at',
  tgl_treatment_from: '',
  tgl_treatment_to: '',
  kota: '',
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
      tgl_treatment_from: filters.tgl_treatment_from || undefined,
      tgl_treatment_to: filters.tgl_treatment_to || undefined,
      kota: filters.kota || undefined,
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

function getStatusDisplayLabel(booking: BookingListItem) {
  if (booking.has_review) return 'Reviewed'
  return formatStatusLabel(booking.status)
}

function shouldShowStatusSelector(booking: BookingListItem) {
  if (booking.status === 'COMPLETED' || booking.has_review) return false
  return getStatusOptions(booking.status, Boolean(booking.therapist)).length > 0
}

async function handleQuickStatusUpdate(booking: BookingListItem) {
  const nextStatus = selectedStatusByBookingId[booking.booking_id]
  if (!nextStatus) return

  let statusPayload: BookingStatus | { status: BookingStatus; harga: number; total_pembayaran: number } = nextStatus

  if (nextStatus === 'ASSIGNED') {
    actionErrorMessage.value = 'Pilih therapist dulu lewat Assign Therapist sebelum status menjadi ASSIGNED.'
    return
  }

  if (nextStatus === 'PAID') {
    const defaultHarga = Number(booking.harga ?? 0)
    const hargaInput = window.prompt(
      'Masukkan harga layanan (Rp, tanpa ongkir):',
      Number.isFinite(defaultHarga) && defaultHarga > 0 ? String(defaultHarga) : '',
    )
    if (hargaInput === null) return

    const totalHarga = Number(hargaInput)
    if (!Number.isFinite(totalHarga) || totalHarga <= 0) {
      actionErrorMessage.value = 'Total harga harus berupa angka dan lebih besar dari 0.'
      return
    }

    const totalPembayaranInput = window.prompt(
      'Masukkan total pembayaran (Rp, termasuk ongkir/penyesuaian):',
      String(totalHarga),
    )
    if (totalPembayaranInput === null) return

    const totalPembayaran = Number(totalPembayaranInput)
    if (!Number.isFinite(totalPembayaran) || totalPembayaran <= 0) {
      actionErrorMessage.value = 'Total pembayaran harus berupa angka dan lebih besar dari 0.'
      return
    }

    statusPayload = {
      status: 'PAID',
      harga: totalHarga,
      total_pembayaran: totalPembayaran,
    }
  }

  actionErrorMessage.value = ''
  actionSuccessMessage.value = ''
  updatingStatusByBookingId[booking.booking_id] = true

  try {
    const { data } = await updateAdminBookingStatus(booking.booking_id, statusPayload)
    booking.status = data.data.status

    if (nextStatus === 'PAID' && typeof statusPayload !== 'string') {
      booking.harga = statusPayload.harga
      booking.total_pembayaran = statusPayload.total_pembayaran
    }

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

function normalizePhoneForWhatsapp(phone: string) {
  const digits = phone.replace(/\D/g, '')
  if (digits.startsWith('62')) return digits
  if (digits.startsWith('0')) return `62${digits.slice(1)}`
  return digits
}

function buildWhatsappMessage(payload: AdminBookingReviewLinkResponse) {
  const resolvedReviewUrl = normalizeReviewUrl(payload.review_url)

  return [
    `Halo Kak ${payload.customer_name},`,
    '',
    `Terima kasih sudah treatment bersama Sènaira.`,
    `Mohon bantu isi review untuk booking ${payload.booking_id} di link berikut:`,
    resolvedReviewUrl,
    '',
    'Terima kasih.',
  ].join('\n')
}

function openWhatsappWithReviewLink(payload: AdminBookingReviewLinkResponse) {
  const phone = normalizePhoneForWhatsapp(payload.customer_phone)
  const message = encodeURIComponent(buildWhatsappMessage(payload))
  window.open(`https://wa.me/${phone}?text=${message}`, '_blank')
}

async function openReviewQr(bookingId: string) {
  qrActionError.value = ''
  qrActionSuccess.value = ''
  loadingQrBookingId.value = bookingId

  try {
    const { data } = await generateAdminBookingReviewLink(bookingId)
    selectedReviewLink.value = data
    qrActionSuccess.value = 'QR review berhasil dibuat.'
  } catch (error: any) {
    if (error?.response?.status === 400) {
      qrActionError.value = error?.response?.data?.error ?? 'Booking belum siap untuk review.'
    } else if (error?.response?.status === 403) {
      qrActionError.value = 'Tidak memiliki akses untuk membuat QR review.'
    } else {
      qrActionError.value = 'Gagal membuat QR review.'
    }
  } finally {
    loadingQrBookingId.value = null
  }
}

async function copyReviewLink() {
  if (!normalizedReviewUrl.value) return
  try {
    await navigator.clipboard.writeText(normalizedReviewUrl.value)
    qrActionSuccess.value = 'Link review berhasil disalin.'
  } catch {
    qrActionError.value = 'Gagal menyalin link review.'
  }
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
      <div class="flex flex-wrap gap-2 items-center">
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
          <option value="PENDING">PENDING</option>
          <option value="CONFIRMED">CONFIRMED</option>
          <option value="PAID">PAID</option>
          <option value="ASSIGNED">ASSIGNED</option>
          <option value="CHECKED_IN">CHECKED IN</option>
          <option value="CHECKED_OUT">CHECKED OUT</option>
          <option value="COMPLETED">COMPLETED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>

        <input v-model="filters.tgl_treatment_from" type="date" class="h-10 rounded-md border px-3 py-2 text-sm outline-none" />
        <input v-model="filters.tgl_treatment_to" type="date" class="h-10 rounded-md border px-3 py-2 text-sm outline-none" />
        <select v-model="filters.kota" class="h-10 rounded-md border px-3 py-2 text-sm outline-none md:w-48">
          <option value="">Semua Kota</option>
          <option value="Serang">Serang</option>
          <option value="Cilegon">Cilegon</option>
          <option value="Batam">Batam</option>
        </select>
        <select v-model="filters.ordering" class="h-10 rounded-md border px-3 py-2 text-sm outline-none md:w-44">
          <option value="-created_at">Terbaru</option>
          <option value="created_at">Terlama</option>
          <option value="-tgl_treatment">Tanggal Treatment (Desc)</option>
          <option value="tgl_treatment">Tanggal Treatment (Asc)</option>
        </select>
      </div>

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
            <th class="px-4 py-3 text-left font-medium text-grey-600">Harga / Total Bayar</th>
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
              <div class="space-y-0.5">
                <div class="text-xs text-grey-500">Harga: {{ formatCurrency(booking.harga ?? null) }}</div>
                <div>Total: {{ formatCurrency(booking.total_pembayaran ?? booking.harga ?? null) }}</div>
              </div>
            </td>
            <td class="px-4 py-3">
              <div v-if="shouldShowStatusSelector(booking)" class="flex items-center gap-2">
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
              <span
                v-else
                class="inline-flex items-center rounded-full bg-grey-100 px-3 py-1 text-xs font-medium text-grey-700"
              >
                {{ getStatusDisplayLabel(booking) }}
              </span>
            </td>
            <td class="px-4 py-3 text-center">
              <div class="flex flex-wrap items-center justify-center gap-2">
                <button
                  class="inline-flex h-8 w-8 items-center justify-center rounded-full text-grey-500 transition-colors hover:bg-primary-200 hover:text-primary-700"
                  @click="goToDetail(booking.booking_id)"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M10 12a2 2 0 100-4 2 2 0 000 4z" /><path fill-rule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clip-rule="evenodd" /></svg>
                </button>
                <Button
                  v-if="booking.status === 'COMPLETED' && !booking.has_review"
                  size="sm"
                  @click="openReviewQr(booking.booking_id)"
                  :disabled="loadingQrBookingId === booking.booking_id"
                >
                  {{ loadingQrBookingId === booking.booking_id ? 'Membuat QR...' : 'Kirim QR' }}
                </Button>
              </div>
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

    <Dialog :open="Boolean(selectedReviewLink)" @update:open="(v) => { if (!v) selectedReviewLink = null }">
      <DialogContent class="max-w-5xl p-8">
        <DialogHeader>
          <DialogTitle>QR Review Customer</DialogTitle>
          <DialogDescription v-if="selectedReviewLink">
            Booking {{ selectedReviewLink.booking_id }} • {{ selectedReviewLink.customer_name }}
          </DialogDescription>
        </DialogHeader>

        <div v-if="selectedReviewLink" class="grid gap-8 md:grid-cols-[360px_1fr]">
          <div class="rounded-xl border bg-grey-50 p-3">
            <img
              v-if="qrImageUrl"
              :src="qrImageUrl"
              alt="QR Review"
              class="mx-auto h-[340px] w-[340px] rounded-lg bg-white p-2"
            >
          </div>

          <div class="space-y-3">
            <Typography variant="b3" color="text-grey-600">
              Therapist: {{ selectedReviewLink.therapist_name }}
            </Typography>
            <Typography variant="b3" color="text-grey-600">
              Nomor WA: {{ selectedReviewLink.customer_phone }}
            </Typography>

            <Input :model-value="normalizedReviewUrl" readonly />

            <div class="flex flex-wrap gap-2">
              <Button @click="openWhatsappWithReviewLink(selectedReviewLink)">Kirim ke WhatsApp</Button>
              <Button variant="outline" @click="copyReviewLink">Salin Link</Button>
              <Button variant="outline" @click="selectedReviewLink = null">Tutup</Button>
            </div>

            <div v-if="qrActionSuccess" class="rounded-xl border border-green-200 bg-green-50 px-3 py-2">
              <Typography variant="c2" color="text-green-700">{{ qrActionSuccess }}</Typography>
            </div>
            <div v-if="qrActionError" class="rounded-xl border border-red-200 bg-red-50 px-3 py-2">
              <Typography variant="c2" color="text-red-700">{{ qrActionError }}</Typography>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  </div>
</template>
