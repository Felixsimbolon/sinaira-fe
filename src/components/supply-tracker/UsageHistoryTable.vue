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
import type { SupplyUsageHistoryItem } from '@/types/supplyTracker'
import { formatSupplyDate, formatSupplyNumber } from '@/lib/supplyTrackerFormatters'
import LoadingState from './LoadingState.vue'

defineProps<{
  items: SupplyUsageHistoryItem[]
  isLoading: boolean
}>()
</script>

<template>
  <section class="rounded-2xl border bg-white p-4 shadow-sm">
    <header class="mb-3">
      <Typography variant="s2">Riwayat Pemakaian</Typography>
      <Typography variant="b3" color="text-grey-500">
        Riwayat pemakaian supply berdasarkan item dan therapist.
      </Typography>
    </header>

    <LoadingState v-if="isLoading" />

    <Table v-else>
      <TableHeader>
        <TableRow class="bg-grey-50 hover:bg-grey-50">
          <TableHead scope="col">Tanggal</TableHead>
          <TableHead scope="col">Item ID</TableHead>
          <TableHead scope="col">Therapist ID</TableHead>
          <TableHead scope="col" class="text-right">Jumlah</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow v-for="item in items" :key="`${item.itemId}-${item.therapistId}-${item.tanggal}`">
          <TableCell>{{ formatSupplyDate(item.tanggal) }}</TableCell>
          <TableCell>{{ item.itemId }}</TableCell>
          <TableCell>{{ item.therapistId }}</TableCell>
          <TableCell class="text-right font-medium">{{ formatSupplyNumber(item.jumlah) }}</TableCell>
        </TableRow>
        <TableRow v-if="!items.length">
          <TableCell colspan="4" class="py-8 text-center text-grey-500">
            Tidak ada riwayat pemakaian.
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </section>
</template>
