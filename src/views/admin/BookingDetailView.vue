<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  assignTherapistToBooking,
  geocodeAdminBookingDetail,
  getAdminBookingDetail,
  getBookingChangeLogs,
  getTherapistsByDistance,
  updateAdminBookingFull,
  updateAdminBookingStatus,
  updateTherapistBookingStatus,
} from '@/api/booking'
import { useAuthStore } from '@/stores/auth'
import { extractApiErrorMessage } from '@/lib/apiError'
import { getManualGeocodeErrorMessage, runManualBookingGeocode } from '@/lib/bookingGeocode'
import { canAssignTherapist, getAllowedStatusTransitions, isAdminLikeRole } from '@/lib/bookingTransitions'
import { formatChangeDateTime, formatChangeValue, formatFieldName } from '@/lib/bookingChangeLogs'
import {
  formatTherapistDistance,
  getTherapistAvailabilityLabel,
  getTherapistBadgeClass,
  getTherapistCardClass,
  prepareAssignCandidates,
} from '@/lib/assignTherapistCandidates'
import type {
  BookingChangeLogItem,
  BookingCreatePayload,
  BookingDetail,
  BookingStatus,
  TherapistDistanceItem,
} from '@/types/booking'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const isLoading = ref(false)
const errorMessage = ref('')
const booking = ref<BookingDetail | null>(null)
const actionErrorMessage = ref('')
const actionSuccessMessage = ref('')

const statusToUpdate = ref<BookingStatus | ''>('')
const isUpdatingStatus = ref(false)
const cancellationReasonDraft = ref('')
const cancellationReasonError = ref('')
const isPaidDialogOpen = ref(false)
const paidUpdateForm = reactive({
  harga: '',
  total_pembayaran: '',
})
const isSubmittingPaidUpdate = ref(false)

const nearbyTherapists = ref<TherapistDistanceItem[]>([])
const isLoadingNearbyTherapists = ref(false)
const isAssignModalOpen = ref(false)
const therapistIdToAssign = ref('')
const isAssigningTherapist = ref(false)

const isSavingFullUpdate = ref(false)
const isGeocoding = ref(false)
const isManualGeocoding = ref(false)
const isLoadingChangeLogs = ref(false)
const changeLogsError = ref('')
const bookingChangeLogs = ref<BookingChangeLogItem[]>([])
const geocodeToast = ref<{ type: 'success' | 'error'; message: string } | null>(null)
let geocodeToastTimer: ReturnType<typeof setTimeout> | null = null

const fullUpdateForm = reactive<BookingCreatePayload>({
  nama: '',
  alamat: '',
  kelurahan: '',
  kecamatan: '',
  kota: '',
  latitude: '',
  longitude: '',
  no_hp: '',
  tgl_treatment: '',
  jam_treatment: '',
  perawatan_pilihan: '',
  aromatherapy_oil: 'JASMINE',
  kondisi_khusus: '',
  tahu_dari: '',
  notes: '',
  voucher_code: '',
})

const isAdminRole = computed(() => isAdminLikeRole(authStore.currentRole))
const isAssignedToCurrentTherapist = computed(() => {
  if (!booking.value || authStore.currentRole !== 'THERAPIST') return false
  return booking.value.therapist?.id === authStore.user?.id
})
const canFullEditBooking = computed(() => isAdminRole.value && booking.value?.status === 'PENDING')
const assignActionLabel = computed(() => {
  if (booking.value?.status === 'ASSIGNED') return 'Reassign Therapist'
  return 'Assign Therapist'
})

const statusOptions = computed(() => {
  if (!booking.value) return []
  if (authStore.currentRole === 'THERAPIST' && !isAssignedToCurrentTherapist.value) return []
  return getAllowedStatusTransitions(authStore.currentRole, booking.value.status, {
    hasAssignedTherapist: Boolean(booking.value.therapist),
  })
})

const canShowAssignTherapistAction = computed(() => {
  if (!booking.value) return false
  return canAssignTherapist(authStore.currentRole, booking.value.status)
})
const canShowManualGeocodeAction = computed(() => isAdminRole.value && Boolean(booking.value?.booking_id))
const assignCandidates = computed(() => prepareAssignCandidates(nearbyTherapists.value))
const selectedAssignCandidate = computed(
  () => assignCandidates.value.find((item) => String(item.id) === therapistIdToAssign.value) || null,
)
const isCancelledTarget = computed(() => statusToUpdate.value === 'CANCELLED')

watch(statusToUpdate, () => {
  cancellationReasonError.value = ''
})

function formatStatusLabel(status: BookingStatus) {
  const labels: Record<BookingStatus, string> = {
    PENDING: 'Menunggu',
    CONFIRMED: 'Dikonfirmasi',
    PAID: 'Sudah Dibayar',
    ASSIGNED: 'Terapis Ditugaskan',
    CHECKED_IN: 'Sedang Berjalan',
    CHECKED_OUT: 'Selesai (Review)',
    COMPLETED: 'Selesai',
    CANCELLED: 'Dibatalkan',
  }
  return labels[status] || status.replace(/_/g, ' ')
}

