<script setup lang="ts">
import Typography from '@/components/common/Typography.vue'
import { Button } from '@/components/ui/button'

defineProps<{
  message: string
}>()

const emit = defineEmits<{
  retry: []
}>()
</script>

<template>
  <div class="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700" role="alert" data-testid="supply-error-state">
    <Typography variant="b3" color="text-red-700">{{ message }}</Typography>
    <Button class="mt-3" variant="destructive" @click="emit('retry')">Coba lagi</Button>
  </div>
</template>
