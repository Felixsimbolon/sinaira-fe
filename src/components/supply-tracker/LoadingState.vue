<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'

withDefaults(
  defineProps<{
    rows?: number
  }>(),
  {
    rows: 4,
  },
)
</script>

<template>
  <div class="space-y-3" data-testid="supply-loading-state">
    <Skeleton class="h-10 w-full" />
    <Skeleton v-for="index in rows" :key="index" class="h-8 w-full" />
  </div>
</template>