function statusBadgeClass(status: BookingStatus) {
  const map: Record<string, string> = {
    PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
    CONFIRMED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    PAID: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    ASSIGNED: 'bg-sky-50 text-sky-700 border-sky-200',
    CHECKED_IN: 'bg-sky-50 text-sky-700 border-sky-200',
    CHECKED_OUT: 'bg-purple-50 text-purple-700 border-purple-200',
    COMPLETED: 'bg-purple-50 text-purple-700 border-purple-200',
    CANCELLED: 'bg-rose-50 text-rose-700 border-rose-200',
  }
  return map[status] || 'bg-grey-50 text-grey-700 border-grey-200'
}

function formatCurrency(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return 'Rp 0'
  const n = typeof value === 'number' ? value : Number(value)
  if (Number.isNaN(n)) return 'Rp 0'
  return n.toLocaleString('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 })
}

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
}

function resetActionMessages() {
  actionErrorMessage.value = ''
  actionSuccessMessage.value = ''
}

function getCancellationReasonBackendError(error: any): string {
  const backendFieldError = error?.response?.data?.cancellation_reason
  if (Array.isArray(backendFieldError) && backendFieldError.length > 0) {
    return String(backendFieldError[0])
  }
  if (typeof backendFieldError === 'string' && backendFieldError.trim()) {
    return backendFieldError
  }
  return ''
}

function showGeocodeToast(type: 'success' | 'error', message: string) {
  geocodeToast.value = { type, message }
  if (geocodeToastTimer) clearTimeout(geocodeToastTimer)
  geocodeToastTimer = setTimeout(() => {
    geocodeToast.value = null
  }, 2800)
}

function syncFullUpdateForm(detail: BookingDetail) {
  fullUpdateForm.nama = detail.nama
  fullUpdateForm.alamat = detail.alamat
  fullUpdateForm.kelurahan = detail.kelurahan || ''
  fullUpdateForm.kecamatan = detail.kecamatan || ''
  fullUpdateForm.kota = detail.kota
  fullUpdateForm.latitude = detail.latitude ?? ''
  fullUpdateForm.longitude = detail.longitude ?? ''
  fullUpdateForm.no_hp = detail.no_hp
  fullUpdateForm.tgl_treatment = detail.tgl_treatment
  fullUpdateForm.jam_treatment = detail.jam_treatment
  fullUpdateForm.perawatan_pilihan = detail.perawatan_pilihan
  fullUpdateForm.aromatherapy_oil = detail.aromatherapy_oil as BookingCreatePayload['aromatherapy_oil']
  fullUpdateForm.kondisi_khusus = detail.kondisi_khusus || ''
  fullUpdateForm.tahu_dari = detail.tahu_dari || ''
  fullUpdateForm.notes = detail.notes || ''
  fullUpdateForm.voucher_code = detail.voucher_code || ''
}

function normalizeLatLng(value: number | string | undefined) {
  if (value === '' || value === undefined) return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : undefined
}

function toNumberOrNull(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function openPaidDialog() {
  if (!booking.value) return

  const defaultHarga = toNumberOrNull(booking.value.harga)
  const defaultTotal = toNumberOrNull(booking.value.total_pembayaran) ?? defaultHarga

  paidUpdateForm.harga = defaultHarga !== null ? String(defaultHarga) : ''
  paidUpdateForm.total_pembayaran = defaultTotal !== null ? String(defaultTotal) : ''
  isPaidDialogOpen.value = true
}

async function handleConfirmPaidStatus() {
  if (!booking.value) return

  const harga = Number(paidUpdateForm.harga)
  const totalPembayaran = Number(paidUpdateForm.total_pembayaran)

  if (!Number.isFinite(harga) || harga <= 0) {
    actionErrorMessage.value = 'Harga wajib diisi dan harus lebih besar dari 0.'
    return
  }

  if (!Number.isFinite(totalPembayaran) || totalPembayaran <= 0) {
    actionErrorMessage.value = 'Total pembayaran wajib diisi dan harus lebih besar dari 0.'
    return
  }

  resetActionMessages()
  isSubmittingPaidUpdate.value = true

  try {
    const bookingId = booking.value.booking_id
    const { data } = await updateAdminBookingStatus(bookingId, {
      status: 'PAID',
      harga,
      total_pembayaran: totalPembayaran,
    })

    booking.value.status = data.data.status
    booking.value.harga = harga
    booking.value.total_pembayaran = totalPembayaran
    actionSuccessMessage.value = data.message || 'Status booking berhasil diperbarui.'
    statusToUpdate.value = ''
    isPaidDialogOpen.value = false
    await fetchChangeLogs()
  } catch (error: any) {
    actionErrorMessage.value = extractApiErrorMessage(error, 'Gagal memperbarui status booking.')
  } finally {
    isSubmittingPaidUpdate.value = false
  }
}

async function fetchChangeLogs() {
  if (!booking.value || !isAdminRole.value) {
    bookingChangeLogs.value = []
    changeLogsError.value = ''
    return
  }

  isLoadingChangeLogs.value = true
  changeLogsError.value = ''

  try {
    const { data } = await getBookingChangeLogs(booking.value.booking_id)
    bookingChangeLogs.value = data.results || []
  } catch (error: any) {
    bookingChangeLogs.value = []
    changeLogsError.value = extractApiErrorMessage(error, 'Gagal memuat riwayat perubahan booking.')
  } finally {
    isLoadingChangeLogs.value = false
  }
}

async function fetchDetail() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const bookingId = String(route.params.bookingId)
    const { data } = await getAdminBookingDetail(bookingId)
    booking.value = data
    syncFullUpdateForm(data)
    therapistIdToAssign.value = data.therapist?.id ? String(data.therapist.id) : ''
    await fetchChangeLogs()
  } catch (error: any) {
    if (error?.response?.status === 404) {
      errorMessage.value = 'Booking tidak ditemukan.'
    } else if (error?.response?.status === 403) {
      errorMessage.value = 'Tidak memiliki akses.'
    } else {
      errorMessage.value = 'Gagal memuat detail booking.'
    }
  } finally {
    isLoading.value = false
  }
}

