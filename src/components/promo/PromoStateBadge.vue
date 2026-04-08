<script setup lang="ts">
import { computed } from 'vue'
import { Badge } from '@/components/ui/badge'
import type { PromoAvailabilityStatus, PromoComputedStatus, PromoPostingState } from '@/types/promo'

const props = defineProps<{
  kind: 'computed' | 'posting' | 'availability'
  value: PromoComputedStatus | PromoPostingState | PromoAvailabilityStatus
}>()

const labelMap: Record<string, string> = {
  scheduled: 'Terjadwal',
  active: 'Aktif',
  expired: 'Kedaluwarsa',
  draft: 'Draft',
  published: 'Published',
  archived: 'Archived',
  available: 'Tersedia',
  coming_soon: 'Segera Hadir',
  closed: 'Tertutup',
}

const variant = computed(() => {
  if (props.kind === 'posting') {
    if (props.value === 'published') return 'default'
    if (props.value === 'draft') return 'outline'
    return 'secondary'
  }

  if (props.kind === 'availability') {
    if (props.value === 'available') return 'default'
    if (props.value === 'coming_soon') return 'outline'
    return 'secondary'
  }

  if (props.value === 'active') return 'default'
  if (props.value === 'scheduled') return 'outline'
  return 'secondary'
})

const label = computed(() => labelMap[String(props.value)] ?? String(props.value))
</script>

<template>
  <Badge :variant="variant as any">{{ label }}</Badge>
</template>
