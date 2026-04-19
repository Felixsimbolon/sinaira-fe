<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { Menu, MessageCircle } from 'lucide-vue-next'
import { useRoute } from 'vue-router'
import { buildWhatsappUrl, buildInitialBookingWhatsappMessage } from '@/lib/bookingWhatsapp'

const props = withDefaults(
  defineProps<{
    forceSolid?: boolean
    flow?: 'auto' | 'normal'
    tone?: 'default' | 'cream'
    showBookingButton?: boolean
    showMenuButton?: boolean
    showWhatsappIcon?: boolean
  }>(),
  {
    forceSolid: false,
    flow: 'auto',
    tone: 'default',
    showBookingButton: true,
    showMenuButton: true,
    showWhatsappIcon: true,
  },
)

const navItems = [
  { label: 'Booking', to: '/booking' },
  { label: 'Promo & Event', to: '/promos' },
]

const route = useRoute()
const waUrl = buildWhatsappUrl(buildInitialBookingWhatsappMessage())
const navSurfaceClass = computed(() => 'border-b border-sand-300 bg-sand-50')

function isActive(to: string) {
  if (to === '/') return route.path === '/'
  return route.path === to || route.path.startsWith(`${to}/`)
}

const linkClass = (to: string) => {
  const active = isActive(to)

  return [
    'inline-flex items-center justify-center border-b px-1 pb-1 text-[11px] font-semibold uppercase tracking-[0.24em] transition-all duration-300',
    'text-grey-700',
    active ? 'border-primary-700 text-primary-800' : 'border-transparent hover:text-primary-700',
  ]
}
</script>

<template>
  <nav class="fixed left-0 top-0 z-50 w-full" :class="navSurfaceClass">
    <div class="mx-auto grid w-full max-w-7xl grid-cols-[auto_1fr_auto] items-center gap-4 px-4 py-4 sm:px-6 lg:px-8">
      <RouterLink
        to="/"
        class="text-base font-semibold uppercase tracking-[0.28em] text-primary-800 transition-colors duration-300 lg:text-lg"
        aria-label="SENAIRA home"
      >
        SENAIRA
      </RouterLink>

      <div class="hidden items-center justify-center gap-8 lg:flex">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          :class="linkClass(item.to)"
        >
          {{ item.label }}
        </RouterLink>
      </div>

      <div class="flex items-center gap-2 sm:gap-3">
        <a
          :href="waUrl"
          target="_blank"
          rel="noreferrer noopener"
          class="hidden items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-grey-700 transition-colors duration-300 hover:text-primary-700 sm:inline-flex"
        >
          <MessageCircle v-if="showWhatsappIcon" class="size-4" />
          WhatsApp
        </a>

        <RouterLink
          v-if="showBookingButton"
          to="/booking"
          class="inline-flex items-center justify-center rounded-[2px] border border-primary-800 bg-primary-800 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-white transition-colors duration-300 hover:bg-primary-900"
        >
          Booking sekarang
        </RouterLink>

        <button
          v-if="showMenuButton"
          type="button"
          class="inline-flex size-10 items-center justify-center rounded-[2px] border border-sand-300 bg-sand-50 text-primary-800 transition-colors duration-300 lg:hidden"
          aria-label="Menu"
        >
          <Menu class="size-4" />
        </button>
      </div>
    </div>
  </nav>
</template>