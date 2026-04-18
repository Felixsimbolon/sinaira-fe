<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Calendar } from 'lucide-vue-next'
import PublicNavbar from '@/components/layout/PublicNavbar.vue'
import { getPublicPromoById } from '@/api/promos'
import type { Promo } from '@/types/promo'
import Typography from '@/components/common/Typography.vue'
import { Badge } from '@/components/ui/badge'
import PromoStateBadge from '@/components/promo/PromoStateBadge.vue'
import PromoCtaButton from '@/components/promo/PromoCtaButton.vue'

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

const humanDateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

function formatHumanDate(rawDate: string | null) {
  if (!rawDate) return ''
  const parsedDate = new Date(`${rawDate}T00:00:00`)
  if (Number.isNaN(parsedDate.getTime())) return rawDate
  return humanDateFormatter.format(parsedDate)
}

const readablePeriod = computed(() => {
  if (!promo.value?.end_date) return '-'

  const endDate = formatHumanDate(promo.value.end_date)
  const startDate = formatHumanDate(promo.value.start_date)

  if (!promo.value.start_date) {
    return `Berlaku hingga ${endDate}`
  }

  if (promo.value.start_date === promo.value.end_date) {
    return `Berlaku pada ${endDate}`
  }

  return `Berlaku ${startDate} sampai ${endDate}`
})

const statusBadges = computed(() => {
  if (!promo.value) return []

  return [
    {
      label: promo.value.posting_state === 'published' ? 'Published' : promo.value.posting_state === 'draft' ? 'Draft' : 'Archived',
      className: promo.value.posting_state === 'published'
        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
        : 'border-grey-200 bg-grey-100 text-grey-600',
    },
    {
      label: promo.value.computed_status === 'active' ? 'Aktif' : promo.value.computed_status === 'scheduled' ? 'Terjadwal' : 'Kedaluwarsa',
      className: promo.value.computed_status === 'active'
        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
        : promo.value.computed_status === 'scheduled'
          ? 'border-amber-200 bg-amber-50 text-amber-700'
          : 'border-grey-200 bg-grey-100 text-grey-600',
    },
    {
      label: promo.value.availability_status === 'available'
        ? 'Tersedia'
        : promo.value.availability_status === 'coming_soon'
          ? 'Segera Hadir'
          : 'Tertutup',
      className: promo.value.availability_status === 'available'
        ? 'border-teal-200 bg-teal-50 text-teal-700'
        : promo.value.availability_status === 'coming_soon'
          ? 'border-cyan-200 bg-cyan-50 text-cyan-700'
          : 'border-grey-200 bg-grey-100 text-grey-600',
    },
  ]
})
</script>

<template>
  <main class="min-h-screen bg-[radial-gradient(1200px_500px_at_50%_-10%,rgba(35,92,69,0.18),transparent),linear-gradient(to_bottom,#f8fffb,#ffffff,#f8faf8)]">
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

      <div v-else-if="promo" class="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <section class="overflow-hidden rounded-4xl border border-grey-200 bg-white shadow-lg">
          <div class="relative aspect-video bg-linear-to-br from-primary-100 via-white to-grey-100">
            <img v-if="promo.image" :src="promo.image" :alt="promo.title" class="h-full w-full object-cover" />
            <div v-else class="flex h-full items-center justify-center text-sm text-grey-400">Tidak ada gambar</div>
            <div class="absolute left-4 top-4 flex flex-wrap gap-2">
              <PromoStateBadge kind="posting" :value="promo.posting_state" />
              <PromoStateBadge kind="computed" :value="promo.computed_status" />
              <PromoStateBadge kind="availability" :value="promo.availability_status" />
            </div>
          </div>

          <div class="space-y-5 p-6 md:p-8">
            <div class="space-y-3">
              <div class="flex flex-wrap items-center gap-2">
                <Typography variant="c1" color="text-primary-700" class="uppercase tracking-[0.2em]">{{ promo.content_type }}</Typography>
              </div>
              <Typography variant="h4" as="h1">{{ promo.title }}</Typography>
              <Typography variant="b2" color="text-grey-600" class="whitespace-pre-wrap">{{ promo.description }}</Typography>
            </div>
          </div>
        </section>

        <aside class="space-y-5 rounded-4xl border border-grey-200 bg-white p-6 shadow-lg">
          <div class="space-y-3">
            <Typography variant="s1">Ringkasan</Typography>
            <div class="flex flex-wrap gap-2">
              <Badge
                v-for="badge in statusBadges"
                :key="badge.label"
                variant="outline"
                class="rounded-full px-3 py-1 text-xs font-semibold"
                :class="badge.className"
              >
                {{ badge.label }}
              </Badge>
            </div>
          </div>

          <div class="h-px bg-grey-200" />

          <div class="space-y-3">
            <div class="flex items-start gap-3 text-sm text-grey-700">
              <Calendar class="mt-0.5 size-4 shrink-0 text-grey-500" />
              <p>{{ readablePeriod }}</p>
            </div>
          </div>

          <PromoCtaButton
            :cta-enabled="promo.cta_enabled"
            :cta-label="promo.cta_label"
            :href="promo.external_link"
            external
            class="w-full"
          />
        </aside>
      </div>
    </div>
  </main>
</template>
