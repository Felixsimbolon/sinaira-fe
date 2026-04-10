<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import type { AxiosError } from 'axios'
import { createAdminPromo } from '@/api/promos'
import Typography from '@/components/common/Typography.vue'
import PromoForm from '@/components/promo/PromoForm.vue'
import type { PromoCreatePayload } from '@/types/promo'

const router = useRouter()
const isLoading = ref(false)
const serverErrors = ref<Record<string, string[] | string>>({})

async function handleSubmit(payload: PromoCreatePayload) {
  isLoading.value = true
  serverErrors.value = {}
  try {
    await createAdminPromo(payload)
    router.push('/admin/promos')
  } catch (error) {
    const axiosError = error as AxiosError<Record<string, string[] | string>>
    serverErrors.value = axiosError.response?.data ?? {}
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="p-6 md:p-8 max-w-3xl">
    <div class="mb-6 space-y-1">
      <Typography variant="h4">Tambah Event/Promo</Typography>
      <Typography variant="b3" color="text-grey-500">Buat posting baru untuk admin panel.</Typography>
    </div>

    <div class="rounded-2xl border border-grey-200 bg-white p-6">
      <PromoForm
        mode="create"
        :is-loading="isLoading"
        :server-errors="serverErrors"
        @submit="handleSubmit"
        @cancel="router.push('/admin/promos')"
      />
    </div>
  </div>
</template>
