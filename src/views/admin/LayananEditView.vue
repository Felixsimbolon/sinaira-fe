<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { AxiosError } from 'axios'
import { getLayananDetail, updateLayanan } from '@/api/layanan'
import type { Layanan } from '@/types/layanan'
import Typography from '@/components/common/Typography.vue'
import LayananForm from '@/components/layanan/LayananForm.vue'

const route = useRoute()
const router = useRouter()

const isLoading = ref(false)
const isFetching = ref(true)
const serverErrors = ref<Record<string, string[]>>({})
const errorMessage = ref('')
const layanan = ref<Layanan | null>(null)

onMounted(async () => {
  try {
    const { data } = await getLayananDetail(String(route.params.id))
    layanan.value = data
  } catch {
    errorMessage.value = 'Layanan tidak ditemukan.'
  } finally {
    isFetching.value = false
  }
})

async function handleSubmit(data: {
  kategori_id: string
  nama: string
  durasi_menit: number
  deskripsi: string | null
  harga: number
  is_active: boolean
}) {
  if (!layanan.value) return
  isLoading.value = true
  serverErrors.value = {}
  try {
    await updateLayanan(layanan.value.id, data)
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
      <Typography variant="h4">Edit Layanan</Typography>
      <Typography variant="b3" color="text-grey-500" class="mt-1">
        Perbarui informasi layanan.
      </Typography>
    </div>

    <div v-if="isFetching" class="py-12 text-center">
      <Typography variant="b3" color="text-grey-400">Memuat data...</Typography>
    </div>

    <div v-else-if="errorMessage" class="py-12 text-center">
      <Typography variant="b3" color="text-red-500">{{ errorMessage }}</Typography>
    </div>

    <div v-else-if="layanan" class="bg-white border rounded-lg p-6">
      <LayananForm
        mode="edit"
        :is-loading="isLoading"
        :server-errors="serverErrors"
        :initial="{
          kategori_id: layanan.kategori_id,
          nama: layanan.nama,
          durasi_menit: layanan.durasi_menit,
          deskripsi: layanan.deskripsi,
          harga: layanan.harga,
          is_active: layanan.is_active,
        }"
        @submit="handleSubmit"
        @cancel="router.back()"
      />
    </div>
  </div>
</template>
