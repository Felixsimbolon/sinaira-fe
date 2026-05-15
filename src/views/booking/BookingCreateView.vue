<script setup lang="ts">
import { computed, reactive, ref, onMounted, watch } from 'vue'
import { ClipboardList, MessageCircle } from 'lucide-vue-next'
import { checkPhoneBooking, createBooking } from '@/api/booking'
import { getLayananList } from '@/api/layanan'
import { getBookingPromos } from '@/api/promos'
import PublicNavbar from '@/components/layout/PublicNavbar.vue'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import apiClient from '@/api/client'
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
const customerBookingCount = ref(0)
const autoFilledName = ref<string | null>(null)
const selectedLoyaltyVoucherCode = ref<string | null>(null)
const layananOptions = ref<Layanan[]>([])
const selectedLayananNames = ref<string[]>([])
const expandedServiceCategory = ref('')
const expandedServiceDetail = ref('')
const bookedSlotsByDate = ref<Record<string, string[]>>({})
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
const LOYALTY_VOUCHER_RULES = [
  { minVisits: 10, code: 'LOYALTY-10' },
  { minVisits: 7, code: 'LOYALTY-7' },
  { minVisits: 4, code: 'LOYALTY-4' },
] as const
const bookingMethodBackgroundImage =
  'https://img.freepik.com/foto-gratis/wanita-muda-yang-sedang-dipijat-wajah-bersantai-di-salon-spa_176420-7546.jpg?semt=ais_hybrid&w=740&q=80'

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
  promo_id: null,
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

const availableLoyaltyVouchers = computed(() => {
  return LOYALTY_VOUCHER_RULES.filter((rule) => customerBookingCount.value === rule.minVisits)
})

interface PromoBooking {
  id: number
  title: string
  description: string
  image: string | null
  start_date: string
  end_date: string
  min_total_price: number | null
  applicable_service_ids: string[]
  benefit_type: 'free_service' | 'discount_nominal' | 'discount_percent'
  benefit_free_service_id: string | null
  benefit_discount_amount: number
  benefit_discount_percent: number
}

const bookingPromos = ref<PromoBooking[]>([])
const selectedPromoId = ref<number | null>(null)
const isLoadingPromos = ref(false)

const layananByCategory = computed(() => {
  const groups = new Map<string, { key: string; title: string; items: Layanan[] }>()

  for (const layanan of layananOptions.value) {
    const categoryName = layanan.kategori?.nama?.trim() || 'Layanan Lainnya'
    const categoryKey = layanan.kategori?.id || `fallback-${categoryName.toLowerCase().replace(/\s+/g, '-')}`

    if (!groups.has(categoryKey)) {
      groups.set(categoryKey, {
        key: categoryKey,
        title: categoryName,
        items: [],
      })
    }

    groups.get(categoryKey)?.items.push(layanan)
  }

  return Array.from(groups.values())
})

const selectedServiceSummary = computed(() => {
  if (!selectedLayananNames.value.length) return '-'
  return selectedLayananNames.value.join(', ')
})

const currentBookedSlots = computed(() => {
  if (!form.tgl_treatment) return []
  return bookedSlotsByDate.value[form.tgl_treatment] ?? []
})

const selectedLayananIds = computed(() => {
  return selectedLayananNames.value
    .map((name) => layananOptions.value.find((item) => item.nama === name)?.id)
    .filter((id) => id !== null && id !== undefined) as string[]
})

const isPromoEligible = (promo: PromoBooking): boolean => {
  // Check date range
  const today = new Date()
  const startDate = promo.start_date ? new Date(promo.start_date) : null
  const endDate = promo.end_date ? new Date(promo.end_date) : null

  if (startDate && today < startDate) return false
  if (endDate && today > endDate) return false

  // Check minimum total price
  if (promo.min_total_price && selectedLayananTotalPrice.value < (promo.min_total_price as number)) return false

  // Check applicable services
  if (promo.applicable_service_ids && promo.applicable_service_ids.length > 0) {
    const hasMatchingService = selectedLayananIds.value.some((id) =>
      promo.applicable_service_ids?.includes(id),
    )
    if (!hasMatchingService) return false
  }

  return true
}

