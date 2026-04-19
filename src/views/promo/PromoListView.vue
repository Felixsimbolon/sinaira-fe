<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import PublicNavbar from '@/components/layout/PublicNavbar.vue'
import Typography from '@/components/common/Typography.vue'
import type { Promo } from '@/types/promo'
import { getActivePromos } from '@/api/promos'

const promos = ref<Promo[]>([])
const isLoading = ref(true)
const errorMessage = ref('')

type OfferItem = {
  id: number
  type: 'Promo' | 'Event'
  title: string
  imageUrl: string | null
  description: string
  isFeatured: boolean
}

async function fetchPromos() {
  isLoading.value = true
  errorMessage.value = ''
  try {
    const { data } = await getActivePromos()
    promos.value = data
  } catch {
    errorMessage.value = 'Gagal memuat promo/event.'
  } finally {
    isLoading.value = false
  }
}

onMounted(fetchPromos)

const offers = computed<OfferItem[]>(() => {
  return promos.value.map((promo, index) => ({
    id: promo.id,
    type: promo.content_type === 'event' ? 'Event' : 'Promo',
    title: promo.title,
    imageUrl: promo.image,
    description: promo.description,
    isFeatured: index === 0,
  }))
})

const featuredOffer = computed(() => {
  return offers.value.find((offer) => offer.isFeatured) ?? null
})
</script>

<template>
  <main class="min-h-screen bg-sand-100 pt-20">
    <PublicNavbar />

    <div class="mx-auto max-w-7xl space-y-10 px-4 py-8 md:px-8 md:py-10">
      <header class="space-y-3">
        <Typography variant="c1" color="text-primary-700" class="uppercase tracking-[0.3em]">Promo & Event</Typography>
        <Typography variant="h2" as="h1">Penawaran Pilihan Senaira</Typography>
      </header>

      <div v-if="isLoading" class="py-16 text-center">
        <Typography variant="b3" color="text-grey-500">Memuat promo/event...</Typography>
      </div>

      <div v-else-if="errorMessage" class="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {{ errorMessage }}
      </div>

      <div v-else-if="!offers.length" class="rounded-2xl border border-sand-300 bg-sand-50 px-4 py-12 text-center">
        <Typography variant="b3" color="text-grey-500">Promo tidak tersedia.</Typography>
      </div>

      <template v-else>
        <section class="space-y-4">
          <p class="text-[11px] font-semibold uppercase tracking-[0.28em] text-grey-500">PROMO UNGGULAN</p>

          <article
            v-if="featuredOffer"
            class="overflow-hidden rounded-3xl border border-sand-300 bg-sand-50"
          >
            <div class="grid gap-0 md:grid-cols-2">
              <RouterLink
                :to="`/promos/${featuredOffer.id}`"
                class="group relative min-h-70 overflow-hidden"
                aria-label="Buka promo unggulan"
              >
                <img
                  v-if="featuredOffer.imageUrl"
                  :src="featuredOffer.imageUrl"
                  :alt="featuredOffer.title"
                  class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div
                  v-else
                  class="h-full w-full bg-linear-to-br from-primary-900 via-primary-800 to-primary-700"
                />
                <div class="absolute inset-0 bg-linear-to-t from-black/75 via-black/40 to-transparent" />

                <div class="absolute bottom-5 left-5 right-5 z-10 space-y-1 text-white">
                  <h3 class="text-2xl leading-tight font-semibold">{{ featuredOffer.title }}</h3>
                  <p class="text-sm text-white/90">Temukan manfaat terbaik dan reservasi sebelum periode berakhir.</p>
                </div>
              </RouterLink>

              <div class="bg-sand-50 p-6 md:p-8 lg:p-10">
                <span
                  class="inline-flex rounded-full bg-sand-200 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-primary-800"
                >
                  {{ featuredOffer.type }}
                </span>

                <h2 class="mt-4 text-2xl leading-tight font-semibold text-grey-900">{{ featuredOffer.title }}</h2>
                <div class="mt-4 h-px w-8 bg-grey-300" />
                <p class="mt-4 text-sm leading-7 text-grey-600">
                  {{ featuredOffer.description }}
                </p>

                <RouterLink
                  :to="`/promos/${featuredOffer.id}`"
                  class="mt-7 inline-flex h-11 items-center rounded-[7px] border border-grey-400 px-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-grey-800 transition-colors hover:border-primary-500 hover:text-primary-700"
                >
                  Lihat detail
                </RouterLink>
              </div>
            </div>
          </article>
        </section>

        <section class="space-y-4">
          <p class="text-[11px] font-semibold uppercase tracking-[0.28em] text-grey-500">SEMUA PROMO & EVENT</p>

          <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <RouterLink
              v-for="offer in offers"
              :key="offer.id"
              :to="`/promos/${offer.id}`"
              class="group relative aspect-3/4 overflow-hidden rounded-2xl"
            >
              <img
                v-if="offer.imageUrl"
                :src="offer.imageUrl"
                :alt="offer.title"
                class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div
                v-else
                class="h-full w-full bg-linear-to-br from-primary-900 via-primary-800 to-primary-700"
              />

              <div
                class="absolute inset-0 bg-linear-to-t from-black/70 via-black/30 to-transparent transition-colors duration-300 group-hover:from-black/80 group-hover:via-black/45"
              />

              <div class="absolute inset-x-4 bottom-4 z-10 space-y-2 text-white">
                <p class="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/80">{{ offer.type }}</p>
                <h3 class="line-clamp-2 text-[14px] leading-5 font-medium tracking-[0.02em] text-white">{{ offer.title }}</h3>
                <p class="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/85">
                  {{ offer.type === 'Promo' ? 'Lihat promo' : 'Lihat event' }}
                  <span class="ml-1 inline-block align-middle">-</span>
                </p>
              </div>
            </RouterLink>
          </div>
        </section>
      </template>
    </div>
  </main>
</template>
