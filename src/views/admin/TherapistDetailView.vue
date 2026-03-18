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
    const geocodeResponse = await geocodeTherapistById(id)
    const { data: latestTherapist } = await getTherapistById(id)
    therapist.value = latestTherapist
    actionSuccessMessage.value = geocodeResponse.data.message || 'Koordinat terapis berhasil diperbarui.'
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
  <div class="p-6 md:p-8">
    <!-- ── Header ──────────────────────────────────────────────── -->
    <div class="mb-6 flex items-start justify-between gap-4">
      <div class="flex items-start gap-3">
        <button
          class="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-grey-100 transition-colors"
          @click="goBack"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-grey-600" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clip-rule="evenodd" /></svg>
        </button>
        <div>
          <h1 class="text-xl font-bold text-grey-900">Detail Terapis</h1>
          <p class="mt-0.5 text-sm text-grey-500">Informasi lengkap terapis.</p>
        </div>
      </div>
      <div class="flex gap-2">
        <Button variant="outline" @click="goBack">Kembali</Button>
        <Button variant="default" @click="goEdit">Edit</Button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="isLoading" class="py-20 text-center">
      <Typography variant="b1" color="text-grey-400">Memuat data terapis...</Typography>
    </div>

    <!-- Error -->
    <div v-else-if="errorMessage" class="py-20 text-center">
      <Typography variant="b1" color="text-red-500">{{ errorMessage }}</Typography>
    </div>

    <template v-else-if="therapist">
      <!-- ── Alerts ──────────────────────────────────────────── -->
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

      <!-- ── Two-column layout ───────────────────────────────── -->
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">

        <!-- ════ LEFT COLUMN ════ -->
        <div class="space-y-6">

          <!-- ── Profil Terapis ─────────────────────────────── -->
          <div class="rounded-xl border bg-white p-5 space-y-5">
            <div class="flex items-center gap-4">
              <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-base font-bold text-emerald-700">
                {{ therapist.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase() }}
              </span>
              <div>
                <h2 class="text-lg font-bold text-grey-900">{{ therapist.name }}</h2>
                <p class="text-sm text-grey-500">@{{ therapist.username || '—' }}</p>
              </div>
              <span
                class="ml-auto inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold"
                :class="therapist.is_active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-grey-100 text-grey-500 border-grey-200'"
              >
                {{ therapist.is_active ? 'Aktif' : 'Nonaktif' }}
              </span>
            </div>

            <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <p class="text-[11px] uppercase tracking-wide text-grey-400">Email</p>
                <p class="text-sm font-medium text-grey-900">{{ therapist.email }}</p>
              </div>
              <div>
                <p class="text-[11px] uppercase tracking-wide text-grey-400">No. HP</p>
                <p class="text-sm font-medium text-grey-900">{{ therapist.no_hp || '—' }}</p>
              </div>
              <div>
                <p class="text-[11px] uppercase tracking-wide text-grey-400">Nomor Lisensi</p>
                <p class="text-sm font-medium text-grey-900">{{ therapist.license_number || '—' }}</p>
              </div>
              <div>
                <p class="text-[11px] uppercase tracking-wide text-grey-400">Spesialisasi</p>
                <p class="text-sm font-medium text-grey-900">{{ therapist.specialization || '—' }}</p>
              </div>
              <div>
                <p class="text-[11px] uppercase tracking-wide text-grey-400">Tahun Pengalaman</p>
                <p class="text-sm font-medium text-grey-900">{{ therapist.years_experience ?? '—' }}</p>
              </div>
              <div>
                <p class="text-[11px] uppercase tracking-wide text-grey-400">Tarif Konsultasi</p>
                <p class="text-sm font-medium text-grey-900">
                  {{ therapist.consultation_rate != null ? 'Rp ' + therapist.consultation_rate.toLocaleString('id-ID') : '—' }}
                </p>
              </div>
            </div>

            <div v-if="therapist.bio" class="border-t border-grey-100 pt-4">
              <p class="text-[11px] uppercase tracking-wide text-grey-400">Bio</p>
              <p class="mt-1 text-sm text-grey-800 whitespace-pre-wrap">{{ therapist.bio }}</p>
            </div>
          </div>

          <!-- ── Booking yang Di-assign ────────────────────── -->
          <div class="rounded-xl border bg-white p-5 space-y-4">
            <h2 class="text-xs font-semibold uppercase tracking-wider text-grey-500">Booking yang Di-assign</h2>

            <p v-if="!hasAssignedBookings" class="text-sm text-grey-400">
              Belum ada booking yang di-assign ke terapis ini.
            </p>
            <div v-else class="space-y-2">
              <div
                v-for="booking in assignedBookings"
                :key="booking.booking_id"
                class="flex items-center justify-between rounded-lg border border-grey-200 px-3 py-2.5 text-sm hover:bg-grey-50 transition-colors"
              >
                <div>
                  <div class="font-medium text-grey-900">
                    {{ booking.nama }} — {{ booking.perawatan_pilihan }}
                  </div>
                  <div class="text-xs text-grey-500">
                    {{ booking.jadwal }} · {{ booking.status.replace(/_/g, ' ') }}
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  @click="router.push({ name: 'admin-bookings-detail', params: { bookingId: booking.booking_id } })"
                >
                  Lihat
                </Button>
              </div>
            </div>
          </div>

          <!-- ── Timetable ─────────────────────────────────── -->
          <TimetableTerapis v-if="therapist" :therapist-id="therapist.id" />
        </div>

        <!-- ════ RIGHT COLUMN ════ -->
        <div class="space-y-6">

          <!-- ── Lokasi & Geocode ──────────────────────────── -->
          <div class="rounded-xl border bg-white p-5 space-y-5">
            <div class="flex items-center justify-between">
              <h2 class="text-xs font-semibold uppercase tracking-wider text-grey-500">Lokasi & Geocode</h2>
              <Button type="button" variant="outline" size="sm" :disabled="isGeocoding" @click="handleGeocodeUlang">
                {{ isGeocoding ? 'Memproses...' : 'Geocode Ulang' }}
              </Button>
            </div>

            <div class="space-y-4">
              <div>
                <p class="text-[11px] uppercase tracking-wide text-grey-400">Alamat</p>
                <p class="text-sm text-grey-900">{{ therapist.alamat || therapist.address || '—' }}</p>
              </div>
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <p class="text-[11px] uppercase tracking-wide text-grey-400">Kelurahan</p>
                  <p class="text-sm text-grey-900">{{ therapist.kelurahan || '—' }}</p>
                </div>
                <div>
                  <p class="text-[11px] uppercase tracking-wide text-grey-400">Kecamatan</p>
                  <p class="text-sm text-grey-900">{{ therapist.kecamatan || '—' }}</p>
                </div>
              </div>
              <div>
                <p class="text-[11px] uppercase tracking-wide text-grey-400">Kota</p>
                <p class="text-sm text-grey-900">{{ therapist.kota || '—' }}</p>
              </div>
              <div class="border-t border-grey-100 pt-4 grid grid-cols-2 gap-4">
                <div>
                  <p class="text-[11px] uppercase tracking-wide text-grey-400">Latitude</p>
                  <p class="text-sm font-mono text-grey-900">{{ therapist.latitude ?? '—' }}</p>
                </div>
                <div>
                  <p class="text-[11px] uppercase tracking-wide text-grey-400">Longitude</p>
                  <p class="text-sm font-mono text-grey-900">{{ therapist.longitude ?? '—' }}</p>
                </div>
              </div>
            </div>
          </div>

          <!-- ── Info Tambahan ─────────────────────────────── -->
          <div class="rounded-xl border bg-white p-5 space-y-3">
            <h2 class="text-xs font-semibold uppercase tracking-wider text-grey-500">Info Tambahan</h2>
            <div class="space-y-2 text-sm">
              <div class="flex justify-between">
                <span class="text-grey-500">Dibuat</span>
                <span class="font-medium text-grey-800">{{ therapist.created_at ? new Date(therapist.created_at).toLocaleDateString('id-ID') : '—' }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-grey-500">Terakhir update</span>
                <span class="font-medium text-grey-800">{{ therapist.updated_at ? new Date(therapist.updated_at).toLocaleDateString('id-ID') : '—' }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

