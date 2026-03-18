<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Typography from '@/components/common/Typography.vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { createReview, getReviewContextByToken } from '@/api/reviews'
import type { ReviewContext, ReviewItem } from '@/types/review'

const route = useRoute()
const router = useRouter()

const token = computed(() => String(route.query.token ?? '').trim())

const isLoadingContext = ref(false)
const isSubmitting = ref(false)
const contextError = ref('')
const submitError = ref('')
const submitSuccess = ref('')

const reviewContext = ref<ReviewContext | null>(null)
const submittedReview = ref<ReviewItem | null>(null)

const form = reactive({
  rating: 0,
  comment: '',
})

const selectedReview = computed(() => submittedReview.value ?? reviewContext.value?.existing_review ?? null)
const isLocked = computed(() => !!selectedReview.value)

function normalizeApiError(error: any, fallback: string) {
  const apiError = error?.response?.data

  if (typeof apiError === 'string') {
    return apiError
  }

  if (typeof apiError?.error === 'string') {
    return apiError.error
  }

  if (typeof apiError?.detail === 'string') {
    return apiError.detail
  }

  if (apiError && typeof apiError === 'object') {
    const firstField = Object.keys(apiError)[0]
    const firstMessage = firstField ? apiError[firstField]?.[0] : undefined
    if (typeof firstMessage === 'string') {
      return firstMessage
    }
  }

  return fallback
}

function setRating(value: number) {
  if (isLocked.value) return
  form.rating = value
  submitError.value = ''
}

async function loadContext() {
  contextError.value = ''
  submitError.value = ''
  submitSuccess.value = ''
  isLoadingContext.value = true

  if (!token.value) {
    contextError.value = 'Link review tidak valid. Token tidak ditemukan.'
    isLoadingContext.value = false
    return
  }

  try {
    const { data } = await getReviewContextByToken(token.value)
    reviewContext.value = data

    if (data.existing_review) {
      submittedReview.value = data.existing_review
      form.rating = data.existing_review.rating
      form.comment = data.existing_review.comment
    }
  } catch (error: any) {
    contextError.value = normalizeApiError(error, 'Gagal memuat konteks review.')
  } finally {
    isLoadingContext.value = false
  }
}

async function submitReview() {
  submitError.value = ''
  submitSuccess.value = ''

  if (!reviewContext.value) {
    submitError.value = 'Data booking tidak tersedia.'
    return
  }

  if (reviewContext.value.status !== 'COMPLETED') {
    submitError.value = 'Review hanya tersedia untuk booking yang sudah completed.'
    return
  }

  if (isLocked.value) {
    submitError.value = 'Review untuk booking ini sudah dikirim dan tidak dapat diubah lagi.'
    return
  }

  if (!form.rating) {
    submitError.value = 'Rating wajib diisi sebelum review dikirim.'
    return
  }

  isSubmitting.value = true

  try {
    const { data } = await createReview({
      booking_id: reviewContext.value.booking_id,
      review_token: token.value,
      rating: form.rating,
      comment: form.comment,
    })

    submittedReview.value = data.data
    submitSuccess.value = 'Terima kasih, review berhasil dikirim.'
  } catch (error: any) {
    submitError.value = normalizeApiError(error, 'Gagal mengirim review.')
  } finally {
    isSubmitting.value = false
  }
}

onMounted(loadContext)
</script>

