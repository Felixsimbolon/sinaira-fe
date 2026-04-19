<script setup lang="ts">
import { computed, reactive, watch, ref, onMounted } from 'vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import Typography from '@/components/common/Typography.vue'
import type { Promo, PromoContentType, PromoCreatePayload, PromoPostingState } from '@/types/promo'
import type { Layanan } from '@/types/layanan'

interface PromoFormState {
  title: string
  description: string
  image: string
  external_link: string
  content_type: PromoContentType
  posting_state: PromoPostingState
  start_date: string
  end_date: string
  // Condition fields
  min_total_price: string
  applicable_service_ids: string[]
  // Benefit fields
  benefit_type: 'free_service' | 'discount_nominal' | 'discount_percent' | null
  benefit_free_service_id: string | null
  benefit_discount_amount: string
  benefit_discount_percent: string
  // Visibility
  show_in_booking: boolean
}

const props = defineProps<{
  mode: 'create' | 'edit'
  initial?: Partial<Promo>
  isLoading?: boolean
  serverErrors?: Record<string, string[] | string>
}>()

const emit = defineEmits<{
  (e: 'submit', value: PromoCreatePayload): void
  (e: 'cancel'): void
}>()

const form = reactive<PromoFormState>({
  title: '',
  description: '',
  image: '',
  external_link: '',
  content_type: 'promo',
  posting_state: 'draft',
  start_date: '',
  end_date: '',
  min_total_price: '',
  applicable_service_ids: [],
  benefit_type: null,
  benefit_free_service_id: null,
  benefit_discount_amount: '',
  benefit_discount_percent: '',
  show_in_booking: true,
})

const localErrors = reactive<Record<string, string>>({})
const layananOptions = ref<Layanan[]>([])
const isLoadingLayanan = ref(false)

const isPromo = computed(() => form.content_type === 'promo')

function applyInitialValues() {
  form.title = props.initial?.title ?? ''
  form.description = props.initial?.description ?? ''
  form.image = props.initial?.image ?? ''
  form.external_link = props.initial?.external_link ?? ''
  form.content_type = props.initial?.content_type ?? 'promo'
  form.posting_state = props.initial?.posting_state ?? 'draft'
  form.start_date = props.initial?.start_date ?? ''
  form.end_date = props.initial?.end_date ?? ''
  form.min_total_price = props.initial?.min_total_price ? String(props.initial.min_total_price) : ''
  form.applicable_service_ids = (props.initial?.applicable_service_ids ?? []).map((id) => String(id))
  form.benefit_type = props.initial?.benefit_type ?? null
  form.benefit_free_service_id = props.initial?.benefit_free_service_id ? String(props.initial.benefit_free_service_id) : null
  form.benefit_discount_amount = props.initial?.benefit_discount_amount ? String(props.initial.benefit_discount_amount) : ''
  form.benefit_discount_percent = props.initial?.benefit_discount_percent ? String(props.initial.benefit_discount_percent) : ''
  form.show_in_booking = props.initial?.show_in_booking ?? true
}

watch(
  () => props.initial,
  () => applyInitialValues(),
  { immediate: true, deep: true },
)

onMounted(async () => {
  try {
    isLoadingLayanan.value = true
    const response = await fetch('/api/layanan/?is_active=true')
    if (response.ok) {
      const { data } = await response.json()
      layananOptions.value = Array.isArray(data) ? data : []
    }
  } catch {
    layananOptions.value = []
  } finally {
    isLoadingLayanan.value = false
  }
})

const previewImage = computed(() => form.image.trim())
const submitLabel = computed(() => (props.mode === 'create' ? 'Simpan Promo/Event' : 'Perbarui Promo/Event'))

function clearErrors() {
  Object.keys(localErrors).forEach((key) => {
    delete localErrors[key]
  })
}

function normalizeServerError(field: string): string {
  const value = props.serverErrors?.[field]
  if (!value) return ''
  return Array.isArray(value) ? value[0] ?? '' : value
}

function fieldError(field: keyof PromoFormState | string) {
  return localErrors[field] || normalizeServerError(String(field))
}

function isValidUrl(value: string) {
  if (!value.trim()) return true
  try {
    new URL(value)
    return true
  } catch {
    return false
  }
}

