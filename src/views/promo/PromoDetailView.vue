<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Calendar } from 'lucide-vue-next'
import PublicNavbar from '@/components/layout/PublicNavbar.vue'
import { getPublicPromoById } from '@/api/promos'
import type { Promo } from '@/types/promo'
import Typography from '@/components/common/Typography.vue'

const route = useRoute()
const router = useRouter()
const promo = ref<Promo | null>(null)
const isLoading = ref(true)
const errorMessage = ref('')

const id = Number(route.params.id)

onMounted(async () => {
  try {
    const { data } = await getPublicPromoById(id)
    promo.value = data
  } catch {
    errorMessage.value = 'Promo/event tidak ditemukan.'
  } finally {
    isLoading.value = false
  }
})

const shortDateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

function formatHumanDate(rawDate: string | null) {
  if (!rawDate) return ''
  const parsedDate = new Date(`${rawDate}T00:00:00`)
  if (Number.isNaN(parsedDate.getTime())) return rawDate
  return shortDateFormatter.format(parsedDate)
}

const readablePeriod = computed(() => {
  if (!promo.value?.start_date || !promo.value?.end_date) return '-'
  const startDate = formatHumanDate(promo.value.start_date)
  const endDate = formatHumanDate(promo.value.end_date)
  return `${startDate} – ${endDate}`
})

const ctaState = computed(() => {
  if (!promo.value) {
    return {
      label: 'Booking sekarang',
      disabled: false,
      action: () => {},
    }
  }

  const isEvent = promo.value.content_type === 'event'
  const isExpiredEvent = isEvent && promo.value.computed_status === 'expired'
  const hasExternalLink = Boolean(promo.value.external_link)

  if (isExpiredEvent) {
    return {
      label: 'Sudah berakhir',
      disabled: true,
      action: () => {},
    }
  }

  if (isEvent && hasExternalLink) {
    return {
      label: 'Daftar sekarang',
      disabled: false,
      action: () => {
        window.open(promo.value?.external_link as string, '_blank', 'noopener,noreferrer')
      },
    }
  }

  if (promo.value.content_type === 'promo' && !promo.value.external_link) {
    return {
      label: 'Booking sekarang',
      disabled: false,
      action: () => router.push('/booking'),
    }
  }

  return {
    label: 'Lihat detail',
    disabled: false,
    action: () => {
      if (promo.value?.external_link) {
        window.open(promo.value.external_link, '_blank', 'noopener,noreferrer')
      } else {
        router.push('/booking')
      }
    },
  }
})

function handleCtaClick() {
  if (ctaState.value.disabled) return
  ctaState.value.action()
}
</script>

<template>
  <main class="min-h-screen bg-sand-100 pt-20">
    <PublicNavbar />

    <div class="mx-auto max-w-6xl space-y-6 px-4 py-8 md:px-8 md:py-10">
      <button class="inline-flex items-center gap-2 text-sm text-grey-500 transition-colors hover:text-grey-800" @click="router.push('/promos')">
        <ArrowLeft class="size-4" />
        Kembali ke daftar
      </button>

      <div v-if="isLoading" class="py-16 text-center">
        <Typography variant="b3" color="text-grey-500">Memuat detail event/promo...</Typography>
      </div>

      <div v-else-if="errorMessage" class="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {{ errorMessage }}
      </div>

      <div v-else-if="promo" class="grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-stretch">
        <section class="overflow-hidden rounded-[12px] bg-sand-200 lg:min-h-135">
          <img
            v-if="promo.image"
            :src="promo.image"
            :alt="promo.title"
            class="h-full w-full object-cover"
          />
          <div v-else class="flex h-full min-h-70 items-center justify-center bg-linear-to-br from-primary-100 via-sand-100 to-sand-200 text-sm text-grey-500">
            Tidak ada gambar
          </div>
        </section>

        <section class="flex flex-col justify-center py-1 lg:py-3">
          <div class="inline-flex w-fit rounded-full bg-primary-100 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-primary-800">
            {{ promo.content_type === 'event' ? 'EVENT' : 'PROMO' }}
          </div>

          <Typography variant="h3" as="h1" class="mt-4">{{ promo.title }}</Typography>
          <Typography variant="b2" color="text-grey-600" class="mt-4 whitespace-pre-wrap">{{ promo.description }}</Typography>

          <div class="mt-6 h-px bg-sand-300" />

          <div class="mt-5 flex items-start gap-3 text-sm text-grey-700">
            <Calendar class="mt-0.5 size-4 shrink-0 text-grey-500" />
            <p>{{ readablePeriod }}</p>
          </div>

          <button
            type="button"
            class="mt-7 inline-flex w-full items-center justify-center rounded-[7px] border px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors"
            :class="ctaState.disabled ? 'cursor-not-allowed border-sand-300 bg-sand-200 text-grey-500' : 'border-primary-700 bg-primary-800 text-white hover:bg-primary-700'"
            :disabled="ctaState.disabled"
            @click="handleCtaClick"
          >
            {{ ctaState.label }}
          </button>
        </section>
      </div>
    </div>
  </main>
</template>
