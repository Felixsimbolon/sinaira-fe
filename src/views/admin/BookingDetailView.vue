<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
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
  geocodeBookingById,
  getAdminBookingDetail,
  getBookingChangeLogs,
  getTherapistsByDistance,
  updateAdminBookingFull,
  updateAdminBookingStatus,
  updateTherapistBookingStatus,
} from '@/api/booking'
import { useAuthStore } from '@/stores/auth'
import { extractApiErrorMessage } from '@/lib/apiError'
import { canAssignTherapist, getAllowedStatusTransitions, isAdminLikeRole } from '@/lib/bookingTransitions'
import { formatChangeDateTime, formatChangeValue } from '@/lib/bookingChangeLogs'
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

const nearbyTherapists = ref<TherapistDistanceItem[]>([])
const isLoadingNearbyTherapists = ref(false)
const isAssignModalOpen = ref(false)
const therapistIdToAssign = ref('')
const isAssigningTherapist = ref(false)

const isSavingFullUpdate = ref(false)
const isGeocoding = ref(false)
const isLoadingChangeLogs = ref(false)
const changeLogsError = ref('')
const bookingChangeLogs = ref<BookingChangeLogItem[]>([])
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

async function handleGeocode() {
  if (!canFullEditBooking.value || !booking.value) return

  resetActionMessages()

  if (!fullUpdateForm.alamat.trim() || !fullUpdateForm.kota?.trim()) {
    actionErrorMessage.value = 'Alamat dan kota wajib diisi sebelum cari koordinat.'
    return
  }

  isGeocoding.value = true
  try {
    const { data } = await geocodeBookingById(booking.value.booking_id)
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
    await fetchDetail()
    actionSuccessMessage.value = data.message || 'Therapist berhasil di-assign.'
    isAssignModalOpen.value = false
  } catch (error: any) {
    actionErrorMessage.value = extractApiErrorMessage(error, 'Gagal assign therapist ke booking.')
  } finally {
    isAssigningTherapist.value = false
  }
}