async function handleGeocode() {
  if (!canFullEditBooking.value || !booking.value) return

  resetActionMessages()

  if (!fullUpdateForm.alamat.trim() || !fullUpdateForm.kota?.trim()) {
    actionErrorMessage.value = 'Alamat dan kota wajib diisi sebelum cari koordinat.'
    return
  }

  isGeocoding.value = true
  try {
    const { data } = await geocodeAdminBookingDetail(booking.value.booking_id)
    fullUpdateForm.latitude = data.data.latitude
    fullUpdateForm.longitude = data.data.longitude
    await fetchDetail()
    actionSuccessMessage.value = data.message || 'Koordinat booking berhasil diperbarui.'
  } catch (error: any) {
    actionErrorMessage.value = extractApiErrorMessage(error, 'Gagal mencari koordinat alamat.')
  } finally {
    isGeocoding.value = false
  }
}

async function handleManualGeocode() {
  if (!canShowManualGeocodeAction.value || !booking.value || isManualGeocoding.value) return

  if (!booking.value.alamat?.trim() || !booking.value.kota?.trim()) {
    const msg = 'Alamat booking belum lengkap. Geocode manual tidak dapat diproses.'
    actionErrorMessage.value = msg
    showGeocodeToast('error', msg)
    return
  }

  const confirmed = window.confirm('Jalankan geocode manual untuk update koordinat booking ini?')
  if (!confirmed) return

  resetActionMessages()
  isManualGeocoding.value = true

  try {
    const successMessage = await runManualBookingGeocode({
      bookingId: booking.value.booking_id,
      geocodeRequest: geocodeAdminBookingDetail,
      refreshDetail: fetchDetail,
      updateCoordinates: ({ latitude, longitude }) => {
        if (!booking.value) return
        booking.value.latitude = latitude
        booking.value.longitude = longitude
      },
    })

    actionSuccessMessage.value = successMessage
    showGeocodeToast('success', successMessage)
  } catch (error: any) {
    const msg = getManualGeocodeErrorMessage(error)
    actionErrorMessage.value = msg
    showGeocodeToast('error', msg)
  } finally {
    isManualGeocoding.value = false
  }
}

async function handleFullUpdateBooking() {
  if (!booking.value || !canFullEditBooking.value) return

  resetActionMessages()
  isSavingFullUpdate.value = true

  try {
    const bookingId = booking.value.booking_id
    await updateAdminBookingFull(bookingId, {
      ...fullUpdateForm,
      latitude: normalizeLatLng(fullUpdateForm.latitude),
      longitude: normalizeLatLng(fullUpdateForm.longitude),
    })
    await fetchDetail()
    actionSuccessMessage.value = 'Booking berhasil di-update.'
  } catch (error: any) {
    actionErrorMessage.value = extractApiErrorMessage(error, 'Gagal melakukan full update booking.')
  } finally {
    isSavingFullUpdate.value = false
  }
}

async function openAssignTherapistModal() {
  if (!booking.value) return

  resetActionMessages()
  isAssignModalOpen.value = true
  isLoadingNearbyTherapists.value = true
  nearbyTherapists.value = []

  try {
    const { data } = await getTherapistsByDistance(booking.value.booking_id)
    nearbyTherapists.value = data.data.results
    therapistIdToAssign.value = booking.value.therapist?.id ? String(booking.value.therapist.id) : ''
  } catch (error: any) {
    actionErrorMessage.value = extractApiErrorMessage(error, 'Gagal memuat daftar therapist terdekat.')
  } finally {
    isLoadingNearbyTherapists.value = false
  }
}

