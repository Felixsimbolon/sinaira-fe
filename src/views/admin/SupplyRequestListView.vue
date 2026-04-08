<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import Typography from '@/components/common/Typography.vue'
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
import { getMySupplyRequests } from '@/api/supplyRequests'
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

function statusClass(status: SupplyRequest['status']) {
  if (status === 'APPROVED') return 'bg-green-100 text-green-700'
  if (status === 'REJECTED') return 'bg-red-100 text-red-700'
  return 'bg-amber-100 text-amber-700'
}

async function fetchMyRequests() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const { data } = await getMySupplyRequests()
    requests.value = Array.isArray(data) ? data : []
  } catch (error: any) {
    errorMessage.value = extractApiErrorMessage(error, 'Gagal memuat supply request.')
  } finally {
    isLoading.value = false
  }
}

onMounted(fetchMyRequests)
</script>

<template>
  <div class="space-y-6 p-8">
    <div class="flex items-center justify-between">
      <div>
        <Typography variant="h4">Daftar Supply Request</Typography>
        <Typography variant="b3" color="text-grey-500" class="mt-1">
          Riwayat permintaan alat yang Anda ajukan.
        </Typography>
      </div>
      <Button @click="router.push('/admin/supply-requests/create')">Buat Request</Button>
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
            <TableHead>Tanggal</TableHead>
            <TableHead>Item</TableHead>
            <TableHead>Quantity</TableHead>
            <TableHead>Reason</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          <template v-if="requests.length">
            <TableRow v-for="request in requests" :key="request.id">
              <TableCell>{{ formatDate(request.requested_at) }}</TableCell>
              <TableCell>{{ request.item_name }}</TableCell>
              <TableCell>{{ request.quantity }}</TableCell>
              <TableCell>{{ request.reason }}</TableCell>
              <TableCell>
                <span class="rounded-full px-2 py-1 text-xs font-medium" :class="statusClass(request.status)">
                  {{ request.status }}
                </span>
              </TableCell>
            </TableRow>
          </template>
          <TableEmpty v-else :colspan="5">Belum ada supply request.</TableEmpty>
        </TableBody>
      </Table>
    </div>
  </div>
</template>
