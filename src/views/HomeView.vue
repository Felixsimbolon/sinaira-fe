<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import PublicNavbar from '@/components/layout/PublicNavbar.vue'
import PromoCarousel from '@/components/promo/PromoCarousel.vue'
import { getActivePromos } from '@/api/promos'
import type { Promo } from '@/types/promo'

const promos = ref<Promo[]>([])
const defaultHeroImage = 'https://calista.com.tr/media/532bmoz2/spa-nedir.jpg?rmode=max&width=500&height=265'

async function fetchPromos() {
  try {
    const { data } = await getActivePromos()
    promos.value = data
  } catch {
    promos.value = []
  }
}

const promoSectionId = 'home-promo-section'
const heroOpacity = ref(1)

const heroStyle = computed(() => ({
  backgroundImage: `linear-gradient(180deg, rgba(9, 20, 15, 0.12) 0%, rgba(9, 20, 15, 0.45) 55%, rgba(9, 20, 15, 0.92) 100%), url(${defaultHeroImage})`,
  backgroundSize: 'cover',
  backgroundPosition: 'center center',
}))

function scrollToPromoSection() {
  document.getElementById(promoSectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function updateHeroOpacity() {
  const start = 100
  const end = 500
  const scrollY = window.scrollY

  if (scrollY < start) {
    heroOpacity.value = 1
    return
  }
  if (scrollY > end) {
    heroOpacity.value = 0
    return
  }
  heroOpacity.value = Number((1 - (scrollY - start) / (end - start)).toFixed(3))
}

onMounted(() => {
  fetchPromos()
  window.addEventListener('scroll', updateHeroOpacity, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateHeroOpacity)
})
</script>

<template>
  <main class="min-h-screen bg-sand-100 text-grey-900">
    <PublicNavbar />

    <section class="relative min-h-screen overflow-hidden bg-sand-100 text-white">
      <!-- Hanya foto yang fade -->
      <div class="absolute inset-0" :style="{ opacity: heroOpacity }">
        <div class="absolute inset-0" :style="heroStyle" />
      </div>

      <!-- Konten tidak ikut fade -->
      <div class="relative mx-auto flex min-h-[92vh] w-full max-w-7xl flex-col items-center justify-center px-4 pt-28 pb-24 text-center sm:px-6 lg:px-8">
        <p class="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/70">Home spa</p>

        <div class="mt-6 space-y-1">
          <h1 class="text-[clamp(3.25rem,7vw,5rem)] font-light leading-[0.9] tracking-[-0.03em] text-white">
            Recharge
          </h1>
          <h1 class="text-[clamp(3rem,6.2vw,4.75rem)] font-light italic leading-[0.92] tracking-[-0.03em] text-white/95">
            your aura.
          </h1>
        </div>

        <p class="mt-6 max-w-85 text-sm leading-6 text-white/72">
          Home spa premium untuk istirahat yang tenang, layanan yang rapi, dan reservasi yang cepat.
        </p>

        <div class="mt-10 flex flex-col gap-3 sm:flex-row">
          <RouterLink
            to="/booking"
            class="inline-flex items-center justify-center rounded-[2px] border border-sand-300 bg-sand-50 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-grey-900 transition-colors hover:bg-sand-200"
          >
            Booking sekarang
          </RouterLink>
        </div>

        <button
          type="button"
          class="absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-white/75 transition-opacity hover:text-white"
          aria-label="Scroll ke bagian promo"
          @click="scrollToPromoSection"
        >
          <span class="text-[10px] font-semibold uppercase tracking-[0.3em]">SCROLL</span>
          <span class="h-10 w-px bg-white/45" />
        </button>
      </div>
    </section>

    <section class="border-y border-primary-800 bg-primary-900 text-white">
      <div class="overflow-hidden py-3">
        <div class="marquee-track whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.22em] text-white/75">
          <span class="mx-4">90 menit · sesi pijatan · ke rumah · tanpa keluar · booking · tanpa login · Batam · Serang · Cilegon ·</span>
          <span class="mx-4">90 menit · sesi pijatan · ke rumah · tanpa keluar · booking · tanpa login · Batam · Serang · Cilegon ·</span>
        </div>
      </div>
    </section>

    <section :id="promoSectionId" class="border-b border-sand-300 bg-sand-100">
      <div class="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <PromoCarousel />
      </div>
    </section>
  </main>
</template>