const appliedPromoDiscount = computed(() => {
  if (!selectedPromoId.value) return 0

  const promo = bookingPromos.value.find((p) => p.id === selectedPromoId.value)
  if (!promo) return 0

  if (promo.benefit_type === 'discount_nominal') {
    return promo.benefit_discount_amount
  }

  if (promo.benefit_type === 'discount_percent') {
    return Math.floor((selectedLayananTotalPrice.value * promo.benefit_discount_percent) / 100)
  }

  if (promo.benefit_type === 'free_service' && promo.benefit_free_service_id) {
    const freeService = layananOptions.value.find((s) => s.id === promo.benefit_free_service_id)
    if (freeService && selectedLayananIds.value.includes(promo.benefit_free_service_id)) {
      return freeService.harga
    }
  }

  return 0
})

const cheapestSelectedServicePrice = computed(() => {
  if (!selectedLayananNames.value.length) return 0

  const selectedPrices = selectedLayananNames.value
    .map((selectedName) => layananOptions.value.find((item) => item.nama === selectedName)?.harga ?? 0)
    .filter((price) => price > 0)

  if (!selectedPrices.length) return 0
  return Math.min(...selectedPrices)
})

const appliedLoyaltyDiscount = computed(() => {
  if (!selectedLoyaltyVoucherCode.value) return 0
  return cheapestSelectedServicePrice.value
})

const appliedTotalDiscount = computed(() => {
  return appliedPromoDiscount.value + appliedLoyaltyDiscount.value
})

const finalTotalPrice = computed(() => {
  return Math.max(0, selectedLayananTotalPrice.value - appliedTotalDiscount.value)
})

const formattedFinalPrice = computed(() => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(finalTotalPrice.value)
})

const formattedPromoDiscount = computed(() => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(appliedTotalDiscount.value)
})

const labelClass = 'text-[10px] font-semibold uppercase tracking-[0.2em] text-grey-500'
const inputClass = 'h-11 rounded-[7px] border border-sand-300 bg-sand-200 px-3 text-sm text-grey-900 outline-none transition-colors focus:border-primary-400'

onMounted(async () => {
  restoreSubmittedState()

  try {
    const { data } = await getLayananList({ is_active: true })
    layananOptions.value = data
    const firstCategory = layananByCategory.value[0]
    if (!expandedServiceCategory.value && firstCategory) {
      expandedServiceCategory.value = firstCategory.key
    }
  } catch {
    layananOptions.value = []
  }

  // Fetch promos for booking
  try {
    isLoadingPromos.value = true
    const { data } = await getBookingPromos()
    bookingPromos.value = Array.isArray(data) ? (data as PromoBooking[]) : []
  } catch (e) {
    console.error('promo fetch error:', e)
    bookingPromos.value = []
  } finally {
    isLoadingPromos.value = false
    console.log('bookingPromos count:', bookingPromos.value.length)
    console.log('bookingPromos data:', JSON.stringify(bookingPromos.value))
  }
})

watch(
  layananByCategory,
  (groups) => {
    const firstGroup = groups[0]
    if (!expandedServiceCategory.value && firstGroup) {
      expandedServiceCategory.value = firstGroup.key
    }
  },
  { immediate: true },
)

watch(
  () => form.tgl_treatment,
  (value) => {
    if (!value) return
    fetchBookedTimeSlots(value)
  },
)

watch(
  () => form.no_hp,
  () => {
    if (autoFilledName.value && form.nama === autoFilledName.value) {
      form.nama = ''
    }
    autoFilledName.value = null
  },
)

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
  form.promo_id = null
  customerBookingCount.value = 0
  autoFilledName.value = null
  selectedLoyaltyVoucherCode.value = null
  selectedLayananNames.value = []
  selectedReferralSources.value = []
  referralOtherText.value = ''
  addressSuggestions.value = []
  showAddressSuggestions.value = false
  successSummary.value = null
  redirectingToWhatsapp.value = false
  errorMessage.value = ''
  resetPromoSelection()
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
  console.log('calling fetchBookingPromos')
  fetchBookingPromos()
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

function formatLayananPrice(harga: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(harga)
}