function validate() {
  clearErrors()

  if (!form.title.trim()) localErrors.title = 'Title wajib diisi.'
  if (!form.description.trim()) localErrors.description = 'Description wajib diisi.'
  if (form.image && !isValidUrl(form.image)) localErrors.image = 'Image harus berupa URL yang valid.'

  if (!isPromo.value && form.external_link && !isValidUrl(form.external_link)) {
    localErrors.external_link = 'External link harus berupa URL yang valid.'
  }

  if (form.start_date && form.end_date && form.end_date < form.start_date) {
    localErrors.end_date = 'End date harus sama atau lebih besar dari start date.'
  }

  // Promo-specific validation
  if (isPromo.value) {
    if (form.benefit_type === 'free_service' && !form.benefit_free_service_id) {
      localErrors.benefit_free_service_id = 'Pilih layanan gratis.'
    }

    if (form.benefit_type === 'discount_percent') {
      const percent = Number(form.benefit_discount_percent) || 0
      if (percent > 100) {
        localErrors.benefit_discount_percent = 'Maksimal 100%'
      }
    }
  }

  return Object.keys(localErrors).length === 0
}

function buildPayload(): PromoCreatePayload {
  const payload: PromoCreatePayload = {
    title: form.title.trim(),
    description: form.description.trim(),
    image: form.image.trim() || null,
    start_date: form.start_date || null,
    end_date: form.end_date || null,
    content_type: form.content_type,
    posting_state: form.posting_state,
    cta_type: form.content_type === 'event' ? 'register' : 'use',
  }

  if (isPromo.value) {
    // Include promo-specific fields
    payload.min_total_price = form.min_total_price ? Number(form.min_total_price) : null
    payload.applicable_service_ids = form.applicable_service_ids.map((id) => Number(id))
    payload.benefit_type = form.benefit_type
    payload.benefit_free_service_id = form.benefit_free_service_id ? Number(form.benefit_free_service_id) : null
    payload.benefit_discount_amount = form.benefit_discount_amount ? Number(form.benefit_discount_amount) : null
    payload.benefit_discount_percent = form.benefit_discount_percent ? Number(form.benefit_discount_percent) : null
    payload.show_in_booking = form.show_in_booking
    // Clear event-only field
    payload.external_link = null
  } else {
    // Event-specific fields
    payload.external_link = form.external_link.trim() || null
    // Clear promo fields
    payload.min_total_price = null
    payload.applicable_service_ids = []
    payload.benefit_type = null
    payload.benefit_free_service_id = null
    payload.benefit_discount_amount = null
    payload.benefit_discount_percent = null
    payload.show_in_booking = false
  }

  return payload
}

function handleSubmit() {
  if (!validate()) return
  emit('submit', buildPayload())
}

function toggleServiceSelection(serviceId: string) {
  if (form.applicable_service_ids.includes(serviceId)) {
    form.applicable_service_ids = form.applicable_service_ids.filter((id) => id !== serviceId)
  } else {
    form.applicable_service_ids = [...form.applicable_service_ids, serviceId]
  }
}

function formatPrice(value: string): string {
  if (!value) return ''
  const num = Number(value)
  return new Intl.NumberFormat('id-ID').format(num)
}
</script>

