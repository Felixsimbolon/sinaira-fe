<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import Typography from '@/components/common/Typography.vue'
import { Input } from '@/components/ui/input'
import PromoCard from '@/components/promo/PromoCard.vue'
import type { Promo, PromoContentType } from '@/types/promo'
import { getPublicPromos } from '@/api/promos'

const promos = ref<Promo[]>([])
const isLoading = ref(true)
const errorMessage = ref('')
const searchQuery = ref('')
const contentFilter = ref<'all' | PromoContentType>('all')

async function fetchPromos() {
  isLoading.value = true
  errorMessage.value = ''
  try {
    const { data } = await getPublicPromos()
    promos.value = data
  } catch {
    errorMessage.value = 'Gagal memuat promo/event.'
  } finally {
    isLoading.value = false
  }
}

onMounted(fetchPromos)

const filteredPromos = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return promos.value.filter((promo) => {
    const matchSearch = !q || promo.title.toLowerCase().includes(q) || promo.description.toLowerCase().includes(q)
    const matchContent = contentFilter.value === 'all' || promo.content_type === contentFilter.value
    return matchSearch && matchContent
  })
})
</script>

<template>
  <main class="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(244,233,220,0.8),_transparent_45%),linear-gradient(180deg,_#fffdf8_0%,_#fff_45%,_#faf7f2_100%)] px-4 py-8 md:px-8 md:py-10">
    <div class="mx-auto max-w-7xl space-y-8">
      <section class="overflow-hidden rounded-[2rem] border border-grey-200 bg-white/90 p-6 shadow-lg backdrop-blur md:p-8">
        <div class="max-w-3xl space-y-3">
          <Typography variant="c1" color="text-primary-700" class="uppercase tracking-[0.35em]">Event</Typography>
          <Typography variant="h2" as="h1">Event & Promo</Typography>
          <Typography variant="b2" color="text-grey-600">
            Lihat event dan promo yang sudah dipublish. Post expired tetap tampil, tetapi CTA akan dinonaktifkan.
          </Typography>
        </div>

        <div class="mt-6 grid gap-3 md:grid-cols-[1fr_auto]">
          <Input v-model="searchQuery" placeholder="Cari title atau deskripsi..." />
          <select v-model="contentFilter" class="h-11 rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none">
            <option value="all">Semua Tipe</option>
            <option value="promo">Promo</option>
            <option value="event">Event</option>
          </select>
        </div>
      </section>

      <div v-if="isLoading" class="py-16 text-center">
        <Typography variant="b3" color="text-grey-500">Memuat promo/event...</Typography>
      </div>

      <div v-else-if="errorMessage" class="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {{ errorMessage }}
      </div>

      <div v-else-if="!filteredPromos.length" class="rounded-2xl border border-grey-200 bg-white px-4 py-12 text-center">
        <Typography variant="b3" color="text-grey-500">Event/promo belum tersedia.</Typography>
      </div>

      <section v-else class="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        <PromoCard
          v-for="promo in filteredPromos"
          :key="promo.id"
          :promo="promo"
          :to="`/promos/${promo.id}`"
        />
      </section>
    </div>
  </main>
</template>