function toggleServiceCategory(categoryKey: string) {
  expandedServiceCategory.value = expandedServiceCategory.value === categoryKey ? '' : categoryKey
}

function isServiceSelected(layananName: string) {
  return selectedLayananNames.value.includes(layananName)
}

function toggleServiceSelection(layananName: string) {
  if (isServiceSelected(layananName)) {
    // Deselect: also close detail if it was opened for this layanan
    selectedLayananNames.value = selectedLayananNames.value.filter((name) => name !== layananName)
    if (expandedServiceDetail.value === layananName) expandedServiceDetail.value = ''
    return
  }

  // Select service and open its detail (only one detail open at a time)
  selectedLayananNames.value = [...selectedLayananNames.value, layananName]
  expandedServiceDetail.value = layananName
}

function normalizeSlotToDisplay(slot: string): string {
  const normalized = normalizeTimeValue(slot)
  return normalized ? normalized.slice(0, 5) : slot
}

function isTimeSlotBooked(slot: string): boolean {
  return currentBookedSlots.value.includes(normalizeSlotToDisplay(slot))
}

function selectTimeSlot(slot: string) {
  if (isTimeSlotBooked(slot)) return
  form.jam_treatment = normalizeSlotToDisplay(slot)
}

function togglePromoSelection(promoId: number) {
  if (selectedPromoId.value === promoId) {
    selectedPromoId.value = null
    form.promo_id = null
    return
  }

  selectedPromoId.value = promoId
  selectedLoyaltyVoucherCode.value = null
  form.voucher_code = ''
}

function resetPromoSelection() {
  selectedPromoId.value = null
}

async function fetchBookingPromos() {
  try {
    isLoadingPromos.value = true
    const { data } = await apiClient.get('/api/promos/booking-promos/')
    console.log('promo data:', data)
    bookingPromos.value =
      (Array.isArray(data) && data) ||
      (Array.isArray(data?.results) && data.results) ||
      []
  } catch (e) {
    console.error('fetchBookingPromos error:', e)
    bookingPromos.value = []
  } finally {
    isLoadingPromos.value = false
  }
}
function getPromoDisabledReason(promo: PromoBooking): string | null {
  const today = new Date()
  const startDate = promo.start_date ? new Date(promo.start_date) : null
  const endDate = promo.end_date ? new Date(promo.end_date) : null

  if (startDate && today < startDate) {
    return `Promo belum dimulai (mulai ${promo.start_date})`
  }

  if (endDate && today > endDate) {
    return `Promo sudah berakhir (hingga ${promo.end_date})`
  }

  if (promo.min_total_price && selectedLayananTotalPrice.value < (promo.min_total_price as number)) {
    return `Minimum pembelian Rp ${new Intl.NumberFormat('id-ID').format(promo.min_total_price as number)}`
  }

  if (promo.applicable_service_ids && promo.applicable_service_ids.length > 0) {
    const hasMatchingService = selectedLayananIds.value.some((id) =>
      promo.applicable_service_ids?.includes(id),
    )
    if (!hasMatchingService) {
      const serviceNames = (promo.applicable_service_ids || [])
        .map((id) => layananOptions.value.find((s) => s.id === id)?.nama)
        .filter(Boolean)
        .join(', ')
      return `Hanya untuk layanan: ${serviceNames}`
    }
  }

  return null
}

async function fetchBookedTimeSlots(date: string) {
  try {
    const response = await fetch(`/api/bookings/occupied-slots/?tgl_treatment=${encodeURIComponent(date)}`)
    if (!response.ok) return

    const payload = await response.json()
    const slotsRaw =
      (Array.isArray(payload?.slots) && payload.slots) ||
      (Array.isArray(payload?.data?.slots) && payload.data.slots) ||
      []

    bookedSlotsByDate.value[date] = slotsRaw
      .map((slot: unknown) => (typeof slot === 'string' ? normalizeSlotToDisplay(slot) : ''))
      .filter((slot: string) => Boolean(slot))
  } catch {
    // Endpoint opsional. Jika belum tersedia, semua slot dianggap available.
  }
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
  selectedLoyaltyVoucherCode.value = null
  form.voucher_code = ''

  try {
    const { data } = await checkPhoneBooking(sanitizedPhone)
    customerBookingCount.value = data.completed_bookings_count ?? 0

    const customerName = data.customer_name?.trim()
    if (customerName && !form.nama.trim()) {
      form.nama = customerName
      autoFilledName.value = customerName
    }
  } catch {
    customerBookingCount.value = 0
  } finally {
    currentStep.value = 2
    isCheckingPhone.value = false
  }
}

