<script setup lang="ts">
import { computed, reactive, ref, onMounted } from 'vue'
import { checkPhoneBooking, createBooking } from '@/api/booking'
import { getLayananList } from '@/api/layanan'
import PublicNavbar from '@/components/layout/PublicNavbar.vue'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  buildConfirmationWhatsappMessage,
  buildInitialBookingWhatsappMessage,
  buildWhatsappUrl,
} from '@/lib/bookingWhatsapp'
import { buildCreateBookingPayload } from '@/lib/bookingPayload'
import type { BookingCreatePayload } from '@/types/booking'
import type { Layanan } from '@/types/layanan'

type BookingMode = 'landing' | 'form'

const currentMode = ref<BookingMode>('landing')
const currentStep = ref<1 | 2 | 3>(1)
const isLoading = ref(false)
const isCheckingPhone = ref(false)
const errorMessage = ref('')
const successSummary = ref<{
  bookingId: string
  nama: string
  noHp: string
  layanan: string
  jadwal: string
  voucherCode?: string
} | null>(null)
const redirectingToWhatsapp = ref(false)
const hasAvailableVoucher = ref(false)
const availableVoucherLabel = ref('LOYALTY-10')
const layananOptions = ref<Layanan[]>([])
const selectedLayananNames = ref<string[]>([])
const selectedReferralSources = ref<string[]>([])
const referralOtherText = ref('')
const addressSuggestions = ref<Array<{
  display_name: string
  lat: string
  lon: string
  address?: {
    city?: string
    town?: string
    municipality?: string
    county?: string
    state?: string
  }
}>>([])
const isAddressLoading = ref(false)
const showAddressSuggestions = ref(false)
let addressSearchDebounce: ReturnType<typeof setTimeout> | null = null
const BOOKING_SUBMITTED_STATE_KEY = 'senaira_booking_submitted_state_v1'
const BOOKING_SUBMITTED_STATE_MAX_AGE_MS = 30 * 60 * 1000
const MINIMUM_BOOKING_TOTAL = 180000
const TREATMENT_TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
  '13:00',
  '13:30',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
  '16:30',
  '17:00',
  '17:30',
  '18:00',
  '18:30',
  '19:00',
]
const REFERRAL_OPTIONS = ['Instagram', 'Teman', 'Keluarga', 'Lainnya'] as const

/** Strips spaces, +, dashes, etc. so API receives digits-only `no_hp` (backend requirement). */
function digitsOnlyPhone(raw: string): string {
  return raw.replace(/\D/g, '')
}

