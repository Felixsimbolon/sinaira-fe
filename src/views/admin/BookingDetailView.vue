<script setup lang="ts">
import { onMounted, ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { getAdminBookingDetail, updateAdminBookingStatus, getBookingChangeLogs } from '@/api/booking'
import type { BookingDetail, BookingChangeLogEntry, BookingStatus } from '@/types/booking'
import { BOOKING_STATUS_LABELS, BOOKING_STATUS_TRANSITIONS } from '@/types/booking'

const route = useRoute()
const router = useRouter()

const isLoading = ref(false)
const errorMessage = ref('')
const booking = ref<BookingDetail | null>(null)

// ── Change logs ───────────────────────────────────────────────────
const changeLogs = ref<BookingChangeLogEntry[]>([])
const isLogsLoading = ref(false)

// ── Status update ─────────────────────────────────────────────────
const selectedStatus = ref<BookingStatus | ''>('')
const isStatusUpdating = ref(false)
const statusUpdateError = ref('')
const statusUpdateSuccess = ref('')
const hargaInput = ref('')
const totalPembayaranInput = ref('')

const shouldShowPaymentInputs = computed(
  () => selectedStatus.value === 'PAID' || booking.value?.status === 'PAID',
)

const hasPaymentChanges = computed(() => {
  if (!booking.value || !shouldShowPaymentInputs.value) return false

  const currentHarga = booking.value.harga == null ? null : Number(booking.value.harga)
  const currentTotal = booking.value.total_pembayaran == null ? null : Number(booking.value.total_pembayaran)
  const inputHarga = parseCurrencyInput(hargaInput.value)
  const inputTotal = parseCurrencyInput(totalPembayaranInput.value)

  return inputHarga !== currentHarga || inputTotal !== currentTotal
})

const canSubmitStatusUpdate = computed(() => {
  if (isStatusUpdating.value) return false
  return Boolean(selectedStatus.value) || hasPaymentChanges.value
})

function parseCurrencyInput(rawValue: string): number | null {
  const cleaned = rawValue.trim()
  if (!cleaned) return null

  // Keep only digits and separators to handle values like "250.000" or "250,000".
  const safe = cleaned.replace(/[^0-9.,]/g, '')
  if (!safe) return null

  let normalized = safe
  const hasDot = safe.includes('.')
  const hasComma = safe.includes(',')

  if (hasDot && hasComma) {
    // Assume dot as thousands and comma as decimals in mixed locale values.
    normalized = safe.replace(/\./g, '').replace(',', '.')
  } else if (hasComma && !hasDot) {
    // Treat comma-only values as thousands separators for integer currency input.
    normalized = safe.replace(/,/g, '')
  } else if (hasDot) {
    const segments = safe.split('.')
    // If all segments after first are 3 digits, dot is likely thousands separator.
    const isThousandsDot = segments.length > 1 && segments.slice(1).every((s) => s.length === 3)
    if (isThousandsDot) {
      normalized = safe.replace(/\./g, '')
    }
  }

  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : null
}

const availableNextStatuses = computed<BookingStatus[]>(() => {
  if (!booking.value) return []
  return BOOKING_STATUS_TRANSITIONS[booking.value.status] ?? []
})

async function fetchDetail() {
  isLoading.value = true
  errorMessage.value = ''
  try {
    const bookingId = String(route.params.bookingId)
    const { data } = await getAdminBookingDetail(bookingId)
    booking.value = data
    selectedStatus.value = ''
    hargaInput.value = data.harga != null ? String(data.harga) : ''
    totalPembayaranInput.value = data.total_pembayaran != null ? String(data.total_pembayaran) : ''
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

async function fetchChangeLogs() {
  if (!booking.value) return
  isLogsLoading.value = true
  try {
    const { data } = await getBookingChangeLogs(booking.value.booking_id)
    changeLogs.value = data.results
  } catch {
    // silent, log area tetap kosong
  } finally {
    isLogsLoading.value = false
  }
}

async function handleStatusUpdate() {
  if (!booking.value) return

  const hasStatusChange = Boolean(selectedStatus.value)
  if (!hasStatusChange && !hasPaymentChanges.value) {
    statusUpdateError.value = 'Belum ada perubahan untuk disimpan.'
    return
  }

  if (shouldShowPaymentInputs.value) {
    if (hargaInput.value.trim() && !totalPembayaranInput.value.trim()) {
      totalPembayaranInput.value = hargaInput.value
    }

    if (!hargaInput.value.trim() || !totalPembayaranInput.value.trim()) {
      statusUpdateError.value = 'Status PAID butuh harga dan total pembayaran. Isi harga dulu, total bisa otomatis terisi.'
      return
    }
  }

  isStatusUpdating.value = true
  statusUpdateError.value = ''
  statusUpdateSuccess.value = ''
  try {
    const targetStatus = (selectedStatus.value || booking.value.status) as BookingStatus
    const parsedHarga = parseCurrencyInput(hargaInput.value)
    const parsedTotal = parseCurrencyInput(totalPembayaranInput.value)

    const payload: {
      status?: BookingStatus
      harga?: number
      total_pembayaran?: number
    } = {}

    if (hasStatusChange) {
      payload.status = targetStatus
    }

    // Always send these values when present so backend receives latest edits.
    if (parsedHarga !== null) {
      payload.harga = parsedHarga
    }
    if (parsedTotal !== null) {
      payload.total_pembayaran = parsedTotal
    }

    if ((payload.status === 'PAID' || (!payload.status && booking.value.status === 'PAID')) && (parsedHarga === null || parsedTotal === null)) {
      statusUpdateError.value = 'Harga dan total pembayaran harus angka valid (contoh: 220000 atau 220.000).' 
      return
    }

    await updateAdminBookingStatus(booking.value.booking_id, payload)
    await fetchDetail()
    await fetchChangeLogs()
    statusUpdateSuccess.value = hasStatusChange
      ? `Status berhasil diubah ke ${BOOKING_STATUS_LABELS[targetStatus]}.`
      : 'Harga dan total pembayaran berhasil diperbarui.'
  } catch (err: any) {
    const apiErrors = err?.response?.data
    const errorMessages: string[] = []

    if (apiErrors?.harga) {
      errorMessages.push(Array.isArray(apiErrors.harga) ? apiErrors.harga[0] : apiErrors.harga)
    }
    if (apiErrors?.total_pembayaran) {
      errorMessages.push(
        Array.isArray(apiErrors.total_pembayaran)
          ? apiErrors.total_pembayaran[0]
          : apiErrors.total_pembayaran,
      )
    }

    statusUpdateError.value =
      errorMessages.join(' ') ||
      apiErrors?.status?.[0] ||
      apiErrors?.status ||
      apiErrors?.detail ||
      'Gagal mengubah status.'
  } finally {
    isStatusUpdating.value = false
  }
}

function formatFieldName(field: string): string {
  const map: Record<string, string> = {
    status: 'Status',
    harga: 'Harga Dasar',
    total_pembayaran: 'Total Pembayaran',
    therapist_id: 'Terapis',
    therapist: 'Terapis',
    notes: 'Catatan',
    tgl_treatment: 'Tanggal Treatment',
    jam_treatment: 'Jam Treatment',
    perawatan_pilihan: 'Layanan',
    aromatherapy_oil: 'Aromatherapy',
    kondisi_khusus: 'Kondisi Khusus',
    voucher_code: 'Voucher',
    alamat: 'Alamat',
    kota: 'Kota',
    nama: 'Nama',
    no_hp: 'No. HP',
  }
  return map[field] ?? field
}

function formatLogValue(val: string | null): string {
  if (val === null || val === '') return '(kosong)'
  return val
}

function formatLogTime(isoStr: string): string {
  return new Date(isoStr).toLocaleString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

onMounted(async () => {
  await fetchDetail()
  await fetchChangeLogs()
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

    <template v-else-if="booking">
      <!-- Detail info -->
      <div class="rounded-lg border bg-white p-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div><strong>ID Booking:</strong> {{ booking.booking_id }}</div>
        <div>
          <strong>Status:</strong>
          <span class="ml-2 inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium"
            :class="{
              'bg-yellow-100 text-yellow-700': booking.status === 'PENDING',
              'bg-blue-100 text-blue-700': booking.status === 'CONFIRMED',
              'bg-emerald-100 text-emerald-700': booking.status === 'PAID',
              'bg-indigo-100 text-indigo-700': booking.status === 'ASSIGNED',
              'bg-teal-100 text-teal-700': booking.status === 'CHECKED_IN',
              'bg-sky-100 text-sky-700': booking.status === 'CHECKED_OUT',
              'bg-green-100 text-green-700': booking.status === 'COMPLETED',
              'bg-red-100 text-red-700': booking.status === 'CANCELLED',
            }"
          >
            {{ BOOKING_STATUS_LABELS[booking.status] }}
          </span>
        </div>
        <div><strong>Nama:</strong> {{ booking.nama }}</div>
        <div><strong>No. HP:</strong> {{ booking.no_hp }}</div>
        <div><strong>Kota:</strong> {{ booking.kota }}</div>
        <div><strong>Alamat:</strong> {{ booking.alamat }}</div>
        <div><strong>Tanggal:</strong> {{ booking.tgl_treatment }}</div>
        <div><strong>Jam:</strong> {{ booking.jam_treatment }}</div>
        <div><strong>Layanan:</strong> {{ booking.perawatan_pilihan }}</div>
        <div><strong>Harga:</strong> {{ booking.harga ?? '-' }}</div>
        <div><strong>Total Pembayaran:</strong> {{ booking.total_pembayaran ?? '-' }}</div>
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

      <!-- Ubah Status -->
      <div class="rounded-lg border bg-white p-6 space-y-4">
        <Typography variant="s1">Ubah Status Booking</Typography>

        <div v-if="availableNextStatuses.length === 0" class="text-sm text-grey-400">
          Tidak ada transisi status yang tersedia untuk status
          <strong>{{ BOOKING_STATUS_LABELS[booking.status] }}</strong>.
        </div>

        <div v-else class="flex flex-wrap items-center gap-3">
          <Select v-model="selectedStatus">
            <SelectTrigger class="w-56">
              <SelectValue placeholder="Pilih status baru..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem
                v-for="s in availableNextStatuses"
                :key="s"
                :value="s"
              >
                {{ BOOKING_STATUS_LABELS[s] }}
              </SelectItem>
            </SelectContent>
          </Select>

          <Input
            v-if="shouldShowPaymentInputs"
            v-model="hargaInput"
            type="text"
            inputmode="decimal"
            class="w-44"
            placeholder="Harga (contoh 220000)"
          />

          <Input
            v-if="shouldShowPaymentInputs"
            v-model="totalPembayaranInput"
            type="text"
            inputmode="decimal"
            class="w-52"
            placeholder="Total pembayaran"
          />

          <p v-if="shouldShowPaymentInputs" class="text-xs text-grey-500">
            Total pembayaran wajib ada untuk status PAID. Jika kosong, akan diisi otomatis sama dengan harga.
          </p>

          <Button
            :disabled="!canSubmitStatusUpdate"
            @click="handleStatusUpdate"
          >
            {{ isStatusUpdating ? 'Menyimpan...' : 'Simpan Status' }}
          </Button>
        </div>

        <p v-if="statusUpdateError" class="text-sm text-red-500">{{ statusUpdateError }}</p>
        <p v-else-if="statusUpdateSuccess" class="text-sm text-green-600">{{ statusUpdateSuccess }}</p>
      </div>

      <!-- Changelog -->
      <div class="rounded-lg border bg-white p-6 space-y-4">
        <Typography variant="s1">Riwayat Perubahan</Typography>

        <div v-if="isLogsLoading" class="text-sm text-grey-400">Memuat riwayat...</div>

        <div v-else-if="changeLogs.length === 0" class="text-sm text-grey-400">
          Belum ada riwayat perubahan.
        </div>

        <ol v-else class="relative border-l border-grey-200 space-y-5 pl-5">
          <li v-for="log in changeLogs" :key="log.id" class="relative">
            <span class="absolute -left-5.5 top-1 flex size-3.5 items-center justify-center rounded-full border border-primary-300 bg-primary-50" />
            <p class="text-xs text-grey-400 mb-0.5">
              {{ formatLogTime(log.changed_at) }}
              <span v-if="log.changed_by" class="ml-1">
                &mdash; {{ log.changed_by.name || log.changed_by.username }}
              </span>
            </p>
            <p class="text-sm">
              <strong>{{ formatFieldName(log.field_name) }}</strong>
              diubah dari
              <span class="text-red-600 font-mono text-xs bg-red-50 px-1 rounded">{{ formatLogValue(log.old_value) }}</span>
              ke
              <span class="text-green-700 font-mono text-xs bg-green-50 px-1 rounded">{{ formatLogValue(log.new_value) }}</span>
            </p>
          </li>
        </ol>
      </div>
    </template>
  </div>
</template>