async function handleUpdateStatus() {
  if (!booking.value || !statusToUpdate.value) return

  const targetStatus = statusToUpdate.value
  const confirmed = window.confirm(`Ubah status booking menjadi "${formatStatusLabel(targetStatus)}"?`)
  if (!confirmed) return

  resetActionMessages()
  cancellationReasonError.value = ''
  isUpdatingStatus.value = true

  try {
    const bookingId = booking.value.booking_id
    const targetStatus = statusToUpdate.value

    if (isAdminRole.value && targetStatus === 'PAID') {
      openPaidDialog()
      return
    }

    if (isAdminRole.value && targetStatus === 'ASSIGNED') {
      actionErrorMessage.value = 'Pilih therapist dulu lewat Assign Therapist sebelum status menjadi ASSIGNED.'
      return
    }

    if (authStore.currentRole === 'THERAPIST') {
      if (targetStatus !== 'CHECKED_IN' && targetStatus !== 'CHECKED_OUT') {
        actionErrorMessage.value = 'Therapist hanya bisa CHECKED_IN atau CHECKED_OUT.'
        return
      }

      const { data } = await updateTherapistBookingStatus(bookingId, targetStatus)
      booking.value.status = data.data.status
      actionSuccessMessage.value = data.message || 'Status booking berhasil diperbarui.'
    } else {
      const trimmedCancellationReason = cancellationReasonDraft.value.trim()
      if (targetStatus === 'CANCELLED' && !trimmedCancellationReason) {
        cancellationReasonError.value = 'Alasan pembatalan wajib diisi saat status CANCELLED.'
        return
      }

      const statusPayload =
        targetStatus === 'CANCELLED'
          ? { status: targetStatus, cancellation_reason: trimmedCancellationReason }
          : { status: targetStatus }

      const { data } = await updateAdminBookingStatus(bookingId, statusPayload)
      booking.value.status = data.data.status
      booking.value.cancellation_reason = targetStatus === 'CANCELLED' ? trimmedCancellationReason : booking.value.cancellation_reason
      actionSuccessMessage.value = data.message || 'Status booking berhasil diperbarui.'
    }

    statusToUpdate.value = ''
    await fetchDetail()
  } catch (error: any) {
    const cancellationError = getCancellationReasonBackendError(error)
    if (cancellationError) {
      cancellationReasonError.value = cancellationError
    }
    actionErrorMessage.value = extractApiErrorMessage(error, 'Gagal memperbarui status booking.')
  } finally {
    isUpdatingStatus.value = false
  }
}

async function handleAssignTherapist() {
  if (!booking.value || !therapistIdToAssign.value) return

  if (selectedAssignCandidate.value && !selectedAssignCandidate.value.is_available) {
    const confirmAssign = window.confirm(
      `${getTherapistAvailabilityLabel(selectedAssignCandidate.value)}. Lanjutkan assign therapist ini?`,
    )
    if (!confirmAssign) return
  }

  resetActionMessages()
  isAssigningTherapist.value = true

  try {
    const bookingId = booking.value.booking_id
    const { data } = await assignTherapistToBooking(bookingId, Number(therapistIdToAssign.value))

    booking.value.status = data.data.status
    booking.value.therapist = data.data.therapist
    await fetchDetail()
    actionSuccessMessage.value = data.message || 'Therapist berhasil di-assign.'
    isAssignModalOpen.value = false
  } catch (error: any) {
    actionErrorMessage.value = extractApiErrorMessage(
      error,
      'Gagal assign therapist ke booking. Pastikan therapist memiliki profile timetable dan tersedia pada jam booking.',
    )
  } finally {
    isAssigningTherapist.value = false
  }
}

onMounted(async () => {
  await fetchDetail()
})
</script>

