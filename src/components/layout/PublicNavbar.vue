<script setup lang="ts">
import { RouterLink } from 'vue-router'

const navItems = [
  { label: 'Booking', to: '/booking', primary: true },
  { label: 'Promo & Event', to: '/promos', primary: false },
]
</script>

<template>
  <nav class="border-b border-primary-100/80 bg-white/90 backdrop-blur">
    <div class="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
      <RouterLink
        to="/"
        class="text-base font-semibold tracking-[0.2em] text-primary-800 uppercase transition-colors hover:text-primary-700"
        aria-label="SENAIRA home"
      >
        SENAIRA
      </RouterLink>

      <div class="flex items-center gap-3 sm:gap-4">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          :class="[
            'rounded-full px-4 py-2 text-sm font-medium transition-colors',
            item.primary
              ? 'border border-primary-300 bg-primary-500 text-white hover:bg-primary-600'
              : 'border border-grey-200 bg-white text-grey-700 hover:border-primary-300 hover:text-primary-700',
          ]"
        >
          {{ item.label }}
        </RouterLink>
      </div>
    </div>
  </nav>
</template>