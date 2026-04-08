<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Typography from '@/components/common/Typography.vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { getSupplyRequestById, updateSupplyRequestStatus } from '@/api/supplyRequests'
import { extractApiErrorMessage } from '@/lib/apiError'
import type { SupplyRequest } from '@/types/supplyRequest'

const route = useRoute()
const router = useRouter()

const isLoading = ref(false)
const isUpdating = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const request = ref<SupplyRequest | null>(null)

const requestId = computed(() => Number(route.params.id))
const isPending = computed(() => request.value?.status === 'PENDING')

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

async function fetchDetail() {
  if (Number.isNaN(requestId.value)) {
    errorMessage.value = 'ID supply request tidak valid.'
    return
  }

  isLoading.value = true
  errorMessage.value = ''

  try {
    const { data } = await getSupplyRequestById(requestId.value)
    request.value = data
  } catch (error: any) {
    errorMessage.value = extractApiErrorMessage(error, 'Gagal memuat detail supply request.')
    request.value = null
  } finally {
    isLoading.value = false
  }
}

async function onSubmitStatus(status: 'APPROVED' | 'REJECTED') {
  if (!request.value || !isPending.value) return

  const confirmed = window.confirm(
    status === 'APPROVED'
      ? 'Yakin ingin menyetujui permintaan ini?'
      : 'Yakin ingin menolak permintaan ini?',
  )

  if (!confirmed) return

  isUpdating.value = true
  errorMessage.value = ''
  successMessage.value = ''

  try {
    const { data } = await updateSupplyRequestStatus(request.value.id, status)
    request.value = data
    successMessage.value = status === 'APPROVED' ? 'Permintaan berhasil disetujui.' : 'Permintaan berhasil ditolak.'
  } catch (error: any) {
    errorMessage.value = extractApiErrorMessage(error, 'Gagal mengubah status supply request.')
  } finally {
    isUpdating.value = false
  }
}

onMounted(fetchDetail)
</script>

<template>
  <div class="space-y-6 p-8">
    <div class="flex items-center justify-between">
      <div>
        <Typography variant="h4">Detail Supply Request</Typography>
        <Typography variant="b3" color="text-grey-500" class="mt-1">
          Tinjau detail request sebelum approve atau reject.
        </Typography>
      </div>
      <Button variant="outline" @click="router.push('/admin/supply-requests')">Kembali</Button>
    </div>

    <div v-if="isLoading" class="rounded-lg border bg-white px-4 py-8 text-center">
      <Typography variant="b3" color="text-grey-500">Memuat detail supply request...</Typography>
    </div>

    <div v-else-if="errorMessage && !request" class="rounded-lg border border-red-200 bg-red-50 px-4 py-3">
      <Typography variant="b3" color="text-red-700">{{ errorMessage }}</Typography>
    </div>

    <div v-else-if="request" class="space-y-4 rounded-lg border bg-white p-6">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <Typography variant="label" color="text-grey-500">Item</Typography>
          <Typography variant="b2">{{ request.item_name }}</Typography>
        </div>

        <div>
          <Typography variant="label" color="text-grey-500">Quantity</Typography>
          <Typography variant="b2">{{ request.quantity }}</Typography>
        </div>

        <div class="md:col-span-2">
          <Typography variant="label" color="text-grey-500">Reason</Typography>
          <Typography variant="b2">{{ request.reason }}</Typography>
        </div>

        <div>
          <Typography variant="label" color="text-grey-500">Status</Typography>
          <div class="mt-1">
            <Badge :variant="statusVariant(request.status)">
              {{ statusLabel(request.status) }}
            </Badge>
          </div>
        </div>

        <div>
          <Typography variant="label" color="text-grey-500">Created By</Typography>
          <Typography variant="b2">{{ request.created_by_name }}</Typography>
        </div>

        <div>
          <Typography variant="label" color="text-grey-500">Created At</Typography>
          <Typography variant="b2">{{ formatDate(request.created_at) }}</Typography>
        </div>
      </div>

      <div v-if="successMessage" class="rounded-lg border border-green-200 bg-green-50 px-4 py-3">
        <Typography variant="b3" color="text-green-700">{{ successMessage }}</Typography>
      </div>

      <div v-if="errorMessage" class="rounded-lg border border-red-200 bg-red-50 px-4 py-3">
        <Typography variant="b3" color="text-red-700">{{ errorMessage }}</Typography>
      </div>

      <div class="flex gap-2" v-if="isPending">
        <Button :disabled="isUpdating" @click="onSubmitStatus('APPROVED')">
          {{ isUpdating ? 'Memproses...' : 'Approve' }}
        </Button>
        <Button variant="outline" :disabled="isUpdating" @click="onSubmitStatus('REJECTED')">
          {{ isUpdating ? 'Memproses...' : 'Reject' }}
        </Button>
      </div>
    </div>
  </div>
</template>
