<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import type { AxiosError } from 'axios'
import { createInventoryItem } from '@/api/inventory'
import Typography from '@/components/common/Typography.vue'
import InventoryForm from '@/components/inventory/InventoryForm.vue'
import type { InventoryPayload } from '@/types/inventory'

const router = useRouter()
const isLoading = ref(false)
const serverErrors = ref<Record<string, string[]>>({})
const successMessage = ref('')

async function handleSubmit(payload: InventoryPayload) {
  isLoading.value = true
  serverErrors.value = {}
  successMessage.value = ''
  try {
    await createInventoryItem(payload)
    successMessage.value = 'Barang berhasil ditambahkan.'
    setTimeout(() => {
      router.push('/admin/inventory')
    }, 400)
  } catch (err) {
    const axiosErr = err as AxiosError<Record<string, string[]>>
    if (axiosErr.response?.status === 403) {
      serverErrors.value = { detail: ['Anda tidak memiliki izin.'] }
    } else if (axiosErr.response?.data && typeof axiosErr.response.data === 'object') {
      const d = axiosErr.response.data as Record<string, unknown>
      const norm: Record<string, string[]> = {}
      for (const [k, v] of Object.entries(d)) {
        if (Array.isArray(v)) norm[k] = v.map(String)
        else if (typeof v === 'string') norm[k] = [v]
      }
      serverErrors.value = norm
    }
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="p-8 max-w-2xl">
    <div class="mb-6">
      <Typography variant="h4">Tambah Inventori</Typography>
      <Typography variant="b3" color="text-grey-500" class="mt-1">
        Satu baris = satu item. Pilih kategori, lokasi (CILEGON / SERANG / BATAM), stok, threshold, dan keterangan opsional.
      </Typography>
    </div>

    <div v-if="successMessage" class="mb-4 rounded-md border border-primary-200 bg-primary-50 px-3 py-2 text-sm text-primary-900">
      {{ successMessage }}
    </div>
    <div
      v-if="serverErrors.detail?.length"
      class="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
    >
      {{ serverErrors.detail[0] }}
    </div>

    <div class="rounded-xl border bg-white p-6">
      <InventoryForm
        mode="create"
        :is-loading="isLoading"
        :server-errors="serverErrors"
        @submit="handleSubmit"
        @cancel="router.back()"
      />
    </div>
  </div>
</template>
