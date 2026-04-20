<script setup lang="ts">
import Typography from '@/components/common/Typography.vue'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { SupplyItemSummary } from '@/types/supplyTracker'
import { formatEstimasiHabis, formatSupplyNumber } from '@/lib/supplyTrackerFormatters'
import LoadingState from './LoadingState.vue'

defineProps<{
  items: SupplyItemSummary[]
  isLoading: boolean
}>()
</script>

<template>
  <section class="rounded-2xl border bg-white p-4 shadow-sm">
    <header class="mb-3">
      <Typography variant="s2">Summary Per Item</Typography>
      <Typography variant="b3" color="text-grey-500">
        Total pemakaian dan estimasi stok habis per item.
      </Typography>
    </header>

    <LoadingState v-if="isLoading" />

    <Table v-else>
      <TableHeader>
        <TableRow class="bg-grey-50 hover:bg-grey-50">
          <TableHead scope="col">Item ID</TableHead>
          <TableHead scope="col" class="text-right">Total Terpakai</TableHead>
          <TableHead scope="col" class="text-right">Rata-rata Harian</TableHead>
          <TableHead scope="col" class="text-right">Stok Saat Ini</TableHead>
          <TableHead scope="col">Estimasi Habis</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow v-for="item in items" :key="item.itemId">
          <TableCell class="font-medium">{{ item.itemId }}</TableCell>
          <TableCell class="text-right">{{ formatSupplyNumber(item.totalTerpakai) }}</TableCell>
          <TableCell class="text-right">{{ formatSupplyNumber(item.rataRataPemakaianHarian) }}</TableCell>
          <TableCell class="text-right">{{ formatSupplyNumber(item.stokSaatIni) }}</TableCell>
          <TableCell>{{ formatEstimasiHabis(item.estimasiHabis) }}</TableCell>
        </TableRow>
        <TableRow v-if="!items.length">
          <TableCell colspan="5" class="py-8 text-center text-grey-500">
            Tidak ada summary item.
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </section>
</template>
