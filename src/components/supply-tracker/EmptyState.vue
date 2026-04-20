<script setup lang="ts">
import Typography from '@/components/common/Typography.vue'
</script>

<template>
  <div class="rounded-xl border border-dashed border-grey-300 bg-white p-8 text-center" data-testid="supply-empty-state">
    <Typography variant="s2">Tidak ada data pemakaian pada filter ini.</Typography>
    <Typography variant="b3" color="text-grey-500" class="mt-1">
      Ubah filter untuk melihat data pemakaian supply.
    </Typography>
  </div>
</template>
