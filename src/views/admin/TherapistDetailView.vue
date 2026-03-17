<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type { Therapist } from '@/types/therapist'
import type { TherapistBookingListItem } from '@/types/booking'
import { geocodeTherapistById, getTherapistById } from '@/api/therapists'
import { getAdminTherapistBookings } from '@/api/booking'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import TimetableTerapis from '@/components/therapists/TimetableTerapis.vue'
import { extractApiErrorMessage } from '@/lib/apiError'

const route = useRoute()
const router = useRouter()

const therapist = ref<Therapist | null>(null)
const assignedBookings = ref<TherapistBookingListItem[]>([])
const isLoading = ref(true)
const isGeocoding = ref(false)
const errorMessage = ref('')
const actionSuccessMessage = ref('')
const actionErrorMessage = ref('')
const hasAssignedBookings = computed(() => assignedBookings.value.length > 0)

const id = Number(route.params.id)

async function fetchTherapist() {
  try {
    const { data } = await getTherapistById(id)
    therapist.value = data
  } catch {
    errorMessage.value = 'Gagal memuat detail terapis.'
  }
}

async function fetchAssignedBookings() {
  if (!therapist.value) return
  try {
    const { data } = await getAdminTherapistBookings(therapist.value.id)
    assignedBookings.value = data
  } catch {
    // diam saja; kalau gagal kita tampilkan pesan simple di UI
    assignedBookings.value = []
  }
}

onMounted(async () => {
  try {
    await fetchTherapist()
    if (therapist.value) {
      await fetchAssignedBookings()
    }
  } finally {
    isLoading.value = false
  }
})

async function handleGeocodeUlang() {
  if (!therapist.value) return

  actionSuccessMessage.value = ''
  actionErrorMessage.value = ''
  isGeocoding.value = true

  try {
    const { data } = await geocodeTherapistById(id)
    therapist.value = data
    actionSuccessMessage.value = 'Koordinat terapis berhasil diperbarui.'
  } catch (error: any) {
    actionErrorMessage.value = extractApiErrorMessage(error, 'Gagal geocode ulang terapis.')
  } finally {
    isGeocoding.value = false
  }
}

function goBack() {
  router.push({ name: 'admin-therapists' })
}

function goEdit() {
  router.push({ name: 'admin-therapists-edit', params: { id } })
}
</script>

<template>
  <div class="p-8 max-w-3xl space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <Typography variant="h4">Detail Terapis</Typography>
        <Typography variant="b3" color="text-grey-500" class="mt-1">
          Informasi lengkap terapis.
        </Typography>
      </div>
      <div class="flex gap-2">
        <Button variant="outline" @click="goBack">Kembali</Button>
        <Button variant="default" @click="goEdit">Edit</Button>
      </div>
    </div>

    <div v-if="isLoading" class="py-12 text-center">
      <Typography variant="b1" color="text-grey-400">
        Memuat data terapis...
      </Typography>
    </div>

    <div v-else-if="errorMessage" class="py-12 text-center">
      <Typography variant="b1" color="text-red-500">
        {{ errorMessage }}
      </Typography>
    </div>

    <div v-else-if="therapist" class="bg-white border rounded-lg p-6 space-y-4">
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

      <div class="flex justify-end">
        <Button type="button" variant="outline" :disabled="isGeocoding" @click="handleGeocodeUlang">
          {{ isGeocoding ? 'Memproses...' : 'Geocode Ulang' }}
        </Button>
      </div>

      <div>
        <Typography variant="label" color="text-grey-500">Nama Lengkap</Typography>
        <Typography variant="b2">{{ therapist.name }}</Typography>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Typography variant="label" color="text-grey-500">Username</Typography>
          <Typography variant="b2">{{ therapist.username || '—' }}</Typography>
        </div>
        <div>
          <Typography variant="label" color="text-grey-500">Email</Typography>
          <Typography variant="b2">{{ therapist.email }}</Typography>
        </div>
        <div>
          <Typography variant="label" color="text-grey-500">No. HP</Typography>
          <Typography variant="b2">{{ therapist.no_hp || '—' }}</Typography>
        </div>
        <div>
          <Typography variant="label" color="text-grey-500">Nomor Lisensi</Typography>
          <Typography variant="b2">
            {{ therapist.license_number || '—' }}
          </Typography>
        </div>
        <div>
          <Typography variant="label" color="text-grey-500">Spesialisasi</Typography>
          <Typography variant="b2">{{ therapist.specialization || '—' }}</Typography>
        </div>
        <div class="md:col-span-2">
          <Typography variant="label" color="text-grey-500">Alamat</Typography>
          <Typography variant="b2">{{ therapist.address || '—' }}</Typography>
        </div>
        <div>
          <Typography variant="label" color="text-grey-500">Tahun Pengalaman</Typography>
          <Typography variant="b2">{{ therapist.years_experience ?? '—' }}</Typography>
        </div>
        <div>
          <Typography variant="label" color="text-grey-500">Tarif Konsultasi (Rp)</Typography>
          <Typography variant="b2">
            {{ therapist.consultation_rate != null ? therapist.consultation_rate.toLocaleString('id-ID') : '—' }}
          </Typography>
        </div>
        <div>
          <Typography variant="label" color="text-grey-500">Status</Typography>
          <Typography variant="b2">{{ therapist.is_active ? 'Aktif' : 'Nonaktif' }}</Typography>
        </div>
      </div>

      <div v-if="therapist.bio" class="pt-2">
        <Typography variant="label" color="text-grey-500">Bio Singkat</Typography>
        <Typography variant="b2" class="mt-1 whitespace-pre-wrap">{{ therapist.bio }}</Typography>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t">
        <div>
          <Typography variant="label" color="text-grey-500">Dibuat</Typography>
          <Typography variant="b2">{{ therapist.created_at || '—' }}</Typography>
        </div>
        <div>
          <Typography variant="label" color="text-grey-500">Diperbarui</Typography>
          <Typography variant="b2">{{ therapist.updated_at || '—' }}</Typography>
        </div>
      </div>

      <!-- Bookings assigned to this therapist -->
      <div class="pt-4 border-t space-y-2">
        <Typography variant="h5">Booking yang Di-assign</Typography>
        <Typography v-if="!hasAssignedBookings" variant="b3" color="text-grey-500">
          Belum ada booking yang di-assign ke terapis ini.
        </Typography>
        <div v-else class="space-y-2">
          <div
            v-for="booking in assignedBookings"
            :key="booking.booking_id"
            class="flex items-center justify-between rounded-lg border border-grey-200 px-3 py-2 text-sm"
          >
            <div>
              <div class="font-medium text-grey-900">
                {{ booking.nama }} — {{ booking.perawatan_pilihan }}
              </div>
              <div class="text-xs text-grey-600">
                {{ booking.jadwal }} · {{ booking.status.replace(/_/g, ' ') }}
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              @click="router.push({ name: 'admin-bookings-detail', params: { bookingId: booking.booking_id } })"
            >
              Lihat Booking
            </Button>
          </div>
        </div>
      </div>
    </div>

    <TimetableTerapis v-if="therapist" :therapist-id="therapist.id" />
  </div>
</template>

