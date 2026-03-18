<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { getTherapistBookings, getTherapistBookingDetail, updateTherapistBookingStatus } from '@/api/booking'
import type { BookingDetail, BookingStatus, TherapistBookingListItem } from '@/types/booking'
import { extractApiErrorMessage } from '@/lib/apiError'

type TabId = 'semua' | 'akan-datang' | 'berlangsung' | 'selesai'

const tabs: { id: TabId; label: string }[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'akan-datang', label: 'Akan Datang' },
  { id: 'berlangsung', label: 'Berlangsung' },
  { id: 'selesai', label: 'Selesai' },
]

const activeTab = ref<TabId>('semua')
const bookings = ref<TherapistBookingListItem[]>([])
const isLoading = ref(false)
const errorMessage = ref('')

const detailModalOpen = ref(false)
const detailBooking = ref<BookingDetail | null>(null)
const detailLoading = ref(false)
const detailError = ref('')
const isUpdatingStatus = ref(false)

const statusToTab: Record<BookingStatus, TabId> = {
  PENDING: 'semua',
  CONFIRMED: 'semua',
  ASSIGNED: 'akan-datang',
  CHECKED_IN: 'berlangsung',
  CHECKED_OUT: 'selesai',
  COMPLETED: 'selesai',
  CANCELLED: 'semua',
}

const filteredBookings = computed(() => {
  const list = bookings.value
  if (activeTab.value === 'semua') return list
  return list.filter((b) => statusToTab[b.status] === activeTab.value)
})

const counts = computed(() => ({
  semua: bookings.value.length,
  'akan-datang': bookings.value.filter((b) => b.status === 'ASSIGNED').length,
  berlangsung: bookings.value.filter((b) => b.status === 'CHECKED_IN').length,
  selesai: bookings.value.filter((b) => b.status === 'CHECKED_OUT' || b.status === 'COMPLETED').length,
}))