onMounted(async () => {
  await fetchDetail()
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

        <div v-if="canShowAssignTherapistAction" class="flex justify-start">
          <Button type="button" variant="outline" @click="openAssignTherapistModal">
            {{ assignActionLabel }}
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
            <Typography variant="label">Kelurahan</Typography>
            <Input v-model="fullUpdateForm.kelurahan" :disabled="!canFullEditBooking" class="h-10" />
          </div>

          <div class="grid gap-2">
            <Typography variant="label">Kecamatan</Typography>
            <Input v-model="fullUpdateForm.kecamatan" :disabled="!canFullEditBooking" class="h-10" />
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

          <div class="grid gap-2">
            <Typography variant="label">Latitude</Typography>
            <Input
              v-model="fullUpdateForm.latitude"
              type="number"
              step="any"
              :disabled="!canFullEditBooking"
              class="h-10"
            />
          </div>

          <div class="grid gap-2">
            <Typography variant="label">Longitude</Typography>
            <Input
              v-model="fullUpdateForm.longitude"
              type="number"
              step="any"
              :disabled="!canFullEditBooking"
              class="h-10"
            />
          </div>
        </div>

        <div v-if="canFullEditBooking" class="flex items-center justify-end gap-3">
          <Button type="button" variant="outline" :disabled="isGeocoding" @click="handleGeocode">
            {{ isGeocoding ? 'Mencari...' : 'Cari Koordinat' }}
          </Button>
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
        <div><strong>Kecamatan:</strong> {{ booking.kecamatan || '-' }}</div>
        <div><strong>Kelurahan:</strong> {{ booking.kelurahan || '-' }}</div>
        <div><strong>Alamat:</strong> {{ booking.alamat }}</div>
        <div><strong>Latitude:</strong> {{ booking.latitude ?? '-' }}</div>
        <div><strong>Longitude:</strong> {{ booking.longitude ?? '-' }}</div>
        <div><strong>Tanggal:</strong> {{ booking.tgl_treatment }}</div>
        <div><strong>Jam:</strong> {{ booking.jam_treatment }}</div>
        <div><strong>Layanan:</strong> {{ booking.perawatan_pilihan }}</div>
        <div><strong>Aromatherapy:</strong> {{ booking.aromatherapy_oil }}</div>
        <div class="md:col-span-2"><strong>Kondisi Khusus:</strong> {{ booking.kondisi_khusus || '-' }}</div>
        <div><strong>Tahu dari:</strong> {{ booking.tahu_dari || '-' }}</div>
        <div>
          <strong>Therapist:</strong>

      <div v-if="isAdminRole" class="rounded-lg border bg-white p-6 space-y-4">
        <div class="flex items-center justify-between gap-3">
          <Typography variant="h5">Riwayat Perubahan</Typography>
          <Button variant="outline" size="sm" :disabled="isLoadingChangeLogs" @click="fetchChangeLogs">
            {{ isLoadingChangeLogs ? 'Memuat...' : 'Muat Ulang' }}
          </Button>
        </div>

        <div v-if="isLoadingChangeLogs" class="rounded-lg border border-grey-200 bg-grey-50 px-4 py-3">
          <Typography variant="b3" color="text-grey-500">Memuat riwayat perubahan...</Typography>
        </div>

        <div v-else-if="changeLogsError" class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 space-y-2">
          <Typography variant="b3" color="text-red-600">{{ changeLogsError }}</Typography>
          <Button variant="outline" size="sm" @click="fetchChangeLogs">Coba Lagi</Button>
        </div>

        <div v-else-if="!bookingChangeLogs.length" class="rounded-lg border border-grey-200 bg-grey-50 px-4 py-3">
          <Typography variant="b3" color="text-grey-500">Belum ada riwayat perubahan.</Typography>
        </div>

        <div v-else class="overflow-x-auto rounded-lg border border-grey-200">
          <table class="min-w-full divide-y divide-grey-200 text-sm">
            <thead class="bg-grey-50">
              <tr>
                <th class="px-3 py-2 text-left font-medium text-grey-600">Waktu</th>
                <th class="px-3 py-2 text-left font-medium text-grey-600">Field</th>
                <th class="px-3 py-2 text-left font-medium text-grey-600">Nilai Lama</th>
                <th class="px-3 py-2 text-left font-medium text-grey-600">Nilai Baru</th>
                <th class="px-3 py-2 text-left font-medium text-grey-600">Diubah Oleh</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-grey-100 bg-white">
              <tr v-for="item in bookingChangeLogs" :key="item.id">
                <td class="px-3 py-2">{{ formatChangeDateTime(item.changed_at) }}</td>
                <td class="px-3 py-2">{{ item.field_name }}</td>
                <td class="px-3 py-2">{{ formatChangeValue(item.old_value) }}</td>
                <td class="px-3 py-2">{{ formatChangeValue(item.new_value) }}</td>
                <td class="px-3 py-2">{{ item.changed_by?.name || item.changed_by?.username || '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
          {{ booking.therapist ? `${booking.therapist.name} (${booking.therapist.username})` : '-' }}
        </div>
        <div><strong>Voucher:</strong> {{ booking.voucher_code || '-' }}</div>
        <div class="md:col-span-2"><strong>Notes:</strong> {{ booking.notes || '-' }}</div>
      </div>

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

            <div v-else class="max-h-[320px] space-y-2 overflow-y-auto pr-1">
              <label
                v-for="therapist in nearbyTherapists"
                :key="therapist.id"
                class="flex cursor-pointer items-start justify-between rounded-lg border border-grey-200 p-3 transition hover:border-primary-300"
              >
                <div class="space-y-1">
                  <div class="text-sm font-semibold text-grey-900">{{ therapist.name }}</div>
                  <div class="text-xs text-grey-600">@{{ therapist.username }}</div>
                  <div class="text-xs text-grey-500">
                    {{ therapist.kelurahan || '-' }}, {{ therapist.kecamatan || '-' }}, {{ therapist.kota || '-' }}
                  </div>
                </div>
                <div class="flex items-center gap-3">
                  <div class="text-xs font-medium text-primary-700">{{ therapist.distance_km.toFixed(2) }} km</div>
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
    </div>
  </div>
</template>
