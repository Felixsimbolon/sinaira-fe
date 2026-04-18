<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { AxiosError } from 'axios'
import { createInventoryItem, getInventoryList } from '@/api/inventory'
import Typography from '@/components/common/Typography.vue'
import InventoryForm from '@/components/inventory/InventoryForm.vue'
import type { InventoryDuplicateError, InventoryItem, InventoryPayload } from '@/types/inventory'

const router = useRouter()
const isLoading = ref(false)
const serverErrors = ref<Record<string, string[]>>({})
const successMessage = ref('')
const infoMessage = ref('')
const existingItems = ref<InventoryItem[]>([])

onMounted(async () => {
  try {
    const { data } = await getInventoryList()
    existingItems.value = Array.isArray(data) ? data : []
  } catch {
    existingItems.value = []
  }
})

function openExistingItem(item: InventoryItem) {
  router.push({
    path: '/admin/inventory',
    query: {
      editId: String(item.id),
      duplicateName: item.nama_barang,
    },
  })
}

async function handleSubmit(payload: InventoryPayload) {
  isLoading.value = true
  serverErrors.value = {}
  successMessage.value = ''
  infoMessage.value = ''
  try {
    await createInventoryItem(payload)
    successMessage.value = 'Barang berhasil ditambahkan.'
    setTimeout(() => {
      router.push('/admin/inventory')
    }, 400)
  } catch (err) {
    const axiosErr = err as AxiosError<InventoryDuplicateError & Record<string, unknown>>
    const status = axiosErr.response?.status
    const data = axiosErr.response?.data

    if (status === 409 && data && typeof data === 'object' && 'existing_item' in data && data.existing_item) {
      const existing = data.existing_item
      infoMessage.value =
        data.detail ||
        `Item "${existing.nama_barang}" sudah ada di lokasi ${existing.lokasi}. Mengarahkan ke halaman edit...`
      setTimeout(() => {
        router.push({
          path: '/admin/inventory',
          query: {
            editId: String(existing.id),
            duplicateName: existing.nama_barang,
          },
        })
      }, 900)
      return
    }

    if (status === 403) {
      serverErrors.value = { detail: ['Anda tidak memiliki izin.'] }
    } else if (data && typeof data === 'object') {
      const d = data as Record<string, unknown>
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
      v-if="infoMessage"
      class="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800"
    >
      {{ infoMessage }}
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
        :existing-items="existingItems"
        @submit="handleSubmit"
        @cancel="router.back()"
        @open-existing="openExistingItem"
      />
    </div>
  </div>
</template>
