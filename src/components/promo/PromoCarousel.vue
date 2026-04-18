<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { ArrowLeft, ArrowRight } from 'lucide-vue-next'
import { RouterLink } from 'vue-router'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import { getActivePromos } from '@/api/promos'
import type { Promo } from '@/types/promo'

const promos = ref<Promo[]>([])
const isLoading = ref(true)
const errorMessage = ref('')
const currentIndex = ref(0)
const trackRef = ref<HTMLElement | null>(null)
const slideRefs = ref<Array<HTMLElement | null>>([])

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

const visiblePromos = computed(() => promos.value)

function setSlideRef(el: Element | null, index: number) {
  slideRefs.value[index] = el instanceof HTMLElement ? el : null
}

async function fetchPromos() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const { data } = await getActivePromos()
    promos.value = data
    currentIndex.value = 0
    await nextTick()
    updateActiveIndex()
  } catch {
    errorMessage.value = 'Gagal memuat promo aktif.'
  } finally {
    isLoading.value = false
  }
}

function updateActiveIndex() {
  const container = trackRef.value
  if (!container || !slideRefs.value.length) return

  const containerCenter = container.scrollLeft + container.clientWidth / 2
  let nearestIndex = 0
  let nearestDistance = Number.POSITIVE_INFINITY

  slideRefs.value.forEach((slide, index) => {
    if (!slide) return
    const slideCenter = slide.offsetLeft + slide.clientWidth / 2
    const distance = Math.abs(slideCenter - containerCenter)
    if (distance < nearestDistance) {
      nearestDistance = distance
      nearestIndex = index
    }
  })

  currentIndex.value = nearestIndex
}

function scrollToIndex(index: number) {
  const slide = slideRefs.value[index]
  if (!slide) return
  slide.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  currentIndex.value = index
}

function goToPrevious() {
  if (!visiblePromos.value.length) return
  scrollToIndex((currentIndex.value - 1 + visiblePromos.value.length) % visiblePromos.value.length)
}

function goToNext() {
  if (!visiblePromos.value.length) return
  scrollToIndex((currentIndex.value + 1) % visiblePromos.value.length)
}

onMounted(fetchPromos)
</script>

<template>
  <section class="overflow-hidden rounded-4xl border border-primary-100/70 bg-white/95 shadow-[0_20px_70px_rgba(34,84,64,0.12)] backdrop-blur">
    <div class="flex items-center justify-between gap-4 border-b border-grey-100 px-6 py-5 md:px-8">
      <div class="space-y-1">
        <Typography variant="c1" color="text-primary-700" class="uppercase tracking-[0.35em]">Promo Aktif</Typography>
        <Typography variant="h4" as="h2">Promo & Event Terbaru</Typography>
      </div>

      <div class="flex items-center gap-2">
        <Button variant="outline" size="icon" class="size-10 rounded-full" :disabled="!visiblePromos.length" @click="goToPrevious">
          <ArrowLeft class="size-4" />
        </Button>
        <Button variant="outline" size="icon" class="size-10 rounded-full" :disabled="!visiblePromos.length" @click="goToNext">
          <ArrowRight class="size-4" />
        </Button>
      </div>
    </div>

    <div v-if="isLoading" class="px-6 py-14 text-center md:px-8">
      <Typography variant="b3" color="text-grey-500">Memuat promo aktif...</Typography>
    </div>

    <div v-else-if="errorMessage" class="px-6 py-14 md:px-8">
      <div class="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {{ errorMessage }}
      </div>
    </div>

    <div v-else-if="!visiblePromos.length" class="px-6 py-14 text-center md:px-8">
      <Typography variant="b3" color="text-grey-500">Promo tidak tersedia.</Typography>
    </div>

    <div
      v-else
      ref="trackRef"
      class="flex gap-5 overflow-x-auto px-6 py-6 snap-x snap-mandatory scroll-smooth md:px-8"
      @scroll.passive="updateActiveIndex"
    >
      <article
        v-for="(promo, index) in visiblePromos"
        :key="promo.id"
        :ref="(el) => setSlideRef(el as Element | null, index)"
        class="w-[88%] shrink-0 snap-center overflow-hidden rounded-[1.75rem] border border-grey-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg sm:w-105 lg:w-120"
      >
        <div class="relative aspect-16/10 overflow-hidden bg-linear-to-br from-primary-100 via-white to-grey-100">
          <img
            v-if="promo.image"
            :src="promo.image"
            :alt="promo.title"
            class="h-full w-full object-cover transition duration-500 hover:scale-105"
            loading="lazy"
          />
          <div v-else class="flex h-full items-center justify-center px-6 text-center text-sm text-grey-400">
            Tidak ada gambar
          </div>
          <div class="absolute left-4 top-4 rounded-full bg-black/45 px-3 py-1 text-xs font-medium text-white backdrop-blur">
            {{ promo.content_type === 'event' ? 'Event' : 'Promo' }}
          </div>
        </div>

        <div class="space-y-4 p-5">
          <div class="space-y-2">
            <Typography variant="c1" color="text-primary-700" class="uppercase tracking-[0.2em]">
              {{ formatDate(promo.start_date) }}<span v-if="promo.end_date"> - {{ formatDate(promo.end_date) }}</span>
            </Typography>
            <Typography variant="s1" as="h3">{{ promo.title }}</Typography>
            <Typography variant="b3" color="text-grey-600" class="line-clamp-3">
              {{ promo.description }}</Typography>
          </div>

          <div class="flex flex-col gap-3 sm:flex-row">
            <Button v-if="promo.external_link" as-child class="w-full sm:w-auto">
              <a :href="promo.external_link" target="_blank" rel="noreferrer noopener">Lihat Detail</a>
            </Button>
            <Button v-else as-child class="w-full sm:w-auto">
              <RouterLink :to="`/promos/${promo.id}`">Lihat Detail</RouterLink>
            </Button>
            <Button variant="outline" as-child class="w-full sm:w-auto">
              <RouterLink to="/booking">Booking Sekarang</RouterLink>
            </Button>
          </div>
        </div>
      </article>
    </div>

    <div v-if="visiblePromos.length > 1" class="flex items-center justify-center gap-2 px-6 pb-6 md:px-8">
      <button
        v-for="(_, index) in visiblePromos"
        :key="index"
        type="button"
        class="size-2 rounded-full transition-all"
        :class="currentIndex === index ? 'w-8 bg-primary-700' : 'bg-grey-300 hover:bg-grey-400'"
        :aria-label="`Lihat promo ${index + 1}`"
        @click="scrollToIndex(index)"
      />
    </div>
  </section>
</template>