function getInitials(nama: string): string {
  const parts = nama.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

function statusLabel(status: BookingStatus): string {
  const map: Record<BookingStatus, string> = {
    PENDING: 'Pending',
    CONFIRMED: 'Terkonfirmasi',
    ASSIGNED: 'Akan Datang',
    CHECKED_IN: 'Berlangsung',
    CHECKED_OUT: 'Selesai',
    COMPLETED: 'Selesai',
    CANCELLED: 'Dibatalkan',
  }
  return map[status] ?? status
}

function formatJam(jam: string): string {
  if (!jam) return '—'
  if (jam.length >= 5) return jam.slice(0, 5)
  return jam
}

async function fetchBookings() {
  isLoading.value = true
  errorMessage.value = ''
  try {
    const { data } = await getTherapistBookings()
    bookings.value = Array.isArray(data) ? data : []
  } catch {
    errorMessage.value = 'Gagal memuat sesi Anda.'
    bookings.value = []
  } finally {
    isLoading.value = false
  }
}

async function openDetail(bookingId: string) {
  detailModalOpen.value = true
  detailBooking.value = null
  detailError.value = ''
  detailLoading.value = true
  try {
    const { data } = await getTherapistBookingDetail(bookingId)
    detailBooking.value = data
  } catch (e: any) {
    if (e?.response?.status === 403) detailError.value = 'Anda tidak memiliki akses ke sesi ini.'
    else detailError.value = 'Gagal memuat detail sesi.'
  } finally {
    detailLoading.value = false
  }
}

function closeDetail() {
  detailModalOpen.value = false
  detailBooking.value = null
}

async function handleCheckIn() {
  if (!detailBooking.value) return
  isUpdatingStatus.value = true
  try {
    const { data } = await updateTherapistBookingStatus(detailBooking.value.booking_id, 'CHECKED_IN')
    detailBooking.value = { ...detailBooking.value, status: data.data.status }
    const b = bookings.value.find((x) => x.booking_id === detailBooking.value!.booking_id)
    if (b) b.status = data.data.status
  } catch (e: any) {
    detailError.value = extractApiErrorMessage(e, 'Gagal check in.')
  } finally {
    isUpdatingStatus.value = false
  }
}

async function handleCheckOut() {
  if (!detailBooking.value) return
  isUpdatingStatus.value = true
  try {
    const { data } = await updateTherapistBookingStatus(detailBooking.value.booking_id, 'CHECKED_OUT')
    detailBooking.value = { ...detailBooking.value, status: data.data.status }
    const b = bookings.value.find((x) => x.booking_id === detailBooking.value!.booking_id)
    if (b) b.status = data.data.status
  } catch (e: any) {
    detailError.value = extractApiErrorMessage(e, 'Gagal check out.')
  } finally {
    isUpdatingStatus.value = false
  }
}

const canCheckIn = computed(() => detailBooking.value?.status === 'ASSIGNED')
const canCheckOut = computed(() => detailBooking.value?.status === 'CHECKED_IN')

onMounted(fetchBookings)
</script>

<template>
  <div class="p-8 max-w-5xl space-y-6">
    <div>
      <Typography variant="h4">Sesi Saya</Typography>
      <Typography variant="b3" color="text-grey-500" class="mt-1">
        Lihat dan kelola sesi yang dijadwalkan untuk Anda.
      </Typography>
    </div>

    <div v-if="errorMessage" class="rounded-lg bg-red-50 px-4 py-3">
      <Typography variant="b3" color="text-red-600">{{ errorMessage }}</Typography>
    </div>

    <!-- Tabs -->
    <div class="flex flex-wrap gap-2 border-b border-grey-200 pb-2">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        class="rounded-md px-4 py-2 text-sm font-medium transition-colors"
        :class="
          activeTab === tab.id
            ? 'bg-primary-100 text-primary-700'
            : 'text-grey-600 hover:bg-grey-100'
        "
        @click="activeTab = tab.id"
      >
        {{ tab.label }}
        <span class="ml-1.5 text-grey-500">({{ counts[tab.id] }})</span>
      </button>
    </div>

    <div v-if="isLoading" class="py-12 text-center">
      <Typography variant="b1" color="text-grey-400">Memuat sesi...</Typography>
    </div>

    <div v-else-if="filteredBookings.length === 0" class="rounded-lg border border-grey-200 bg-grey-50 py-12 text-center">
      <Typography variant="b2" color="text-grey-500">
        {{ activeTab === 'semua' ? 'Belum ada sesi yang diassign ke Anda.' : `Tidak ada sesi dengan filter "${tabs.find((t) => t.id === activeTab)?.label}".` }}
      </Typography>
    </div>

    <div v-else class="grid gap-4 sm:grid-cols-1 lg:grid-cols-2">
      <button
        v-for="booking in filteredBookings"
        :key="booking.booking_id"
        type="button"
        class="flex flex-col gap-3 rounded-xl border border-grey-200 bg-white p-4 text-left shadow-xs transition-shadow hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary-500"
        @click="openDetail(booking.booking_id)"
      >
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-3">
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-100 text-sm font-medium text-primary-700"
            >
              {{ getInitials(booking.nama) }}
            </div>
            <div>
              <Typography variant="s2">{{ booking.nama }}</Typography>
              <Typography variant="c1" color="text-grey-500">{{ booking.perawatan_pilihan }}</Typography>
            </div>
          </div>
          <span
            class="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium"
            :class="{
              'bg-amber-100 text-amber-800': booking.status === 'ASSIGNED',
              'bg-green-100 text-green-800': booking.status === 'CHECKED_IN',
              'bg-grey-100 text-grey-700': booking.status === 'CHECKED_OUT' || booking.status === 'COMPLETED',
            }"
          >
            {{ statusLabel(booking.status) }}
          </span>
        </div>
        <div class="flex flex-wrap gap-x-4 gap-y-1 text-sm text-grey-600">
          <span>{{ booking.jadwal }}</span>
          <span>{{ booking.alamat || 'Home Visit' }}</span>
        </div>
        <p v-if="booking.kondisi_khusus" class="text-sm text-grey-600 line-clamp-2">
          {{ booking.kondisi_khusus }}
        </p>
        <Typography variant="c1" color="text-grey-400">ID: {{ booking.booking_id }}</Typography>
      </button>
    </div>

    <!-- Detail modal -->
    <Teleport to="body">
      <div
        v-if="detailModalOpen"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        @click.self="closeDetail"
      >
        <div
          class="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white shadow-lg"
          role="dialog"
          aria-labelledby="detail-sesi-title"
        >
          <div class="sticky top-0 flex items-center justify-between border-b border-grey-200 bg-white px-6 py-4">
            <h2 id="detail-sesi-title" class="text-lg font-semibold">Detail Sesi</h2>
            <button
              type="button"
              class="rounded p-1 text-grey-500 hover:bg-grey-100 hover:text-grey-700"
              aria-label="Tutup"
              @click="closeDetail"
            >
              <svg class="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"> <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /> </svg>
            </button>
          </div>

          <div class="p-6 space-y-4">
            <div v-if="detailLoading" class="py-8 text-center">
              <Typography variant="b2" color="text-grey-500">Memuat detail...</Typography>
            </div>

            <div v-else-if="detailError" class="rounded-lg bg-red-50 px-4 py-3">
              <Typography variant="b3" color="text-red-600">{{ detailError }}</Typography>
            </div>

            <template v-else-if="detailBooking">
              <div class="flex items-center gap-2">
                <span
                  class="rounded-full px-2.5 py-0.5 text-xs font-medium"
                  :class="{
                    'bg-amber-100 text-amber-800': detailBooking.status === 'ASSIGNED',
                    'bg-green-100 text-green-800': detailBooking.status === 'CHECKED_IN',
                    'bg-grey-100 text-grey-700': detailBooking.status === 'CHECKED_OUT' || detailBooking.status === 'COMPLETED',
                  }"
                >
                  {{ statusLabel(detailBooking.status) }}
                </span>
              </div>
              <Typography variant="c1" color="text-grey-500">ID: {{ detailBooking.booking_id }}</Typography>

              <dl class="grid gap-2 text-sm">
                <div>
                  <dt class="font-medium text-grey-500">NAMA KLIEN</dt>
                  <dd>{{ detailBooking.nama }}</dd>
                </div>
                <div>
                  <dt class="font-medium text-grey-500">JENIS LAYANAN</dt>
                  <dd>{{ detailBooking.perawatan_pilihan }}</dd>
                </div>
                <div>
                  <dt class="font-medium text-grey-500">TANGGAL & WAKTU</dt>
                  <dd>{{ detailBooking.tgl_treatment }} · {{ formatJam(detailBooking.jam_treatment) }}</dd>
                </div>
                <div>
                  <dt class="font-medium text-grey-500">LOKASI</dt>
                  <dd>{{ detailBooking.alamat || 'Home Visit' }}</dd>
                </div>
                <div v-if="detailBooking.kondisi_khusus">
                  <dt class="font-medium text-grey-500">CATATAN KLIEN</dt>
                  <dd>{{ detailBooking.kondisi_khusus }}</dd>
                </div>
              </dl>

              <!-- Check in / Check out area -->
              <div class="rounded-lg border border-grey-200 bg-grey-50 p-4">
                <template v-if="detailBooking.status === 'ASSIGNED'">
                  <Typography variant="b3" color="text-grey-600">Sesi siap untuk dimulai.</Typography>
                  <Button
                    class="mt-3 w-full sm:w-auto"
                    :disabled="isUpdatingStatus"
                    @click="handleCheckIn"
                  >
                    {{ isUpdatingStatus ? 'Menyimpan...' : 'Check In' }}
                  </Button>
                </template>
                <template v-else-if="detailBooking.status === 'CHECKED_IN'">
                  <Typography variant="b3" color="text-grey-600">Sesi sedang berlangsung.</Typography>
                  <Button
                    class="mt-3 w-full sm:w-auto bg-green-600 hover:bg-green-700"
                    :disabled="isUpdatingStatus"
                    @click="handleCheckOut"
                  >
                    {{ isUpdatingStatus ? 'Menyimpan...' : 'Check Out' }}
                  </Button>
                </template>
                <template v-else-if="detailBooking.status === 'CHECKED_OUT' || detailBooking.status === 'COMPLETED'">
                  <Typography variant="b3" color="text-grey-600">Sesi ini telah selesai.</Typography>
                </template>
              </div>
            </template>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
