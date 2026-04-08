<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import Typography from '@/components/common/Typography.vue'
import type { Promo, PromoContentType, PromoCreatePayload, PromoPostingState } from '@/types/promo'

interface PromoFormState {
  title: string
  description: string
  image: string
  external_link: string
  content_type: PromoContentType
  posting_state: PromoPostingState
  start_date: string
  end_date: string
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
})

const localErrors = reactive<Record<string, string>>({})

function applyInitialValues() {
  form.title = props.initial?.title ?? ''
  form.description = props.initial?.description ?? ''
  form.image = props.initial?.image ?? ''
  form.external_link = props.initial?.external_link ?? ''
  form.content_type = props.initial?.content_type ?? 'promo'
  form.posting_state = props.initial?.posting_state ?? 'draft'
  form.start_date = props.initial?.start_date ?? ''
  form.end_date = props.initial?.end_date ?? ''
}

watch(
  () => props.initial,
  () => applyInitialValues(),
  { immediate: true, deep: true },
)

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
  if (form.external_link && !isValidUrl(form.external_link)) localErrors.external_link = 'External link harus berupa URL yang valid.'

  if (form.start_date && form.end_date && form.end_date < form.start_date) {
    localErrors.end_date = 'End date harus sama atau lebih besar dari start date.'
  }

  return Object.keys(localErrors).length === 0
}

function buildPayload(): PromoCreatePayload {
  return {
    title: form.title.trim(),
    description: form.description.trim(),
    image: form.image.trim() || null,
    external_link: form.external_link.trim() || null,
    start_date: form.start_date || null,
    end_date: form.end_date || null,
    content_type: form.content_type,
    posting_state: form.posting_state,
    cta_type: form.content_type === 'event' ? 'register' : 'use',
  }
}

function handleSubmit() {
  if (!validate()) return
  emit('submit', buildPayload())
}
</script>

<template>
  <form class="space-y-6" @submit.prevent="handleSubmit">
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

      <div class="space-y-2 md:col-span-2">
        <Typography variant="label">External Link</Typography>
        <Input v-model="form.external_link" placeholder="https://..." />
        <p v-if="fieldError('external_link')" class="text-xs text-red-600">{{ fieldError('external_link') }}</p>
      </div>

      <div class="space-y-2">
        <Typography variant="label">Content Type</Typography>
        <select
          v-model="form.content_type"
          class="h-11 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none"
        >
          <option value="promo">Promo</option>
          <option value="event">Event</option>
        </select>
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

    <div class="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
      <Button type="button" variant="outline" :disabled="isLoading" @click="emit('cancel')">Batal</Button>
      <Button type="submit" :disabled="isLoading">
        {{ isLoading ? 'Menyimpan...' : submitLabel }}
      </Button>
    </div>
  </form>
</template>
