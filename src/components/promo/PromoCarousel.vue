<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight } from 'lucide-vue-next'
import { getActivePromos } from '@/api/promos'
import type { Promo } from '@/types/promo'

const promos = ref<Promo[]>([])
const isLoading = ref(true)
const errorMessage = ref('')
const currentIndex = ref(0)
const isDesktop = ref(false)

const CARD_WIDTH_PX = 280
const TRACK_GAP_PX = 14
const SLIDE_STEP_PX = CARD_WIDTH_PX + TRACK_GAP_PX
const DESKTOP_VISIBLE_CARDS = 3
let mediaQueryList: MediaQueryList | null = null

const formatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

function formatDate(rawDate: string | null) {
  if (!rawDate) return ''
  const parsedDate = new Date(`${rawDate}T00:00:00`)
  if (Number.isNaN(parsedDate.getTime())) return rawDate
  return formatter.format(parsedDate)
}

function getValidityLabel(promo: Promo) {
  const start = promo.start_date ? formatDate(promo.start_date) : ''
  const end = promo.end_date ? formatDate(promo.end_date) : ''

  if (start && end) return `${start} - ${end}`
  if (end) return `Berlaku hingga ${end}`
  if (start) return `Mulai ${start}`
  return 'Periode terbatas'
}

function setupBreakpointWatcher() {
  if (typeof window === 'undefined') return

  mediaQueryList = window.matchMedia('(min-width: 1024px)')
  isDesktop.value = mediaQueryList.matches

  const onChange = (event: MediaQueryListEvent) => {
    isDesktop.value = event.matches
  }

  mediaQueryList.addEventListener('change', onChange)

  onBeforeUnmount(() => {
    mediaQueryList?.removeEventListener('change', onChange)
  })
}

const cardsPerView = computed(() => (isDesktop.value ? DESKTOP_VISIBLE_CARDS : 1))

const maxIndex = computed(() => {
  const total = promos.value.length
  if (total <= cardsPerView.value) return 0
  return total - cardsPerView.value
})

const canGoPrev = computed(() => currentIndex.value > 0)
const canGoNext = computed(() => currentIndex.value < maxIndex.value)

const trackStyle = computed(() => {
  const offset = currentIndex.value * SLIDE_STEP_PX

  return {
    transform: `translateX(-${offset}px)`,
    transition: 'transform 0.4s cubic-bezier(0.22, 1, 0.36, 1)',
  }
})

const cardStyle = {
  width: `${CARD_WIDTH_PX}px`,
  flex: `0 0 ${CARD_WIDTH_PX}px`,
}

const dotCount = computed(() => maxIndex.value + 1)

function clampIndex() {
  if (currentIndex.value > maxIndex.value) {
    currentIndex.value = maxIndex.value
  }

  if (currentIndex.value < 0) {
    currentIndex.value = 0
  }
}

watch([maxIndex, cardsPerView], clampIndex)

async function fetchPromos() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const { data } = await getActivePromos()
    promos.value = data
    currentIndex.value = 0
  } catch {
    errorMessage.value = 'Gagal memuat promo aktif.'
  } finally {
    isLoading.value = false
  }
}

function scrollToIndex(index: number) {
  const nextIndex = Math.max(0, Math.min(index, maxIndex.value))
  currentIndex.value = nextIndex
}

function goToPrevious() {
  if (!canGoPrev.value) return
  scrollToIndex(currentIndex.value - 1)
}

function goToNext() {
  if (!canGoNext.value) return
  scrollToIndex(currentIndex.value + 1)
}

onMounted(async () => {
  setupBreakpointWatcher()
  await fetchPromos()
})
</script>

<template>
  <section class="overflow-hidden border-t border-b border-sand-300 bg-sand-50 px-0 py-6 md:py-7">
    <div class="flex items-center justify-between gap-4 pb-4">
      <div class="space-y-1">
        <p class="text-[11px] font-semibold uppercase tracking-[0.24em] text-grey-500">PROMO AKTIF</p>
        <h2 class="text-xl font-semibold tracking-[-0.02em] text-grey-900 md:text-[1.7rem]">Promo & Event Terbaru</h2>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          class="inline-flex size-9 items-center justify-center rounded-[2px] border border-sand-300 bg-sand-50 text-grey-900 transition-colors hover:border-primary-300 hover:text-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
          :disabled="!canGoPrev"
          aria-label="Slide sebelumnya"
          @click="goToPrevious"
        >
          <ArrowLeft class="size-4" />
        </button>
        <button
          type="button"
          class="inline-flex size-9 items-center justify-center rounded-[2px] border border-sand-300 bg-sand-50 text-grey-900 transition-colors hover:border-primary-300 hover:text-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
          :disabled="!canGoNext"
          aria-label="Slide berikutnya"
          @click="goToNext"
        >
          <ArrowRight class="size-4" />
        </button>
      </div>
    </div>

    <div v-if="isLoading" class="py-10 text-center">
      <p class="text-sm text-grey-500">Memuat promo aktif...</p>
    </div>

    <div v-else-if="errorMessage" class="py-10">
      <div class="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {{ errorMessage }}
      </div>
    </div>

    <div v-else-if="!promos.length" class="py-10 text-center">
      <p class="text-sm text-grey-500">Promo tidak tersedia.</p>
    </div>

    <div v-else class="mx-auto overflow-hidden" style="max-width: 868px">
      <div class="flex" :style="trackStyle" style="gap: 14px; will-change: transform">
        <article
          v-for="promo in promos"
          :key="promo.id"
          class="group overflow-hidden rounded-[10px] border border-sand-300 bg-sand-50"
          :style="cardStyle"
        >
          <div class="relative h-40 overflow-hidden bg-linear-to-br from-primary-800 via-primary-700 to-primary-900">
            <img
              v-if="promo.image"
              :src="promo.image"
              :alt="promo.title"
              class="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
              loading="lazy"
            />
            <div class="absolute inset-0 bg-linear-to-t from-black/80 via-black/35 to-transparent transition-colors duration-300 group-hover:from-black/85 group-hover:via-black/45" />

            <div class="absolute left-4 top-4 z-10">
              <span
                class="inline-flex rounded-[4px] border border-white/20 bg-black/30 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/90 backdrop-blur-sm"
              >
                {{ promo.content_type === 'event' ? 'Event' : 'Promo' }}
              </span>
            </div>

            <div class="absolute bottom-4 left-4 right-4 z-10 text-white">
              <p class="text-[14px] font-medium leading-5 tracking-[0.01em]">{{ promo.title }}</p>
              <p class="mt-1 text-[11px] leading-4 text-white/60">{{ getValidityLabel(promo) }}</p>
            </div>
          </div>
        </article>
      </div>
    </div>

    <div v-if="dotCount > 1" class="flex items-center justify-center gap-2 pt-4">
      <button
        v-for="index in dotCount"
        :key="index"
        type="button"
        class="h-2 rounded-full transition-all"
        :class="currentIndex === index - 1 ? 'w-7 bg-primary-700' : 'w-2 bg-sand-300 hover:bg-sand-400'"
        :aria-label="`Pindah ke slide ${index}`"
        @click="scrollToIndex(index - 1)"
      />
    </div>
  </section>
</template>