function formatDateForInput(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getTodayAndMaxBookingDate(): { today: string; maxBookingDate: string } {
  const todayDate = new Date()
  const maxDate = new Date(todayDate)
  maxDate.setFullYear(maxDate.getFullYear() + 1)

  return {
    today: formatDateForInput(todayDate),
    maxBookingDate: formatDateForInput(maxDate),
  }
}

const { today: minBookingDate, maxBookingDate } = getTodayAndMaxBookingDate()

interface PersistedSubmittedState {
  summary: {
    bookingId: string
    nama: string
    noHp: string
    layanan: string
    jadwal: string
    voucherCode?: string
  }
  savedAt: number
}

const stepCards = computed(() => [
  { number: 1, title: 'Nomor HP', active: currentStep.value === 1 },
  { number: 2, title: 'Isi Detail Booking', active: currentStep.value === 2 },
  { number: 3, title: 'Konfirmasi WhatsApp', active: currentStep.value === 3 },
])

const form = reactive<BookingCreatePayload>({
  nama: '',
  alamat: '',
  kelurahan: '',
  kecamatan: '',
  kota: '',
  kode_pos: '',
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

const whatsappTemplateUrl = computed(() => buildWhatsappUrl(buildInitialBookingWhatsappMessage()))

const selectedLayananTotalPrice = computed(() => {
  if (!selectedLayananNames.value.length) return 0

  return selectedLayananNames.value.reduce((total, selectedName) => {
    const layanan = layananOptions.value.find((item) => item.nama === selectedName)
    return total + (layanan?.harga ?? 0)
  }, 0)
})

const formattedSelectedTotalPrice = computed(() => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(selectedLayananTotalPrice.value)
})

onMounted(async () => {
  restoreSubmittedState()

  try {
    const { data } = await getLayananList({ is_active: true })
    layananOptions.value = data
  } catch {
    layananOptions.value = []
  }
})

function openWhatsappTemplate() {
  window.location.href = whatsappTemplateUrl.value
}

function resetBookingFormState() {
  form.nama = ''
  form.alamat = ''
  form.kota = ''
  form.kode_pos = ''
  form.no_hp = ''
  form.tgl_treatment = ''
  form.jam_treatment = ''
  form.perawatan_pilihan = ''
  form.aromatherapy_oil = 'JASMINE'
  form.kondisi_khusus = ''
  form.tahu_dari = ''
  form.notes = ''
  form.voucher_code = ''
  selectedLayananNames.value = []
  selectedReferralSources.value = []
  referralOtherText.value = ''
  addressSuggestions.value = []
  showAddressSuggestions.value = false
  successSummary.value = null
  redirectingToWhatsapp.value = false
  errorMessage.value = ''
  hasAvailableVoucher.value = false
}

function goBackToHome() {
  clearSubmittedState()
  resetBookingFormState()
  currentStep.value = 1
  currentMode.value = 'landing'
}

function startWebsiteBooking() {
  clearSubmittedState()
  resetBookingFormState()
  currentStep.value = 1
  currentMode.value = 'form'
}

function normalizeTimeValue(value: string): string | null {
  const normalized = value.trim().replace('.', ':')
  if (!/^\d{2}:\d{2}(:\d{2})?$/.test(normalized)) return null

  const parts = normalized.split(':')
  const hour = Number(parts[0])
  const minute = Number(parts[1])
  const second = parts.length === 3 ? Number(parts[2]) : 0

  if (
    Number.isNaN(hour) || Number.isNaN(minute) || Number.isNaN(second) ||
    hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59
  ) {
    return null
  }

  const hh = String(hour).padStart(2, '0')
  const mm = String(minute).padStart(2, '0')
  const ss = String(second).padStart(2, '0')
  return `${hh}:${mm}:${ss}`
}

function syncTahuDari() {
  const selected = [...selectedReferralSources.value]
  const selectedWithoutOther = selected.filter((item) => item !== 'Lainnya')
  const otherText = referralOtherText.value.trim()

  if (selected.includes('Lainnya') && otherText) {
    selectedWithoutOther.push(`Lainnya: ${otherText}`)
  } else if (selected.includes('Lainnya')) {
    selectedWithoutOther.push('Lainnya')
  }

  form.tahu_dari = selectedWithoutOther.join(', ')
}

function toggleReferralOption(option: (typeof REFERRAL_OPTIONS)[number]) {
  const current = new Set(selectedReferralSources.value)

  if (current.has(option)) {
    current.delete(option)
  } else {
    current.add(option)
  }

  selectedReferralSources.value = Array.from(current)

  if (!selectedReferralSources.value.includes('Lainnya')) {
    referralOtherText.value = ''
  }

  syncTahuDari()
}

function formatLayananOptionLabel(layanan: Layanan): string {
  const harga = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(layanan.harga)
  const kategori = layanan.kategori?.nama ? `${layanan.kategori.nama} - ` : ''
  return `${kategori}${layanan.nama} (${layanan.durasi_menit} menit) - ${harga}`
}

async function searchAddressSuggestions(query: string) {
  const trimmedQuery = query.trim()
  if (trimmedQuery.length < 3) {
    addressSuggestions.value = []
    isAddressLoading.value = false
    return
  }

  isAddressLoading.value = true
  try {
    const params = new URLSearchParams({
      q: trimmedQuery,
      format: 'jsonv2',
      addressdetails: '1',
      limit: '6',
      countrycodes: 'id',
    })

    const response = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`)
    if (!response.ok) throw new Error('Address search failed')

    const results = await response.json()
    if (!Array.isArray(results)) {
      addressSuggestions.value = []
      return
    }

    addressSuggestions.value = results
  } catch {
    addressSuggestions.value = []
  } finally {
    isAddressLoading.value = false
  }
}

function handleAddressInput() {
  showAddressSuggestions.value = true
  if (addressSearchDebounce) clearTimeout(addressSearchDebounce)
  addressSearchDebounce = setTimeout(() => {
    searchAddressSuggestions(form.alamat)
  }, 350)
}

function handleSelectAddress(suggestion: {
  display_name: string
  lat: string
  lon: string
  address?: {
    city?: string
    town?: string
    municipality?: string
    county?: string
    state?: string
  }
}) {
  form.alamat = suggestion.display_name
  const detectedCity =
    suggestion.address?.city ||
    suggestion.address?.town ||
    suggestion.address?.municipality ||
    suggestion.address?.county ||
    suggestion.address?.state ||
    ''

  if (['serang', 'cilegon', 'batam'].includes(detectedCity.toLowerCase())) {
    const normalized = detectedCity.toLowerCase()
    if (normalized === 'serang') form.kota = 'Serang'
    if (normalized === 'cilegon') form.kota = 'Cilegon'
    if (normalized === 'batam') form.kota = 'Batam'
  }

  showAddressSuggestions.value = false
}

function handleAddressBlur() {
  // Delay hide so click event on suggestion can still fire.
  setTimeout(() => {
    showAddressSuggestions.value = false
  }, 180)
}

function extractFirstDrfMessage(value: unknown): string | null {
  if (value == null) return null
  if (typeof value === 'string') return value
  if (Array.isArray(value)) {
    for (const item of value) {
      const msg = extractFirstDrfMessage(item)
      if (msg) return msg
    }
    return null
  }
  if (typeof value === 'object') {
    for (const key of Object.keys(value as Record<string, unknown>)) {
      const msg = extractFirstDrfMessage((value as Record<string, unknown>)[key])
      if (msg) return msg
    }
  }
  return null
}

function extractApiErrorMessage(apiError: any): string | null {
  if (!apiError) return null

  if (typeof apiError === 'string') {
    return apiError
  }

  if (typeof apiError.detail === 'string') {
    return apiError.detail
  }

  if (apiError.detail !== undefined) {
    const fromDetail = extractFirstDrfMessage(apiError.detail)
    if (fromDetail) return fromDetail
  }

  if (typeof apiError.error === 'string') {
    return apiError.error
  }

  return extractFirstDrfMessage(apiError)
}

async function continueToFormStepTwo() {
  errorMessage.value = ''
  const sanitizedPhone = digitsOnlyPhone(form.no_hp.trim())

  if (!sanitizedPhone) {
    errorMessage.value = 'Nomor HP wajib diisi.'
    return
  }

  if (sanitizedPhone.length < 10 || sanitizedPhone.length > 15) {
    errorMessage.value = 'Nomor HP harus antara 10-15 digit (contoh: 081234567890 atau 6281234567890).'
    return
  }

  form.no_hp = sanitizedPhone
  isCheckingPhone.value = true

  try {
    const { data } = await checkPhoneBooking(sanitizedPhone)
    hasAvailableVoucher.value = data.has_bookings
    if (!data.has_bookings) {
      form.voucher_code = ''
    }
    currentStep.value = 2
  } catch {
    hasAvailableVoucher.value = false
    form.voucher_code = ''
    currentStep.value = 2
  } finally {
    isCheckingPhone.value = false
  }
}

function generateConfirmationMessage() {
  if (!successSummary.value) return ''
  return buildConfirmationWhatsappMessage(successSummary.value)
}

function redirectToConfirmationWhatsapp() {
  if (!successSummary.value) return

  persistSubmittedState(successSummary.value)
  redirectingToWhatsapp.value = true
  const url = buildWhatsappUrl(generateConfirmationMessage())
  setTimeout(() => {
    window.location.href = url
  }, 1200)
}

function persistSubmittedState(summary: NonNullable<typeof successSummary.value>) {
  try {
    const payload: PersistedSubmittedState = {
      summary,
      savedAt: Date.now(),
    }
    sessionStorage.setItem(BOOKING_SUBMITTED_STATE_KEY, JSON.stringify(payload))
  } catch {
    // Ignore storage errors (private mode/quota) and continue normal flow.
  }
}

function clearSubmittedState() {
  try {
    sessionStorage.removeItem(BOOKING_SUBMITTED_STATE_KEY)
  } catch {
    // Ignore storage errors.
  }
}

function restoreSubmittedState() {
  try {
    const raw = sessionStorage.getItem(BOOKING_SUBMITTED_STATE_KEY)
    if (!raw) return

    const parsed = JSON.parse(raw) as PersistedSubmittedState
    if (!parsed?.summary || !parsed?.savedAt) {
      clearSubmittedState()
      return
    }

    const isExpired = Date.now() - parsed.savedAt > BOOKING_SUBMITTED_STATE_MAX_AGE_MS
    if (isExpired) {
      clearSubmittedState()
      return
    }

    successSummary.value = parsed.summary
    currentMode.value = 'form'
    currentStep.value = 3
    redirectingToWhatsapp.value = false
  } catch {
    clearSubmittedState()
  }
}

async function submitBooking() {
  errorMessage.value = ''
  successSummary.value = null

  const phoneDigits = digitsOnlyPhone((form.no_hp ?? '').trim())
  if (!phoneDigits || phoneDigits.length < 10 || phoneDigits.length > 15) {
    errorMessage.value =
      'Nomor HP tidak valid. Isi 10-15 digit; tanda +, spasi, atau strip akan dihapus otomatis.'
    return
  }
  form.no_hp = phoneDigits

  if (!selectedLayananNames.value.length) {
    errorMessage.value = 'Pilih minimal satu layanan.'
    return
  }

  syncTahuDari()

  if (!(form.tahu_dari ?? '').trim()) {
    errorMessage.value = 'Pilih minimal satu sumber info Sènaira.'
    return
  }

  if (form.tgl_treatment < minBookingDate) {
    errorMessage.value = 'Tanggal treatment tidak boleh di masa lalu.'
    return
  }

  if (form.tgl_treatment > maxBookingDate) {
    errorMessage.value = 'Tanggal treatment maksimal 1 tahun dari hari ini.'
    return
  }

  if (selectedLayananTotalPrice.value < MINIMUM_BOOKING_TOTAL) {
    errorMessage.value = 'Total harga layanan minimal Rp 180.000 agar booking bisa disubmit.'
    return
  }

  form.perawatan_pilihan = selectedLayananNames.value.join(', ')

  const normalizedTime = normalizeTimeValue(form.jam_treatment)
  if (!normalizedTime) {
    errorMessage.value = 'Jam treatment harus format HH:MM atau HH:MM:SS (contoh 14:30).'
    return
  }

  form.jam_treatment = normalizedTime

  isLoading.value = true

  try {
    const { data } = await createBooking(buildCreateBookingPayload(form))
    successSummary.value = {
      bookingId: data.data.booking_id,
      nama: form.nama,
      noHp: form.no_hp,
      layanan: form.perawatan_pilihan,
      jadwal: `${form.tgl_treatment} ${form.jam_treatment}`,
      voucherCode: form.voucher_code,
    }
    currentStep.value = 3
    currentMode.value = 'form'
    redirectToConfirmationWhatsapp()
  } catch (error: any) {
    const apiError = error?.response?.data
    errorMessage.value = extractApiErrorMessage(apiError) ?? 'Gagal membuat booking.'
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-[radial-gradient(1200px_500px_at_50%_-10%,rgba(35,92,69,0.18),transparent),linear-gradient(to_bottom,#f8fffb,#ffffff,#f8faf8)]">
    <PublicNavbar />

    <div class="mx-auto max-w-5xl space-y-6 p-6 md:p-10">
      <section class="overflow-hidden rounded-[30px] border border-primary-100/70 bg-white/95 shadow-[0_20px_70px_rgba(34,84,64,0.12)]">
        <div class="grid gap-6 px-6 py-8 md:grid-cols-[1.4fr_0.8fr] md:px-10 md:py-10">
          <div class="space-y-4">
            <div class="inline-flex rounded-full border border-primary-200 bg-primary-50 px-4 py-1 text-sm font-medium text-primary-800">
              Booking tanpa login
            </div>
            <Typography variant="h3" class="leading-tight">Reservasi Sènaira Home Spa</Typography>
            <Typography variant="b2" color="text-grey-600" class="max-w-2xl">
              Pilih booking via WhatsApp atau isi form website. Setelah submit, customer akan diarahkan ke WhatsApp admin untuk konfirmasi otomatis.
            </Typography>
            <div class="grid gap-3 sm:grid-cols-3">
              <div class="rounded-2xl border border-grey-100 bg-grey-50 p-4">
                <Typography variant="s2">1. Pilih metode</Typography>
                <Typography variant="c1" color="text-grey-500" class="mt-1">WhatsApp atau form website</Typography>
              </div>
              <div class="rounded-2xl border border-grey-100 bg-grey-50 p-4">
                <Typography variant="s2">2. Isi data</Typography>
                <Typography variant="c1" color="text-grey-500" class="mt-1">Validasi wajib & loading state</Typography>
              </div>
              <div class="rounded-2xl border border-grey-100 bg-grey-50 p-4">
                <Typography variant="s2">3. Konfirmasi WA</Typography>
                <Typography variant="c1" color="text-grey-500" class="mt-1">Ringkasan booking + redirect</Typography>
              </div>
            </div>
          </div>

          <div class="rounded-3xl bg-[linear-gradient(160deg,#1f5d44,#174732)] p-6 text-secondary-200 shadow-inner">
            <Typography variant="h5" color="text-white">Info reservasi</Typography>
            <ul class="mt-4 space-y-3 text-sm">
              <li>• Min. reservasi 180K</li>
              <li>• Belum termasuk biaya transport</li>
              <li>• Reservasi H-1 s/d 4 jam sebelum perawatan</li>
              <li>• Jam operasional 09.00-19.00</li>
            </ul>
          </div>
        </div>
      </section>

      <div v-if="currentMode === 'form'" class="grid gap-3 md:grid-cols-3">
        <div
          v-for="step in stepCards"
          :key="step.number"
          class="rounded-2xl border px-4 py-3"
          :class="step.active ? 'border-primary-600 bg-primary-50' : 'border-grey-200 bg-white'"
        >
          <div class="flex items-center gap-3">
            <div
              class="flex size-8 items-center justify-center rounded-full text-sm font-semibold"
              :class="step.active ? 'bg-primary-800 text-white' : 'bg-grey-100 text-grey-600'"
            >
              {{ step.number }}
            </div>
            <Typography variant="s2">{{ step.title }}</Typography>
          </div>
        </div>
      </div>

      <div v-if="currentMode === 'landing'" class="grid gap-4 md:grid-cols-2">
        <div class="space-y-4 rounded-3xl border border-grey-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
          <div class="flex items-center justify-between gap-3">
            <Typography variant="h5">Booking via WhatsApp</Typography>
            <span class="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">Cepat</span>
          </div>
          <Typography variant="b3" color="text-grey-500">
            Cocok kalau customer mau langsung chat admin dengan format pesan reservasi yang sudah rapi.
          </Typography>
          <div class="rounded-xl bg-grey-50 p-4 text-sm text-grey-600">
            Template pesan akan langsung terbuka di WhatsApp.
          </div>
          <Button class="w-full" @click="openWhatsappTemplate">Lanjut via WhatsApp</Button>
        </div>

        <div class="space-y-4 rounded-3xl border border-grey-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
          <div class="flex items-center justify-between gap-3">
            <Typography variant="h5">Booking via Form Website</Typography>
            <span class="rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">2 langkah</span>
          </div>
          <Typography variant="b3" color="text-grey-500">
            Customer isi nomor HP dulu, lalu isi detail booking. Setelah berhasil, sistem kirim ke WhatsApp admin untuk konfirmasi.
          </Typography>
          <div class="rounded-xl bg-grey-50 p-4 text-sm text-grey-600">
            Form lebih nyaman untuk input terstruktur dan validasi otomatis.
          </div>
          <Button variant="outline" class="w-full" @click="startWebsiteBooking">Isi Form Website</Button>
        </div>
      </div>

      <form
        v-else-if="currentMode === 'form' && currentStep === 1"
        class="grid grid-cols-1 gap-5 rounded-3xl border border-grey-200 bg-white p-6 shadow-sm"
        @submit.prevent="continueToFormStepTwo"
      >
        <div class="space-y-1">
          <Typography variant="h5">Langkah 1 — Masukkan nomor HP</Typography>
          <Typography variant="b3" color="text-grey-500">
            Nomor HP dipakai untuk cek riwayat booking dan menampilkan voucher bila tersedia.
          </Typography>
        </div>

        <div class="grid gap-2">
          <Typography variant="label">No. HP <span class="text-red-500">*</span></Typography>
          <Input
            v-model="form.no_hp"
            placeholder="081234567890 atau +62 812-3456-7890"
            required
            class="h-11"
          />
        </div>

        <div v-if="errorMessage" class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {{ errorMessage }}
        </div>

        <div class="flex gap-3">
          <Button type="button" variant="outline" @click="goBackToHome">Kembali</Button>
          <Button type="submit" :disabled="isCheckingPhone">
            {{ isCheckingPhone ? 'Memeriksa...' : 'Lanjut Isi Data' }}
          </Button>
        </div>
      </form>

      <form
        v-else-if="currentMode === 'form' && currentStep === 2"
        class="grid grid-cols-1 gap-5 rounded-3xl border border-grey-200 bg-white p-6 shadow-sm"
        @submit.prevent="submitBooking"
      >
        <div class="space-y-1">
          <Typography variant="h5">Langkah 2 — Isi detail booking</Typography>
          <Typography variant="b3" color="text-grey-500">
            Field bertanda <span class="text-red-500">*</span> wajib diisi sebelum submit.
          </Typography>
        </div>

        <div class="rounded-xl bg-grey-50 p-4 text-sm text-grey-600">
          Nomor HP customer: <strong>{{ form.no_hp }}</strong>
        </div>

        <div class="grid gap-5 md:grid-cols-2">
          <div class="grid gap-2">
            <Typography variant="label">Nama <span class="text-red-500">*</span></Typography>
            <Input v-model="form.nama" required class="h-11" />
          </div>

          <div class="grid gap-2">
            <Typography variant="label">Kota <span class="text-red-500">*</span></Typography>
            <select
              v-model="form.kota"
              class="h-11 rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none"
              required
            >
              <option disabled value="">Pilih kota...</option>
              <option value="Serang">Serang</option>
              <option value="Cilegon">Cilegon</option>
              <option value="Batam">Batam</option>
            </select>
          </div>
        </div>

        <div class="grid gap-2 md:max-w-xs">
          <Typography variant="label">Kode Pos</Typography>
          <Input
            v-model="form.kode_pos"
            maxlength="5"
            inputmode="numeric"
            pattern="[0-9]{5}"
            placeholder="Contoh: 42111"
            class="h-11"
          />
        </div>

        <div class="grid gap-2 relative">
          <Typography variant="label">Alamat <span class="text-red-500">*</span></Typography>
          <Input
            v-model="form.alamat"
            required
            class="h-11"
            placeholder="Cari alamat..."
            @input="handleAddressInput"
            @focus="showAddressSuggestions = true"
            @blur="handleAddressBlur"
          />
          <div
            v-if="showAddressSuggestions && (isAddressLoading || addressSuggestions.length)"
            class="absolute top-18.5 z-20 max-h-64 w-full overflow-auto rounded-lg border border-grey-200 bg-white shadow-lg"
          >
            <div v-if="isAddressLoading" class="px-3 py-2 text-sm text-grey-500">
              Mencari alamat...
            </div>
            <button
              v-for="(suggestion, idx) in addressSuggestions"
              :key="`${suggestion.lat}-${suggestion.lon}-${idx}`"
              type="button"
              class="block w-full border-b border-grey-100 px-3 py-2 text-left text-sm text-grey-700 hover:bg-grey-50 last:border-b-0"
              @click="handleSelectAddress(suggestion)"
            >
              {{ suggestion.display_name }}
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div class="grid gap-2">
            <Typography variant="label">Kelurahan</Typography>
            <Input v-model="form.kelurahan" class="h-11" />
          </div>
          <div class="grid gap-2">
            <Typography variant="label">Kecamatan</Typography>
            <Input v-model="form.kecamatan" class="h-11" />
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div class="grid gap-2">
            <Typography variant="label">Tanggal Treatment <span class="text-red-500">*</span></Typography>
            <Input
              v-model="form.tgl_treatment"
              type="date"
              :min="minBookingDate"
              :max="maxBookingDate"
              required
              class="h-11"
            />
          </div>
          <div class="grid gap-2">
            <Typography variant="label">Jam Treatment <span class="text-red-500">*</span></Typography>
            <select
              v-model="form.jam_treatment"
              class="h-11 rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none"
              required
            >
              <option disabled value="">Pilih jam treatment...</option>
              <option v-for="slot in TREATMENT_TIME_SLOTS" :key="slot" :value="slot">{{ slot }}</option>
            </select>
            <Typography variant="c1" color="text-grey-500">
              Jam treatment tersedia setiap 30 menit, pukul 09:00 - 19:00.
            </Typography>
          </div>
        </div>

        <div class="grid gap-2">
          <Typography variant="label">Perawatan Pilihan <span class="text-red-500">*</span></Typography>
          <div class="max-h-56 overflow-auto rounded-xl border border-input bg-white p-3 space-y-2">
            <label
              v-for="layanan in layananOptions"
              :key="layanan.id"
              class="flex items-start gap-2 rounded-md px-2 py-1.5 hover:bg-grey-50"
            >
              <input
                v-model="selectedLayananNames"
                type="checkbox"
                :value="layanan.nama"
                class="mt-0.5 size-4 rounded border-grey-300"
              />
              <span class="text-sm text-grey-700">{{ formatLayananOptionLabel(layanan) }}</span>
            </label>
            <p v-if="!layananOptions.length" class="text-sm text-grey-500">Belum ada layanan aktif yang tersedia.</p>
          </div>
          <Typography variant="c1" color="text-grey-500">
            Boleh pilih lebih dari satu layanan.
          </Typography>
          <div class="rounded-xl border border-primary-200 bg-primary-50/60 p-3 text-sm text-primary-900">
            <p><strong>Total harga layanan:</strong> {{ formattedSelectedTotalPrice }}</p>
            <p class="mt-1 text-xs text-primary-700">Minimal total layanan Rp 180.000 untuk bisa submit booking.</p>
          </div>
        </div>

        <div class="grid gap-2">
          <Typography variant="label">Aromatherapy Oil Pilihan <span class="text-red-500">*</span></Typography>
          <select
            v-model="form.aromatherapy_oil"
            class="h-11 rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none"
            required
          >
            <option value="JASMINE">Jasmine</option>
            <option value="LAVENDER">Lavender</option>
            <option value="ROSE">Rose</option>
            <option value="SANDALWOOD">Sandalwood</option>
          </select>
        </div>

        <div v-if="hasAvailableVoucher" class="grid gap-2 rounded-2xl border border-primary-200 bg-primary-50/60 p-4">
          <Typography variant="label">Voucher</Typography>
          <Input v-model="form.voucher_code" :placeholder="availableVoucherLabel" class="h-11 bg-white" />
          <Typography variant="c1" color="text-green-600">
            Voucher ditampilkan karena nomor HP ini punya riwayat booking.
          </Typography>
        </div>

        <div class="grid gap-2">
          <Typography variant="label">Hamil / Pasca Lahiran / Haid / Kondisi Medis</Typography>
          <Input v-model="form.kondisi_khusus" class="h-11" />
        </div>

        <div class="grid gap-2">
          <Typography variant="label">Notes</Typography>
          <Input v-model="form.notes" placeholder="Catatan tambahan untuk admin" class="h-11" />
        </div>

        <div class="grid gap-2">
          <Typography variant="label">Tahu Sènaira dari <span class="text-red-500">*</span></Typography>
          <div class="rounded-xl border border-input bg-white p-3">
            <div class="grid gap-2 sm:grid-cols-2">
              <label
                v-for="option in REFERRAL_OPTIONS"
                :key="option"
                class="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-grey-50"
              >
                <input
                  type="checkbox"
                  :checked="selectedReferralSources.includes(option)"
                  class="size-4 rounded border-grey-300"
                  @change="toggleReferralOption(option)"
                />
                <span class="text-sm text-grey-700">{{ option }}</span>
              </label>
            </div>

            <div v-if="selectedReferralSources.includes('Lainnya')" class="mt-3">
              <Input
                v-model="referralOtherText"
                class="h-11"
                placeholder="Tuliskan sumber lainnya"
                @input="syncTahuDari"
              />
            </div>
          </div>
          <Typography variant="c1" color="text-grey-500">
            Boleh pilih lebih dari satu.
          </Typography>
        </div>

        <div v-if="errorMessage" class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {{ errorMessage }}
        </div>

        <div class="flex gap-3">
          <Button type="button" variant="outline" @click="currentStep = 1">Kembali</Button>
          <Button type="submit" :disabled="isLoading">
            {{ isLoading ? 'Menyimpan...' : 'Submit Booking' }}
          </Button>
        </div>
      </form>

      <div v-else-if="currentStep === 3 && successSummary" class="space-y-5 rounded-3xl border border-primary-200 bg-white p-6 shadow-sm">
        <div class="space-y-1">
          <Typography variant="h5">Booking Berhasil</Typography>
          <Typography variant="b3" color="text-grey-500">
            Berikut ringkasan booking kamu. Sistem sedang mengarahkan ke WhatsApp admin untuk konfirmasi.
          </Typography>
        </div>

        <div class="grid gap-3 rounded-2xl bg-grey-50 p-5 text-sm text-grey-700 md:grid-cols-2">
          <div><strong>ID Booking:</strong> {{ successSummary.bookingId }}</div>
          <div><strong>Nama:</strong> {{ successSummary.nama }}</div>
          <div><strong>No. HP:</strong> {{ successSummary.noHp }}</div>
          <div><strong>Layanan:</strong> {{ successSummary.layanan }}</div>
          <div class="md:col-span-2"><strong>Jadwal:</strong> {{ successSummary.jadwal }}</div>
          <div v-if="successSummary.voucherCode" class="md:col-span-2"><strong>Voucher:</strong> {{ successSummary.voucherCode }}</div>
        </div>

        <p class="rounded-xl bg-primary-50 px-4 py-3 text-sm text-primary-800">
          {{ redirectingToWhatsapp ? 'Mengalihkan ke WhatsApp...' : 'Klik tombol di bawah jika belum teralihkan.' }}
        </p>

        <div class="flex flex-wrap gap-3">
          <Button @click="redirectToConfirmationWhatsapp">Kirim Konfirmasi ke WhatsApp</Button>
          <Button variant="outline" @click="goBackToHome">Back to Home</Button>
        </div>
      </div>
    </div>
  </div>
</template>
