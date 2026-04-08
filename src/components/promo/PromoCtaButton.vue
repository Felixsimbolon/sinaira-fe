<script setup lang="ts">
import { computed } from 'vue'
import { Button } from '@/components/ui/button'

const props = defineProps<{
  ctaEnabled: boolean
  ctaLabel: string
  href?: string | null
  external?: boolean
  class?: string
}>()

const isLink = computed(() => Boolean(props.ctaEnabled && props.href))
</script>

<template>
  <Button
    v-if="!isLink"
    :disabled="!ctaEnabled"
    :variant="ctaEnabled ? 'default' : 'outline'"
    :class="class"
  >
    {{ ctaLabel }}
  </Button>
  <Button v-else as-child :class="class">
    <a :href="href || undefined" :target="external ? '_blank' : undefined" :rel="external ? 'noreferrer noopener' : undefined">
      {{ ctaLabel }}
    </a>
  </Button>
</template>