<template>
  <div class="min-h-screen bg-linear-to-b from-primary-200/30 via-white to-grey-50">
    <div class="mx-auto max-w-3xl space-y-6 p-6 md:p-10">
      <section class="rounded-3xl border border-primary-200 bg-white p-6 shadow-sm md:p-8">
        <div class="flex items-start justify-between gap-4">
          <div class="space-y-1">
            <Typography variant="h4">Form Review Terapis</Typography>
            <Typography variant="b3" color="text-grey-500">
              Berikan rating dan komentar untuk sesi yang sudah selesai.
            </Typography>
          </div>
          <Button variant="outline" @click="router.push('/')">Beranda</Button>
        </div>
      </section>

      <section v-if="isLoadingContext" class="rounded-3xl border bg-white p-8 text-center">
        <Typography variant="b1" color="text-grey-500">Memuat data booking...</Typography>
      </section>

      <section
        v-else-if="contextError"
        class="rounded-3xl border border-red-200 bg-red-50 p-6 text-center"
      >
        <Typography variant="b1" color="text-red-600">{{ contextError }}</Typography>
      </section>

      <template v-else-if="reviewContext">
        <section class="rounded-3xl border bg-white p-6 shadow-sm md:p-8">
          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <Typography variant="label" color="text-grey-500">ID Booking</Typography>
              <Typography variant="b1">{{ reviewContext.booking_id }}</Typography>
            </div>
            <div>
              <Typography variant="label" color="text-grey-500">Status</Typography>
              <div class="mt-1">
                <Badge :variant="reviewContext.status === 'COMPLETED' ? 'secondary' : 'destructive'">
                  {{ reviewContext.status }}
                </Badge>
              </div>
            </div>
            <div>
              <Typography variant="label" color="text-grey-500">Customer</Typography>
              <Typography variant="b1">{{ reviewContext.nama }}</Typography>
            </div>
            <div>
              <Typography variant="label" color="text-grey-500">No. HP</Typography>
              <Typography variant="b1">{{ reviewContext.no_hp }}</Typography>
            </div>
            <div>
              <Typography variant="label" color="text-grey-500">Layanan</Typography>
              <Typography variant="b1">{{ reviewContext.perawatan_pilihan }}</Typography>
            </div>
            <div>
              <Typography variant="label" color="text-grey-500">Therapist</Typography>
              <Typography variant="b1">
                {{ reviewContext.therapist_name }} ({{ reviewContext.therapist_username }})
              </Typography>
            </div>
          </div>
        </section>

        <section
          v-if="selectedReview"
          class="rounded-3xl border border-primary-200 bg-primary-50 p-6 shadow-sm"
        >
          <div class="space-y-2">
            <Typography variant="h5">Review Sudah Terkirim</Typography>
            <Typography variant="b3" color="text-grey-600">
              Satu booking hanya dapat memiliki satu review.
            </Typography>
          </div>

          <div class="mt-4 grid gap-4">
            <div>
              <Typography variant="label" color="text-grey-500">Rating</Typography>
              <Typography variant="b1">{{ selectedReview.rating }}/5</Typography>
            </div>
            <div>
              <Typography variant="label" color="text-grey-500">Komentar</Typography>
              <Typography variant="b1">{{ selectedReview.comment || '-' }}</Typography>
            </div>
          </div>
        </section>

        <section
          v-else-if="reviewContext.status === 'COMPLETED'"
          class="rounded-3xl border bg-white p-6 shadow-sm md:p-8"
        >
          <form class="space-y-5" @submit.prevent="submitReview">
            <div class="space-y-1">
              <Typography variant="h5">Beri Rating</Typography>
              <Typography variant="b3" color="text-grey-500">
                Pilih bintang 1 sampai 5. Rating wajib diisi.
              </Typography>
            </div>

            <div class="space-y-2">
              <Typography variant="label">Rating <span class="text-red-500">*</span></Typography>
              <div class="flex items-center gap-2">
                <button
                  v-for="star in 5"
                  :key="star"
                  type="button"
                  class="h-10 w-10 rounded-lg border text-xl transition"
                  :class="star <= form.rating ? 'border-amber-500 bg-amber-50 text-amber-500' : 'border-grey-300 text-grey-400 hover:border-amber-400 hover:text-amber-400'"
                  @click="setRating(star)"
                >
                  ★
                </button>
                <Typography variant="b3" color="text-grey-500" class="ml-2">
                  {{ form.rating ? `${form.rating}/5` : 'Belum dipilih' }}
                </Typography>
              </div>
            </div>

            <div class="space-y-2">
              <Typography variant="label">Komentar</Typography>
              <textarea
                v-model="form.comment"
                rows="4"
                class="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
                placeholder="Ceritakan pengalaman treatment Anda"
              />
            </div>

            <div v-if="submitSuccess" class="rounded-xl border border-green-200 bg-green-50 px-4 py-3">
              <Typography variant="b3" color="text-green-700">{{ submitSuccess }}</Typography>
            </div>

            <div v-if="submitError" class="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
              <Typography variant="b3" color="text-red-700">{{ submitError }}</Typography>
            </div>

            <div class="flex items-center gap-3">
              <Button type="submit" :disabled="isSubmitting">
                {{ isSubmitting ? 'Mengirim...' : 'Kirim Review' }}
              </Button>
              <Input :model-value="reviewContext.booking_id" disabled class="max-w-[180px]" />
            </div>
          </form>
        </section>
      </template>
    </div>
  </div>
</template>
