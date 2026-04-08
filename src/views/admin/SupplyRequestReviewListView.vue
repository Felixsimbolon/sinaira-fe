<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import Typography from '@/components/common/Typography.vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableEmpty,
} from '@/components/ui/table'
import { getSupplyRequestsForSupervisor } from '@/api/supplyRequests'
import { extractApiErrorMessage } from '@/lib/apiError'
import type { SupplyRequest } from '@/types/supplyRequest'

const router = useRouter()
const isLoading = ref(false)
const errorMessage = ref('')
const requests = ref<SupplyRequest[]>([])

function formatDate(dateString: string) {
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return '-'

  return date.toLocaleString('id-ID', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function statusVariant(status: SupplyRequest['status']) {
  if (status === 'APPROVED') return 'secondary'
  if (status === 'REJECTED') return 'destructive'
  return 'outline'
}

function statusLabel(status: SupplyRequest['status']) {
  if (status === 'APPROVED') return 'Approved'
  if (status === 'REJECTED') return 'Rejected'
  return 'Pending'
}

async function fetchRequests() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const { data } = await getSupplyRequestsForSupervisor()
    requests.value = Array.isArray(data) ? data : []
  } catch (error: any) {
    errorMessage.value = extractApiErrorMessage(error, 'Gagal memuat supply request.')
  } finally {
    isLoading.value = false
  }
}

function goToDetail(id: number) {
  router.push(`/admin/supply-requests/${id}`)
}

onMounted(fetchRequests)
</script>

<template>
  <div class="space-y-6 p-8">
    <div>
      <Typography variant="h4">Supply Request List</Typography>
      <Typography variant="b3" color="text-grey-500" class="mt-1">
        Tinjau, approve, atau reject permintaan alat dari therapist.
      </Typography>
    </div>

    <div v-if="isLoading" class="rounded-lg border bg-white px-4 py-8 text-center">
      <Typography variant="b3" color="text-grey-500">Memuat supply request...</Typography>
    </div>

    <div v-else-if="errorMessage" class="rounded-lg border border-red-200 bg-red-50 px-4 py-3">
      <Typography variant="b3" color="text-red-700">{{ errorMessage }}</Typography>
    </div>

    <div v-else class="rounded-lg border bg-white">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Item</TableHead>
            <TableHead>Quantity</TableHead>
            <TableHead>Reason</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Created By</TableHead>
            <TableHead>Created At</TableHead>
            <TableHead class="w-[120px]">Aksi</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          <template v-if="requests.length">
            <TableRow v-for="request in requests" :key="request.id">
              <TableCell>{{ request.item_name }}</TableCell>
              <TableCell>{{ request.quantity }}</TableCell>
              <TableCell class="max-w-[300px] truncate" :title="request.reason">{{ request.reason }}</TableCell>
              <TableCell>
                <Badge :variant="statusVariant(request.status)">
                  {{ statusLabel(request.status) }}
                </Badge>
              </TableCell>
              <TableCell>{{ request.created_by_name }}</TableCell>
              <TableCell>{{ formatDate(request.created_at) }}</TableCell>
              <TableCell>
                <Button size="sm" variant="outline" @click="goToDetail(request.id)">Detail</Button>
              </TableCell>
            </TableRow>
          </template>
          <TableEmpty v-else :colspan="7">Belum ada supply request.</TableEmpty>
        </TableBody>
      </Table>
    </div>
  </div>
</template>
