<script setup lang="ts">
import Typography from '@/components/common/Typography.vue'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { SupplyAssignmentStatus, SupplyAssignmentSummaryItem } from '@/types/supplyTracker'
import { formatSupplyNumber } from '@/lib/supplyTrackerFormatters'
import LoadingState from './LoadingState.vue'

defineProps<{
  items: SupplyAssignmentSummaryItem[]
  isLoading: boolean
}>()

function statusClass(status: SupplyAssignmentStatus) {
  if (status === 'ACTIVE') return 'border-emerald-200 bg-emerald-50 text-emerald-700'
  if (status === 'EXHAUSTED') return 'border-amber-200 bg-amber-50 text-amber-700'
  return 'border-grey-200 bg-grey-100 text-grey-600'
}
</script>

<template>
  <section class="rounded-2xl border bg-white p-4 shadow-sm">
    <header class="mb-3">
      <Typography variant="s2">Assignment Summary</Typography>
      <Typography variant="b3" color="text-grey-500">
        Ringkasan assignment supply untuk memonitor penggunaan per assignment.
      </Typography>
    </header>

    <LoadingState v-if="isLoading" />

    <Table v-else>
      <TableHeader>
        <TableRow class="bg-grey-50 hover:bg-grey-50">
          <TableHead scope="col">Assignment ID</TableHead>
          <TableHead scope="col">Item ID</TableHead>
          <TableHead scope="col">Therapist ID</TableHead>
          <TableHead scope="col" class="text-right">Qty Assigned</TableHead>
          <TableHead scope="col" class="text-right">Usage/Unit</TableHead>
          <TableHead scope="col" class="text-right">Total Usage</TableHead>
          <TableHead scope="col" class="text-right">Remaining</TableHead>
          <TableHead scope="col">Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow v-for="item in items" :key="item.assignmentId">
          <TableCell>{{ item.assignmentId }}</TableCell>
          <TableCell>{{ item.itemId }}</TableCell>
          <TableCell>{{ item.therapistId }}</TableCell>
          <TableCell class="text-right">{{ formatSupplyNumber(item.quantityAssigned) }}</TableCell>
          <TableCell class="text-right">{{ formatSupplyNumber(item.usagePerUnit) }}</TableCell>
          <TableCell class="text-right">{{ formatSupplyNumber(item.totalUsage) }}</TableCell>
          <TableCell class="text-right">{{ formatSupplyNumber(item.remainingUsage) }}</TableCell>
          <TableCell>
            <Badge variant="outline" :class="statusClass(item.status)">
              {{ item.status }}
            </Badge>
          </TableCell>
        </TableRow>
        <TableRow v-if="!items.length">
          <TableCell colspan="8" class="py-8 text-center text-grey-500">
            Tidak ada assignment summary.
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </section>
</template>
