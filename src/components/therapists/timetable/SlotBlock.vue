<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  status: 'available' | 'unavailable'
  source: 'default' | 'weekly' | 'override'
}>()

const badgeClass = computed(() => {
  if (props.status === 'unavailable') return 'bg-red-100 border-red-300 text-red-700'
  return 'bg-green-100 border-green-300 text-green-700'
})
</script>

<template>
  <span class="inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium" :class="badgeClass">
    <slot />
  </span>
</template>
