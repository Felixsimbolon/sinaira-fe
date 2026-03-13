<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  assignTherapistToBooking,
  getAdminBookingDetail,
  updateAdminBookingFull,
  updateAdminBookingStatus,
  updateTherapistBookingStatus,
} from '@/api/booking'
import { getTherapists } from '@/api/therapists'
import { useAuthStore } from '@/stores/auth'
import { extractApiErrorMessage } from '@/lib/apiError'
import { canAssignTherapist, getAllowedStatusTransitions, isAdminLikeRole } from '@/lib/bookingTransitions'
import type { BookingCreatePayload, BookingDetail, BookingStatus } from '@/types/booking'
import type { Therapist } from '@/types/therapist'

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

const therapists = ref<Therapist[]>([])
const therapistIdToAssign = ref('')
const isAssigningTherapist = ref(false)

const isSavingFullUpdate = ref(false)
const fullUpdateForm = reactive<BookingCreatePayload>({
  nama: '',
  alamat: '',
  kota: '',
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

function formatStatusLabel(status: BookingStatus) {
  return status.replace(/_/g, ' ')
}

function resetActionMessages() {
  actionErrorMessage.value = ''
  actionSuccessMessage.value = ''
}

function syncFullUpdateForm(detail: BookingDetail) {
  fullUpdateForm.nama = detail.nama
  fullUpdateForm.alamat = detail.alamat
  fullUpdateForm.kota = detail.kota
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

async function fetchDetail() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const bookingId = String(route.params.bookingId)
    const { data } = await getAdminBookingDetail(bookingId)
    booking.value = data
    syncFullUpdateForm(data)
    therapistIdToAssign.value = data.therapist?.id ? String(data.therapist.id) : ''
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

async function handleFullUpdateBooking() {
  if (!booking.value || !canFullEditBooking.value) return

  resetActionMessages()
  isSavingFullUpdate.value = true

  try {
    const bookingId = booking.value.booking_id
    await updateAdminBookingFull(bookingId, { ...fullUpdateForm })
    await fetchDetail()
    actionSuccessMessage.value = 'Booking berhasil di-update.'
  } catch (error: any) {
    actionErrorMessage.value = extractApiErrorMessage(error, 'Gagal melakukan full update booking.')
  } finally {
    isSavingFullUpdate.value = false
  }
}

async function fetchTherapists() {
  if (!isAdminRole.value) return

  try {
    const { data } = await getTherapists()
    therapists.value = data.filter((therapist) => therapist.is_active)
  } catch {
    therapists.value = []
  }
}

async function handleUpdateStatus() {
  if (!booking.value || !statusToUpdate.value) return

  resetActionMessages()
  isUpdatingStatus.value = true

  try {
    const bookingId = booking.value.booking_id
    const targetStatus = statusToUpdate.value

    if (authStore.currentRole === 'THERAPIST') {
      if (targetStatus !== 'CHECKED_IN' && targetStatus !== 'CHECKED_OUT') {
        actionErrorMessage.value = 'Therapist hanya bisa CHECKED_IN atau CHECKED_OUT.'
        return
      }

      const { data } = await updateTherapistBookingStatus(bookingId, targetStatus)
      booking.value.status = data.data.status
      actionSuccessMessage.value = data.message || 'Status booking berhasil diperbarui.'
    } else {
      const { data } = await updateAdminBookingStatus(bookingId, targetStatus)
      booking.value.status = data.data.status
      actionSuccessMessage.value = data.message || 'Status booking berhasil diperbarui.'
    }

    statusToUpdate.value = ''
  } catch (error: any) {
    actionErrorMessage.value = extractApiErrorMessage(error, 'Gagal memperbarui status booking.')
  } finally {
    isUpdatingStatus.value = false
  }
}

async function handleAssignTherapist() {
  if (!booking.value || !therapistIdToAssign.value) return

  resetActionMessages()
  isAssigningTherapist.value = true

  try {
    const bookingId = booking.value.booking_id
    const { data } = await assignTherapistToBooking(bookingId, Number(therapistIdToAssign.value))

    booking.value.status = data.data.status
    booking.value.therapist = data.data.therapist
    actionSuccessMessage.value = data.message || 'Therapist berhasil di-assign.'
  } catch (error: any) {
    actionErrorMessage.value = extractApiErrorMessage(error, 'Gagal assign therapist ke booking.')
  } finally {
    isAssigningTherapist.value = false
  }
}

onMounted(async () => {
  await Promise.all([fetchDetail(), fetchTherapists()])
})
</script>

<template>
  <div class="p-8 space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <Typography variant="h4">Detail Booking</Typography>
        <Typography variant="b3" color="text-grey-500" class="mt-1">
          Informasi lengkap booking customer.
        </Typography>
      </div>
      <Button variant="outline" @click="router.push('/admin/bookings')">Kembali</Button>
    </div>

    <div v-if="isLoading" class="py-12 text-center">
      <Typography variant="b1" color="text-grey-400">Memuat detail booking...</Typography>
    </div>

    <div v-else-if="errorMessage" class="py-12 text-center">
      <Typography variant="b1" color="text-red-500">{{ errorMessage }}</Typography>
    </div>

    <div v-else-if="booking" class="space-y-4">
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

      <div class="rounded-lg border bg-white p-6 space-y-4">
        <Typography variant="h5">Aksi Booking</Typography>

        <div v-if="statusOptions.length" class="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto]">
          <select
            v-model="statusToUpdate"
            class="h-10 rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none"
          >
            <option value="">Pilih status tujuan</option>
            <option v-for="status in statusOptions" :key="status" :value="status">
              {{ formatStatusLabel(status) }}
            </option>
          </select>

          <Button :disabled="!statusToUpdate || isUpdatingStatus" @click="handleUpdateStatus">
            {{ isUpdatingStatus ? 'Menyimpan...' : 'Update Status' }}
          </Button>
        </div>

        <div v-if="canShowAssignTherapistAction" class="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto]">
          <select
            v-model="therapistIdToAssign"
            class="h-10 rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none"
          >
            <option value="">Pilih therapist</option>
            <option v-for="therapist in therapists" :key="therapist.id" :value="String(therapist.id)">
              {{ therapist.name }}
            </option>
          </select>

          <Button :disabled="!therapistIdToAssign || isAssigningTherapist" @click="handleAssignTherapist">
            {{ isAssigningTherapist ? 'Menyimpan...' : assignActionLabel }}
          </Button>
        </div>

        <Typography
          v-if="!statusOptions.length && !canShowAssignTherapistAction"
          variant="b3"
          color="text-grey-500"
        >
          Tidak ada aksi status yang tersedia untuk role dan status booking saat ini.
        </Typography>
      </div>

      <div v-if="isAdminRole" class="rounded-lg border bg-white p-6 space-y-4">
        <Typography variant="h5">Full Edit Booking</Typography>

        <Typography v-if="!canFullEditBooking" variant="b3" color="text-amber-700">
          Full edit hanya tersedia ketika status booking masih PENDING.
        </Typography>

        <div class="grid gap-4 md:grid-cols-2">
          <div class="grid gap-2">
            <Typography variant="label">Nama</Typography>
            <Input v-model="fullUpdateForm.nama" :disabled="!canFullEditBooking" class="h-10" />
          </div>

          <div class="grid gap-2">
            <Typography variant="label">No. HP</Typography>
            <Input v-model="fullUpdateForm.no_hp" :disabled="!canFullEditBooking" class="h-10" />
          </div>

          <div class="grid gap-2 md:col-span-2">
            <Typography variant="label">Alamat</Typography>
            <Input v-model="fullUpdateForm.alamat" :disabled="!canFullEditBooking" class="h-10" />
          </div>

          <div class="grid gap-2">
            <Typography variant="label">Kota</Typography>
            <Input v-model="fullUpdateForm.kota" :disabled="!canFullEditBooking" class="h-10" />
          </div>

          <div class="grid gap-2">
            <Typography variant="label">Tanggal Treatment</Typography>
            <Input v-model="fullUpdateForm.tgl_treatment" type="date" :disabled="!canFullEditBooking" class="h-10" />
          </div>

          <div class="grid gap-2">
            <Typography variant="label">Jam Treatment</Typography>
            <Input v-model="fullUpdateForm.jam_treatment" :disabled="!canFullEditBooking" class="h-10" />
          </div>

          <div class="grid gap-2">
            <Typography variant="label">Perawatan Pilihan</Typography>
            <Input v-model="fullUpdateForm.perawatan_pilihan" :disabled="!canFullEditBooking" class="h-10" />
          </div>

          <div class="grid gap-2">
            <Typography variant="label">Aromatherapy</Typography>
            <select
              v-model="fullUpdateForm.aromatherapy_oil"
              :disabled="!canFullEditBooking"
              class="h-10 rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none disabled:opacity-60"
            >
              <option value="JASMINE">Jasmine</option>
              <option value="LAVENDER">Lavender</option>
              <option value="ROSE">Rose</option>
              <option value="SANDALWOOD">Sandalwood</option>
            </select>
          </div>

          <div class="grid gap-2">
            <Typography variant="label">Kondisi Khusus</Typography>
            <Input v-model="fullUpdateForm.kondisi_khusus" :disabled="!canFullEditBooking" class="h-10" />
          </div>

          <div class="grid gap-2">
            <Typography variant="label">Tahu Dari</Typography>
            <Input v-model="fullUpdateForm.tahu_dari" :disabled="!canFullEditBooking" class="h-10" />
          </div>

          <div class="grid gap-2">
            <Typography variant="label">Voucher Code</Typography>
            <Input v-model="fullUpdateForm.voucher_code" :disabled="!canFullEditBooking" class="h-10" />
          </div>

          <div class="grid gap-2 md:col-span-2">
            <Typography variant="label">Notes</Typography>
            <Input v-model="fullUpdateForm.notes" :disabled="!canFullEditBooking" class="h-10" />
          </div>
        </div>

        <div v-if="canFullEditBooking" class="flex justify-end">
          <Button :disabled="isSavingFullUpdate" @click="handleFullUpdateBooking">
            {{ isSavingFullUpdate ? 'Menyimpan...' : 'Save Full Update' }}
          </Button>
        </div>
      </div>

      <div class="rounded-lg border bg-white p-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div><strong>ID Booking:</strong> {{ booking.booking_id }}</div>
        <div><strong>Status:</strong> {{ booking.status }}</div>
        <div><strong>Nama:</strong> {{ booking.nama }}</div>
        <div><strong>No. HP:</strong> {{ booking.no_hp }}</div>
        <div><strong>Kota:</strong> {{ booking.kota }}</div>
        <div><strong>Alamat:</strong> {{ booking.alamat }}</div>
        <div><strong>Tanggal:</strong> {{ booking.tgl_treatment }}</div>
        <div><strong>Jam:</strong> {{ booking.jam_treatment }}</div>
        <div><strong>Layanan:</strong> {{ booking.perawatan_pilihan }}</div>
        <div><strong>Aromatherapy:</strong> {{ booking.aromatherapy_oil }}</div>
        <div class="md:col-span-2"><strong>Kondisi Khusus:</strong> {{ booking.kondisi_khusus || '-' }}</div>
        <div><strong>Tahu dari:</strong> {{ booking.tahu_dari || '-' }}</div>
        <div>
          <strong>Therapist:</strong>
          {{ booking.therapist ? `${booking.therapist.name} (${booking.therapist.username})` : '-' }}
        </div>
        <div><strong>Voucher:</strong> {{ booking.voucher_code || '-' }}</div>
        <div class="md:col-span-2"><strong>Notes:</strong> {{ booking.notes || '-' }}</div>
      </div>
    </div>
  </div>
</template>
