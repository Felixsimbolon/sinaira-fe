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
import type { SupplyTherapistRanking } from '@/types/supplyTracker'
import { formatSupplyNumber } from '@/lib/supplyTrackerFormatters'
import LoadingState from './LoadingState.vue'

defineProps<{
  items: SupplyTherapistRanking[]
  isLoading: boolean
}>()
</script>

<template>
  <section class="rounded-2xl border bg-white p-4 shadow-sm">
    <header class="mb-3">
      <Typography variant="s2">Ranking Penggunaan Per Therapist</Typography>
      <Typography variant="b3" color="text-grey-500">
        Peringkat therapist berdasarkan total pemakaian supply.
      </Typography>
    </header>

    <LoadingState v-if="isLoading" />

    <Table v-else>
      <TableHeader>
        <TableRow class="bg-grey-50 hover:bg-grey-50">
          <TableHead scope="col">Rank</TableHead>
          <TableHead scope="col">Therapist ID</TableHead>
          <TableHead scope="col" class="text-right">Total Pemakaian</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow
          v-for="item in items"
          :key="`${item.rank}-${item.therapistId}`"
          :class="item.rank === 1 ? 'bg-amber-50 hover:bg-amber-50' : ''"
          :data-testid="item.rank === 1 ? 'rank-1-row' : undefined"
        >
          <TableCell class="font-semibold">#{{ item.rank }}</TableCell>
          <TableCell>{{ item.therapistId }}</TableCell>
          <TableCell class="text-right">{{ formatSupplyNumber(item.totalPemakaian) }}</TableCell>
        </TableRow>
        <TableRow v-if="!items.length">
          <TableCell colspan="3" class="py-8 text-center text-grey-500">
            Tidak ada ranking therapist.
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </section>
</template>
