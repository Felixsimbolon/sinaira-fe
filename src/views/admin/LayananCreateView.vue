<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import type { AxiosError } from 'axios'
import { createLayanan } from '@/api/layanan'
import Typography from '@/components/common/Typography.vue'
import LayananForm from '@/components/layanan/LayananForm.vue'

const router = useRouter()
const isLoading = ref(false)
const serverErrors = ref<Record<string, string[]>>({})

async function handleSubmit(data: {
  kategori_id: string
  nama: string
  durasi_menit: number
  deskripsi: string | null
  harga: number
  is_active: boolean
}) {
  isLoading.value = true
  serverErrors.value = {}
  try {
    await createLayanan(data)
    router.push('/admin/layanan')
  } catch (err) {
    const axiosErr = err as AxiosError<Record<string, string[]>>
    if (axiosErr.response?.data) {
      serverErrors.value = axiosErr.response.data
    }
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="p-8 max-w-2xl">
    <div class="mb-6">
      <Typography variant="h4">Tambah Layanan</Typography>
      <Typography variant="b3" color="text-grey-500" class="mt-1">
        Tambahkan layanan baru ke dalam katalog.
      </Typography>
    </div>
    <div class="bg-white border rounded-lg p-6">
      <LayananForm
        mode="create"
        :is-loading="isLoading"
        :server-errors="serverErrors"
        @submit="handleSubmit"
        @cancel="router.back()"
      />
    </div>
  </div>
</template>
