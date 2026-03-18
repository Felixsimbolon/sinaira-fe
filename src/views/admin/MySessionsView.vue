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
  PAID: 'semua',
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
  if (parts.length === 1) return (parts[0]?.[0] ?? '?').toUpperCase()
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase()
}

function statusLabel(status: BookingStatus): string {
  const map: Record<BookingStatus, string> = {
    PENDING: 'Pending',
    CONFIRMED: 'Terkonfirmasi',
    PAID: 'Dibayar',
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

function formatCurrency(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return 'Rp 0'
  const n = typeof value === 'number' ? value : Number(value)
  if (Number.isNaN(n)) return 'Rp 0'
  return n.toLocaleString('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 })
}

function statusBadgeClass(status: BookingStatus): string {
  const map: Record<string, string> = {
    ASSIGNED: 'bg-amber-50 text-amber-700 border-amber-200',
    CHECKED_IN: 'bg-sky-50 text-sky-700 border-sky-200',
    CHECKED_OUT: 'bg-purple-50 text-purple-700 border-purple-200',
    COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    CANCELLED: 'bg-rose-50 text-rose-700 border-rose-200',
  }
  return map[status] || 'bg-grey-50 text-grey-700 border-grey-200'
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
  <div class="p-8 space-y-6">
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
          class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-lg"
          role="dialog"
          aria-labelledby="detail-sesi-title"
        >
          <!-- Header -->
          <div class="sticky top-0 z-10 flex items-center justify-between border-b border-grey-200 bg-white px-6 py-4">
            <div class="flex items-center gap-3">
              <h2 id="detail-sesi-title" class="text-lg font-bold text-grey-900">Detail Sesi</h2>
              <span
                v-if="detailBooking"
                class="inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold"
                :class="statusBadgeClass(detailBooking.status)"
              >
                {{ statusLabel(detailBooking.status) }}
              </span>
            </div>
            <button
              type="button"
              class="rounded-full p-1.5 text-grey-400 hover:bg-grey-100 hover:text-grey-700 transition-colors"
              aria-label="Tutup"
              @click="closeDetail"
            >
              <svg class="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>

          <div class="p-6 space-y-5">
            <!-- Loading -->
            <div v-if="detailLoading" class="py-12 text-center">
              <Typography variant="b2" color="text-grey-400">Memuat detail sesi...</Typography>
            </div>

            <!-- Error -->
            <div v-else-if="detailError" class="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
              <Typography variant="b3" color="text-red-600">{{ detailError }}</Typography>
            </div>

            <template v-else-if="detailBooking">
              <!-- Check in / Check out action (TOP) -->
              <div class="rounded-xl border bg-grey-50 p-4 space-y-3">
                <template v-if="detailBooking.status === 'ASSIGNED'">
                  <div class="flex items-center gap-2">
                    <span class="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <p class="text-sm font-medium text-grey-700">Sesi siap untuk dimulai</p>
                  </div>
                  <Button
                    class="w-full"
                    :disabled="isUpdatingStatus"
                    @click="handleCheckIn"
                  >
                    {{ isUpdatingStatus ? 'Memproses...' : 'Check In — Mulai Sesi' }}
                  </Button>
                </template>
                <template v-else-if="detailBooking.status === 'CHECKED_IN'">
                  <div class="flex items-center gap-2">
                    <span class="h-2.5 w-2.5 animate-pulse rounded-full bg-sky-500" />
                    <p class="text-sm font-medium text-grey-700">Sesi sedang berlangsung</p>
                  </div>
                  <Button
                    class="w-full bg-emerald-600 hover:bg-emerald-700"
                    :disabled="isUpdatingStatus"
                    @click="handleCheckOut"
                  >
                    {{ isUpdatingStatus ? 'Memproses...' : 'Check Out — Selesaikan Sesi' }}
                  </Button>
                </template>
                <template v-else-if="detailBooking.status === 'CHECKED_OUT' || detailBooking.status === 'COMPLETED'">
                  <div class="flex items-center gap-2">
                    <span class="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    <p class="text-sm font-medium text-grey-700">Sesi telah selesai</p>
                  </div>
                </template>
              </div>

              <!-- Informasi Pelanggan -->
              <div class="space-y-3">
                <h3 class="text-xs font-semibold uppercase tracking-wider text-grey-400">Informasi Pelanggan</h3>
                <div class="flex items-center gap-3">
                  <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-200 text-sm font-bold text-primary-700">
                    {{ getInitials(detailBooking.nama) }}
                  </span>
                  <div>
                    <p class="text-sm font-semibold text-grey-900">{{ detailBooking.nama }}</p>
                    <p class="text-xs text-grey-500">{{ detailBooking.no_hp }}</p>
                  </div>
                </div>
              </div>

              <!-- Lokasi -->
              <div class="space-y-2">
                <h3 class="text-xs font-semibold uppercase tracking-wider text-grey-400">Lokasi</h3>
                <div class="flex items-start gap-2.5">
                  <svg xmlns="http://www.w3.org/2000/svg" class="mt-0.5 h-4 w-4 shrink-0 text-grey-400" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd" /></svg>
                  <div>
                    <p class="text-sm text-grey-900">{{ detailBooking.alamat || 'Home Visit' }}</p>
                    <p v-if="detailBooking.kelurahan || detailBooking.kecamatan || detailBooking.kota" class="text-xs text-grey-500">
                      {{ [detailBooking.kelurahan, detailBooking.kecamatan, detailBooking.kota].filter(Boolean).join(', ') }}
                    </p>
                  </div>
                </div>
              </div>

              <!-- Detail Layanan -->
              <div class="space-y-3">
                <h3 class="text-xs font-semibold uppercase tracking-wider text-grey-400">Detail Layanan</h3>
                <div class="grid grid-cols-2 gap-x-6 gap-y-3">
                  <div>
                    <p class="text-[11px] uppercase tracking-wide text-grey-400">Layanan</p>
                    <p class="text-sm font-medium text-grey-900">{{ detailBooking.perawatan_pilihan }}</p>
                  </div>
                  <div>
                    <p class="text-[11px] uppercase tracking-wide text-grey-400">Aromatherapy</p>
                    <p class="text-sm text-grey-900">{{ detailBooking.aromatherapy_oil || '-' }}</p>
                  </div>
                  <div>
                    <p class="text-[11px] uppercase tracking-wide text-grey-400">Tanggal</p>
                    <p class="text-sm text-grey-900 flex items-center gap-1.5">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 text-grey-400" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clip-rule="evenodd" /></svg>
                      {{ detailBooking.tgl_treatment }}
                    </p>
                  </div>
                  <div>
                    <p class="text-[11px] uppercase tracking-wide text-grey-400">Jam</p>
                    <p class="text-sm text-grey-900 flex items-center gap-1.5">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 text-grey-400" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.828a1 1 0 101.415-1.414L11 9.586V6z" clip-rule="evenodd" /></svg>
                      {{ formatJam(detailBooking.jam_treatment) }}
                    </p>
                  </div>
                  <div>
                    <p class="text-[11px] uppercase tracking-wide text-grey-400">Voucher</p>
                    <p class="text-sm text-grey-900">{{ detailBooking.voucher_code || '-' }}</p>
                  </div>
                  <div>
                    <p class="text-[11px] uppercase tracking-wide text-grey-400">Total</p>
                    <p class="text-base font-bold text-grey-900">{{ formatCurrency(detailBooking.total_pembayaran ?? detailBooking.harga ?? null) }}</p>
                  </div>
                </div>
              </div>

              <!-- Kondisi Khusus -->
              <div v-if="detailBooking.kondisi_khusus" class="space-y-2">
                <h3 class="text-xs font-semibold uppercase tracking-wider text-grey-400">Kondisi Khusus</h3>
                <div class="rounded-lg border border-amber-100 bg-amber-50 px-4 py-3">
                  <p class="text-sm text-grey-800">{{ detailBooking.kondisi_khusus }}</p>
                </div>
              </div>

              <!-- Catatan -->
              <div v-if="detailBooking.notes" class="space-y-2">
                <h3 class="text-xs font-semibold uppercase tracking-wider text-grey-400">Catatan</h3>
                <div class="rounded-lg border border-grey-200 bg-grey-50 px-4 py-3">
                  <p class="text-sm text-grey-800">{{ detailBooking.notes }}</p>
                </div>
              </div>

              <!-- ID & Meta -->
              <div class="border-t border-grey-100 pt-3 flex items-center justify-between text-xs text-grey-400">
                <span>ID: {{ detailBooking.booking_id }}</span>
                <span v-if="detailBooking.created_at">Dibuat: {{ new Date(detailBooking.created_at).toLocaleDateString('id-ID') }}</span>
              </div>
            </template>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
