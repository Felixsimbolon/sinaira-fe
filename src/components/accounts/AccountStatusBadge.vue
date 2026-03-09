<script setup lang="ts">
import { Badge } from '@/components/ui/badge'

defineProps<{
  isActive: boolean
}>()
</script>

<template>
  <Badge
    :class="
      isActive
        ? 'bg-primary-200 text-primary-800 hover:bg-primary-200'
        : 'bg-red-100 text-red-700 hover:bg-red-100'
    "
    variant="secondary"
  >
    {{ isActive ? 'Aktif' : 'Nonaktif' }}
  </Badge>
</template>
