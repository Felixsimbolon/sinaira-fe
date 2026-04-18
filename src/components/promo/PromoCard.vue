<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { ExternalLink } from 'lucide-vue-next'
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'
import PromoStateBadge from '@/components/promo/PromoStateBadge.vue'
import PromoCtaButton from '@/components/promo/PromoCtaButton.vue'
import type { Promo } from '@/types/promo'

const props = defineProps<{
  promo: Promo
  to: string
}>()
</script>

<template>
  <article class="group overflow-hidden rounded-[1.75rem] border border-primary-100/70 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">
    <RouterLink :to="to" class="block">
      <div class="relative aspect-16/10 overflow-hidden bg-linear-to-br from-primary-100 via-white to-grey-100">
        <img
          v-if="promo.image"
          :src="promo.image"
          :alt="promo.title"
          class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div v-else class="flex h-full items-center justify-center px-6 text-center text-sm text-grey-400">
          Tidak ada gambar
        </div>
        <div class="absolute left-4 top-4 flex flex-wrap gap-2">
          <PromoStateBadge kind="posting" :value="promo.posting_state" />
          <PromoStateBadge kind="computed" :value="promo.computed_status" />
        </div>
      </div>
    </RouterLink>

    <div class="space-y-4 p-5">
      <div class="space-y-2">
        <div class="flex items-center gap-2">
          <Typography variant="c1" color="text-primary-700" class="uppercase tracking-[0.2em]">
            {{ promo.content_type }}
          </Typography>
          <span class="text-xs text-grey-400">•</span>
          <Typography variant="c1" color="text-grey-500">
            {{ promo.period?.start_date ?? promo.start_date ?? '-' }} - {{ promo.period?.end_date ?? promo.end_date ?? '-' }}
          </Typography>
        </div>
        <Typography variant="s1" as="h3">{{ promo.title }}</Typography>
        <Typography variant="b3" color="text-grey-600" class="line-clamp-3">
          {{ promo.description }}
        </Typography>
      </div>

      <div class="flex flex-wrap gap-2">
        <PromoStateBadge kind="availability" :value="promo.availability_status" />
      </div>

      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PromoCtaButton
          :cta-enabled="promo.cta_enabled"
          :cta-label="promo.cta_label"
          :href="promo.external_link"
          external
          class="sm:w-auto w-full"
        />
        <Button variant="outline" as-child class="sm:w-auto w-full">
          <RouterLink :to="to">Lihat Detail</RouterLink>
        </Button>
      </div>
    </div>
  </article>
</template>