function toggleLoyaltyVoucher(code: string) {
  if (selectedLoyaltyVoucherCode.value === code) {
    selectedLoyaltyVoucherCode.value = null
    form.voucher_code = ''
    return
  }

  selectedLoyaltyVoucherCode.value = code
  selectedPromoId.value = null
  form.promo_id = null
  form.voucher_code = code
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
    form.tahu_dari = 'Website'
  }

  if (form.tgl_treatment < minBookingDate) {
    errorMessage.value = 'Tanggal treatment tidak boleh di masa lalu.'
    return
  }

  if (form.tgl_treatment > maxBookingDate) {
    errorMessage.value = 'Tanggal treatment maksimal 1 tahun dari hari ini.'
    return
  }

  if (finalTotalPrice.value < MINIMUM_BOOKING_TOTAL) {
    errorMessage.value = 'Total harga setelah diskon minimal Rp 180.000 agar booking bisa disubmit.'
    return
  }

  form.perawatan_pilihan = selectedLayananNames.value.join(', ')
  form.promo_id = selectedPromoId.value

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
  <div v-if="currentMode === 'landing'" class="min-h-screen bg-sand-100 pt-20">
    <PublicNavbar
      flow="normal"
      tone="cream"
      :force-solid="true"
      :show-booking-button="false"
      :show-menu-button="false"
      :show-whatsapp-icon="false"
    />

    <section class="relative h-87.5 overflow-hidden">
      <div
        class="absolute inset-0"
        :style="{
          backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.12) 45%, rgba(239,236,230,1) 100%), url('${bookingMethodBackgroundImage}')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center center',
        }"
      />

      <div class="relative mx-auto flex h-full w-full max-w-7xl items-end px-4 pb-14 sm:px-6 lg:px-8">
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/70">Sènaira Home Spa</p>
          <h1 class="mt-2 text-[32px] leading-tight font-normal text-white [text-shadow:0_2px_8px_rgba(0,0,0,0.35)]">
            Mau booking
            <span class="block font-light italic">lewat mana?</span>
          </h1>
        </div>
      </div>
    </section>

    <section class="relative z-10 -mt-9 px-4 pb-12 sm:px-6 lg:px-8">
      <div class="mx-auto max-w-160">
        <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <article class="rounded-2xl border-[1.5px] border-primary-700 bg-sand-50 p-7">
            <span class="inline-flex rounded-full bg-primary-100 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-primary-800">
              Direkomendasikan
            </span>
            <ClipboardList class="mt-4 size-8 text-primary-800" />
            <p class="mt-4 text-[17px] font-medium text-grey-900">Isi form website</p>
            <Button class="mt-5 h-10 w-full rounded-[7px] bg-primary-800 text-white hover:bg-primary-700" @click="startWebsiteBooking">
              Booking via form
            </Button>
          </article>

          <article class="rounded-2xl border border-sand-300 bg-sand-50 p-7">
            <span class="inline-flex rounded-full bg-sand-200 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-grey-600">
              WhatsApp
            </span>
            <MessageCircle class="mt-4 size-8 text-grey-700" />
            <p class="mt-4 text-[17px] font-medium text-grey-900">WhatsApp</p>
            <Button variant="outline" class="mt-5 h-10 w-full rounded-[7px] border-sand-300 bg-sand-50 text-grey-900 hover:bg-sand-200" @click="openWhatsappTemplate">
              Lanjut via WhatsApp
            </Button>
          </article>
        </div>

        <p class="mt-5 text-center text-[11px] text-grey-500">
          09.00-19.00 · Min. Rp 180.000 · Batam · Serang · Cilegon
        </p>
      </div>
    </section>
  </div>

    <div v-else class="min-h-screen bg-sand-100 pt-20">
    <PublicNavbar />

    <div class="mx-auto max-w-5xl space-y-6 p-6 md:p-10">
      <div v-if="errorMessage" class="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sticky top-20 z-40">
        {{ errorMessage }}
      </div>
      <div class="grid gap-3 md:grid-cols-3">
        <div
          v-for="step in stepCards"
          :key="step.number"
          class="rounded-2xl border px-4 py-3"
          :class="step.active ? 'border-primary-600 bg-primary-100' : 'border-sand-300 bg-sand-50'"
        >
          <div class="flex items-center gap-3">
            <div
              class="flex size-8 items-center justify-center rounded-full text-sm font-semibold"
              :class="step.active ? 'bg-primary-800 text-white' : 'bg-primary-900 text-white'"
            >
              {{ step.number }}
            </div>
            <Typography variant="s2">{{ step.title }}</Typography>
          </div>
        </div>
      </div>

      <form
        v-if="currentStep === 1"
        class="grid grid-cols-1 gap-5 rounded-3xl border border-sand-300 bg-sand-50 p-6"
        @submit.prevent="continueToFormStepTwo"
      >
        <div class="space-y-1">
          <h2 class="text-[18px] font-medium text-grey-900">Langkah 1 — Masukkan nomor HP</h2>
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

        <!-- moved errorMessage banner to top of the form for better visibility -->

        <div class="flex gap-3">
          <Button type="button" variant="outline" class="rounded-[7px] border-sand-300 bg-sand-50" @click="goBackToHome">Kembali</Button>
          <Button type="submit" :disabled="isCheckingPhone">
            {{ isCheckingPhone ? 'Memeriksa...' : 'Lanjut Isi Data' }}
          </Button>
        </div>
      </form>

      <form
        v-else-if="currentStep === 2"
        class="space-y-4"
        @submit.prevent="submitBooking"
      >
        <div class="grid grid-cols-1 items-start gap-3.5 lg:grid-cols-2">
          <section class="rounded-[14px] border border-sand-300 bg-sand-50 p-5">
            <header class="space-y-1 border-b border-sand-300 pb-4">
              <Typography variant="h5">Informasi & jadwal</Typography>
              <Typography variant="b3" color="text-grey-600">No. HP customer: {{ form.no_hp }}</Typography>
            </header>

            <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div class="grid gap-2">
                <label :class="labelClass">Nama <span class="text-red-500">*</span></label>
                <Input v-model="form.nama" :class="inputClass" required />
              </div>

              <div class="grid gap-2">
                <label :class="labelClass">Kota <span class="text-red-500">*</span></label>
                <select
                  v-model="form.kota"
                  :class="inputClass"
                  required
                >
                  <option disabled value="">Pilih kota...</option>
                  <option value="Serang">Serang</option>
                  <option value="Cilegon">Cilegon</option>
                  <option value="Batam">Batam</option>
                </select>
              </div>

              <div class="relative grid gap-2 md:col-span-2">
                <label :class="labelClass">Alamat <span class="text-red-500">*</span></label>
                <Input
                  v-model="form.alamat"
                  required
                  :class="inputClass"
                  placeholder="Cari alamat..."
                  @input="handleAddressInput"
                  @focus="showAddressSuggestions = true"
                  @blur="handleAddressBlur"
                />
                <div
                  v-if="showAddressSuggestions && (isAddressLoading || addressSuggestions.length)"
                  class="absolute top-18 z-20 max-h-64 w-full overflow-auto rounded-[7px] border border-sand-300 bg-sand-50"
                >
                  <div v-if="isAddressLoading" class="px-3 py-2 text-sm text-grey-500">
                    Mencari alamat...
                  </div>
                  <button
                    v-for="(suggestion, idx) in addressSuggestions"
                    :key="`${suggestion.lat}-${suggestion.lon}-${idx}`"
                    type="button"
                    class="block w-full border-b border-sand-300 px-3 py-2 text-left text-sm text-grey-700 hover:bg-sand-200 last:border-b-0"
                    @click="handleSelectAddress(suggestion)"
                  >
                    {{ suggestion.display_name }}
                  </button>
                </div>
              </div>

              <div class="grid gap-2">
                <label :class="labelClass">Kelurahan</label>
                <Input v-model="form.kelurahan" :class="inputClass" />
              </div>

              <div class="grid gap-2">
                <label :class="labelClass">Kecamatan</label>
                <Input v-model="form.kecamatan" :class="inputClass" />
              </div>

              <div class="grid gap-2">
                <label :class="labelClass">Tanggal <span class="text-red-500">*</span></label>
                <Input
                  v-model="form.tgl_treatment"
                  type="date"
                  :min="minBookingDate"
                  :max="maxBookingDate"
                  required
                  :class="inputClass"
                />
              </div>

              <div class="grid gap-2">
                <label :class="labelClass">Aromaterapi <span class="text-red-500">*</span></label>
                <select
                  v-model="form.aromatherapy_oil"
                  :class="inputClass"
                  required
                >
                  <option value="JASMINE">Jasmine</option>
                  <option value="LAVENDER">Lavender</option>
                  <option value="ROSE">Rose</option>
                  <option value="SANDALWOOD">Sandalwood</option>
                </select>
              </div>
            </div>

            <div class="mt-5 border-t border-sand-300 pt-4">
              <p :class="labelClass">Pilih jam</p>
              <div class="mt-3 flex flex-wrap gap-2">
                <button
                  v-for="slot in TREATMENT_TIME_SLOTS"
                  :key="slot"
                  type="button"
                  class="rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
                  :class="
                    isTimeSlotBooked(slot)
                      ? 'cursor-not-allowed border-sand-300 bg-sand-200 text-grey-400 opacity-30'
                      : normalizeSlotToDisplay(form.jam_treatment) === normalizeSlotToDisplay(slot)
                        ? 'border-primary-700 bg-primary-800 text-white'
                        : 'border-sand-300 bg-sand-50 text-grey-700 hover:border-primary-300'
                  "
                  :disabled="isTimeSlotBooked(slot)"
                  @click="selectTimeSlot(slot)"
                >
                  {{ normalizeSlotToDisplay(slot) }}
                </button>
              </div>
            </div>

            <div class="mt-4 grid gap-2">
              <label :class="labelClass">Tahu Sènaira dari</label>
              <div class="rounded-[7px] border border-sand-300 bg-sand-200 p-3">
                <div class="grid gap-2 sm:grid-cols-2">
                  <label
                    v-for="option in REFERRAL_OPTIONS"
                    :key="option"
                    class="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-sand-50"
                  >
                    <input
                      type="checkbox"
                      :checked="selectedReferralSources.includes(option)"
                      class="size-4 rounded border-sand-300"
                      @change="toggleReferralOption(option)"
                    />
                    <span class="text-sm text-grey-700">{{ option }}</span>
                  </label>
                </div>

                <div v-if="selectedReferralSources.includes('Lainnya')" class="mt-3">
                  <Input
                    v-model="referralOtherText"
                    :class="inputClass"
                    placeholder="Tuliskan sumber lainnya"
                    @input="syncTahuDari"
                  />
                </div>
              </div>
            </div>

            <div class="mt-4 grid gap-2">
              <label :class="labelClass">Kondisi khusus</label>
              <Input v-model="form.kondisi_khusus" :class="inputClass" placeholder="Hamil / medis" />
            </div>

            <div class="mt-4 grid gap-2">
              <label :class="labelClass">Voucher / Promo Tersedia</label>
              <p class="text-xs text-grey-500">
                Total kunjungan customer: {{ customerBookingCount }}x
              </p>

              <div v-if="availableLoyaltyVouchers.length" class="grid gap-2">
                <button
                  v-for="voucher in availableLoyaltyVouchers"
                  :key="voucher.code"
                  type="button"
                  class="w-full rounded-[9px] border p-3 text-left transition-colors"
                  :class="selectedLoyaltyVoucherCode === voucher.code ? 'border-primary-400 bg-primary-50' : 'border-sand-300 bg-sand-50 hover:border-primary-200'"
                  @click="toggleLoyaltyVoucher(voucher.code)"
                >
                  <div class="flex items-center justify-between gap-3">
                    <div>
                      <p class="text-[13px] font-medium text-grey-800">Gratis layanan termurah kamu</p>
                      <p class="mt-0.5 text-[11px] text-grey-500">Eligible mulai kunjungan ke-{{ voucher.minVisits }}</p>
                    </div>
                    <span
                      class="inline-flex size-5 items-center justify-center rounded-full border"
                      :class="selectedLoyaltyVoucherCode === voucher.code ? 'border-primary-700 bg-primary-700 text-white' : 'border-sand-300 bg-sand-50 text-transparent'"
                    >
                      ✓
                    </span>
                  </div>
                </button>
              </div>

              <p v-else class="text-xs text-grey-500">
                Voucher loyalty tersedia mulai kunjungan ke-4.
              </p>

              <div v-if="bookingPromos.length" class="mt-2 space-y-2 border-t border-sand-300 pt-3">
                <p class="text-xs font-semibold uppercase tracking-[0.15em] text-grey-500">Promo Aktif</p>
                <div class="space-y-2">
                  <button
                    v-for="promo in bookingPromos"
                    :key="promo.id"
                    type="button"
                    :disabled="!isPromoEligible(promo)"
                    class="relative w-full rounded-[9px] border p-3 text-left transition-colors"
                    :class="{
                      'border-primary-400 bg-primary-50': selectedPromoId === promo.id,
                      'border-sand-300 bg-sand-50 hover:border-primary-200 cursor-pointer': selectedPromoId !== promo.id && isPromoEligible(promo),
                      'border-sand-300 bg-sand-200 cursor-not-allowed opacity-50': !isPromoEligible(promo),
                    }"
                    @click="togglePromoSelection(promo.id)"
                  >
                    <div class="flex items-start justify-between gap-3">
                      <div class="flex-1">
                        <p class="text-[13px] font-medium text-grey-800">{{ promo.title }}</p>
                        <p class="mt-0.5 text-[11px] text-grey-500">{{ promo.description }}</p>
                      </div>
                      <div class="text-right">
                        <span
                          class="mt-1 inline-flex size-5 items-center justify-center rounded-full border"
                          :class="selectedPromoId === promo.id ? 'border-primary-700 bg-primary-700 text-white' : 'border-sand-300 bg-sand-50 text-transparent'"
                        >
                          ✓
                        </span>
                      </div>
                    </div>

                    <!-- Disabled hint -->
                    <div v-if="!isPromoEligible(promo)" class="mt-2 border-t border-sand-300 pt-2 text-[10px] text-grey-500">
                      {{ getPromoDisabledReason(promo) }}
                    </div>
                  </button>
                </div>
              </div>

              <p v-if="!availableLoyaltyVouchers.length && !bookingPromos.length" class="text-xs text-grey-500">
                Belum ada voucher yang bisa dipilih saat ini.
              </p>
            </div>

            <div class="mt-5 sticky bottom-0 rounded-[7px] border border-sand-300 bg-sand-50 px-4 py-3">
              <div class="space-y-2">
                <div v-if="appliedTotalDiscount > 0" class="flex items-center justify-between text-sm">
                  <span class="text-grey-600">Harga layanan:</span>
                  <span class="text-grey-700">{{ formattedSelectedTotalPrice }}</span>
                </div>
                <div v-if="appliedTotalDiscount > 0" class="flex items-center justify-between border-t border-sand-300 pt-2 text-sm font-medium">
                  <span class="text-green-600">Diskon:</span>
                  <span class="text-green-600">-{{ formattedPromoDiscount }}</span>
                </div>
                <div v-if="selectedLoyaltyVoucherCode && appliedLoyaltyDiscount > 0" class="text-[11px] text-grey-500">
                  Loyalty: Gratis layanan termurah kamu
                </div>
              </div>
              <div class="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p class="text-[10px] font-semibold uppercase tracking-[0.2em] text-grey-500">Total</p>
                  <p class="text-lg font-semibold text-primary-800">{{ formattedFinalPrice }}</p>
                </div>
                <div class="flex gap-2">
                  <Button type="button" variant="ghost" class="rounded-[7px]" @click="currentStep = 1">Kembali</Button>
                  <Button type="submit" class="rounded-[7px] bg-primary-800 hover:bg-primary-700" :disabled="isLoading">
                    {{ isLoading ? 'Menyimpan...' : 'Lanjut →' }}
                  </Button>
                </div>
              </div>
            </div>
          </section>

          <section class="rounded-[14px] border border-sand-300 bg-sand-50 p-5">
            <header class="space-y-1 border-b border-sand-300 pb-4">
              <Typography variant="h5">Pilih layanan</Typography>
              <Typography variant="b3" color="text-grey-600">Boleh pilih lebih dari satu</Typography>
            </header>

            <div class="mt-4 space-y-3">
              <div
                v-for="category in layananByCategory"
                :key="category.key"
                class="rounded-[10px] border border-sand-300 bg-sand-50"
              >
                <button
                  type="button"
                  class="flex w-full items-center justify-between px-3 py-2 text-left"
                  @click="toggleServiceCategory(category.key)"
                >
                  <span class="text-[13px] font-medium text-grey-800">{{ category.title }}</span>
                  <span class="text-xs text-grey-500">{{ expandedServiceCategory === category.key ? '▲' : '▼' }}</span>
                </button>

                <div v-if="expandedServiceCategory === category.key" class="space-y-2 border-t border-sand-300 p-3">
                  <button
                    v-for="layanan in category.items"
                    :key="layanan.id"
                    type="button"
                    class="w-full rounded-[9px] border p-3 text-left transition-colors"
                    :class="isServiceSelected(layanan.nama) ? 'border-primary-400 bg-primary-50' : 'border-sand-300 bg-sand-50 hover:border-primary-200'"
                    @click="toggleServiceSelection(layanan.nama)"
                  >
                    <div class="flex items-start justify-between gap-3">
                      <div>
                        <p class="text-[13px] font-medium text-grey-800">{{ layanan.nama }}</p>
                        <p class="mt-0.5 text-[11px] text-grey-500">{{ layanan.durasi_menit }} menit</p>
                      </div>
                      <div class="text-right">
                        <p class="text-sm font-semibold text-primary-700">{{ formatLayananPrice(layanan.harga) }}</p>
                        <span
                          class="mt-1 inline-flex size-5 items-center justify-center rounded-full border"
                          :class="isServiceSelected(layanan.nama) ? 'border-primary-700 bg-primary-700 text-white' : 'border-sand-300 bg-sand-50 text-transparent'"
                        >
                          ✓
                        </span>
                      </div>
                    </div>

                    <div
                      v-if="expandedServiceDetail === layanan.nama"
                      class="mt-3 border-t border-primary-100 pt-2 text-[11px] leading-5 text-grey-500"
                    >
                      {{ layanan.deskripsi || 'Perawatan premium untuk relaksasi tubuh dan pemulihan energi harian.' }}
                    </div>
                  </button>
                </div>
              </div>

              <p v-if="!layananOptions.length" class="text-sm text-grey-500">Belum ada layanan aktif yang tersedia.</p>
            </div>

            <div class="mt-5 rounded-[7px] border border-sand-300 bg-sand-50 px-4 py-3">
              <p class="text-[10px] font-semibold uppercase tracking-[0.2em] text-grey-500">Ringkasan layanan</p>
              <p class="mt-2 line-clamp-2 text-sm text-grey-700">{{ selectedServiceSummary }}</p>
              <p class="mt-3 text-sm font-semibold text-primary-800">Total: {{ formattedSelectedTotalPrice }}</p>
            </div>
          </section>
        </div>

        <div v-if="errorMessage" class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {{ errorMessage }}
        </div>
      </form>

      <div v-else-if="currentStep === 3 && successSummary" class="space-y-5 rounded-3xl border border-sand-300 bg-sand-50 p-6 shadow-sm">
        <div class="space-y-1">
          <Typography variant="h5">Booking Berhasil</Typography>
          <Typography variant="b3" color="text-grey-500">
            Berikut ringkasan booking kamu. Sistem sedang mengarahkan ke WhatsApp admin untuk konfirmasi.
          </Typography>
        </div>

        <div class="grid gap-3 rounded-2xl bg-sand-200 p-5 text-sm text-grey-700 md:grid-cols-2">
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