<template>
  <form class="space-y-6" @submit.prevent="handleSubmit">
    <!-- Type Switcher (Promo vs Event) -->
    <div class="grid grid-cols-2 gap-3">
      <button
        type="button"
        :class="{
          'rounded-2xl border-2 border-primary-600 bg-primary-50 p-4': form.content_type === 'promo',
          'rounded-2xl border-2 border-sand-300 bg-sand-50 p-4 hover:border-sand-400': form.content_type !== 'promo',
        }"
        @click="form.content_type = 'promo'"
      >
        <p class="text-sm font-semibold text-grey-900">Promo</p>
        <p class="mt-1 text-xs text-grey-600">Dengan diskon & kondisi</p>
      </button>

      <button
        type="button"
        :class="{
          'rounded-2xl border-2 border-primary-600 bg-primary-50 p-4': form.content_type === 'event',
          'rounded-2xl border-2 border-sand-300 bg-sand-50 p-4 hover:border-sand-400': form.content_type !== 'event',
        }"
        @click="form.content_type = 'event'"
      >
        <p class="text-sm font-semibold text-grey-900">Event</p>
        <p class="mt-1 text-xs text-grey-600">Acara & registrasi</p>
      </button>
    </div>

    <div class="grid gap-4 md:grid-cols-2">
      <div class="space-y-2 md:col-span-2">
        <Typography variant="label">Title</Typography>
        <Input v-model="form.title" placeholder="Masukkan judul promo atau event" />
        <p v-if="fieldError('title')" class="text-xs text-red-600">{{ fieldError('title') }}</p>
      </div>

      <div class="space-y-2 md:col-span-2">
        <Typography variant="label">Description</Typography>
        <Textarea
          v-model="form.description"
          :rows="6"
          placeholder="Tulis deskripsi lengkap promo/event"
        />
        <p v-if="fieldError('description')" class="text-xs text-red-600">{{ fieldError('description') }}</p>
      </div>

      <div class="space-y-2 md:col-span-2">
        <Typography variant="label">Image URL</Typography>
        <Input v-model="form.image" placeholder="https://..." />
        <p v-if="fieldError('image')" class="text-xs text-red-600">{{ fieldError('image') }}</p>
        <div v-if="previewImage" class="overflow-hidden rounded-xl border border-grey-200 bg-grey-50">
          <img
            :src="previewImage"
            alt="Promo preview"
            class="h-56 w-full object-cover"
            loading="lazy"
          />
        </div>
      </div>

      <!-- Event: External Link -->
      <div v-if="!isPromo" class="space-y-2 md:col-span-2">
        <Typography variant="label">External Link</Typography>
        <Input v-model="form.external_link" placeholder="https://..." />
        <p v-if="fieldError('external_link')" class="text-xs text-red-600">{{ fieldError('external_link') }}</p>
      </div>

      <div class="space-y-2">
        <Typography variant="label">Posting State</Typography>
        <select
          v-model="form.posting_state"
          class="h-11 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none"
        >
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      <div class="space-y-2">
        <Typography variant="label">Start Date</Typography>
        <Input v-model="form.start_date" type="date" />
      </div>

      <div class="space-y-2">
        <Typography variant="label">End Date</Typography>
        <Input v-model="form.end_date" type="date" />
        <p v-if="fieldError('end_date')" class="text-xs text-red-600">{{ fieldError('end_date') }}</p>
      </div>
    </div>

    <!-- Promo: Kondisi Section -->
    <div v-if="isPromo" class="rounded-lg border border-sand-300 bg-sand-50 p-5">
      <Typography variant="s2" class="mb-4">Kondisi Promo <span class="text-xs text-grey-500">(opsional)</span></Typography>

      <div class="space-y-4">
        <!-- Min Total Price -->
        <div class="space-y-2">
          <Typography variant="label">Minimum Total Harga</Typography>
          <div class="relative">
            <span class="absolute left-3 top-1/2 -translate-y-1/2 text-grey-600">Rp</span>
            <Input
              v-model="form.min_total_price"
              type="number"
              placeholder="Kosongkan jika tidak ada minimum"
              class="pl-10"
            />
          </div>
          <p class="text-xs text-grey-500">Kosongkan = berlaku untuk semua harga</p>
        </div>

        <!-- Applicable Services -->
        <div class="space-y-2">
          <Typography variant="label">Berlaku Untuk Layanan</Typography>
          <div v-if="isLoadingLayanan" class="text-sm text-grey-500">Memuat layanan...</div>
          <div v-else-if="layananOptions.length" class="flex flex-wrap gap-2">
            <button
              v-for="layanan in layananOptions"
              :key="layanan.id"
              type="button"
              :class="{
                'rounded-full border-2 border-primary-600 bg-primary-100 px-3 py-1.5 text-xs font-medium text-primary-800': form.applicable_service_ids.includes(
                  layanan.id,
                ),
                'rounded-full border border-sand-300 bg-sand-200 px-3 py-1.5 text-xs font-medium text-grey-700 hover:border-primary-300': !form.applicable_service_ids.includes(
                  layanan.id,
                ),
              }"
              @click="toggleServiceSelection(layanan.id)"
            >
              {{ layanan.nama }}
            </button>
          </div>
          <p class="text-xs text-grey-500">Kosongkan = berlaku untuk semua layanan</p>
        </div>
      </div>
    </div>

    <!-- Promo: Benefit Section -->
    <div v-if="isPromo" class="rounded-lg border border-sand-300 bg-sand-50 p-5">
      <Typography variant="s2" class="mb-4">Benefit Promo</Typography>

      <!-- Benefit Type Selection -->
      <div class="mb-4 space-y-2">
        <Typography variant="label">Jenis Benefit</Typography>
        <div class="grid grid-cols-3 gap-2">
          <button
            type="button"
            :class="{
              'rounded-lg border-2 border-primary-600 bg-primary-50 p-3': form.benefit_type === 'free_service',
              'rounded-lg border border-sand-300 bg-sand-50 p-3 hover:border-primary-200': form.benefit_type !== 'free_service',
            }"
            @click="() => { form.benefit_type = 'free_service'; form.benefit_free_service_id = null; }"
          >
            <p class="text-xs font-semibold text-grey-900">Gratis Layanan</p>
          </button>

          <button
            type="button"
            :class="{
              'rounded-lg border-2 border-primary-600 bg-primary-50 p-3': form.benefit_type === 'discount_nominal',
              'rounded-lg border border-sand-300 bg-sand-50 p-3 hover:border-primary-200': form.benefit_type !== 'discount_nominal',
            }"
            @click="() => { form.benefit_type = 'discount_nominal'; form.benefit_free_service_id = null; }"
          >
            <p class="text-xs font-semibold text-grey-900">Potongan Nominal</p>
          </button>

          <button
            type="button"
            :class="{
              'rounded-lg border-2 border-primary-600 bg-primary-50 p-3': form.benefit_type === 'discount_percent',
              'rounded-lg border border-sand-300 bg-sand-50 p-3 hover:border-primary-200': form.benefit_type !== 'discount_percent',
            }"
            @click="() => { form.benefit_type = 'discount_percent'; form.benefit_free_service_id = null; }"
          >
            <p class="text-xs font-semibold text-grey-900">Potongan Persen</p>
          </button>
        </div>
      </div>

      <!-- Cascading Benefit Fields -->
      <div class="space-y-2">
        <div v-if="form.benefit_type === 'free_service'" class="space-y-2">
          <Typography variant="label">Pilih Layanan Gratis</Typography>
          <select
            v-model="form.benefit_free_service_id"
            class="h-11 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none"
          >
            <option :value="null">-- Pilih layanan --</option>
            <option v-for="layanan in layananOptions" :key="layanan.id" :value="layanan.id">
              {{ layanan.nama }}
            </option>
          </select>
          <p v-if="fieldError('benefit_free_service_id')" class="text-xs text-red-600">
            {{ fieldError('benefit_free_service_id') }}
          </p>
        </div>

        <div v-if="form.benefit_type === 'discount_nominal'" class="space-y-2">
          <Typography variant="label">Nominal Diskon</Typography>
          <div class="relative">
            <span class="absolute left-3 top-1/2 -translate-y-1/2 text-grey-600">Rp</span>
            <Input
              v-model="form.benefit_discount_amount"
              type="number"
              placeholder="0"
              class="pl-10"
            />
          </div>
          <p v-if="form.benefit_discount_amount" class="text-xs text-grey-500">
            Diskon: Rp {{ formatPrice(form.benefit_discount_amount) }}
          </p>
        </div>

        <div v-if="form.benefit_type === 'discount_percent'" class="space-y-2">
          <Typography variant="label">Persen Diskon</Typography>
          <div class="relative">
            <Input
              v-model="form.benefit_discount_percent"
              type="number"
              min="0"
              max="100"
              placeholder="0"
              class="pr-8"
            />
            <span class="absolute right-3 top-1/2 -translate-y-1/2 text-grey-600">%</span>
          </div>
          <p v-if="fieldError('benefit_discount_percent')" class="text-xs text-red-600">
            {{ fieldError('benefit_discount_percent') }}
          </p>
        </div>
      </div>

      <!-- Show in Booking Toggle -->
      <div class="mt-5 border-t border-sand-300 pt-4">
        <label class="flex items-center gap-3">
          <input
            v-model="form.show_in_booking"
            type="checkbox"
            class="size-4 rounded border-sand-300"
          />
          <span class="text-sm font-medium text-grey-900">Tampilkan di halaman booking customer</span>
        </label>
      </div>
    </div>

    <div class="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
      <Button type="button" variant="outline" :disabled="isLoading" @click="emit('cancel')">Batal</Button>
      <Button type="submit" :disabled="isLoading">
        {{ isLoading ? 'Menyimpan...' : submitLabel }}
      </Button>
    </div>
  </form>
</template>
