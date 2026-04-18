<script setup lang="ts">
import PublicNavbar from '@/components/layout/PublicNavbar.vue'
import PromoCarousel from '@/components/promo/PromoCarousel.vue'
</script>

<template>
  <main class="min-h-screen bg-[radial-gradient(1200px_500px_at_50%_-10%,rgba(35,92,69,0.18),transparent),linear-gradient(to_bottom,#f8fffb,#ffffff,#f8faf8)]">
    <PublicNavbar />

    <section class="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div class="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
        <div class="space-y-5 rounded-4xl border border-primary-100/70 bg-white/90 p-6 shadow-[0_20px_70px_rgba(34,84,64,0.12)] md:p-8">
          <div class="inline-flex rounded-full border border-primary-200 bg-primary-50 px-4 py-1 text-sm font-medium text-primary-800">
            Booking tanpa login
          </div>
          <h1 class="text-3xl font-semibold tracking-tight text-grey-900 md:text-5xl">
            Promo aktif dan booking tersedia dalam satu halaman.
          </h1>
          <p class="max-w-2xl text-base leading-7 text-grey-600 md:text-lg">
            Lihat promo terbaru, lalu lanjut booking dari navbar tanpa harus pindah alur yang berbeda.
          </p>
          <div class="flex flex-wrap gap-3">
            <a href="/booking" class="rounded-full bg-primary-500 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-primary-600">
              Booking Sekarang
            </a>
            <a href="/promos" class="rounded-full border border-grey-200 bg-white px-5 py-3 text-sm font-medium text-grey-700 transition-colors hover:border-primary-300 hover:text-primary-700">
              Lihat Semua Promo
            </a>
          </div>
        </div>

        <div class="rounded-4xl border border-primary-100/70 bg-[linear-gradient(160deg,#1f5d44,#174732)] p-6 text-white shadow-[0_20px_70px_rgba(34,84,64,0.18)] md:p-8">
          <p class="text-sm font-medium uppercase tracking-[0.35em] text-secondary-200">Info singkat</p>
          <div class="mt-4 space-y-3 text-sm leading-6 text-secondary-200">
            <p>• Booking tanpa login melalui website atau WhatsApp</p>
            <p>• Promo aktif langsung tampil di homepage</p>
            <p>• Customer bisa lanjut dari promo ke booking dengan cepat</p>
          </div>
        </div>
      </div>

      <div class="mt-8">
        <PromoCarousel />
      </div>
    </section>
  </main>
</template>