<template>
  <div class="p-6 md:p-8">
    <!-- Loading / Error states -->
    <div v-if="isLoading" class="py-20 text-center">
      <Typography variant="b1" color="text-grey-400">Memuat detail booking...</Typography>
    </div>

    <div v-else-if="errorMessage" class="py-20 text-center">
      <Typography variant="b1" color="text-red-500">{{ errorMessage }}</Typography>
    </div>

    <template v-else-if="booking">
      <div
        v-if="geocodeToast"
        class="fixed right-4 top-4 z-50 w-[min(92vw,380px)] rounded-xl border px-4 py-3 text-sm shadow-lg"
        :class="geocodeToast.type === 'success' ? 'border-green-200 bg-green-50 text-green-700' : 'border-red-200 bg-red-50 text-red-700'"
      >
        {{ geocodeToast.message }}
      </div>

      <!-- ── Header ──────────────────────────────────────────────── -->
      <div class="mb-6 flex items-start justify-between gap-4">
        <div class="flex items-start gap-3">
          <button
            class="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-grey-100 transition-colors"
            @click="router.push('/admin/bookings')"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-grey-600" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clip-rule="evenodd" /></svg>
          </button>
          <div>
            <h1 class="text-xl font-bold text-grey-900">Booking {{ booking.booking_id }}</h1>
            <p class="mt-0.5 text-sm text-grey-500">
              {{ booking.tgl_treatment }} pukul {{ booking.jam_treatment }}
            </p>
          </div>
        </div>
        <span
          class="shrink-0 inline-flex items-center rounded-full border px-4 py-1.5 text-sm font-semibold"
          :class="statusBadgeClass(booking.status)"
        >
          {{ formatStatusLabel(booking.status) }}
        </span>
      </div>

      <!-- ── Alerts ──────────────────────────────────────────────── -->
      <div
        v-if="actionSuccessMessage"
        class="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
      >
        {{ actionSuccessMessage }}
      </div>
      <div
        v-if="actionErrorMessage"
        class="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
      >
        {{ actionErrorMessage }}
      </div>

      <!-- ── Two-column layout ───────────────────────────────────── -->
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <!-- ════ LEFT COLUMN ════ -->
        <div class="space-y-6">

          <!-- ── Aksi Booking (TOP) ────────────────────────────── -->
          <div class="rounded-xl border bg-white p-5 space-y-4">
            <h2 class="text-xs font-semibold uppercase tracking-wider text-grey-500">Aksi Booking</h2>

            <div v-if="statusOptions.length" class="flex flex-wrap items-center gap-3">
              <select
                v-model="statusToUpdate"
                class="h-10 min-w-[200px] rounded-lg border border-grey-300 bg-white px-3 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              >
                <option value="">Pilih status tujuan</option>
                <option v-for="status in statusOptions" :key="status" :value="status">
                  {{ status }}
                </option>
              </select>
              <Button :disabled="!statusToUpdate || isUpdatingStatus" @click="handleUpdateStatus">
                {{ isUpdatingStatus ? 'Menyimpan...' : 'Update Status' }}
              </Button>
            </div>

            <div v-if="isCancelledTarget" class="space-y-1.5">
              <label class="text-xs font-semibold text-grey-700" for="cancellation_reason">
                Alasan Pembatalan
              </label>
              <textarea
                id="cancellation_reason"
                v-model="cancellationReasonDraft"
                rows="3"
                placeholder="Masukkan alasan pembatalan"
                class="w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                :class="cancellationReasonError ? 'border-red-300' : 'border-grey-300'"
              />
              <p v-if="cancellationReasonError" class="text-xs text-red-600">
                {{ cancellationReasonError }}
              </p>
            </div>

            <div v-if="canShowAssignTherapistAction">
              <Button type="button" variant="outline" @click="openAssignTherapistModal">
                {{ assignActionLabel }}
              </Button>
            </div>

            <div v-if="canShowManualGeocodeAction">
              <Button
                type="button"
                variant="outline"
                :disabled="isManualGeocoding"
                class="inline-flex items-center gap-2"
                @click="handleManualGeocode"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd" />
                </svg>
                {{ isManualGeocoding ? 'Geocoding...' : 'Geocode Manual' }}
              </Button>
            </div>

            <p
              v-if="!statusOptions.length && !canShowAssignTherapistAction && !canShowManualGeocodeAction"
              class="text-sm text-grey-500"
            >
              Booking harus dikonfirmasi sebelum menugaskan terapis.
            </p>
          </div>

          <!-- ── Informasi Pelanggan ───────────────────────────── -->
          <div class="rounded-xl border bg-white p-5 space-y-5">
            <h2 class="text-xs font-semibold uppercase tracking-wider text-grey-500">Informasi Pelanggan</h2>

            <div class="flex flex-wrap items-start gap-x-10 gap-y-4">
              <!-- Nama -->
              <div class="flex items-center gap-3">
                <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700">
                  {{ getInitials(booking.nama) }}
                </span>
                <div>
                  <p class="text-[11px] uppercase tracking-wide text-grey-400">Nama</p>
                  <p class="text-sm font-semibold text-grey-900">{{ booking.nama }}</p>
                </div>
              </div>

              <!-- Telepon -->
              <div class="flex items-center gap-3">
                <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-grey-100">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-grey-500" viewBox="0 0 20 20" fill="currentColor"><path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" /></svg>
                </span>
                <div>
                  <p class="text-[11px] uppercase tracking-wide text-grey-400">Telepon</p>
                  <p class="text-sm font-semibold text-grey-900">{{ booking.no_hp }}</p>
                </div>
              </div>
            </div>

            <!-- Alamat -->
            <div class="flex items-start gap-3">
              <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-grey-100">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-grey-500" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd" /></svg>
              </span>
              <div>
                <p class="text-[11px] uppercase tracking-wide text-grey-400">Alamat</p>
                <p class="text-sm text-grey-900">{{ booking.alamat || '-' }}</p>
                <p v-if="booking.kelurahan || booking.kecamatan || booking.kota" class="text-xs text-grey-500">
                  {{ [booking.kelurahan, booking.kecamatan, booking.kota].filter(Boolean).join(', ') }}
                </p>
              </div>
            </div>
          </div>

          <!-- ── Detail Layanan & Info Tambahan ────────────────── -->
          <div class="rounded-xl border bg-white p-5 space-y-5">
            <h2 class="text-xs font-semibold uppercase tracking-wider text-grey-500">Detail Layanan</h2>

            <div class="grid grid-cols-2 gap-x-8 gap-y-4 md:grid-cols-3">
              <div>
                <p class="text-[11px] uppercase tracking-wide text-grey-400">Layanan</p>
                <p class="text-sm font-semibold text-grey-900">{{ booking.perawatan_pilihan }}</p>
              </div>
              <div>
                <p class="text-[11px] uppercase tracking-wide text-grey-400">Jadwal</p>
                <p class="text-sm text-grey-900 flex items-center gap-1.5">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 text-grey-400" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clip-rule="evenodd" /></svg>
                  {{ booking.tgl_treatment }}
                  <svg xmlns="http://www.w3.org/2000/svg" class="ml-1 h-3.5 w-3.5 text-grey-400" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.828a1 1 0 101.415-1.414L11 9.586V6z" clip-rule="evenodd" /></svg>
                  {{ booking.jam_treatment }}
                </p>
              </div>
              <div>
                <p class="text-[11px] uppercase tracking-wide text-grey-400">Aromatherapy</p>
                <p class="text-sm text-grey-900">{{ booking.aromatherapy_oil || '-' }}</p>
              </div>
            </div>

            <div class="border-t border-grey-100 pt-4 grid grid-cols-2 gap-x-8 gap-y-4 md:grid-cols-3">
              <div>
                <p class="text-[11px] uppercase tracking-wide text-grey-400">Terapis Ditugaskan</p>
                <p class="text-sm text-grey-900" :class="{ 'italic text-grey-400': !booking.therapist }">
                  {{ booking.therapist ? booking.therapist.name : 'Belum ditugaskan' }}
                </p>
              </div>
              <div>
                <p class="text-[11px] uppercase tracking-wide text-grey-400">Voucher / Promo</p>
                <p class="text-sm font-semibold text-grey-900">{{ booking.voucher_code || '-' }}</p>
              </div>
              <div>
                <p class="text-[11px] uppercase tracking-wide text-grey-400">Harga Layanan</p>
                <p class="text-sm font-semibold text-grey-900">{{ formatCurrency(booking.harga ?? null) }}</p>
              </div>
              <div>
                <p class="text-[11px] uppercase tracking-wide text-grey-400">Total Setelah Voucher/Promo</p>
                <p class="text-lg font-bold text-grey-900">{{ formatCurrency(booking.total_pembayaran ?? booking.harga ?? null) }}</p>
                <p class="text-[11px] text-grey-500">Sudah termasuk voucher, promo, ongkir, atau penyesuaian lain bila ada.</p>
              </div>
            </div>

            <div class="border-t border-grey-100 pt-4 grid grid-cols-2 gap-x-8 gap-y-4 md:grid-cols-3">
              <div>
                <p class="text-[11px] uppercase tracking-wide text-grey-400">Tahu Dari</p>
                <p class="text-sm text-grey-900">{{ booking.tahu_dari || '-' }}</p>
              </div>
              <div>
                <p class="text-[11px] uppercase tracking-wide text-grey-400">Alasan Pembatalan</p>
                <p class="text-sm text-grey-900">{{ booking.status === 'CANCELLED' ? (booking.cancellation_reason || '-') : '-' }}</p>
              </div>
              <div>
                <p class="text-[11px] uppercase tracking-wide text-grey-400">Latitude</p>
                <p class="text-sm font-mono text-grey-900">{{ booking.latitude ?? '-' }}</p>
              </div>
              <div>
                <p class="text-[11px] uppercase tracking-wide text-grey-400">Longitude</p>
                <p class="text-sm font-mono text-grey-900">{{ booking.longitude ?? '-' }}</p>
              </div>
              <div>
                <p class="text-[11px] uppercase tracking-wide text-grey-400">Dibuat</p>
                <p class="text-sm text-grey-900">{{ booking.created_at ? new Date(booking.created_at).toLocaleDateString('id-ID') : '-' }}</p>
              </div>
              <div>
                <p class="text-[11px] uppercase tracking-wide text-grey-400">Terakhir Update</p>
                <p class="text-sm text-grey-900">{{ booking.updated_at ? new Date(booking.updated_at).toLocaleDateString('id-ID') : '-' }}</p>
              </div>
            </div>
          </div>

          <!-- ── Catatan ───────────────────────────────────────── -->
          <div v-if="booking.notes || booking.kondisi_khusus" class="rounded-xl border bg-white p-5 space-y-4">
            <div v-if="booking.kondisi_khusus">
              <h2 class="text-xs font-semibold uppercase tracking-wider text-grey-500">Kondisi Khusus</h2>
              <p class="mt-1 text-sm text-grey-800">{{ booking.kondisi_khusus }}</p>
            </div>
            <div v-if="booking.notes" :class="{ 'border-t border-grey-100 pt-4': booking.kondisi_khusus }">
              <h2 class="text-xs font-semibold uppercase tracking-wider text-grey-500">Catatan</h2>
              <div class="mt-2 rounded-lg bg-amber-50 border border-amber-100 px-4 py-3">
                <p class="text-sm text-grey-800">{{ booking.notes }}</p>
              </div>
            </div>
          </div>

          <!-- ── Full Edit Booking ─────────────────────────────── -->
          <div v-if="isAdminRole" class="rounded-xl border bg-white p-5 space-y-5">
            <h2 class="text-base font-bold text-grey-900">Full Edit Booking</h2>

            <p v-if="!canFullEditBooking" class="text-sm text-amber-700">
              Full edit hanya tersedia ketika status booking masih PENDING.
            </p>

            <div class="grid gap-4 md:grid-cols-2">
              <div class="space-y-1.5">
                <label class="text-xs font-semibold text-grey-700">Nama</label>
                <Input v-model="fullUpdateForm.nama" :disabled="!canFullEditBooking" class="h-10" />
              </div>
              <div class="space-y-1.5">
                <label class="text-xs font-semibold text-grey-700">No. HP</label>
                <Input v-model="fullUpdateForm.no_hp" :disabled="!canFullEditBooking" class="h-10" />
              </div>
              <div class="space-y-1.5 md:col-span-2">
                <label class="text-xs font-semibold text-grey-700">Alamat</label>
                <Input v-model="fullUpdateForm.alamat" :disabled="!canFullEditBooking" class="h-10" />
              </div>
              <div class="space-y-1.5">
                <label class="text-xs font-semibold text-grey-700">Kelurahan</label>
                <Input v-model="fullUpdateForm.kelurahan" :disabled="!canFullEditBooking" class="h-10" />
              </div>
              <div class="space-y-1.5">
                <label class="text-xs font-semibold text-grey-700">Kecamatan</label>
                <Input v-model="fullUpdateForm.kecamatan" :disabled="!canFullEditBooking" class="h-10" />
              </div>
              <div class="space-y-1.5">
                <label class="text-xs font-semibold text-grey-700">Kota</label>
                <Input v-model="fullUpdateForm.kota" :disabled="!canFullEditBooking" class="h-10" />
              </div>
              <div class="space-y-1.5">
                <label class="text-xs font-semibold text-grey-700">Tanggal Treatment</label>
                <Input v-model="fullUpdateForm.tgl_treatment" type="date" :disabled="!canFullEditBooking" class="h-10" />
              </div>
              <div class="space-y-1.5">
                <label class="text-xs font-semibold text-grey-700">Jam Treatment</label>
                <Input v-model="fullUpdateForm.jam_treatment" :disabled="!canFullEditBooking" class="h-10" />
              </div>
              <div class="space-y-1.5">
                <label class="text-xs font-semibold text-grey-700">Perawatan Pilihan</label>
                <Input v-model="fullUpdateForm.perawatan_pilihan" :disabled="!canFullEditBooking" class="h-10" />
              </div>
              <div class="space-y-1.5">
                <label class="text-xs font-semibold text-grey-700">Aromatherapy</label>
                <select
                  v-model="fullUpdateForm.aromatherapy_oil"
                  :disabled="!canFullEditBooking"
                  class="h-10 w-full rounded-lg border border-grey-300 bg-white px-3 text-sm outline-none disabled:opacity-60 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                >
                  <option value="">Pilih aromatherapy</option>
                  <option value="JASMINE">Jasmine</option>
                  <option value="LAVENDER">Lavender</option>
                  <option value="ROSE">Rose</option>
                  <option value="SANDALWOOD">Sandalwood</option>
                </select>
              </div>
              <div class="space-y-1.5">
                <label class="text-xs font-semibold text-grey-700">Kondisi Khusus</label>
                <Input v-model="fullUpdateForm.kondisi_khusus" :disabled="!canFullEditBooking" class="h-10" />
              </div>
              <div class="space-y-1.5">
                <label class="text-xs font-semibold text-grey-700">Tahu Dari</label>
                <Input v-model="fullUpdateForm.tahu_dari" :disabled="!canFullEditBooking" class="h-10" />
              </div>
              <div class="space-y-1.5">
                <label class="text-xs font-semibold text-grey-700">Voucher Code</label>
                <Input v-model="fullUpdateForm.voucher_code" :disabled="!canFullEditBooking" class="h-10" />
              </div>
              <div class="space-y-1.5 md:col-span-2">
                <label class="text-xs font-semibold text-grey-700">Catatan</label>
                <textarea
                  v-model="fullUpdateForm.notes"
                  :disabled="!canFullEditBooking"
                  rows="3"
                  class="w-full rounded-lg border border-grey-300 bg-white px-3 py-2 text-sm outline-none disabled:opacity-60 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                />
              </div>
              <div class="space-y-1.5">
                <label class="text-xs font-semibold text-grey-700">Latitude</label>
                <Input v-model="fullUpdateForm.latitude" type="number" step="any" :disabled="!canFullEditBooking" class="h-10" />
              </div>
              <div class="space-y-1.5">
                <label class="text-xs font-semibold text-grey-700">Longitude</label>
                <Input v-model="fullUpdateForm.longitude" type="number" step="any" :disabled="!canFullEditBooking" class="h-10" />
              </div>
            </div>

            <div v-if="canFullEditBooking" class="flex items-center justify-end gap-3 pt-2">
              <Button type="button" variant="outline" :disabled="isGeocoding" @click="handleGeocode">
                {{ isGeocoding ? 'Mencari...' : 'Cari Koordinat' }}
              </Button>
              <Button :disabled="isSavingFullUpdate" @click="handleFullUpdateBooking">
                {{ isSavingFullUpdate ? 'Menyimpan...' : 'Save Full Update' }}
              </Button>
            </div>
          </div>
        </div>

        <!-- ════ RIGHT COLUMN / SIDEBAR ════ -->
        <div class="space-y-6">
          <!-- ── Log Aktivitas ─────────────────────────────────── -->
          <div v-if="isAdminRole" class="rounded-xl border bg-white p-5">
            <div class="flex items-center justify-between mb-4">
              <h2 class="text-base font-bold text-grey-900">Log Aktivitas</h2>
              <button
                class="text-xs text-grey-400 hover:text-grey-600 transition-colors"
                :disabled="isLoadingChangeLogs"
                @click="fetchChangeLogs"
              >
                {{ isLoadingChangeLogs ? '...' : '↻' }}
              </button>
            </div>

            <div v-if="isLoadingChangeLogs" class="py-4 text-center text-sm text-grey-400">
              Memuat...
            </div>

            <div v-else-if="changeLogsError" class="text-sm text-red-500">
              {{ changeLogsError }}
            </div>

            <div v-else-if="!bookingChangeLogs.length" class="py-4 text-center text-sm text-grey-400">
              Belum ada aktivitas.
            </div>

            <div v-else class="space-y-0">
              <div
                v-for="(item, idx) in bookingChangeLogs"
                :key="item.id"
                class="relative flex gap-3 pb-5"
              >
                <!-- Timeline line -->
                <div class="flex flex-col items-center">
                  <span
                    class="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full"
                    :class="idx === 0 ? 'bg-emerald-500' : 'bg-grey-300'"
                  />
                  <span
                    v-if="idx < bookingChangeLogs.length - 1"
                    class="mt-1 w-px flex-1 bg-grey-200"
                  />
                </div>
                <!-- Content -->
                <div class="-mt-0.5 min-w-0">
                  <p class="text-sm text-grey-800">
                    <span class="font-medium">{{ formatFieldName(item.field_name) }}</span>
                    <template v-if="item.old_value"> dari <span class="text-grey-500">{{ formatChangeValue(item.old_value) }}</span></template>
                    → <span class="font-medium">{{ formatChangeValue(item.new_value) }}</span>
                  </p>
                  <p class="text-xs text-grey-400 mt-0.5">
                    {{ formatChangeDateTime(item.changed_at) }}
                    <span v-if="item.changed_by"> · {{ item.changed_by.name || item.changed_by.username }}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

      <!-- ── Assign Therapist Modal ──────────────────────────────── -->
      <Dialog :open="isAssignModalOpen" @update:open="isAssignModalOpen = $event">
        <DialogContent class="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{{ assignActionLabel }}</DialogTitle>
            <DialogDescription>Pilih therapist berdasarkan jarak terdekat dari lokasi booking.</DialogDescription>
          </DialogHeader>

          <div class="space-y-3 px-1">
            <div v-if="isLoadingNearbyTherapists" class="py-6 text-center text-sm text-grey-500">
              Memuat therapist terdekat...
            </div>

            <div v-else-if="!nearbyTherapists.length" class="py-6 text-center text-sm text-grey-500">
              Tidak ada therapist dengan koordinat yang tersedia.
            </div>

            <div v-else class="max-h-80 space-y-2 overflow-y-auto pr-1">
              <label
                v-for="therapist in assignCandidates"
                :key="therapist.id"
                class="flex cursor-pointer items-start justify-between rounded-lg border p-3 transition"
                :class="getTherapistCardClass(therapist)"
              >
                <div class="space-y-1">
                  <div class="flex items-center gap-2">
                    <div class="text-sm font-semibold text-grey-900">{{ therapist.name }}</div>
                    <span class="inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium" :class="getTherapistBadgeClass(therapist)">
                      {{ getTherapistAvailabilityLabel(therapist) }}
                    </span>
                  </div>
                  <div class="text-xs text-grey-600">@{{ therapist.username }}</div>
                  <div class="text-xs text-grey-500">
                    {{ therapist.kelurahan || '-' }}, {{ therapist.kecamatan || '-' }}, {{ therapist.kota || '-' }}
                  </div>
                  <div v-if="therapist.availability_reason" class="text-[11px] text-grey-500">
                    {{ therapist.availability_reason }}
                  </div>
                </div>
                <div class="flex items-center gap-3">
                  <div class="text-xs font-medium text-primary-700">{{ formatTherapistDistance(therapist.distance_km) }}</div>
                  <input
                    v-model="therapistIdToAssign"
                    type="radio"
                    :value="String(therapist.id)"
                    class="h-4 w-4"
                  >
                </div>
              </label>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" @click="isAssignModalOpen = false">Batal</Button>
            <Button type="button" :disabled="!therapistIdToAssign || isAssigningTherapist" @click="handleAssignTherapist">
              {{ isAssigningTherapist ? 'Menyimpan...' : assignActionLabel }}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog :open="isPaidDialogOpen" @update:open="isPaidDialogOpen = $event">
        <DialogContent class="max-w-lg">
          <DialogHeader>
            <DialogTitle>Konfirmasi Pembayaran</DialogTitle>
            <DialogDescription>
              Harga layanan dan total pembayaran itu berbeda. Total pembayaran termasuk ongkir/penyesuaian.
            </DialogDescription>
          </DialogHeader>

          <div class="space-y-4 px-1">
            <div class="space-y-1.5">
              <label class="text-xs font-semibold text-grey-700">Harga Layanan (tanpa ongkir)</label>
              <Input
                v-model="paidUpdateForm.harga"
                type="number"
                min="1"
                step="1"
                class="h-11"
                placeholder="Contoh: 250000"
              />
            </div>

            <div class="space-y-1.5">
              <label class="text-xs font-semibold text-grey-700">Total Pembayaran (termasuk ongkir)</label>
              <Input
                v-model="paidUpdateForm.total_pembayaran"
                type="number"
                min="1"
                step="1"
                class="h-11"
                placeholder="Contoh: 250000"
              />
            </div>

            <p class="text-xs text-grey-500">
              Nilai default mengikuti harga booking saat ini, lalu bisa diedit jika ada ongkir atau penyesuaian lain.
            </p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" @click="isPaidDialogOpen = false">Batal</Button>
            <Button type="button" :disabled="isSubmittingPaidUpdate" @click="handleConfirmPaidStatus">
              {{ isSubmittingPaidUpdate ? 'Menyimpan...' : 'Set Status PAID' }}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </template>
  </div>
</template>
