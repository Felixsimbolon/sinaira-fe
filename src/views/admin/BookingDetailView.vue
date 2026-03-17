<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import {
  assignTherapistToBooking,
  getAdminBookingDetail,
  updateAdminBookingStatus,
  updateTherapistBookingStatus,
} from '@/api/booking'
import { getTherapists } from '@/api/therapists'
import { useAuthStore } from '@/stores/auth'
import { extractApiErrorMessage } from '@/lib/apiError'
import { canAssignTherapist, getAllowedStatusTransitions, isAdminLikeRole } from '@/lib/bookingTransitions'
import type { BookingDetail, BookingStatus } from '@/types/booking'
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

const isAdminRole = computed(() => isAdminLikeRole(authStore.currentRole))
const isAssignedToCurrentTherapist = computed(() => {
  if (!booking.value || authStore.currentRole !== 'THERAPIST') return false
  return booking.value.therapist?.id === authStore.user?.id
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

async function fetchDetail() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const bookingId = String(route.params.bookingId)
    const { data } = await getAdminBookingDetail(bookingId)
    booking.value = data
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
        <Typography variant="h6">Aksi Booking</Typography>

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
            {{ isAssigningTherapist ? 'Menyimpan...' : 'Assign Therapist' }}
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
